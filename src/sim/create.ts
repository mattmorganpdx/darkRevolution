import { NO_INPUT } from '../core/types';
import { rngOf } from '../core/rng';
import { classes } from '../data/classes';
import { difficulties } from '../data/difficulties';
import { inRevolution } from '../data/revolutions';
import { stages } from '../data/stages';
import { things } from '../data/things';
import { PLAYERS, ROAD, VIEW } from '../data/tuning';
import { bodyOf } from './body';
import { addFighter, at, bossShare, elfOf, idle, isAlive, resizeBosses } from './fighter';
import { fighters } from '../data/fighters';
import { FIRST_HANDS } from '../data/weapons';
import type { Hands, ThingPlace } from '../data/types';
import type { PlayerSetup, PlayerSlot, SimEvent, SimSetup, SimState, World } from './types';

/** What the rules need besides the state. `events` gets what they say. */
export function worldOf(state: SimState, events: SimEvent[]): World {
  return { state, stage: stages.get(state.stage.id), difficulty: inRevolution(difficulties.get(state.difficulty), state.revolution), rng: rngOf(state), emit: (event) => void events.push(event) };
}

const emptySlot = (player: number): PlayerSlot => ({
  joined: false, fighter: null, name: PLAYERS.names[player], cls: classes.all[0].id, colour: player, fallen: false, raising: 0,
  gifts: {}, tempers: {}, meter: 0, flasks: PLAYERS.flasks, combo: { count: 0, left: 0, best: 0, used: [] }, last: { ...NO_INPUT }, tally: { falls: 0, hits: {} },
});

/** Begins a game. The same setup and the same inputs give the same game to the last bit. */
export function createSim(setup: SimSetup): SimState {
  const stage = stages.get(setup.stage);
  const state: SimState = {
    step: 0,
    rng: setup.seed | 0,
    nextId: 1,
    difficulty: setup.difficulty,
    revolution: setup.revolution ?? 1,
    hold: 0,
    fighters: [],
    players: Array.from({ length: PLAYERS.most }, (_, player) => emptySlot(player)),
    stage: { id: stage.id, scroll: 0, locked: false, encounter: null, cleared: [], lit: [], beacon: null, heeded: stage.signs.map(() => null), quiet: 0, paid: [], hazards: [] },
    things: [],
    pickups: [],
    missiles: [],
    patches: [],
    sparks: setup.sparks ?? 0,
    flame: null,
    pace: Array.from({ length: PLAYERS.most }, () => ({ gap: 0, quiet: 0 })),
    getUps: difficulties.get(setup.difficulty).getUps,
    outcome: 'playing',
  };
  // A stand whose weapon he has already has nothing on it.
  const bare = stage.sides?.filter((s) => s.stand.weapon && setup.found?.includes(s.stand.weapon)).map((s) => s.id);
  if (bare?.length) state.stage.standsReached = bare;
  if (setup.beacon) {
    const x = stage.beacons.find((b) => b.id === setup.beacon)?.x;
    if (x === undefined) throw new Error(`No Beacon "${setup.beacon}" in ${stage.id}`);
    state.stage.beacon = setup.beacon;
    state.stage.lit = stage.beacons.filter((b) => b.x <= x).map((b) => b.id);
  }
  // Only here: what is broken stays broken, so that its Sparks are earned once.
  for (const place of ahead(state, stage.things)) if (!things.get(place.thing).solid) putThing(state, place);
  resetRoad(state);
  setup.players.forEach((who, player) => who && joinPlayer(state, player, who));
  return state;
}

function putThing(state: SimState, { thing, x, z, holds, id }: ThingPlace): void {
  state.things.push({ id: state.nextId++, thing, x, z, health: things.get(thing).health, holds: holds ? { ...holds } : null, ...(id && { place: id }) });
}

const restartX = (state: SimState): number => {
  const stage = stages.get(state.stage.id);
  return stage.beacons.find((b) => b.id === state.stage.beacon)?.x ?? stage.start;
};

/** Those that come after the last Beacon. */
const ahead = <T extends { x: number }>(state: SimState, all: readonly T[]): T[] => all.filter((each) => !state.stage.beacon || each.x > restartX(state));

/** The road as it is when the players set out from the last Beacon: nobody on it but them, and the enemies after it still to come. */
function resetRoad(state: SimState): void {
  const stage = stages.get(state.stage.id);
  const x = restartX(state);
  state.fighters = state.fighters.filter((f) => f.team === 'elves');
  state.stage.scroll = Math.max(0, Math.min(x - ROAD.lead, stage.length - VIEW.width));
  state.stage.locked = false;
  state.stage.encounter = null;
  state.stage.quiet = 0;
  if (state.stage.side) Object.assign(state.stage, { side: null, leaving: 0 });
  state.stage.hazards = (stage.hazards ?? []).map((h) => h.first ?? h.every);
  state.missiles = [];
  state.patches = [];
  // Rocks are set up again, all of them.
  state.things = state.things.filter((t) => !things.get(t.thing).solid);
  for (const place of stage.things) if (things.get(place.thing).solid) putThing(state, place);
  const world = worldOf(state, []);
  for (const { fighter, x, z } of ahead(state, stage.standing)) addFighter(world, fighter, 'crown', { x, z, facing: -1 });
  // Those that lock the screen before the players could be here are behind them.
  state.stage.cleared = state.stage.beacon ? stage.encounters.filter((e) => e.at < state.stage.scroll).map((e) => e.id) : [];
}

