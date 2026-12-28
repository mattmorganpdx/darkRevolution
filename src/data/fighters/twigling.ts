import type { FighterDef } from '../types';

/** For `src/sim/ai/twigling.ts`. Distances are along the road, from the middle of one to the middle of the other. */
export const TWIGLING = {
  /** From where it leaps: farther than a sword reaches. */
  leap: { from: 40, to: 88 },
  /** How well it lines up across the road first. */
  aim: 6,
  /** Where it goes to leap from. */
  stands: 72,
};

/** GDD §11.4. A bundle of twigs no higher than the elf's belt, on four thin legs. It jumps on, and holds. */
export const twigling: FighterDef = {
  id: 'twigling',
  name: 'Twigling',
  health: 27,
  speed: { along: 1.25, across: 0.95 },
  poise: 1,
  staggers: 40,
  size: { width: 16, height: 24, depth: 8 },
  takes: { cut: 1.5, fire: 1.5, crush: 0.6 },
  attacks: [
    // Sinks down and shivers, all its twigs drawn in, and springs. If it misses it lies there a moment.
    {
      id: 'twigling.leap',
      steps: 112,
      windup: 34,
      spans: [{ from: 34, to: 48, box: { x0: -4, x1: 16, y0: 8, y1: 38, z: 7 } }],
      harm: 6,
      mild: 0.5,
      kind: 'pierce',
      poiseHarm: 4,
      knockback: 0,
      knocksDown: false,
      through: false,
      stamina: 0,
      moves: [{ from: 31, to: 48, speed: 5 }],
      clings: { steps: 150, slows: 0.5, harm: 3, every: 36, most: 2, mildMost: 1 },
      cancelFrom: 112,
      pose: 'twigling.leap',
      hold: 2,
    },
  ],
  weapons: [],
  mind: 'twigling',
  waits: { ring: 92, rest: 56 },
  rig: 'twigling',
  matter: 'wood',
  sparks: 4,
};
