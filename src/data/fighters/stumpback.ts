import type { FighterDef } from '../types';

/** For `src/sim/ai/stumpback.ts`. Distances are along the road, from the middle of one to the middle of the other. */
export const STUMPBACK = {
  /** It brings both fists down on whoever is so near and in line, */
  slam: { to: 56, off: 9 },
  /** and swings them round for whoever is close and to the side. */
  round: { to: 48, off: 20 },
  /** How far off it goes to stand for it. */
  stands: 42,
};

/** GDD §11.4. It stands by the road as a stump until somebody is past it. Then it gets up, and that takes it a while. */
export const stumpback: FighterDef = {
  id: 'stumpback',
  name: 'Stumpback',
  health: 190,
  mild: { health: 0.62, windup: 1.1 },
  speed: { along: 0.6, across: 0.45 },
  poise: 40,
  staggers: 74,
  staggerTakes: 1.25,
  steady: true,
  size: { width: 34, height: 48, depth: 12 },
  takes: { cut: 1.5, fire: 1.5, crush: 0.6 },
  attacks: [
    // Both arms up over its back, a long creak, and down. They stick in the road for a while.
    {
      id: 'stumpback.slam',
      steps: 150,
      windup: 64,
      spans: [{ from: 64, to: 70, box: { x0: 4, x1: 58, y0: 0, y1: 56, z: 13 } }],
      harm: 30,
      mild: 0.45,
      kind: 'crush',
      poiseHarm: 40,
      knockback: 40,
      knocksDown: true,
      through: true,
      stamina: 0,
      moves: [],
      cancelFrom: 150,
      pose: 'stumpback.slam',
      hold: 7,
    },
    // One arm drawn right back, and round.
    {
      id: 'stumpback.round',
      steps: 124,
      windup: 56,
      spans: [{ from: 56, to: 62, box: { x0: -30, x1: 52, y0: 6, y1: 44, z: 22 } }],
      harm: 20,
      mild: 0.5,
      kind: 'crush',
      poiseHarm: 30,
      knockback: 44,
      knocksDown: true,
      through: true,
      stamina: 0,
      moves: [],
      cancelFrom: 124,
      pose: 'stumpback.round',
      hold: 5,
    },
  ],
  weapons: [],
  mind: 'stumpback',
  waits: { ring: 80, rest: 70 },
  rig: 'stumpback',
  matter: 'wood',
  hides: { past: 26, patience: 150, long: 600, rises: 74 },
  falls: { steps: 124, lands: [66] },
  sparks: 18,
};
