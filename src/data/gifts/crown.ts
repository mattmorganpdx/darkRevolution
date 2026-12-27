import type { GiftDef } from '../types';

/** The Marrow King's. Whoever the weapon fells stays down, whatever calls them, and pays the elf in Faith: it is the weapon to finish with. */
export const crown: GiftDef = {
  id: 'crown',
  name: 'Crown',
  from: 'marrow-king',
  line: 'The fallen stay down. Gives Faith.',
  colour: '#d8b0ff',
  every: { gives: { forGood: true, feeds: 12 } },
};
