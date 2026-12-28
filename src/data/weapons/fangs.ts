import type { AttackDef, StrikeBox, WeaponDef } from '../types';

// Two long knives. Very fast, and one has to stand very close. Little poise is broken by them, but a long combo comes of them.
const CLOSE: StrikeBox = { x0: 0, x1: 29, y0: 10, y1: 44, z: 8 };

const nick: Omit<AttackDef, 'id' | 'pose'> = {
  steps: 17, windup: 4, spans: [{ from: 4, to: 7, box: CLOSE }], cancelFrom: 9,
  harm: 5,
  kind: 'cut',
  poiseHarm: 6,
  knockback: 4,
  knocksDown: false,
  through: false,
  stamina: 0,
  moves: [{ from: 1, to: 5, speed: 1.8 }],
  hold: 1,
};
const stab = { ...nick, kind: 'pierce', through: true, clears: true, knockback: 6 } satisfies Partial<AttackDef>;
/** Not the last of several: whoever lies there cannot be stabbed again, whatever a gift says. */
const onFeet = { knocksDown: false };

export const fangs: WeaponDef = {
  id: 'fangs',
  name: 'Fangs',
  about: { hit: 'Six fast cuts. Get close.', big: 'Many stabs, then a leap.' },
  hit: { chain: ['fangs.cut1', 'fangs.cut2', 'fangs.cut3', 'fangs.cut4', 'fangs.cut5', 'fangs.cut6'], dash: 'fangs.through', held: 'fangs.cross', draws: 8 },
  big: { early: 'fangs.flurry', late: 'fangs.leap', standing: 'fangs.heavy' },
  attacks: [
    ...['fangs.cut1', 'fangs.cut2', 'fangs.cut3', 'fangs.cut4', 'fangs.cut5'].map((id): AttackDef => ({ ...nick, id, pose: id })),
    /** The last, with both. */
    {
      ...nick, id: 'fangs.cut6', pose: 'fangs.cut6',
      steps: 30, windup: 7, spans: [{ from: 7, to: 11, box: { ...CLOSE, x1: 32 } }], cancelFrom: 18, moves: [{ from: 2, to: 8, speed: 2 }],
      harm: 14, poiseHarm: 14, knockback: 18, hold: 4,
    },
    /** Out of a roll: between them, a cut to each side, and round on his heel behind them. */
    {
      ...nick, id: 'fangs.through', pose: 'fangs.through', through: true, passes: true, turnsAt: 17,
      steps: 32, windup: 5, spans: [{ from: 5, to: 15, box: { x0: -14, x1: 28, y0: 8, y1: 46, z: 12 } }], cancelFrom: 18, moves: [{ from: 1, to: 16, speed: 2.8 }],
      harm: 11, poiseHarm: 9, knockback: 4, hold: 3,
    },
    /** Let go after Hit was held: both, crossed, and torn apart. */
    {
      ...nick, id: 'fangs.cross', pose: 'fangs.cross', through: true,
      steps: 38, windup: 5, cancelFrom: 22, moves: [{ from: 1, to: 8, speed: 3.6 }],
      spans: [{ from: 5, to: 8, box: { ...CLOSE, x1: 34 }, gives: onFeet }, { from: 13, to: 17, blow: 1, box: { x0: -8, x1: 36, y0: 8, y1: 48, z: 13 } }],
      harm: 9, poiseHarm: 9, knockback: 12, hold: 3,
    },

    // ---- In the Big hand.
    /** Five stabs, left and right, quicker than they can be counted. */
    {
      ...stab, id: 'fangs.flurry', pose: 'fangs.flurry',
      steps: 48, windup: 8, cancelFrom: 34, returns: 29, moves: [{ from: 2, to: 26, speed: 0.9 }],
      spans: [0, 1, 2, 3, 4].map((blow) => ({ from: 8 + blow * 4, to: 11 + blow * 4, blow, box: { ...CLOSE, x1: 36, z: 13 }, ...(blow < 4 ? { gives: onFeet } : {}) })),
      harm: 5, poiseHarm: 4, stamina: 18, hold: 1,
    },
    /** Off the ground, and down on one with both. */
    {
      ...stab, id: 'fangs.leap', pose: 'fangs.leap', through: false,
      steps: 46, windup: 13, spans: [{ from: 13, to: 17, box: { x0: -2, x1: 36, y0: 0, y1: 60, z: 10 } }], cancelFrom: 28, returns: 23,
      harm: 23, poiseHarm: 12, knockback: 6, knocksDown: true, stamina: 20, moves: [{ from: 3, to: 13, speed: 4.8 }], hold: 7,
    },
    /** From standing: low, a breath, and then both across, there and back. */
    {
      ...stab, id: 'fangs.heavy', pose: 'fangs.heavy',
      steps: 62, windup: 25, cancelFrom: 46, returns: 38, moves: [{ from: 18, to: 26, speed: 4 }],
      spans: [{ from: 25, to: 29, box: { x0: -4, x1: 38, y0: 6, y1: 48, z: 13 }, gives: onFeet }, { from: 32, to: 36, blow: 1, box: { x0: -4, x1: 38, y0: 6, y1: 48, z: 13 } }],
      harm: 15, poiseHarm: 12, knockback: 18, knocksDown: true, stamina: 24, hold: 5,
    },
  ],
  great: ['fangs.cross', 'fangs.flurry', 'fangs.leap', 'fangs.heavy'],
  hidden: true,
};
