import type { AttackDef, WeaponDef } from '../types';

// PLACEHOLDER: one real attack, used for everything. The elf's fight (M1) gives it its chain, heavy and swap strike.
const light1: AttackDef = {
  id: 'twinhead.light1',
  steps: 44,
  windup: 16,
  spans: [{ from: 16, to: 22, box: { x0: 0, x1: 54, y0: 12, y1: 42, z: 16 } }],
  harm: 16,
  kind: 'cut',
  poiseHarm: 20,
  knockback: 24,
  knocksDown: false,
  through: true,
  stamina: 0,
  moves: [],
  cancelFrom: 30,
  pose: 'twinhead.light1',
  hold: 6,
};

export const twinhead: WeaponDef = {
  id: 'twinhead',
  name: 'Twinhead',
  light: [light1],
  heavy: { ...light1, id: 'twinhead.heavy', pose: 'twinhead.heavy' },
  swapStrike: { ...light1, id: 'twinhead.swap', pose: 'twinhead.swap' },
};
