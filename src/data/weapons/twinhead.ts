import type { AttackDef, StrikeBox, WeaponDef } from '../types';

// Slow. The axe side cuts a crowd in wide arcs; the hammer side breaks whatever is under it.
const ARC: StrikeBox = { x0: -10, x1: 42, y0: 8, y1: 46, z: 18 };

const swing: Omit<AttackDef, 'id' | 'pose'> = {
  steps: 48,
  windup: 21,
  spans: [{ from: 21, to: 27, box: ARC }],
  harm: 13,
  kind: 'cut',
  poiseHarm: 18,
  knockback: 14,
  knocksDown: false,
  through: true,
  clears: true,
  stamina: 0,
  moves: [{ from: 16, to: 23, speed: 1.2 }],
  cancelFrom: 36,
  hold: 5,
};

export const twinhead: WeaponDef = {
  id: 'twinhead',
  name: 'Twinhead',
  light: [
    { ...swing, id: 'twinhead.light1', pose: 'twinhead.light1' },
    {
      ...swing, id: 'twinhead.light2', pose: 'twinhead.light2',
      steps: 56, windup: 20, spans: [{ from: 20, to: 26, box: ARC }], cancelFrom: 42,
      harm: 16, poiseHarm: 22, knockback: 24, hold: 6,
    },
  ],
  /** Overhead, with the hammer side. The ground shakes around where it falls. */
  heavy: {
    ...swing, id: 'twinhead.heavy', pose: 'twinhead.heavy', kind: 'crush',
    steps: 76, windup: 36, cancelFrom: 58,
    spans: [
      { from: 36, to: 40, box: { x0: 4, x1: 46, y0: 0, y1: 60, z: 10 } },
      { from: 36, to: 42, box: { x0: -20, x1: 78, y0: 0, y1: 6, z: 26 }, gives: { harm: 8, poiseHarm: 14, knockback: 12, knocksDown: false } },
    ],
    harm: 36, poiseHarm: 45, knockback: 26, knocksDown: true, stamina: 40, moves: [{ from: 30, to: 37, speed: 1.5 }], hold: 8,
  },
  /** A spinning axe blow, all the way round. */
  swapStrike: {
    ...swing, id: 'twinhead.swap', pose: 'twinhead.swap',
    steps: 46, windup: 13, spans: [{ from: 13, to: 22, box: { ...ARC, x0: -42 } }], cancelFrom: 28,
    harm: 21, poiseHarm: 28, knockback: 18, moves: [{ from: 2, to: 14, speed: 1.5 }], hold: 6,
  },
};
