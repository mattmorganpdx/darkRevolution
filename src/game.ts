// Joins the modules: the phases and their screens, the sim, what is saved. Knows nothing of the page (that is `main.ts`).
import type { Bus } from './core/bus';
import { isPad, type Input } from './core/input';
import { loadOptions, storeOptions } from './core/options';
import { createPhases, ON_THE_ROAD } from './core/phase';
import { loadSave, newTally, storeSave } from './core/save';
import type { Store } from './core/storage';
import { NOTHING_PRESSED, type BestResult, type Journey, type MenuInput, type Phase, type SavedRun, type Traveller } from './core/types';
import { classes } from './data/classes';
import { difficulties } from './data/difficulties';
import { fighters } from './data/fighters';
import type { Gifts } from './data/gifts';
import type { Hands } from './data/types';
import { armoury, handsFrom, putIn } from './data/weapons';
import { FIRST_STAGE, stages } from './data/stages';
import { PLAYERS, VIEW } from './data/tuning';
import type { AudioEngine, GameEvent } from './audio/types';
import { finish, give, hasCome, newJourney, nextOf, offered, owe, owedTo, reachedOf, takers, traveller, turnWheel } from './journey';
import { PALETTE } from './render/palette';
import type { Ctx, Renderer } from './render/types';
import { createSim, equip, joinPlayer, leavePlayer, rackBy, returnToBeacon, step, temper } from './sim';
import type { PlayerSetup, SimEvent, SimState } from './sim/types';
import { createHud } from './ui/hud';
import { addTallies, bestKey, resultsOf, tallyOf } from './ui/readout';
import { createScreens } from './ui/screens';
import { clearSpots, pressAt } from './ui/spots';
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
  /** For trying things out, from the address (`src/core/flags.ts`). With `practice`, how far one has come is not saved. */
  trial?: { gifts?: Gifts; hands?: Hands; revolution?: number; all?: boolean; practice?: boolean };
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
  /** How far they have come. */
  travels?: Journey;
  best?: Record<string, BestResult>;
  /** Hidden weapons they have found. */
  found?: string[];
  /** Which of the results are new bests. */
  records?: readonly string[];
  /** What is pressed in the menus, one step after another. */
  presses?: ReadonlyArray<Partial<MenuInput>>;
  /** Steps the words and bars have had to settle. */
  waits?: number;
  /** Steps the screen has had after what was pressed. */
  settles?: number;
  /** Steps it is played for first, with nobody at the keys, so that what the effects make of them is in the picture. */
  runs?: number;
}

/** Steps without Power before a press of it means the rack. Whoever mashes presses far sooner than that. */
const CALM = 40;

