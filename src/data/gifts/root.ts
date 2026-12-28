import type { GiftDef } from '../types';

/**
 * Harrowroot's. A great blow, which is anything done with the Big hand and the held blow of the Hit hand, roots whoever it
 * lands on where they stand: not thrown back, not knocked down, and open to the next hit. Somebody too large for that keeps
 * his arms, and cannot take a step. Whoever is held takes more harm (`ROOTED` in `src/data/tuning.ts`).
 */
export const root: GiftDef = {
  id: 'root',
  name: 'Root',
  from: 'harrowroot',
  line: 'Big blows root foes in place.',
  colour: '#86d45c',
  heavy: { gives: { roots: 90 } },
  on: {
    // Its fourth cut roots all who stand before him, and not only the first of them.
    sword: { heavy: { gives: { roots: 90, through: true } } },
  },
};
