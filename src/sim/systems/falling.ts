import { FALLS, LENGTHS, PLAYERS } from '../../data/tuning';
import { fighters } from '../../data/fighters';
import { at, begin, elfOf, isAlive } from '../fighter';
import type { Fighter, World } from '../types';
import type { System } from '.';
import { dropSparks } from './sparks';

/** Players who fall, get up, are raised, or go back to the Beacon (GDD §3.5). Enemies who have fallen leave the road. */
export const falling: System = (world) => {
  const { state, emit } = world;
  state.fighters = state.fighters.filter((f) => f.team === 'elves' || f.action.kind !== 'dead' || f.action.step < f.action.length);

  state.players.forEach((slot, player) => {
    const elf = elfOf(state, player);
    if (elf?.action.kind !== 'dead' || slot.fallen) return;
    slot.fallen = true;
    slot.raising = 0;
    slot.tally.falls++;
    emit({ type: 'playerFell', player, at: at(elf) });
  });
  state.players.forEach((slot, player) => {
    if (!slot.fallen) return;
    const by = helperOf(world, player);
    slot.raising = Math.max(0, slot.raising + (by >= 0 ? 1 : -0.5) / FALLS.raise);
    if (slot.raising >= 1) raiseFallen(world, player, by);
  });

  const elves = state.players.flatMap((_, player) => elfOf(state, player) ?? []);
  if (!elves.length || !elves.every((f) => f.action.kind === 'dead' && f.action.step >= f.action.length)) return;
  if (state.getUps > 0) {
    state.getUps--;
    state.players.forEach((_, player) => {
      const elf = elfOf(state, player);
      if (!elf) return;
      standUp(world, player, elf);
      emit({ type: 'gotUp', player, left: state.getUps, at: at(elf) });
    });
    return;
  }
  // Where the last of them fell.
  if (world.difficulty.dropsSparks) dropSparks(world, elves.reduce((a, b) => (b.action.step < a.action.step ? b : a)));
  state.outcome = 'fallen';
  emit({ type: 'allFell' });
};

/** The player who stands beside a fallen one and holds Power, or -1. */
function helperOf({ state }: World, player: number): number {
  const fallen = elfOf(state, player)!;
  return state.players.findIndex((slot, other) => {
    const elf = elfOf(state, other);
    return other !== player && !!elf && isAlive(elf) && slot.last.power && Math.abs(elf.x - fallen.x) <= FALLS.near.x && Math.abs(elf.z - fallen.z) <= FALLS.near.z;
  });
}

/** Raises a fallen player at half health: by a partner holding Power, a Dawnburst, or a Beacon. `by` is a player. False if they have not fallen. */
export function raiseFallen(world: World, player: number, by: number): boolean {
  const elf = elfOf(world.state, player);
  if (elf?.action.kind !== 'dead') return false;
  standUp(world, player, elf);
  world.emit({ type: 'raised', player, by, at: at(elf) });
  return true;
}

function standUp({ state }: World, player: number, elf: Fighter): void {
  Object.assign(state.players[player], { fallen: false, raising: 0 });
  Object.assign(elf, { health: Math.round(elf.maxHealth * FALLS.health), stamina: PLAYERS.stamina, poise: fighters.get(elf.def).poise, vx: 0, vz: 0, waiting: null });
  begin(elf, { kind: 'rise', step: 0, length: LENGTHS.getUp });
}
