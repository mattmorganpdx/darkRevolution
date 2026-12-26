import { fighters } from '../../data/fighters';
import { PICKUPS } from '../../data/tuning';
import { at, elfOf, isAlive, playerOf } from '../fighter';
import type { Fighter, World } from '../types';
import type { System } from '.';
import { pays, rankOf } from './combo';

/** Enemies leave Sparks as they fall, and dropped ones are taken back by walking over them. Before the piles' rule, which may take a fallen one off the road. */
export const sparks: System = (world, events) => {
  const { state, emit } = world;
  for (const event of [...events]) {
    if (event.type !== 'died') continue;
    const f = state.fighters.find((each) => each.id === event.who);
    // One that rose again has left its Sparks already.
    if (!f || f.team !== 'crown' || f.hasRisen || !pays(state, f)) continue;
    const player = playerOf(state, event.by);
    const amount = Math.round(fighters.get(f.def).sparks * rankOf(state.players[player]?.combo.count ?? 0).felled);
    if (f.spawn) state.stage.paid.push(f.spawn);
    if (!amount) continue;
    state.sparks += amount;
    emit({ type: 'sparksGained', player, amount, at: at(f) });
  }
  reclaim(world);
};

function reclaim({ state, emit }: World): void {
  const { flame } = state;
  if (!flame) return;
  const { x, z } = PICKUPS.near;
  const there = state.players.some((_, player) => {
    const elf = elfOf(state, player);
    return !!elf && isAlive(elf) && Math.abs(elf.x - flame.x) <= x && Math.abs(elf.z - flame.z) <= z;
  });
  if (!there) return;
  state.sparks += flame.amount;
  state.flame = null;
  emit({ type: 'sparksReclaimed', amount: flame.amount, at: { x: flame.x, y: 0, z: flame.z } });
}

/** Leaves the Sparks on the road as a flame. Any still lying there from the time before are gone. */
export function dropSparks({ state, emit }: World, { x, z }: Fighter): void {
  if (state.flame) emit({ type: 'sparksLost', amount: state.flame.amount });
  state.flame = state.sparks > 0 ? { x, z, amount: state.sparks } : null;
  if (state.flame) emit({ type: 'sparksDropped', amount: state.sparks, at: { x, y: 0, z } });
  state.sparks = 0;
}
