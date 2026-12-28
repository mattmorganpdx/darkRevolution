import type { ClassDef } from '../types';

/** What fills Resolve, besides each hit landed at what the combo makes of it. */
export const RESOLVE = {
  /** For each point of harm he takes. */
  harm: 0.4,
};

/** His lesser spell: `src/sim/powers/stand.ts`. */
export const STAND = {
  steps: 22,
  at: 10,
  /** For so many steps nothing staggers him, enemies turn on him, and he takes this share of the harm. */
  lasts: 200,
  takes: 0.7,
};

/** His great spell: `src/sim/powers/bulwark.ts`. What the ring does is the patch of that name. */
export const BULWARK = {
  steps: 36,
  at: 16,
  radius: 78,
};

export const warden: ClassDef = {
  id: 'warden',
  name: 'Warden',
  about: 'Stands where others fall back.',
  meter: { name: 'Resolve', full: 100, rule: 'resolve', colours: ['#e4f0f8', '#a9c4dc', '#6f8fb4', '#46608a'] },
  fills: 'Fills as you hit, and more as you are hit.',
  spells: {
    lesser: { id: 'stand', name: 'Stand', about: 'For a while no blow stops yours.' },
    great: { id: 'bulwark', name: 'Bulwark', about: 'A ring of stone shields. It guards you and throws enemies out.' },
  },
  knack: { id: 'stout', about: 'More health.' },
  cost: 'Short rolls. Slow to catch your breath.',
  body: { health: 1.08, roll: 0.82, refill: 0.75 },
};
