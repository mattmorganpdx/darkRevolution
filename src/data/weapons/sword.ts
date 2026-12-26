import type { AttackDef, WeaponDef } from '../types';

// PLACEHOLDER: one real attack, used for everything. The elf's fight (M1) gives it its chain, heavy and swap strike.
const light1: AttackDef = {
  id: 'sword.light1',
  steps: 22,
  windup: 5,
  spans: [{ from: 5, to: 9, box: { x0: 4, x1: 42, y0: 12, y1: 42, z: 8 } }],
  harm: 8,
  kind: 'cut',
  poiseHarm: 6,
  knockback: 10,
  knocksDown: false,
  through: false,
  stamina: 0,
  moves: [],
  cancelFrom: 12,
  pose: 'sword.light1',
  hold: 3,
};

export const sword: WeaponDef = {
  id: 'sword',
  name: 'Sword',
  light: [light1],
  heavy: { ...light1, id: 'sword.heavy', pose: 'sword.heavy' },
  swapStrike: { ...light1, id: 'sword.swap', pose: 'sword.swap' },
};
