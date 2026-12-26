import { LENGTHS } from '../../data/tuning';
import { begin } from '../fighter';
import { slide } from './lasting';
import type { ActionRule } from './types';

/** Knocked down: cannot be hit again until up. */
export const down: ActionRule<'down'> = {
  kind: 'down',
  open: () => false,
  free: () => false,
  step(_, f, action) {
    slide(f);
    if (action.step >= action.length) begin(f, { kind: 'rise', step: 0, length: LENGTHS.rise });
  },
};
