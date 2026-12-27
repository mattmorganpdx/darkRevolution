import type { FighterDef } from '../types';

/** For `src/sim/ai/emberling.ts`. Distances are along the road, from the middle of one to the middle of the other. */
export const EMBERLING = {
  /** The farthest it bites from: its step in carries it the rest of the way. */
  bite: 38,
  /** How well it lines up across the road for that. */
  aim: 5,
  /** It spits from here, and backs away to `back` first if it is nearer than `from`. No farther than a gob flies. */
  spit: { from: 84, back: 104, to: 180 },
  /** How often it means to spit, when it could do either. */
  spits: 0.45,
  /** The same where the difficulty is `mild`. */
  mildSpits: 0.2,
  /** Steps of a turn it gives to backing away. After that it comes in and bites: whoever keeps at its heels would never be spat at nor bitten, and the fight never end. */
  tries: 70,
  /** With less road than this behind it, it bites instead of backing away. */
  room: 24,
};

/** GDD §7.4. A fire-lizard as high as the elf's chest. The quills on its back light up, tail to neck, before it does anything. */
export const emberling: FighterDef = {
  id: 'emberling',
  name: 'Emberling',
  health: 46,
  speed: { along: 1.2, across: 0.9 },
  poise: 10,
  staggers: 34,
  size: { width: 24, height: 32, depth: 8 },
  takes: { pierce: 1.5, crush: 0.6 },
  attacks: [
    // Drops low, snaps once with a step in, and hops back.
    {
      id: 'emberling.bite',
      steps: 78,
      windup: 32,
      spans: [{ from: 32, to: 36, box: { x0: 0, x1: 32, y0: 6, y1: 34, z: 7 } }],
      harm: 14,
      kind: 'pierce',
      poiseHarm: 10,
      knockback: 14,
      knocksDown: false,
      through: true,
      stamina: 0,
      moves: [{ from: 24, to: 33, speed: 1.6 }, { from: 56, to: 66, speed: -3.4 }],
      cancelFrom: 78,
      pose: 'emberling.bite',
      hold: 3,
    },
    // Rears up, and throws a gob of red fire at where its target stands now. It burns there for a while.
    {
      id: 'emberling.spit',
      steps: 92,
      windup: 48,
      spans: [],
      makes: [{ at: 48, missile: 'gob', x: 18, y: 30, aims: 'target' }],
      harm: 10,
      kind: 'fire',
      poiseHarm: 6,
      knockback: 10,
      knocksDown: false,
      through: true,
      stamina: 0,
      moves: [],
      cancelFrom: 92,
      pose: 'emberling.spit',
      hold: 3,
    },
  ],
  weapons: [],
  mind: 'emberling',
  waits: { ring: 104, rest: 80 },
  rig: 'emberling',
  sparks: 8,
};
