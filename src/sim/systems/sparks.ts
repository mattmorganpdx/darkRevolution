import { fighters } from '../../data/fighters';
import { PICKUPS, SPARKS } from '../../data/tuning';
import { at, elfOf, isAlive, playerOf } from '../fighter';
import type { Fighter, SimEvent, SimEventOf, SimState, World } from '../types';
import type { System } from '.';

/** What a combo multiplies Sparks by. */
export const comboTimes = (count: number): number => 1 + Math.min(count, SPARKS.mostHits) * SPARKS.perHit;

/** How long the combo of a player is now. */
const comboOf = (state: SimState, player: number): number => (player < 0 ? 0 : state.combo.count);

/** Enemies leave Sparks as they fall, and dropped ones are taken back by walking over them. */
export const sparks: System = (world, events) => {
  const { state, emit } = world;
  const paid = new Set<number>();
  for (const event of [...events]) {
    if (event.type !== 'died' && event.type !== 'becamePile') continue;
    const f = state.fighters.find((each) => each.id === event.who);
    // One that rose again has left its Sparks already.
    if (!f || f.team !== 'crown' || f.hasRisen || paid.has(f.id)) continue;
    paid.add(f.id);
    const player = playerOf(state, event.type === 'died' ? event.by : felledBy(events, f.id));
    const amount = Math.round(fighters.get(f.def).sparks * comboTimes(comboOf(state, player)));
    if (!amount) continue;
    state.sparks += amount;
    emit({ type: 'sparksGained', player, amount, at: at(f) });
  }
  reclaim(world);
};

/** Who dealt the last blow of this step to a fighter. */
function felledBy(events: readonly SimEvent[], id: number): number | null {
  const blow = events.findLast((e): e is SimEventOf<'hit'> => e.type === 'hit' && e.whom === id);
  return blow?.who ?? null;
}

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