export function createGame({ ctx, renderer, input, audio, bus, store, seed, trial = {} }: Parts, first: Phase = 'title'): RunningGame {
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
  /** The one being played. What is saved is a copy, so that a trial leaves that alone. */
  let journey: Journey | null = structuredClone(save.journey);
  /** Hidden weapons that have been found. */
  const found = [...save.found];
  /** Steps since each has let go of Power. */
  const sincePower = Array.from({ length: PLAYERS.most }, () => CALM);
  /** Whether the gifts lead to a stage, or were all there was to go on to. */
  let bound = true;

  const somebody = (player: number): PlayerSetup => ({
    name: save.names[player] || PLAYERS.names[player],
    // Kept for the first player only. Whoever joins them begins with the class for a first game.
    cls: player === 0 && classes.has(save.cls) ? save.cls : classes.all[0].id,
  });
  const draft: Draft = {
    stage: FIRST_STAGE,
    difficulty: difficulties.has(save.difficulty) ? save.difficulty : difficulties.all[0].id,
    beacon: null,
    sparks: 0,
    before: { steps: 0, tallies: [], sparks: 0 },
    players: [somebody(0), null],
    fresh: true,
  };

  const happened = (events: readonly SimEvent[]) => {
    unseen.push(...events);
    for (const event of events) {
      if (state) hud.hear(event, state);
      if (event.type === 'beaconLit') keepRun(event.beacon);
      if (event.type === 'standReached' && event.weapon) keepFind(event.weapon);
      if (event.type === 'encounterCleared') leaveGift(event.encounter);
      if (event.type === 'stageCleared') keepBest(), finishStage();
      bus.emit(event);
    }
  };
  /** Where the road goes on past a boss (`StageDef.exit`), what he leaves is given beside him, and the last of the road is walked with it in hand. */
  const leaveGift = (encounter: string) => {
    if (!journey || !state) return;
    const stage = stages.get(state.stage.id);
    if (!stage.exit || !stage.encounters.find((e) => e.id === encounter)?.boss) return;
    owe(journey, stage, present(), found);
    keepJourney();
  };
  /** For good, and at once: he may never light another Beacon today. */
  const keepFind = (weapon: string) => {
    if (found.includes(weapon)) return;
    found.push(weapon);
    if (trial.practice || (state && stages.get(state.stage.id).unfinished)) return;
    save.found = [...found];
    storeSave(store, save);
  };
  /** Every fight of the stage is over, and there is still road to walk. */
  const walksOn = ({ outcome, stage: { id, cleared, quiet } }: SimState): boolean => outcome === 'playing' && quiet > 0 && !!stages.get(id).exit && cleared.length === stages.get(id).encounters.length;
  const present = () => [0, 1].filter((player) => game.hasPlayer(player));
  const keepJourney = () => {
    if (!journey) return;
    journey.together = game.hasPlayer(1);
    if (!trial.practice && !(state && stages.get(state.stage.id).unfinished)) save.journey = structuredClone(journey);
    storeSave(store, save);
  };
  const finishStage = () => {
    if (!journey || !state) return;
    finish(journey, stages.get(state.stage.id), present(), found);
    journey.sparks = state.sparks;
    keepJourney();
  };
  /** Whoever plays has a place on the journey, and those who have been here before keep theirs. */
  const travellerFor = (player: number, { name, cls }: PlayerSetup): Traveller => {
    const who = (journey!.players[player] ??= traveller(name, cls, trial));
    return Object.assign(who, { name, cls });
  };
  /** As they set out, with their gifts and with what is in their hands. */
  const setupOf = (who: PlayerSetup | null, player: number): PlayerSetup | null => {
    if (!who) return null;
    const { gifts, hands, tempers } = travellerFor(player, who);
    return { ...who, gifts, tempers, hands: handsFrom(hands, found) };
  };
  const travellers = (): Draft['players'] => {
    const [one, two] = journey?.players ?? [];
    const back = (who: Traveller, player: number): PlayerSetup => ({ name: who.name || PLAYERS.names[player], cls: classes.has(who.cls) ? who.cls : classes.all[0].id });
    return [one ? back(one, 0) : somebody(0), journey?.together && two ? back(two, 1) : null];
  };
  const owes = () => [0, 1].some((player) => game.owed(player));
  /** Whether the boss of this stage is the last of all. */
  const isLast = () => !!state && stages.get(state.stage.id).encounters.some((e) => e.boss && fighters.get(e.boss).ends);
  /** What Continue goes on from. */
  const keepRun = (beacon: string) => {
    if (!state || stages.get(state.stage.id).unfinished) return;
    const { players, stage, difficulty, sparks, step: steps } = state;
    const there = players.flatMap((slot, player) => (slot.joined ? [{ slot, tally: addTallies(draft.before.tallies[player], tallyOf(state!, player)) }] : []));
    save.run = {
      stage: stage.id, beacon, difficulty, sparks, brought: draft.before.sparks,
      players: there.map(({ slot }) => ({ name: slot.name, cls: slot.cls })),
      steps: draft.before.steps + steps,
      tallies: there.map(({ tally }) => tally),
    };
    // What was left on the road is not in the purse either.
    if (journey) journey.sparks = Math.min(journey.sparks, sparks);
    storeSave(store, save);
    keepJourney();
  };
  /** At the end of a road: the best of each number, and nothing left to go on from. */
  const keepBest = () => {
    const card = game.results();
    if (!card || !state) return;
    const key = bestKey(state.stage.id, state.difficulty, state.revolution);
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
      Object.assign(draft, { beacon: null, sparks: 0, before: { steps: 0, tallies: [], sparks: 0 }, fresh: true, players: [draft.players[0] ?? somebody(0), players === 2 ? (draft.players[1] ?? somebody(1)) : null] });
      if (players === 1) input.seat([input.last, null]);
    },
    get savedRun() {
      const { run } = save;
      return run && stages.has(run.stage) && !stages.get(run.stage).unfinished && difficulties.has(run.difficulty) && stages.get(run.stage).beacons.some((b) => b.id === run.beacon) ? run : null;
    },
    draftSaved() {
      const run = game.savedRun;
      homeStage ??= draft.stage;
      if (!run) {
        const { next } = game;
        if (next) return game.draftNext();
        game.draftStage(game.reached[0]);
        bound = false;
        return;
      }
      bound = true;
      const players = Array.from({ length: PLAYERS.most }, (_, player) => {
        const who = run.players[player];
        return who ? { name: who.name || PLAYERS.names[player], cls: classes.has(who.cls) ? who.cls : classes.all[0].id } : null;
      });
      Object.assign(draft, { stage: run.stage, difficulty: run.difficulty, beacon: run.beacon, sparks: run.sparks, before: { steps: run.steps, tallies: run.tallies.length ? run.tallies : [newTally()], sparks: run.brought }, players, fresh: false });
    },
    get journey() {
      return journey;
    },
    get next() {
      return journey ? nextOf(journey, trial.all) : null;
    },
    get reached() {
      return journey ? reachedOf(journey, trial.all) : [];
    },
    get offered() {
      return offered(trial.all);
    },
    get canContinue() {
      return !!game.savedRun || (hasCome(journey) && (game.next !== null || owes()));
    },
    draftStage(stage, difficulty = journey?.difficulty ?? draft.difficulty) {
      homeStage ??= draft.stage;
      Object.assign(draft, {
        stage, beacon: null, sparks: journey?.sparks ?? 0, before: { steps: 0, tallies: [], sparks: journey?.sparks ?? 0 }, fresh: false,
        difficulty: difficulties.has(difficulty) ? difficulty : difficulties.all[0].id,
        // From the road, whoever is on it. From the title, whoever was last.
        players: state ? draft.players.map((who, player) => (game.hasPlayer(player) ? who : null)) : travellers(),
      });
      bound = true;
    },
    draftNext() {
      const { next } = game;
      if (!journey || !next) return;
      if (next === 'wheel') {
        turnWheel(journey);
        keepJourney();
      }
      game.draftStage(next === 'wheel' ? game.offered[0].id : next);
    },
    setOut() {
      if (owes()) phases.go('gift');
      else if (bound) game.startStage();
      else phases.go('stages');
    },
    owed(player) {
      const who = game.hasPlayer(player) ? journey?.players[player] : undefined;
      const gift = owedTo(who, found);
      return who && gift ? { gift, weapons: takers(who, gift.id, found) } : null;
    },
    giftsOf: (player) => journey?.players[player]?.gifts ?? {},
    get armoury() {
      return armoury(found);
    },
    handsOf: (player) => handsFrom(journey?.players[player]?.hands, found),
    tempersOf: (player) => journey?.players[player]?.tempers ?? {},
    hold(player, hand, weapon) {
      const who = journey?.players[player];
      if (!who || !state || !game.armoury.includes(weapon)) return;
      const hands = game.handsOf(player);
      if (hands[hand] === weapon) return;
      who.hands = putIn(hands, hand, weapon);
      equip(state, player, { hands: who.hands });
      bus.emit({ type: 'handChanged', player, hand, weapon });
      keepJourney();
    },
    temper(player, weapon) {
      if (!journey || !state || !game.armoury.includes(weapon)) return;
      const had = state.sparks;
      if (!temper(state, player, weapon)) return bus.emit({ type: 'sparksWanted', player });
      for (const each of present()) journey.players[each].tempers = { ...state.players[each].tempers };
      // Spent is spent, wherever they go on from.
      draft.before.sparks -= had - state.sparks;
      journey.sparks = Math.min(journey.sparks, state.sparks);
      const { run } = save;
      if (run) Object.assign(run, { sparks: Math.min(run.sparks, state.sparks), ...(run.stage === state.stage.id ? { brought: draft.before.sparks } : {}) });
      bus.emit({ type: 'weaponTempered', player, weapon, times: state.players[player].tempers[weapon] });
      keepJourney();
    },
    hides: ({ sides = [] }) => sides.some(({ stand: { weapon } }) => weapon !== null && !found.includes(weapon)),
    beClass(player, cls) {
      const who = journey?.players[player];
      const drafted = draft.players[player];
      if (!who || !drafted || !state || !classes.has(cls)) return;
      who.cls = drafted.cls = cls;
      if (player === 0) save.cls = cls;
      equip(state, player, { cls });
      keepJourney();
    },
    give(player, weapon) {
      const owed = game.owed(player);
      if (!owed) return;
      give(journey!.players[player], weapon, found);
      keepJourney();
      bus.emit({ type: 'giftGiven', player, weapon, gift: owed.gift.id });
    },
    leaveGifts() {
      if (state && walksOn(state)) {
        state.players.forEach((slot, player) => slot.joined && (slot.gifts = structuredClone(game.giftsOf(player))));
        phases.go('stage');
      } else if (state) phases.go(isLast() ? 'ending' : 'results');
      else if (bound) game.startStage();
      else phases.go('stages');
    },
    held() {
      const frames = input.frames();
      // A finger that stays on something to hold is that button held.
      const holds = input.pointing().map((finger) => pressAt(ctx, finger)?.hold).find(Boolean);
      return frames.map((frame, player) => (holds && player === input.toucher ? { ...frame, [holds]: true } : frame));
    },
    startStage() {
      save.names = draft.players.map((p, player) => p?.name ?? save.names[player] ?? '');
      save.cls = draft.players[0]?.cls ?? save.cls;
      save.difficulty = draft.difficulty;
      if (draft.fresh || !journey) journey = newJourney(draft.difficulty, [], trial.revolution);
      const began = !draft.fresh && !draft.beacon && journey.revolution > 1 && !journey.finished.length;
      draft.fresh = false;
      journey.difficulty = draft.difficulty;
      state = createSim({ ...draft, found, players: draft.players.map(setupOf), revolution: journey.revolution, seed: seed() });
      keepJourney();
      unseen = [];
      records = [];
      sincePower.fill(CALM);
      renderer.reset();
      hud.reset();
      if (began) {
        hud.announce('THE WHEEL TURNS');
        bus.emit({ type: 'wheelTurned', revolution: journey.revolution });
      }
      if (!draft.beacon) hud.announce(stages.get(draft.stage).name);
      phases.go('stage');
    },
    stepSim() {
      if (!state) return;
      const frames = input.frames();
      // Beside a rack, with nobody to fight, Power opens it. Not for somebody who has been mashing it since the fight, or all along the road.
      const opens = frames.some((frame, player) => {
        const presses = frame.power && !state!.players[player]?.last.power;
        const calm = sincePower[player]++ >= CALM;
        if (frame.power) sincePower[player] = 0;
        return presses && calm && !!rackBy(state!, player);
      });
      if (opens) return phases.go('rack');
      happened(step(state, frames));
      hud.step(state);
      if (state.outcome === 'fallen') phases.go('fallen');
      if (state.outcome === 'cleared') phases.go(owes() ? 'gift' : isLast() ? 'ending' : 'results');
      else if (walksOn(state) && owes()) phases.go('gift');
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
      const known = journey?.players[1];
      const who = (draft.players[1] = known?.name ? { name: known.name, cls: known.cls } : somebody(1));
      const [first] = input.seated;
      input.seat(how === 'keys' ? [isPad(first) || first === 'touch' ? first : 'left', 'right'] : [first, how]);
      if (state) happened(joinPlayer(state, 1, setupOf(who, 1)!));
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
    get touching() {
      return input.touching;
    },
    get toucher() {
      return input.toucher;
    },
    emit: bus.emit,

    update() {
      const screen = screens[phases.current];
      const menu = input.menu(screen.typing);
      screen.input(game, menu.tap ? { ...menu, ...pressAt(ctx, menu.tap) } : menu);
      screen.update?.(game);
    },
    draw() {
      clearSpots(ctx, input.touching, input.pointing());
      // The ending has a picture of its own.
      if (state && ON_THE_ROAD.includes(phases.current) && phases.current !== 'ending') renderer.draw(state, unseen, options);
      else {
        ctx.fillStyle = PALETTE.soot;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      }
      unseen = [];
      if (phases.current === 'stage' || phases.current === 'paused') hud.draw(game, ctx);
      screens[phases.current].draw(game, ctx);
    },
    show({ phase, state: shown = null, events = [], players = 1, run, travels, best, found: has = [], records: fresh = [], presses = [], waits = 60, settles = 0, runs = 0 }) {
      state = shown;
      if (run) save.run = run;
      journey = travels ? structuredClone(travels) : null;
      if (best) save.best = best;
      found.splice(0, found.length, ...has);
      records = [...fresh];
      if (shown) shown.players.forEach((slot, player) => (draft.players[player] = slot.joined ? { name: slot.name, cls: slot.cls } : player === 0 ? somebody(0) : null));
      else game.draftNew(players);
      if (draft.players[1]) input.seat([input.touching ? 'touch' : 'left', 'right']);
      if (travels && !shown) draft.players = travellers();
      unseen = [...events];
      renderer.reset();
      hud.reset();
      phases = createPhases(phase, changed);
      entered(null, phase);
      for (const event of events) if (shown) hud.hear(event, shown);
      for (let i = 0; i < waits; i++) shown && phase === 'stage' ? hud.step(shown) : screens[phase].update?.(game);
      for (const press of presses) screens[phases.current].input(game, { ...NOTHING_PRESSED, ...press });
      for (let i = 0; i < settles; i++) screens[phases.current].update?.(game);
      for (let i = 0; i < runs; i++) {
        game.draw();
        game.stepSim();
      }
    },
  };
  entered(null, first);
  return game;
}
