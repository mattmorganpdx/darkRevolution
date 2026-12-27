import type { AttackDef, StrikeBox, WeaponDef } from '../types';

// Heavy. The axe side cuts a crowd in a wide arc; the hammer side breaks whatever is under it. After sword cuts it comes out
// at once, for the cuts were its wind-up. From `returns` on, a Hit brings the sword back, if the blow has landed.
const ARC: StrikeBox = { x0: -42, x1: 42, y0: 8, y1: 46, z: 18 };
/** The hammer's face, and the ground that shakes around where it falls. */
const UNDER: StrikeBox = { x0: 4, x1: 46, y0: 0, y1: 60, z: 10 };
const AROUND: StrikeBox = { x0: -20, x1: 78, y0: 0, y1: 6, z: 26 };
const shaken = { harm: 8, poiseHarm: 14, knockback: 12, knocksDown: false };

const blow: Omit<AttackDef, 'id' | 'pose' | 'steps' | 'windup' | 'spans' | 'cancelFrom'> = {
  harm: 14,
  kind: 'cut',
  poiseHarm: 12,
  knockback: 18,
  knocksDown: false,
  through: true,
  clears: true,
  stamina: 25,
  moves: [{ from: 2, to: 14, speed: 1.5 }],
  hold: 6,
};

export const twinhead: WeaponDef = {
  id: 'twinhead',
  name: 'Twinhead',
  attacks: [
    /** The axe, all the way round. Its times, its hold and its reach are the first version's swap strike to the last number: the feel everything else here is measured by. It does less harm, for it comes three times as often. */
    { ...blow, id: 'twinhead.sweep', pose: 'twinhead.sweep', steps: 46, windup: 13, spans: [{ from: 13, to: 22, box: ARC }], cancelFrom: 28, returns: 22 },
    /** The hammer, as quick, on one enemy. */
    {
      ...blow, id: 'twinhead.slam', pose: 'twinhead.slam', kind: 'crush',
      steps: 50, windup: 13, spans: [{ from: 13, to: 17, box: UNDER }, { from: 13, to: 19, box: AROUND, gives: shaken }], cancelFrom: 32, returns: 22,
      harm: 18, poiseHarm: 18, knockback: 24, knocksDown: true, stamina: 30, hold: 8,
    },
    /** From standing: strong, slow, and a risk. */
    {
      ...blow, id: 'twinhead.heavy', pose: 'twinhead.heavy', kind: 'crush',
      steps: 76, windup: 36, spans: [{ from: 36, to: 40, box: UNDER }, { from: 36, to: 42, box: AROUND, gives: shaken }], cancelFrom: 58, returns: 46,
      harm: 36, poiseHarm: 45, knockback: 26, knocksDown: true, stamina: 40, moves: [{ from: 30, to: 37, speed: 1.5 }], hold: 8,
    },
  ],
  great: ['twinhead.sweep', 'twinhead.slam', 'twinhead.heavy'],
};
