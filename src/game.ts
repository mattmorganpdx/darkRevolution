// Joins the modules: the phases and their screens, the sim, what is saved. Knows nothing of the page (that is `main.ts`).
import type { Bus } from './core/bus';
import type { Input } from './core/input';
import { loadOptions, storeOptions } from './core/options';
import { createPhases, ON_THE_ROAD } from './core/phase';
import { loadSave, storeSave } from './core/save';
import type { Store } from './core/storage';
import type { Phase } from './core/types';
import { classes } from './data/classes';
import { difficulties } from './data/difficulties';
import { FIRST_STAGE } from './data/stages';
import { PLAYERS, VIEW } from './data/tuning';
import type { AudioEngine, GameEvent } from './audio/types';
import { PALETTE } from './render/palette';
import type { Ctx, Renderer } from './render/types';
import { createSim, joinPlayer, leavePlayer, returnToBeacon, step } from './sim';
import type { PlayerSetup, SimEvent, SimState } from './sim/types';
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
  /** Shows a state made elsewhere, in a phase of its own (`src/testing/scenes`). */
  show(phase: Phase, state: SimState | null, events?: readonly SimEvent[]): void;
}

export function createGame({ ctx, renderer, input, audio, bus, store, seed }: Parts, first: Phase = 'title'): RunningGame {
  const save = loadSave(store);
  let options = loadOptions(store);
  let state: SimState | null = null;
  /** What the renderer has yet to be told. */
  let unseen: SimEvent[] = [];
  const screens = createScreens();

  const somebody = (player: number): PlayerSetup => ({
    name: save.names[player] || PLAYERS.names[player],
    cls: classes.has(save.cls) ? save.cls : classes.all[0].id,
  });
  const draft: Draft = {
    stage: FIRST_STAGE,
    difficulty: difficulties.has(save.difficulty) ? save.difficulty : difficulties.all[0].id,
    beacon: null,
    players: [somebody(0), null],
  };

  const happened = (events: readonly SimEvent[]) => {
    unseen.push(...events);
    events.forEach(bus.emit);
  };
  const entered = (from: Phase | null, to: Phase) => {
    input.forget();
    screens[to].enter?.(game, from);
  };
  let phases = createPhases(first, changed);
  function changed(from: Phase, to: Phase) {
    // Off the road, the game that was on it is over.
    if (!ON_THE_ROAD.includes(to) && to !== 'name') state = null;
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
    startStage() {
      save.names = draft.players.map((p, player) => p?.name ?? save.names[player] ?? '');
      save.cls = draft.players[0]?.cls ?? save.cls;
      save.difficulty = draft.difficulty;
      game.keepSave();
      state = createSim({ ...draft, seed: seed() });
      unseen = [];
      renderer.reset();
      phases.go('stage');
    },
    stepSim() {
      if (!state) return;
      happened(step(state, input.frames()));
      if (state.outcome === 'fallen') phases.go('fallen');
      if (state.outcome === 'cleared') phases.go('results');
    },
    returnToBeacon() {
      if (!state) return;
      happened(returnToBeacon(state));
      phases.go('stage');
    },
    hasPlayer: (player) => (state ? !!state.players[player]?.joined : !!draft.players[player]),
    join(how) {
      if (game.hasPlayer(1)) return;
      const who = (draft.players[1] = somebody(1));
      input.seatSecond(how);
      if (state) happened(joinPlayer(state, 1, who));
    },
    leave(player) {
      // Only the second can: the first player's keys are the game's.
      if (player !== 1 || !game.hasPlayer(1)) return;
      draft.players[1] = null;
      input.unseatSecond();
      if (state) happened(leavePlayer(state, 1));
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
      screens[phases.current].draw(game, ctx);
    },
    show(phase, shown, events = []) {
      state = shown;
      shown?.players.forEach((slot, player) => (draft.players[player] = slot.joined ? { name: slot.name, cls: slot.cls } : player === 0 ? somebody(0) : null));
      if (draft.players[1]) input.seatSecond('keys');
      unseen = [...events];
      renderer.reset();
      phases = createPhases(phase, changed);
      entered(null, phase);
    },
  };
  entered(null, first);
  return game;
}
