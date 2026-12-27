import { LENGTHS } from '../../data/tuning';
import { begin } from '../fighter';
import { lasting, slide } from './lasting';
import type { ActionRule } from './types';

/** Knocked down: cannot be hit again until up, or for an enemy until he begins to get up. */
export const down: ActionRule<'down'> = {
  kind: 'down',
  open: () => false,
  free: () => false,
  step(_, f, action) {
    slide(f);
    if (action.step >= action.length) begin(f, { kind: 'rise', step: 0, length: LENGTHS.rise });
  },
};

/** Getting up. Nobody hurts an elf meanwhile, nor somebody who stands up out of his bones, but an enemy who was only knocked down is open again. */
export const rise: ActionRule<'rise'> = { ...lasting('rise'), open: (f, { length }) => f.team === 'crown' && length === LENGTHS.rise };
