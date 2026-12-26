// Joins the modules: the phases and their screens, the sim, what is saved. Knows nothing of the page (that is `main.ts`).
import type { Bus } from './core/bus';
import { isPad, type Input } from './core/input';
import { loadOptions, storeOptions } from './core/options';
import { createPhases, ON_THE_ROAD } from './core/phase';
import { loadSave, newTally, storeSave } from './core/save';
import type { Store } from './core/storage';
import { NOTHING_PRESSED, type BestResult, type MenuInput, type Phase, type SavedRun } from './core/types';
import { classes } from './data/classes';
import { difficulties } from './data/difficulties';
import { FIRST_STAGE, stages } from './data/stages';
import { PLAYERS, VIEW } from './data/tuning';
import type { AudioEngine, GameEvent } from './audio/types';
import { PALETTE } from './render/palette';
import type { Ctx, Renderer } from './render/types';
import { createSim, joinPlayer, leavePlayer, returnToBeacon, step } from './sim';
import type { PlayerSetup, SimEvent, SimState } from './sim/types';
import { createHud } from './ui/hud';
import { addTallies, resultsOf, tallyOf } from './ui/readout';
import { createScreens } from './ui/screens';
import type { Draft, Game } from './ui/types';

export interface Parts {
  ctx: Ctx;
  renderer: Renderer;
  input: Input;
  audio: Pick<AudioEngine, 'applyOptions'>;
  bus: Bus<GameEvent>;
  store: Store;
  /** For each new game. */
  seed: () => number;
}

export interface RunningGame extends Game {
  /** Sixty times a second. */
  update(): void;
  /** Once a frame. */
  draw(): void;
  /** Shows a moment made elsewhere (`src/testing/scenes`). */
  show(moment: Moment): void;
}

/** The game in a certain moment, for a picture. */
export interface Moment {
  phase: Phase;
  state?: SimState;
  events?: readonly SimEvent[];
  /** In the draft, where there is no state. */
  players?: 1 | 2;
  /** Said to be saved, but not written. */
  run?: SavedRun;
  best?: Record<string, BestResult>;
  /** Which of the results are new bests. */
  records?: readonly string[];
  /** What is pressed in the menus, one step after another. */
  presses?: ReadonlyArray<Partial<MenuInput>>;
  /** Steps the words and bars have had to settle. */
  waits?: number;
  /** Steps it is played for first, with nobody at the keys, so that what the effects make of them is in the picture. */
  runs?: number;
}

