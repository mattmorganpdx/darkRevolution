import type { GiftDef } from '../types';

/** Varn's. The first blow out of a roll is a lunge: it carries the elf in and rides down whoever is small enough. */
export const charge: GiftDef = {
  id: 'charge',
  name: 'Charge',
  from: 'varn',
  line: 'Roll, then hit: a mighty lunge.',
  colour: '#8fd0ff',
  afterRoll: { carries: 44, times: { harm: 2.2, poiseHarm: 3, knockback: 2, hold: 2 }, gives: { knocksDown: true, through: true } },
  on: {
    // Its first cut is the lightest blow there is, and the shortest.
    sword: { afterRoll: { carries: 56, times: { harm: 3, poiseHarm: 4, knockback: 3, hold: 2.5 }, gives: { knocksDown: true, through: true } } },
    // It is heavy enough as it is, and slow: it is the way in that it wants.
    twinhead: { afterRoll: { carries: 52, times: { harm: 2, poiseHarm: 2.4, knockback: 1.6, hold: 1.4 }, gives: { knocksDown: true, through: true } } },
  },
};
