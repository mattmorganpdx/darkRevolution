import { AFTER_ROLL, ROLL } from '../../data/tuning';
import { idle } from '../fighter';
import type { ActionRule } from './types';

/** A dodge: quick at first and slower towards its end. Bodies never block each other, so it goes through anybody. */
export const roll: ActionRule<'roll'> = {
  kind: 'roll',
  open: (_, action) => action.step >= ROLL.safe,
  free: () => false,
  step(_, f, { step, length, dirX, dirZ }) {
    // The parts add up to 1 over the whole roll.
    const part = (2 * (length - step)) / (length * (length + 1));
    const slant = dirX && dirZ ? Math.SQRT1_2 : 1;
    f.vx = dirX * ROLL.along * slant * part;
    f.vz = dirZ * ROLL.across * slant * part;
    f.rolled = AFTER_ROLL;
    if (step >= length - 1) idle(f);
  },
};
