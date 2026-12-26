import type { AttackDef, StrikeBox, WeaponDef } from '../types';

// Fast and short: one enemy, quickly. Each cut steps in a little, about as far as it pushes.
const FRONT: StrikeBox = { x0: 0, x1: 34, y0: 10, y1: 44, z: 8 };

const cut: Omit<AttackDef, 'id' | 'pose'> = {
  steps: 22,
  windup: 6,
  spans: [{ from: 6, to: 9, box: FRONT }],
  harm: 7,
  kind: 'cut',
  poiseHarm: 6,
  knockback: 7,
  knocksDown: false,
  through: false,
  stamina: 0,
  moves: [{ from: 3, to: 7, speed: 1.5 }],
  cancelFrom: 13,
  hold: 2,
};

export const sword: WeaponDef = {
  id: 'sword',
  name: 'Sword',
  light: [
    { ...cut, id: 'sword.light1', pose: 'sword.light1' },
    { ...cut, id: 'sword.light2', pose: 'sword.light2' },
    { ...cut, id: 'sword.light3', pose: 'sword.light3' },
    {
      ...cut, id: 'sword.light4', pose: 'sword.light4',
      steps: 32, windup: 8, spans: [{ from: 8, to: 12, box: FRONT }], cancelFrom: 21,
      harm: 12, poiseHarm: 12, knockback: 20, moves: [{ from: 4, to: 9, speed: 2 }], hold: 4,
    },
  ],
  /** A lunge, through the target and out behind it. */
  heavy: {
    ...cut, id: 'sword.heavy', pose: 'sword.heavy',
    steps: 46, windup: 18, spans: [{ from: 18, to: 27, box: { x0: -4, x1: 38, y0: 14, y1: 38, z: 8 } }], cancelFrom: 34,
    harm: 22, poiseHarm: 24, knockback: 18, stamina: 30, moves: [{ from: 15, to: 28, speed: 6 }], passes: true, hold: 6,
  },
  /** A rising cut, coming in. */
  swapStrike: {
    ...cut, id: 'sword.swap', pose: 'sword.swap',
    steps: 32, windup: 7, spans: [{ from: 7, to: 12, box: { x0: 0, x1: 38, y0: 0, y1: 60, z: 9 } }], cancelFrom: 20,
    harm: 16, poiseHarm: 16, knockback: 10, moves: [{ from: 1, to: 8, speed: 2.5 }], hold: 4,
  },
};
