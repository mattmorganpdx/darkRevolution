import type { FighterDef } from '../types';

// PLACEHOLDER: a box with one attack and the stub mind. Grusk (M1) makes it what GDD §4.4 says.
export const grusk: FighterDef = {
  id: 'grusk',
  name: 'Grusk the Toll-Taker',
  health: 400,
  speed: { along: 0.9, across: 0.6 },
  poise: 60,
  steady: true,
  size: { width: 44, height: 90, depth: 16 },
  takes: { cut: 1.4 },
  attacks: [
    {
      id: 'grusk.chop',
      steps: 100,
      windup: 50,
      spans: [{ from: 50, to: 58, box: { x0: 0, x1: 90, y0: 0, y1: 90, z: 16 } }],
      harm: 22,
      kind: 'crush',
      poiseHarm: 10,
      knockback: 44,
      knocksDown: true,
      through: true,
      stamina: 0,
      moves: [],
      cancelFrom: 100,
      pose: 'grusk.chop',
      hold: 8,
    },
  ],
  weapons: [],
  mind: 'stub',
  rig: 'grusk',
  boss: true,
  sparks: 200,
};
