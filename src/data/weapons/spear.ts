import type { AttackDef, StrikeBox, WeaponDef } from '../types';

// Long and narrow: everything in a line, and nothing beside it.
const LINE: StrikeBox = { x0: 6, x1: 60, y0: 14, y1: 40, z: 5 };

const thrust: Omit<AttackDef, 'id' | 'pose'> = {
  steps: 30,
  windup: 12,
  spans: [{ from: 12, to: 16, box: LINE }],
  harm: 8,
  kind: 'pierce',
  poiseHarm: 8,
  knockback: 12,
  knocksDown: false,
  through: true,
  stamina: 0,
  moves: [{ from: 9, to: 13, speed: 1 }],
  cancelFrom: 20,
  hold: 3,
};

export const spear: WeaponDef = {
  id: 'spear',
  name: 'Spear',
  light: [
    { ...thrust, id: 'spear.light1', pose: 'spear.light1' },
    { ...thrust, id: 'spear.light2', pose: 'spear.light2' },
    {
      ...thrust, id: 'spear.light3', pose: 'spear.light3',
      steps: 38, windup: 13, spans: [{ from: 13, to: 18, box: { ...LINE, x1: 64 } }], cancelFrom: 26,
      harm: 13, poiseHarm: 14, knockback: 26, moves: [{ from: 9, to: 14, speed: 2 }], hold: 4,
    },
  ],
  /** A low sweep all round that trips whatever is near. */
  heavy: {
    ...thrust, id: 'spear.heavy', pose: 'spear.heavy',
    steps: 52, windup: 24, spans: [{ from: 24, to: 31, box: { x0: -40, x1: 54, y0: 0, y1: 14, z: 20 } }], cancelFrom: 38,
    harm: 14, poiseHarm: 26, knockback: 16, knocksDown: true, stamina: 30, moves: [], hold: 5,
  },
  /** A long lunge. */
  swapStrike: {
    ...thrust, id: 'spear.swap', pose: 'spear.swap',
    steps: 38, windup: 10, spans: [{ from: 10, to: 16, box: { ...LINE, x1: 68 } }], cancelFrom: 24,
    harm: 18, poiseHarm: 18, knockback: 20, moves: [{ from: 4, to: 12, speed: 3 }], hold: 5,
  },
};
