import type { ClassDef } from '../types';

/** What fills Heat, and what empties it. */
export const HEAT = {
  /** A hit, as a share of what the combo makes of it. */
  hit: 1.45,
  /** Lost each step once his combo is over. A full one stays. */
  cools: 0.05,
};

/** His lesser spell: `src/sim/powers/brand.ts`. */
export const BRAND = {
  steps: 22,
  at: 10,
  /** So many of his next hits burn: harm of fire on top of each, and then what goes on. */
  hits: 8,
  harm: 6,
  burns: { harm: 3, every: 20, steps: 120 },
};

/** His great spell: `src/sim/powers/pyre.ts`. What the fire does is the patch of that name. */
export const PYRE = {
  steps: 38,
  at: 18,
  /** Its near end, so far in front of him. */
  ahead: 22,
};

/** His knack: what a finisher leaves, and how far in front of him. */
export const CINDERS = { patch: 'cinders', ahead: 38 };

export const cinderhand: ClassDef = {
  id: 'cinderhand',
  name: 'Cinderhand',
  about: 'Holds fire in a bare hand.',
  meter: { name: 'Heat', full: 100, rule: 'heat', colours: ['#ffe9a0', '#ffa04a', '#d8542c', '#8c2f22'] },
  fills: 'Fills as you hit. It cools when you stop.',
  spells: {
    lesser: { id: 'brand', name: 'Brand', about: 'Your next few hits burn.' },
    great: { id: 'pyre', name: 'Pyre', about: 'A wall of fire along the road. It stays and burns.' },
  },
  knack: { id: 'cinders', about: 'Big after Hit leaves a little fire.' },
  cost: 'Your own fire burns you too. Flasks heal less.',
  body: { flask: 0.85 },
};
