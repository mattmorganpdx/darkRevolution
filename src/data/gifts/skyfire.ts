import type { GiftChange, GiftDef } from '../types';

const every: GiftChange = { gives: { burns: { harm: 2, every: 20, steps: 120 } } };
/** The heavy lays a flame that goes along the ground, as its blow lands. */
const throws = (at: number, x: number): GiftChange => ({ makes: [{ at, patch: 'blaze', x }] });

/** Skarn's. The weapon burns blue: whoever it hits goes on burning, and its heavy sends fire along the road at whoever is too far off to be hit. */
export const skyfire: GiftDef = {
  id: 'skyfire',
  name: 'Skyfire',
  from: 'skarn',
  line: 'Hits burn. Big hits throw fire.',
  colour: '#4fa0ff',
  aflame: 'blue',
  every,
  heavy: throws(24, 40),
  on: {
    sword: { every, heavy: throws(20, 34) },
    twinhead: { every, heavy: throws(37, 46) },
  },
};
