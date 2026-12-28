import type { ClassDef } from '../types';

/** What fills Focus. */
export const FOCUS = {
  /** A hit that lands at least this far from him is one from far off. */
  far: 30,
  /** What a hit from far off, a dash blow or a held one is worth, as a share of what the combo makes of it; and any other. */
  keen: 1.2,
  near: 0.7,
  /** Comes by itself each step of a fight. */
  steady: 0.05,
  /** Lost with each hit he takes. */
  loses: 6,
};

/** His lesser spell: `src/sim/powers/shot.ts`. What the arrow does is the missile of that name. */
export const SHOT = {
  steps: 26,
  at: 14,
  /** Where it leaves the bow. */
  x: 16,
  y: 18,
  /** Somebody nearer than this is shot at as if they stood here, or it would fly across the road. */
  least: 90,
};

/** His great spell: `src/sim/powers/volley.ts`. */
export const VOLLEY = {
  steps: 40,
  at: 18,
  /** The middle of it, so far in front of him if nobody is there. */
  ahead: 100,
};

export const ranger: ClassDef = {
  id: 'ranger',
  name: 'Ranger',
  about: 'Quick on his feet, and never where the blow lands.',
  meter: { name: 'Focus', full: 100, rule: 'focus', colours: ['#dcfff0', '#7fe0c0', '#3fa68c', '#28705f'] },
  fills: 'Fills in a fight, faster with hits from far off.',
  spells: {
    lesser: { id: 'shot', name: 'Shot', about: 'One arrow, through all in its way.' },
    great: { id: 'volley', name: 'Volley', about: 'Arrows rain on a long stretch of road.' },
  },
  knack: { id: 'fleet', about: 'Walks faster and rolls further.' },
  cost: 'Less health. Being hit costs Focus.',
  body: { health: 0.95, speed: 1.07, roll: 1.15 },
};
