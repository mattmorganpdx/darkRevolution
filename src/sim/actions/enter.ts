import { fighters } from '../../data/fighters';
import { idle } from '../fighter';
import type { ActionRule } from './types';

/** Coming onto the road (`../arrive.ts`). Nothing can hurt it, and it can hurt nobody, until it is there. */
export const enter: ActionRule<'enter'> = {
  kind: 'enter',
  open: () => false,
  free: () => false,
  step(_, f, { from, step, length }) {
    f.vx = from === 'left' || from === 'right' ? f.facing * fighters.get(f.def).speed.along : 0;
    f.vz = 0;
    if (step >= length) {
      f.vx = 0;
      idle(f);
    }
  },
};
