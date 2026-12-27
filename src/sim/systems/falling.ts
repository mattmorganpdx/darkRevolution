import { fighters } from '../../data/fighters';
import { FALLS } from '../../data/tuning';
import { at, elfOf, isAlive } from '../fighter';
import type { World } from '../types';
import { raise, standUp } from '../raise';
import type { System } from '.';
import { dropSparks } from './sparks';

/** Players who fall, get up, are raised, or go back to the Beacon (GDD §3.5). Enemies who have fallen leave the road. */
export const falling: System = (world) => {
  const { state, emit } = world;
  state.fighters = state.fighters.filter((f) => f.team === 'elves' || f.action.kind !== 'dead' || f.action.step < f.action.length || fighters.get(f.def).falls?.stays);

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
    if (slot.raising >= 1) raise(world, player, by);
  });

  const elves = state.players.flatMap((_, player) => elfOf(state, player) ?? []);
  if (!elves.length || !elves.every((f) => f.action.kind === 'dead' && f.action.step >= f.action.length)) return;
  if (state.getUps > 0) {
    state.getUps--;
    state.players.forEach((_, player) => {
      if (standUp(world, player)) emit({ type: 'gotUp', player, left: state.getUps, at: at(elfOf(state, player)!) });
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
