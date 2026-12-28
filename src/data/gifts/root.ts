import type { GiftDef } from '../types';

/**
 * Harrowroot's. A great blow, which is anything done with the Big hand and the held blow of the Hit hand, roots whoever it
 * lands on where they stand: not thrown back, not knocked down, and open to the next hit. Somebody too large for that keeps
 * his arms, and cannot take a step. In the Hit hand, where great blows are few, the rest holds too: the dash blow and the last
 * of the chain for a while, and each link before that for a moment, no longer than the next of a slow one takes to come. Whoever is held takes more harm (`ROOTED` in `src/data/tuning.ts`).
 */
export const root: GiftDef = {
  id: 'root',
  name: 'Root',
  from: 'harrowroot',
  line: 'Hits hold foes. Big ones longer.',
  colour: '#86d45c',
  every: { gives: { roots: 60 } },
  links: { gives: { roots: 22 } },
  heavy: { gives: { roots: 90 } },
  on: {
    // Its fourth cut roots all who stand before him, and not only the first of them.
    sword: { every: { gives: { roots: 45 } }, links: {}, heavy: { gives: { roots: 90, through: true } } },
  },
};
