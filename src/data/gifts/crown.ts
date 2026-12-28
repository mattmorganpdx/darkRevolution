import type { GiftDef } from '../types';

/** The Marrow King's. Whoever the weapon fells stays down, whatever calls them, and every hit pays into the meter of his class, a felling most of all. The two that strike more seldom are paid more for each. */
export const crown: GiftDef = {
  id: 'crown',
  name: 'Crown',
  from: 'marrow-king',
  line: 'The fallen stay down. Feeds Power.',
  colour: '#d8b0ff',
  every: { gives: { forGood: true, feeds: 12, blesses: 5 } },
  on: {
    sword: { every: { gives: { forGood: true, feeds: 12, blesses: 2 } } },
    // So many hits, or so many hit at once, that a little for each is as much.
    fangs: { every: { gives: { forGood: true, feeds: 12, blesses: 1.5 } } },
    reaper: { every: { gives: { forGood: true, feeds: 12, blesses: 3 } } },
    chainstar: { every: { gives: { forGood: true, feeds: 12, blesses: 3 } } },
  },
};
