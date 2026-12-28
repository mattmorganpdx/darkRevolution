import type { AttackDef, StrikeBox, WeaponDef } from '../types';

// Heavy. The axe side cuts a crowd in a wide arc; the hammer side breaks whatever is under it. In the Big hand it comes
// out at once after cuts, for they were its wind-up. From `returns` on, a Hit brings the other hand back, if the blow has
// landed. In the Hit hand it is slow, and nothing small stops it.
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

const swing: Omit<AttackDef, 'id' | 'pose' | 'steps' | 'windup' | 'spans' | 'cancelFrom'> = { ...blow, harm: 12, stamina: 0, braced: 10, patience: 18, moves: [{ from: 4, to: 14, speed: 1.8 }], hold: 5 };

export const twinhead: WeaponDef = {
  id: 'twinhead',
  name: 'Twinhead',
  about: { hit: 'Slow and strong. Hard to stop.', big: 'Axe for a crowd. Hammer for one.' },
  hit: { chain: ['twinhead.swing', 'twinhead.drop'], dash: 'twinhead.shoulder', held: 'twinhead.wound', draws: 24 },
  big: { early: 'twinhead.sweep', late: 'twinhead.slam', standing: 'twinhead.heavy' },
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

    // ---- In the Hit hand.
    /** The axe, across everybody in front of him. */
    { ...swing, id: 'twinhead.swing', pose: 'twinhead.swing', steps: 42, windup: 14, spans: [{ from: 14, to: 20, box: { x0: -4, x1: 44, y0: 8, y1: 48, z: 15 } }], cancelFrom: 25 },
    /** And the hammer, where that ended. It leaves them on their feet, for what comes after. */
    {
      ...swing, id: 'twinhead.drop', pose: 'twinhead.drop', kind: 'crush',
      steps: 48, windup: 15, spans: [{ from: 15, to: 19, box: UNDER }], cancelFrom: 29,
      harm: 16, poiseHarm: 18, knockback: 12, hold: 7,
    },
    /** Out of a roll: the shoulder, and a chop with the axe behind it. */
    {
      ...swing, id: 'twinhead.shoulder', pose: 'twinhead.shoulder',
      steps: 48, windup: 6, cancelFrom: 30, moves: [{ from: 1, to: 11, speed: 3.6 }, { from: 15, to: 20, speed: 2 }],
      spans: [{ from: 6, to: 12, box: { x0: 0, x1: 28, y0: 8, y1: 44, z: 9 }, gives: { harm: 6, poiseHarm: 16, knockback: 8 } }, { from: 20, to: 24, blow: 1, box: UNDER }],
      harm: 14,
    },
    /** Let go after Hit was held: the hammer, wound up over his shoulder all that time. */
    {
      ...swing, id: 'twinhead.wound', pose: 'twinhead.wound', kind: 'crush',
      steps: 50, windup: 7, spans: [{ from: 7, to: 11, box: UNDER }, { from: 7, to: 13, box: AROUND, gives: shaken }], cancelFrom: 30, moves: [{ from: 1, to: 8, speed: 2 }],
      harm: 30, poiseHarm: 38, knockback: 26, knocksDown: true, hold: 8,
    },
  ],
  great: ['twinhead.sweep', 'twinhead.slam', 'twinhead.heavy', 'twinhead.wound'],
};
