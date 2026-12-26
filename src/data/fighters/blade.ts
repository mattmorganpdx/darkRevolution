import type { FighterDef } from '../types';

// PLACEHOLDER: a box with one attack and the stub mind. Blackbones (M1) makes it what GDD §4.2 says.
export const blade: FighterDef = {
  id: 'blade',
  name: 'Blade',
  health: 60,
  speed: { along: 0.8, across: 0.6 },
  poise: 12,
  size: { width: 18, height: 46, depth: 8 },
  takes: { crush: 1.5, pierce: 0.6 },
  attacks: [
    {
      id: 'blade.overhead',
      steps: 80,
      windup: 42,
      spans: [{ from: 42, to: 47, box: { x0: 0, x1: 46, y0: 0, y1: 46, z: 7 } }],
      harm: 16,
      kind: 'cut',
      poiseHarm: 10,
      knockback: 32,
      knocksDown: false,
      through: true,
      stamina: 0,
      moves: [],
      cancelFrom: 80,
      pose: 'blade.overhead',
      hold: 5,
    },
  ],
  weapons: [],
  mind: 'stub',
  rig: 'blade',
  leavesPile: true,
  sparks: 10,
};