export function createGame({ ctx, renderer, input, audio, bus, store, seed }: Parts, first: Phase = 'title'): RunningGame {
  const save = loadSave(store);
  let options = loadOptions(store);
  let state: SimState | null = null;
  /** What the renderer has yet to be told. */
  let unseen: SimEvent[] = [];
  const screens = createScreens();
  const hud = createHud();
  let records: string[] = [];
  /** The stage a new game begins on, while the draft is of a saved one. */
  let homeStage: string | null = null;

  const somebody = (player: number): PlayerSetup => ({
    name: save.names[player] || PLAYERS.names[player],
    cls: classes.has(save.cls) ? save.cls : classes.all[0].id,
  });
  const draft: Draft = {
    stage: FIRST_STAGE,
    difficulty: difficulties.has(save.difficulty) ? save.difficulty : difficulties.all[0].id,
    beacon: null,
    sparks: 0,
    before: { steps: 0, tallies: [] },
    players: [somebody(0), null],
  };

  const happened = (events: readonly SimEvent[]) => {
    unseen.push(...events);
    for (const event of events) {
      if (state) hud.hear(event, state);
      if (event.type === 'beaconLit') keepRun(event.beacon);
      if (event.type === 'stageCleared') keepBest();
      bus.emit(event);
    }
  };
  /** What Continue goes on from. */
  const keepRun = (beacon: string) => {
    if (!state) return;
    const { players, stage, difficulty, sparks, step: steps } = state;
    const there = players.flatMap((slot, player) => (slot.joined ? [{ slot, tally: addTallies(draft.before.tallies[player], tallyOf(state!, player)) }] : []));
    save.run = {
      stage: stage.id, beacon, difficulty, sparks,
      players: there.map(({ slot }) => ({ name: slot.name, cls: slot.cls })),
      steps: draft.before.steps + steps,
      tallies: there.map(({ tally }) => tally),
    };
    storeSave(store, save);
  };
  /** At the end of a road: the best of each number, and nothing left to go on from. */
  const keepBest = () => {
    const card = game.results();
    if (!card || !state) return;
    const key = `${state.stage.id}:${state.difficulty}`;
    const { time, falls, combo, sparks } = card;
    const old = save.best[key];
    const best = old ? { time: Math.min(old.time, time), falls: Math.min(old.falls, falls), combo: Math.max(old.combo, combo), sparks: Math.max(old.sparks, sparks) } : { time, falls, combo, sparks };
    records = old ? (['time', 'falls', 'combo', 'sparks'] as const).filter((what) => best[what] !== old[what]) : [];
    save.best[key] = best;
    save.run = null;
    storeSave(store, save);
  };
  const entered = (from: Phase | null, to: Phase) => {
    input.forget();
    screens[to].enter?.(game, from);
  };
  let phases = createPhases(first, changed);
  function changed(from: Phase, to: Phase) {
    // Off the road, the game that was on it is over.
    if (!ON_THE_ROAD.includes(to)) state = null;
    // Alone, a player goes on with whatever they last touched: the keys, or a gamepad picked up in the menus.
    if (to === 'stage' && !game.hasPlayer(1)) input.seat([input.last, null]);
    entered(from, to);
    bus.emit({ type: 'phaseChanged', from, to });
  }

  const game: RunningGame = {
    get phase() {
      return phases.current;
    },
    get state() {
      return state;
    },
    get options() {
      return options;
    },
    draft,
    save,
    go: (to) => phases.go(to),
    draftNew(players) {
      if (homeStage) draft.stage = homeStage;
      homeStage = null;
      Object.assign(draft, { beacon: null, sparks: 0, before: { steps: 0, tallies: [] }, players: [draft.players[0] ?? somebody(0), players === 2 ? (draft.players[1] ?? somebody(1)) : null] });
      if (players === 1) input.seat([input.last, null]);
    },
    get savedRun() {
      const { run } = save;
      return run && stages.has(run.stage) && difficulties.has(run.difficulty) && stages.get(run.stage).beacons.some((b) => b.id === run.beacon) ? run : null;
    },
    draftSaved() {
      const run = game.savedRun;
      if (!run) return;
      homeStage ??= draft.stage;
      const players = Array.from({ length: PLAYERS.most }, (_, player) => {
        const who = run.players[player];
        return who ? { name: who.name || PLAYERS.names[player], cls: classes.has(who.cls) ? who.cls : classes.all[0].id } : null;
      });
      Object.assign(draft, { stage: run.stage, difficulty: run.difficulty, beacon: run.beacon, sparks: run.sparks, before: { steps: run.steps, tallies: run.tallies.length ? run.tallies : [newTally()] }, players });
    },
    startStage() {
      save.names = draft.players.map((p, player) => p?.name ?? save.names[player] ?? '');
      save.cls = draft.players[0]?.cls ?? save.cls;
      save.difficulty = draft.difficulty;
      game.keepSave();
      state = createSim({ ...draft, seed: seed() });
      unseen = [];
      records = [];
      renderer.reset();
      hud.reset();
      if (!draft.beacon) hud.announce(stages.get(draft.stage).name);
      phases.go('stage');
    },
    stepSim() {
      if (!state) return;
      happened(step(state, input.frames()));
      hud.step(state);
      if (state.outcome === 'fallen') phases.go('fallen');
      if (state.outcome === 'cleared') phases.go('results');
    },
    returnToBeacon() {
      if (!state) return;
      happened(returnToBeacon(state));
      phases.go('stage');
    },
    results: () => state && resultsOf(state, draft.before),
    get records() {
      return records;
    },
    hasPlayer: (player) => (state ? !!state.players[player]?.joined : !!draft.players[player]),
    join(how) {
      if (game.hasPlayer(1)) return;
      const who = (draft.players[1] = somebody(1));
      const [first] = input.seated;
      input.seat(how === 'keys' ? [isPad(first) ? first : 'left', 'right'] : [first, how]);
      if (state) happened(joinPlayer(state, 1, who));
    },
    leave(player) {
      // Only the second can: the first player's keys are the game's.
      if (player !== 1 || !game.hasPlayer(1)) return;
      draft.players[1] = null;
      input.seat([input.seated[0], null]);
      if (state) happened(leavePlayer(state, 1));
    },
    seat: (devices) => input.seat(devices),
    get seated() {
      return input.seated;
    },
    setOptions(next) {
      options = next;
      storeOptions(store, options);
      audio.applyOptions();
    },
    keepSave: () => storeSave(store, save),
    label: (action, player = 0) => input.label(action, player),
    emit: bus.emit,

    update() {
      const screen = screens[phases.current];
      screen.input(game, input.menu(screen.typing));
      screen.update?.(game);
    },
    draw() {
      if (state && ON_THE_ROAD.includes(phases.current)) renderer.draw(state, unseen, options);
      else {
        ctx.fillStyle = PALETTE.soot;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      }
      unseen = [];
      if (phases.current === 'stage' || phases.current === 'paused') hud.draw(game, ctx);
      screens[phases.current].draw(game, ctx);
    },
    show({ phase, state: shown = null, events = [], players = 1, run, best, records: fresh = [], presses = [], waits = 60, runs = 0 }) {
      state = shown;
      if (run) save.run = run;
      if (best) save.best = best;
      records = [...fresh];
      if (shown) shown.players.forEach((slot, player) => (draft.players[player] = slot.joined ? { name: slot.name, cls: slot.cls } : player === 0 ? somebody(0) : null));
      else game.draftNew(players);
      if (draft.players[1]) input.seat(['left', 'right']);
      unseen = [...events];
      renderer.reset();
      hud.reset();
      phases = createPhases(phase, changed);
      entered(null, phase);
      for (const event of events) if (shown) hud.hear(event, shown);
      for (let i = 0; i < waits; i++) shown && phase === 'stage' ? hud.step(shown) : screens[phase].update?.(game);
      for (const press of presses) screens[phases.current].input(game, { ...NOTHING_PRESSED, ...press });
      for (let i = 0; i < runs; i++) {
        game.draw();
        game.stepSim();
      }
    },
  };
  entered(null, first);
  return game;
}
