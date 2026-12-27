import { fighters } from '../../data/fighters';
import { idle } from '../fighter';
import { zAt } from '../ways';
import { lasting } from './lasting';
import type { ActionRule } from './types';

/** A horse goes along its line, and stands when it is at the end of it. */
export const trot: ActionRule<'trot'> = {
  kind: 'trot',
  open: () => true,
  free: () => false,
  step(_, f, { line, pace }) {
    const left = line.at(-1)!.x - f.x;
    f.vx = Math.sign(left) * Math.min(Math.abs(left), fighters.get(f.def).speed.along * pace);
    f.vz = zAt(line, f.x + f.vx) - f.z;
    if (left) f.facing = left < 0 ? -1 : 1;
    if (Math.abs(left) > 0.5) return;
    f.vx = f.vz = 0;
    idle(f);
  },
};

export const shakes = lasting('shakes');
