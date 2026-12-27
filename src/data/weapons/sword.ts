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
  attacks: [
    { ...cut, id: 'sword.light1', pose: 'sword.light1' },
    { ...cut, id: 'sword.light2', pose: 'sword.light2' },
    { ...cut, id: 'sword.light3', pose: 'sword.light3' },
    {
      ...cut, id: 'sword.light4', pose: 'sword.light4',
      steps: 32, windup: 8, spans: [{ from: 8, to: 12, box: FRONT }], cancelFrom: 21,
      harm: 12, poiseHarm: 12, knockback: 20, moves: [{ from: 4, to: 9, speed: 2 }], hold: 4,
    },
    /** The first cut again, straight after a blow of the Twinhead: out of the scabbard and up, coming in after whoever was thrown back. */
    {
      ...cut, id: 'sword.back', pose: 'sword.back',
      spans: [{ from: 6, to: 9, box: { ...FRONT, x1: 36, y0: 0, y1: 56 } }], moves: [{ from: 1, to: 7, speed: 2.5 }],
    },
  ],
  great: ['sword.light4'],
};
