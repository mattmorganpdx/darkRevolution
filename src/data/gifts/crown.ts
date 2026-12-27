import type { GiftDef } from '../types';

/** The Marrow King's. Whoever the weapon fells stays down, whatever calls them, and every hit pays the elf in Faith, a felling most of all: more Dawnbursts. The two that strike more seldom are paid more for each. */
export const crown: GiftDef = {
  id: 'crown',
  name: 'Crown',
  from: 'marrow-king',
  line: 'The fallen stay down. Gives Faith.',
  colour: '#d8b0ff',
  every: { gives: { forGood: true, feeds: 12, blesses: 5 } },
  on: { sword: { every: { gives: { forGood: true, feeds: 12, blesses: 2 } } } },
};
