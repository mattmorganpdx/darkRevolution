import type { GiftDef } from '../types';

/**
 * Harrowroot's. A great blow, which is anything done with the Big hand and the held blow of the Hit hand, roots whoever it
 * lands on where they stand: not thrown back, not knocked down, and open to the next hit. Somebody too large for that keeps
 * his arms, and cannot take a step. In the Hit hand, where great blows are few, whatever is no link of a chain that another
 * follows holds too, for half as long: the dash blow, and the last of the chain. Whoever is held takes more harm (`ROOTED` in `src/data/tuning.ts`).
 */
export const root: GiftDef = {
  id: 'root',
  name: 'Root',
  from: 'harrowroot',
  line: 'Big blows root foes in place.',
  colour: '#86d45c',
  every: { gives: { roots: 45 } },
  links: {},
  heavy: { gives: { roots: 90 } },
  on: {
    // Its fourth cut roots all who stand before him, and not only the first of them.
    sword: { every: { gives: { roots: 45 } }, links: {}, heavy: { gives: { roots: 90, through: true } } },
  },
};
