import { fighters } from '../../data/fighters';
import { ROAD } from '../../data/tuning';
import type { Fighter } from '../types';
import { slide } from './lasting';
import type { ActionRule } from './types';

/** Of the time it takes, how long one that was bound lies there before its chains pull, and how long it hangs still at the end. */
const LIES = 0.3;
const HANGS = 0.12;

/** Along the road and back to the wall, all the way by the time it is over. */
function haul(f: Fighter, step: number, length: number): void {
  if (step < length * LIES) return slide(f);
  const left = Math.max(1, Math.round(length * (1 - HANGS)) - step + 1);
  f.vx = (f.memory.home - f.x) / left;
  f.vz = (ROAD.depth - f.z) / left;
}

/** Stays where it is, or is pulled back into the wall by its chains. `../systems/falling.ts` takes enemies off the road, and decides what becomes of players. */
export const dead: ActionRule<'dead'> = {
  kind: 'dead',
  open: () => false,
  free: () => false,
  step: (_, f, { step, length }) => (fighters.get(f.def).bound && f.memory.home !== undefined ? haul(f, step, length) : slide(f)),
};
