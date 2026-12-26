import type { GiftDef } from '../types';

/** Grusk's. The weapon hits like a debt collector: whoever it hits is soon on their knees, and no guard holds. */
export const toll: GiftDef = {
  id: 'toll',
  name: 'Toll',
  from: 'grusk',
  line: 'Breaks guards. Staggers foes much sooner.',
  colour: '#ffc84a',
  every: { times: { poiseHarm: 2 }, gives: { breaksGuard: true } },
  on: {
    // It does much of this already.
    twinhead: { every: { times: { poiseHarm: 1.5 }, gives: { breaksGuard: true } } },
  },
};
