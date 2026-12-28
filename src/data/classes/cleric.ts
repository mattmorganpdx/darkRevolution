import type { ClassDef } from '../types';

/** The Cleric's power. What it does is in `src/sim/powers/dawnburst.ts`. */
export const DAWNBURST = {
  steps: 40,
  /** The step at which the ring goes out. */
  at: 16,
  /** From the elf's feet, along the road and across it alike. */
  radius: 90,
  /** Share of full health. */
  heals: 1 / 3,
  /** The share of a boss's poise it takes. Anybody else staggers outright. */
  shakes: 0.5,
  /** How long the elf's weapons glow after it, and what their harm to the dead is multiplied by. */
  glow: { steps: 480, harm: 1.5 },
};

/** His lesser spell: `src/sim/powers/mend.ts`. */
export const MEND = {
  steps: 26,
  at: 12,
  /** Share of full health. Half a meter, and it does nothing else: whoever waits gets a Dawnburst. */
  heals: 0.12,
};

/** The Cleric's knack: what a Dewflask does for the other player. */
export const SHARED_FLASK = {
  near: 80,
  heals: 0.15,
};

export const cleric: ClassDef = {
  id: 'cleric',
  name: 'Cleric',
  about: 'Keeps the light, and calls it down.',
  meter: { name: 'Faith', full: 100, rule: 'faith' },
  fills: 'Fills as you hit.',
  spells: {
    lesser: { id: 'mend', name: 'Mend', about: 'Heals you a little.', heals: true },
    great: { id: 'dawnburst', name: 'Dawnburst', about: 'A ring of light. It heals the living and turns old bones to dust.' },
  },
  knack: { id: 'shared-flask', about: 'Your Dewflask heals a friend beside you too.' },
  cost: null,
};
