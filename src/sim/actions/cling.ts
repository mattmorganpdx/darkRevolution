import type { ActionRule } from './types';

/** Holds on to somebody. It is where they are, and `../systems/clinging.ts` sees to that and says when it lets go. */
export const cling: ActionRule<'cling'> = {
  kind: 'cling',
  open: () => true,
  free: () => false,
  step(_, f) {
    f.vx = f.vy = f.vz = 0;
  },
};
