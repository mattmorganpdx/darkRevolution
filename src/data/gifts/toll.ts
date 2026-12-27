import type { GiftDef } from '../types';

/** Grusk's. The weapon hits like a debt collector: whoever it hits is soon on their knees, no guard holds, and a colossus's foot gives way sooner. */
export const toll: GiftDef = {
  id: 'toll',
  name: 'Toll',
  from: 'grusk',
  line: 'Breaks guards. Staggers foes much sooner.',
  colour: '#ffc84a',
  every: { times: { poiseHarm: 2 }, gives: { breaksGuard: true, wrecks: 1.5 } },
  on: {
    // It strikes more seldom than the others.
    spear: { every: { times: { poiseHarm: 3 }, gives: { breaksGuard: true, wrecks: 1.5 } } },
  },
};