const startZ = (player: number) => ROAD.depth / 2 + (player === 0 ? 0.5 : -0.5) * PLAYERS.apart;

/** A player comes in, beside the other if there is one. Call it between steps. Gives back what happened, as `step` does. */
export function joinPlayer(state: SimState, player: number, who: PlayerSetup): SimEvent[] {
  const slot = state.players[player];
  if (!slot || slot.joined) return [];
  const events: SimEvent[] = [];
  const before = bossShare(state);
  const other = state.players.map((_, i) => elfOf(state, i)).find((f) => f && isAlive(f));
  const elf = addFighter(worldOf(state, events), 'elf', 'elves', { x: other?.x ?? restartX(state), z: startZ(player), facing: other?.facing ?? 1 });
  // Players' elves come first, in order.
  state.fighters.pop();
  state.fighters.splice(state.players.slice(0, player).filter((p) => p.joined).length, 0, elf);
  state.players[player] = { ...emptySlot(player), joined: true, fighter: elf.id, name: who.name, cls: who.cls, colour: who.colour ?? player, gifts: structuredClone(who.gifts ?? {}), tempers: { ...who.tempers } };
  equip(state, player, { hands: who.hands ?? { ...FIRST_HANDS }, cls: who.cls });
  elf.health = elf.maxHealth;
  resizeBosses(state, before);
  events.push({ type: 'playerJoined', player });
  return events;
}

/** Puts other weapons in a player's hands, or makes them another class. For a rack, between steps. A new class begins with its meter empty, and with the same share of health. */
export function equip(state: SimState, player: number, { hands, cls }: { hands?: Hands; cls?: string }): void {
  const slot = state.players[player];
  const elf = elfOf(state, player);
  if (!elf) return;
  if (hands) Object.assign(elf, { hands: { ...hands }, weapon: hands.hit, chain: null });
  if (!cls) return;
  if (cls !== slot.cls) {
    Object.assign(slot, { cls, meter: 0 });
    Object.assign(elf, { glow: 0, stands: 0, brands: 0 });
  }
  const share = elf.health / elf.maxHealth;
  elf.maxHealth = Math.round(fighters.get(elf.def).health * bodyOf(state, elf, 'health'));
  elf.health = Math.round(elf.maxHealth * share);
}

/** A player goes, and their elf with them. The last one cannot. */
export function leavePlayer(state: SimState, player: number): SimEvent[] {
  const slot = state.players[player];
  if (!slot?.joined || state.players.filter((p) => p.joined).length < 2) return [];
  const before = bossShare(state);
  state.fighters = state.fighters.filter((f) => f.id !== slot.fighter);
  state.players[player] = emptySlot(player);
  resizeBosses(state, before);
  return [{ type: 'playerLeft', player }];
}

/** After a fall: everybody stands at the last Beacon again, and what comes after it is as it was. Goes on from `outcome: 'fallen'`. */
export function returnToBeacon(state: SimState): SimEvent[] {
  // Sparks lost off the road wait by the way there, not where only the stubborn would see them.
  const side = stages.get(state.stage.id).sides?.find((s) => s.id === state.stage.side?.id);
  if (side && state.flame && state.flame.x >= side.at) Object.assign(state.flame, { x: side.way.x, z: ROAD.depth - 16 });
  resetRoad(state);
  state.hold = 0;
  state.getUps = difficulties.get(state.difficulty).getUps;
  state.outcome = 'playing';
  state.players.forEach((slot, player) => {
    const elf = elfOf(state, player);
    if (!elf) return;
    Object.assign(elf, { ...at({ x: restartX(state), y: 0, z: startZ(player) }), vx: 0, vy: 0, vz: 0, facing: 1, health: elf.maxHealth, stamina: PLAYERS.stamina, rest: 0, poise: fighters.get(elf.def).poise, shaken: 0, chain: null, glow: 0, stands: 0, brands: 0, rolled: 0, holding: 0, weapon: elf.hands!.hit, burn: null, waiting: null });
    idle(elf);
    Object.assign(slot, { fallen: false, raising: 0, flasks: PLAYERS.flasks });
    Object.assign(slot.combo, { count: 0, left: 0, used: [] });
  });
  return [{ type: 'returnedToBeacon', beacon: state.stage.beacon }];
}
