import type { BeaconPlace } from '../data/types';
import { stages } from '../data/stages';
import { BEACONS, PLAYERS, RACK } from '../data/tuning';
import { difficulties } from '../data/difficulties';
import { elfOf, isAlive } from './fighter';
import { raise } from './raise';
import { holdsRoad } from './systems/encounters';
import type { Intent, SimState, World } from './types';

/** The cold Beacon a player stands close enough to to light, if any. For the rule, the prompt and the bots. */
export function coldBeaconBy(state: SimState, player: number): BeaconPlace | undefined {
  const elf = elfOf(state, player);
  if (!elf || !isAlive(elf) || state.stage.locked) return undefined;
  const { x, z } = BEACONS.near;
  return stages.get(state.stage.id).beacons.find((b) => !state.stage.lit.includes(b.id) && Math.abs(b.x - elf.x) <= x && Math.abs(b.z - elf.z) <= z);
}

export interface RackPlace {
  x: number;
  z: number;
  /** Where the stage begins: there the class can be changed too. */
  first: boolean;
}
/** Every rack of the stage: by its beginning, and by each Beacon that burns. */
export const racksOf = ({ stage: { id, lit } }: SimState): RackPlace[] => {
  const { start, beacons } = stages.get(id);
  return [{ x: start, first: true }, ...beacons.filter((b) => lit.includes(b.id)).map(({ x }) => ({ x, first: false }))].map(({ x, first }) => ({ x: x + (first ? RACK.first : RACK.right), z: RACK.z, first }));
};
/** The rack a player stands by, if they may open it: nobody to fight, and nobody to be raised. Nor while anybody's combo still runs: whoever presses Power as the last enemy falls meant a spell. Opening it is for the game, not the sim: it changes what the players are before the next step (`equip`). */
export function rackBy(state: SimState, player: number): RackPlace | undefined {
  const elf = elfOf(state, player);
  if (!elf || !isAlive(elf) || state.stage.locked || state.players.some((p) => p.fallen || p.combo.count > 0) || state.fighters.some(holdsRoad)) return undefined;
  const { x, z } = RACK.near;
  return racksOf(state).find((r) => Math.abs(r.x - elf.x) <= x && Math.abs(r.z - elf.z) <= z);
}

/** The next Beacon still to be lit. Like an encounter, it holds the screen: nobody goes past it in the cold. */
export const coldBeaconAhead = (state: SimState): BeaconPlace | undefined => stages.get(state.stage.id).beacons.find((b) => !state.stage.lit.includes(b.id));

/** Light beside a cold Beacon lights it, and the press is used up. */
export function tendBeacon(world: World, player: number, intent: Intent): void {
  if (!intent.pressed.light) return;
  const beacon = coldBeaconBy(world.state, player);
  if (!beacon) return;
  intent.pressed = { ...intent.pressed, light: false };
  lightBeacon(world, player, beacon);
}

/** A checkpoint: everybody is whole again, a fallen partner too. */
export function lightBeacon(world: World, player: number, beacon: BeaconPlace): void {
  const { state, emit } = world;
  state.stage.lit.push(beacon.id);
  state.stage.beacon = beacon.id;
  state.getUps = difficulties.get(state.difficulty).getUps;
  emit({ type: 'beaconLit', beacon: beacon.id, player, at: { x: beacon.x, y: 0, z: beacon.z } });
  state.players.forEach((slot, each) => {
    const elf = elfOf(state, each);
    if (!elf) return;
    if (!isAlive(elf)) raise(world, each, player);
    elf.health = elf.maxHealth;
    slot.flasks = PLAYERS.flasks;
  });
}
