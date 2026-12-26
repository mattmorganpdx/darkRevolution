import { fighters } from '../../data/fighters';
import { ENTRANCE } from '../../data/crowd';
import { ROAD } from '../../data/tuning';
import { idle, isAlive } from '../fighter';
import { shout } from '../roar';
import type { Action, Fighter, World } from '../types';
import type { ActionRule } from './types';

/** On his way out of a gate, and not yet planted before the players. */
export const isComing = ({ action }: Pick<Fighter, 'action'>): boolean => action.kind === 'enter' && action.from === 'gate' && action.step < ENTRANCE.opens + ENTRANCE.walks;

/** Out of a gate behind the road: waits while it opens, walks out, plants itself and shouts. A player who holds Roll has it over with. */
function comeOut(world: World, f: Fighter, action: Extract<Action, { kind: 'enter' }>): void {
  const { opens, walks, depth, shouts, holds, hurry } = ENTRANCE;
  const elves = world.state.fighters.filter((e) => e.team !== f.team && isAlive(e));
  f.memory.held = world.state.players.some((p) => p.joined && !p.fallen && p.last.roll) ? (f.memory.held ?? 0) + 1 : 0;
  if (f.memory.held >= holds) f.memory.hurry = 1;
  const before = action.step - 1;
  if (f.memory.hurry) action.step = Math.min(action.length, action.step + hurry - 1);
  const { step, length } = action;
  const out = Math.min(1, Math.max(0, (step - opens) / walks));
  f.vx = 0;
  f.vz = ROAD.depth - depth * out - f.z;
  const nearest = elves.toSorted((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
  if (nearest) f.facing = nearest.x < f.x ? -1 : 1;
  const at = opens + walks + shouts;
  if (before < at && step >= at && fighters.get(f.def).roar) shout(world, f);
  if (step >= length) {
    f.vz = 0;
    idle(f);
  }
}

/** Coming onto the road (`../arrive.ts`). Nothing can hurt it, and it can hurt nobody, until it is there. */
export const enter: ActionRule<'enter'> = {
  kind: 'enter',
  open: () => false,
  free: () => false,
  step(world, f, action) {
    if (action.from === 'gate') return comeOut(world, f, action);
    const { from, step, length } = action;
    f.vx = from === 'left' || from === 'right' ? f.facing * fighters.get(f.def).speed.along : 0;
    f.vz = 0;
    if (step >= length) {
      f.vx = 0;
      idle(f);
    }
  },
};
