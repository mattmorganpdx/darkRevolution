import type { FighterDef } from '../types';

/** For `src/sim/ai/blade.ts`. Distances are along the road, from the middle of one to the middle of the other; times are in steps. */
export const BLADE = {
  /** The farthest it begins each from. */
  overhead: 40,
  thrust: 60,
  /** How likely it is to thrust in any step, on its way in. */
  thrusts: 0.03,
  /** How well it lines up across the road first. */
  aim: 5,
  guard: {
    /** Only with its target this near. */
    near: 80,
    /** How likely it is to raise it in any step: at any time, and against an attack. */
    chance: 0.015,
    answer: 0.12,
    /** It lasts `least`, and up to `more` on top. */
    least: 60,
    more: 50,
    /** Until the next. */
    calm: 110,
    /** How long it takes to see that nobody is in front of it any more. */
    slow: 40,
  },
};

export const blade: FighterDef = {
  id: 'blade',
  name: 'Blade',
  health: 70,
  speed: { along: 0.9, across: 0.7 },
  poise: 24,
  staggers: 48,
  size: { width: 18, height: 46, depth: 8 },
  takes: { crush: 1.5, pierce: 0.6 },
  guard: { stops: ['cut', 'pierce'], takes: 0.25 },
  attacks: [
    {
      id: 'blade.overhead',
      steps: 92,
      windup: 46,
      spans: [{ from: 46, to: 51, box: { x0: 0, x1: 46, y0: 0, y1: 60, z: 7 } }],
      harm: 24,
      kind: 'cut',
      poiseHarm: 20,
      knockback: 32,
      knocksDown: false,
      through: true,
      stamina: 0,
      moves: [{ from: 40, to: 46, speed: 1.5 }],
      cancelFrom: 92,
      pose: 'blade.overhead',
      hold: 5,
    },
    {
      id: 'blade.thrust',
      steps: 76,
      windup: 36,
      spans: [{ from: 36, to: 41, box: { x0: 0, x1: 62, y0: 18, y1: 34, z: 5 } }],
      harm: 16,
      kind: 'pierce',
      poiseHarm: 10,
      knockback: 22,
      knocksDown: false,
      through: true,
      stamina: 0,
      moves: [{ from: 32, to: 38, speed: 2 }],
      cancelFrom: 76,
      pose: 'blade.thrust',
      hold: 4,
    },
  ],
  weapons: [],
  mind: 'blade',
  waits: { ring: 66, rest: 80 },
  rig: 'blade',
  leavesPile: true,
  sparks: 10,
};
