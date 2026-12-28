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

const blow: Omit<AttackDef, 'id' | 'pose' | 'steps' | 'windup' | 'spans' | 'cancelFrom'> = {
  harm: 13,
  kind: 'cut',
  poiseHarm: 9,
  knockback: 16,
  knocksDown: false,
  through: true,
  clears: true,
  stamina: 16,
  moves: [{ from: 2, to: 12, speed: 2 }],
  hold: 5,
};

export const sword: WeaponDef = {
  id: 'sword',
  name: 'Sword',
  about: { hit: 'Quick cuts. Starts anything.', big: 'Light. Leaves breath to roll.' },
  hit: { chain: ['sword.light1', 'sword.light2', 'sword.light3', 'sword.light4'], back: 'sword.back', dash: 'sword.dash', held: 'sword.spin', draws: 10 },
  big: { early: 'sword.rise', late: 'sword.cleave', standing: 'sword.heavy' },
  attacks: [
    { ...cut, id: 'sword.light1', pose: 'sword.light1' },
    { ...cut, id: 'sword.light2', pose: 'sword.light2' },
    { ...cut, id: 'sword.light3', pose: 'sword.light3' },
    {
      ...cut, id: 'sword.light4', pose: 'sword.light4',
      steps: 32, windup: 8, spans: [{ from: 8, to: 12, box: FRONT }], cancelFrom: 21,
      harm: 12, poiseHarm: 12, knockback: 20, moves: [{ from: 4, to: 9, speed: 2 }], hold: 4,
    },
    /** The first cut again, straight after a blow of the other hand: out of the scabbard and up, coming in after whoever was thrown back. */
    {
      ...cut, id: 'sword.back', pose: 'sword.back',
      spans: [{ from: 6, to: 9, box: { ...FRONT, x1: 36, y0: 0, y1: 56 } }], moves: [{ from: 1, to: 7, speed: 2.5 }],
    },
    /** Out of a roll: a long low cut at everybody in front of him. */
    {
      ...cut, id: 'sword.dash', pose: 'sword.dash', through: true,
      steps: 32, windup: 8, spans: [{ from: 8, to: 14, box: { ...FRONT, x1: 46, z: 9 } }], cancelFrom: 16, moves: [{ from: 1, to: 12, speed: 4 }],
      harm: 9, poiseHarm: 8, knockback: 16, hold: 4,
    },
    /** Let go after Hit was held: once round on the heel. */
    {
      ...cut, id: 'sword.spin', pose: 'sword.spin', through: true,
      steps: 38, windup: 5, spans: [{ from: 5, to: 13, box: { x0: -42, x1: 46, y0: 8, y1: 46, z: 17 } }], cancelFrom: 20, moves: [{ from: 1, to: 9, speed: 2.5 }],
      harm: 10, poiseHarm: 12, knockback: 26, hold: 4,
    },

    // ---- In the Big hand. Both hands on the grip. The lightest of them all: least stamina, least poise broken.
    /** Wide, and up, at a crowd. */
    { ...blow, id: 'sword.rise', pose: 'sword.rise', steps: 42, windup: 11, spans: [{ from: 11, to: 18, box: { x0: -14, x1: 46, y0: 0, y1: 58, z: 17 } }], cancelFrom: 25, returns: 19 },
    /** Straight down through one. */
    {
      ...blow, id: 'sword.cleave', pose: 'sword.cleave',
      steps: 46, windup: 12, spans: [{ from: 12, to: 16, box: { x0: 0, x1: 50, y0: 0, y1: 60, z: 10 } }], cancelFrom: 28, returns: 22,
      harm: 17, poiseHarm: 13, knockback: 22, knocksDown: true, stamina: 20, hold: 7,
    },
    /** From standing. */
    {
      ...blow, id: 'sword.heavy', pose: 'sword.heavy',
      steps: 64, windup: 28, spans: [{ from: 28, to: 32, box: { x0: 0, x1: 54, y0: 0, y1: 60, z: 10 } }], cancelFrom: 48, returns: 38,
      harm: 30, poiseHarm: 28, knockback: 24, knocksDown: true, stamina: 28, moves: [{ from: 21, to: 29, speed: 2 }], hold: 7,
    },
  ],
  great: ['sword.light4', 'sword.spin', 'sword.rise', 'sword.cleave', 'sword.heavy'],
};
