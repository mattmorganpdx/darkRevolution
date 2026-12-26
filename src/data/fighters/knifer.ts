import type { FighterDef } from '../types';

// PLACEHOLDER: a box with one attack and the stub mind. Blackbones (M1) makes it what GDD §4.2 says.
export const knifer: FighterDef = {
  id: 'knifer',
  name: 'Knifer',
  health: 30,
  speed: { along: 1.3, across: 0.9 },
  poise: 1,
  staggers: 30,
  size: { width: 16, height: 40, depth: 8 },
  takes: { crush: 1.5, pierce: 0.6 },
  attacks: [
    {
      id: 'knifer.cuts',
      steps: 60,
      windup: 30,
      spans: [{ from: 30, to: 34, box: { x0: 0, x1: 34, y0: 0, y1: 40, z: 7 } }],
      harm: 8,
      kind: 'cut',
      poiseHarm: 10,
      knockback: 16,
      knocksDown: false,
      through: true,
      stamina: 0,
      moves: [],
      cancelFrom: 60,
      pose: 'knifer.cuts',
      hold: 2,
    },
  ],
  weapons: [],
  mind: 'stub',
  rig: 'knifer',
  leavesPile: true,
  sparks: 5,
};
