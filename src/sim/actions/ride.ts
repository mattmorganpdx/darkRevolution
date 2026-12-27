import type { ActionRule } from './types';
import { slide } from './lasting';

/** Goes where the horse goes: `../systems/riding.ts` sets him in the saddle once everybody has moved. The horse takes the blows, and they do nothing to it. */
export const ride: ActionRule<'ride'> = {
  kind: 'ride',
  open: () => false,
  free: () => false,
  step(_, f) {
    f.vx = f.vz = 0;
  },
};

/** Stands and waits for the horse, and can be hit all the while. */
export const calls: ActionRule<'calls'> = { kind: 'calls', open: () => true, free: () => false, step: (_, f) => slide(f) };
