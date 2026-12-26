import type { FighterDef } from '../types';

/** For `src/sim/ai/knifer.ts`. Distances are along the road, from the middle of one to the middle of the other. */
export const KNIFER = {
  /** Where it darts from. */
  dart: { from: 44, to: 66 },
  /** Closer than this it cuts where it stands. */
  cut: 24,
  /** How well it lines up across the road first. */
  aim: 5,
};

const cuts = {
  harm: 9,
  kind: 'cut',
  poiseHarm: 10,
  knockback: 12,
  knocksDown: false,
  through: true,
  stamina: 0,
  hold: 2,
} as const;
const box = { x0: -6, x1: 30, y0: 8, y1: 40, z: 7 };

export const knifer: FighterDef = {
  id: 'knifer',
  name: 'Knifer',
  health: 30,
  speed: { along: 1.4, across: 1 },
  poise: 1,
  staggers: 26,
  staggers: 30,
  size: { width: 16, height: 40, depth: 8 },
  takes: { crush: 1.5, pierce: 0.6 },
  attacks: [
    // Crouches, darts in, cuts twice, stands open for a moment, hops back out.
    {
      ...cuts,
      id: 'knifer.dart',
      steps: 78,
      windup: 32,
      spans: [{ from: 32, to: 35, box }, { from: 41, to: 44, box, blow: 1 }],
      moves: [{ from: 22, to: 32, speed: 4.4 }, { from: 35, to: 41, speed: 1.2 }, { from: 58, to: 70, speed: -5 }],
      cancelFrom: 78,
      pose: 'knifer.dart',
    },
    // The same two cuts from where it stands.
    {
      ...cuts,
      id: 'knifer.cuts',
      steps: 72,
      windup: 26,
      spans: [{ from: 26, to: 29, box }, { from: 35, to: 38, box, blow: 1 }],
      moves: [{ from: 29, to: 35, speed: 1.2 }, { from: 52, to: 64, speed: -5 }],
      cancelFrom: 72,
      pose: 'knifer.cuts',
    },
  ],
  weapons: [],
  mind: 'knifer',
  waits: { ring: 100, rest: 60 },
  rig: 'knifer',
  leavesPile: true,
  sparks: 5,
};
