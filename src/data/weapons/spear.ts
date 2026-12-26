import type { AttackDef, WeaponDef } from '../types';

// PLACEHOLDER: one real attack, used for everything. The elf's fight (M1) gives it its chain, heavy and swap strike.
const light1: AttackDef = {
  id: 'spear.light1',
  steps: 30,
  windup: 9,
  spans: [{ from: 9, to: 13, box: { x0: 8, x1: 72, y0: 12, y1: 42, z: 6 } }],
  harm: 11,
  kind: 'pierce',
  poiseHarm: 9,
  knockback: 14,
  knocksDown: false,
  through: true,
  stamina: 0,
  moves: [],
  cancelFrom: 18,
  pose: 'spear.light1',
  hold: 4,
};

export const spear: WeaponDef = {
  id: 'spear',
  name: 'Spear',
  light: [light1],
  heavy: { ...light1, id: 'spear.heavy', pose: 'spear.heavy' },
  swapStrike: { ...light1, id: 'spear.swap', pose: 'spear.swap' },
};
