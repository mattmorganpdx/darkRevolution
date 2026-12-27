import type { FighterDef } from '../types';

/** For `src/sim/ai/marrowbound.ts`. Distances are along the road, from the middle of one to the middle of the other. */
export const MARROWBOUND = {
  /** It brings the chain down on a line from as far as this, but not from nearer. */
  lash: { from: 34, to: 100 },
  /** Nearer than this it swings it all round, if its target is no farther off across the road. */
  round: { near: 48, off: 20 },
  /** How well it lines up across the road for the lash. */
  aim: 5,
  /** How far off it goes to stand for it. */
  stands: 76,
};

export const marrowbound: FighterDef = {
  id: 'marrowbound',
  name: 'Marrowbound',
  health: 96,
  mild: { health: 0.6, windup: 1.15 },
  speed: { along: 0.75, across: 0.6 },
  poise: 30,
  staggers: 54,
  size: { width: 22, height: 54, depth: 8 },
  takes: { crush: 1.5, pierce: 0.6 },
  attacks: [
    // Up over its head, and down along the road in a line. The chain lies there a while: that is the time to go in.
    {
      id: 'marrowbound.lash',
      steps: 132,
      windup: 58,
      spans: [{ from: 58, to: 64, box: { x0: 6, x1: 106, y0: 0, y1: 44, z: 7 } }],
      harm: 20,
      kind: 'crush',
      poiseHarm: 24,
      knockback: 12,
      knocksDown: false,
      through: true,
      stamina: 0,
      moves: [],
      cancelFrom: 132,
      pose: 'marrowbound.lash',
      hold: 6,
      mild: 0.5,
    },
    // Round itself, for whoever has come close: out of reach, or through it.
    {
      id: 'marrowbound.round',
      steps: 116,
      windup: 52,
      spans: [{ from: 52, to: 58, box: { x0: -62, x1: 62, y0: 8, y1: 44, z: 24 } }],
      harm: 16,
      kind: 'crush',
      poiseHarm: 30,
      knockback: 44,
      knocksDown: true,
      through: true,
      stamina: 0,
      moves: [],
      cancelFrom: 116,
      pose: 'marrowbound.round',
      hold: 5,
      mild: 0.6,
    },
  ],
  weapons: [],
  mind: 'marrowbound',
  waits: { ring: 104, rest: 90 },
  rig: 'marrowbound',
  bones: true,
  bound: { wakes: 130, patience: 360, tears: 64, leash: 150 },
  falls: { steps: 96, lands: [16] },
  sparks: 14,
};
