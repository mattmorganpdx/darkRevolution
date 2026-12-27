import type { AttackDef, FighterDef } from '../types';

/** For `src/sim/ai/emberling-brute.ts`. Distances are along the road, from the middle of one to the middle of the other. */
export const BRUTE = {
  /** The farthest it swings its tail from, and how far across the road that reaches. */
  tail: 66,
  tailAim: 18,
  /** It breathes from here on, and no farther than the fire goes. */
  breath: { from: 70, to: 190 },
  aim: 7,
  /** Up close it means to breathe this often all the same, so that nobody is safe for standing at its nose. */
  close: 0.25,
  /** Where it stands between attacks. */
  near: 56,
};

/** Red fire that rolls out along the road: so many stretches of it, one after another. */
const TONGUE = { from: 60, each: 4, count: 4, near: 20, long: 44 };

/** Nowhere for longer than a roll is safe, so that a roll goes through it; and only as deep as `z`, so that a step across the road does too. */
const tongue: AttackDef['spans'] = Array.from({ length: TONGUE.count }, (_, i) => ({
  from: TONGUE.from + i * TONGUE.each,
  to: TONGUE.from + (i + 1) * TONGUE.each,
  box: { x0: TONGUE.near + i * TONGUE.long, x1: TONGUE.near + (i + 1) * TONGUE.long, y0: 0, y1: 40, z: 11 },
}));

/** GDD §7.4. Twice an Emberling, and slow. It comes one at a time. */
export const emberlingBrute: FighterDef = {
  id: 'emberling-brute',
  name: 'Emberling Brute',
  health: 290,
  mild: { health: 0.6, windup: 1.2 },
  speed: { along: 0.65, across: 0.55 },
  poise: 64,
  staggers: 96,
  staggerTakes: 1.3,
  steady: true,
  size: { width: 48, height: 72, depth: 14 },
  takes: { pierce: 1.4, crush: 0.6 },
  attacks: [
    // Turns its back, and the tail comes round behind it, low.
    {
      id: 'emberling-brute.tail',
      steps: 128,
      windup: 54,
      spans: [{ from: 54, to: 59, box: { x0: -46, x1: 70, y0: 2, y1: 36, z: 20 } }],
      harm: 22,
      kind: 'crush',
      poiseHarm: 30,
      knockback: 48,
      knocksDown: true,
      through: true,
      stamina: 0,
      moves: [{ from: 46, to: 54, speed: 1 }],
      cancelFrom: 128,
      pose: 'emberling-brute.tail',
      hold: 7,
    },
    // Rears back, and breathes out along the road. What is left of it burns on at the far end.
    {
      id: 'emberling-brute.breath',
      steps: 146,
      windup: TONGUE.from,
      spans: tongue,
      makes: [{ at: 71, patch: 'embers', x: 130, z: 4 }, { at: 76, patch: 'embers', x: 176, z: -4 }],
      harm: 24,
      kind: 'fire',
      poiseHarm: 20,
      knockback: 26,
      knocksDown: false,
      through: true,
      stamina: 0,
      moves: [],
      cancelFrom: 146,
      pose: 'emberling-brute.breath',
      hold: 5,
    },
  ],
  weapons: [],
  mind: 'emberling-brute',
  waits: { ring: 92, rest: 70 },
  rig: 'emberling-brute',
  falls: { steps: 110, lands: [26] },
  sparks: 45,
};
