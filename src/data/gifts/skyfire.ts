import type { GiftDef } from '../types';

/**
 * Skarn's. The weapon burns blue: whoever it hits goes on burning, and its great blows send fire along the road, as they
 * land, at whoever is too far off to be hit. So it is the fourth cut, anything done with Big, or the long thrust.
 */
export const skyfire: GiftDef = {
  id: 'skyfire',
  name: 'Skyfire',
  from: 'skarn',
  line: 'Hits burn. Big hits throw fire.',
  colour: '#4fa0ff',
  aflame: 'blue',
  every: { gives: { burns: { harm: 2, every: 20, steps: 120 } } },
  heavy: { makes: [{ at: 0, patch: 'blaze', x: 40 }] },
  // Every blow of Big is a great one, and reaches everybody near: it would leave the others nothing to do.
  on: Object.fromEntries(['twinhead', 'reaper', 'chainstar'].map((id) => [id, { every: { gives: { burns: { harm: 1, every: 20, steps: 120 } } }, heavy: { makes: [{ at: 0, patch: 'blaze-low', x: 40 }] } }])),
};
