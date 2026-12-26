import { BLADE } from '../../data/fighters/blade';
import { holdPlace, quarryOf, walkTo, type Quarry } from './kit';
import type { MindEntry, MindView, Thought } from './types';

/** Walks its target down, cuts or thrusts when its turn comes, and between turns may hold its sword across itself. */
export const blade: MindEntry = {
  id: 'blade',
  think(view) {
    const { me, rng } = view;
    const quarry = quarryOf(view);
    if (!quarry) return { target: null };
    const { target, far, off, side } = quarry;
    if (!me.turn.mine) return { target: target.id, ...(guard(view, quarry) ?? holdPlace(view, quarry)) };

    const attack = far <= BLADE.overhead ? (rng.chance(0.65) ? 'blade.overhead' : 'blade.thrust') : far <= BLADE.thrust && rng.chance(BLADE.thrusts) ? 'blade.thrust' : null;
    if (attack && off <= BLADE.aim) return { target: target.id, attack, face: side };
    return { target: target.id, ...walkTo(me, { x: target.x - side * (BLADE.overhead - 8), z: target.z }, side) };
  },
};

/** What it does about its guard, or null if it is down. `memory.until` is the step it lowers it, `memory.calm` the step it may raise the next. */
function guard({ state, me, rng }: MindView, { target, far, side }: Quarry): Thought | null {
  const { near, chance, answer, least, more, calm, slow } = BLADE.guard;
  const { step } = state;
  if (me.action.kind === 'guard') {
    // It does not turn while it guards. It takes it a while to see that its target has gone round it.
    const until = side === me.facing ? me.memory.until : Math.min(me.memory.until, step + slow);
    return { guard: step < until, remember: { until } };
  }
  if (!['idle', 'move'].includes(me.action.kind) || far > near || step < (me.memory.calm ?? 0)) return null;
  if (!rng.chance(target.action.kind === 'attack' ? answer : chance)) return null;
  const until = step + least + rng.int(more);
  return { guard: true, face: side, remember: { until, calm: until + calm } };
}
