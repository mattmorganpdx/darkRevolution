import type { AttackDef, StrikeBox, WeaponDef } from '../types';

// A star on a chain. It lands a beat after the press, long and short by turns, and it comes round behind a guard. In the Big
// hand it goes round for as long as he can hold it, or a long way out.
const STAR: StrikeBox = { x0: 4, x1: 52, y0: 6, y1: 52, z: 10 };
const shaken = { harm: 8, poiseHarm: 14, knockback: 12, knocksDown: false };

const lash: Omit<AttackDef, 'id' | 'pose'> = {
  steps: 38, windup: 15, spans: [{ from: 15, to: 19, box: STAR }], cancelFrom: 22,
  harm: 13,
  kind: 'crush',
  poiseHarm: 10,
  knockback: 8,
  knocksDown: false,
  through: false,
  breaksGuard: true,
  stamina: 0,
  moves: [{ from: 6, to: 15, speed: 1.6 }],
  hold: 4,
  patience: 14,
};
/** The whole weight of the star, on a foot or a rein. */
const great = { ...lash, through: true, clears: true, wrecks: 1.25 };

export const chainstar: WeaponDef = {
  id: 'chainstar',
  name: 'Chainstar',
  about: { hit: 'Lands late. No guard stops it.', big: 'Hold Big to whirl. Throws far.' },
  hit: { chain: ['chainstar.lash1', 'chainstar.lash2', 'chainstar.lash3'], dash: 'chainstar.swing', held: 'chainstar.cast', draws: 20 },
  big: { early: 'chainstar.whirl', late: 'chainstar.throw', standing: 'chainstar.heavy' },
  attacks: [
    { ...lash, id: 'chainstar.lash1', pose: 'chainstar.lash1' },
    /** It is coming round already, so this one is quick. */
    { ...lash, id: 'chainstar.lash2', pose: 'chainstar.lash2', steps: 32, windup: 9, spans: [{ from: 9, to: 13, box: STAR }], cancelFrom: 16, moves: [{ from: 2, to: 9, speed: 1.8 }] },
    /** And this one goes all the way over first. */
    {
      ...lash, id: 'chainstar.lash3', pose: 'chainstar.lash3',
      steps: 48, windup: 19, spans: [{ from: 19, to: 23, box: { ...STAR, x1: 56, y0: 0 } }], cancelFrom: 30, moves: [{ from: 10, to: 19, speed: 2 }],
      harm: 19, poiseHarm: 18, knockback: 16, hold: 7,
    },
    /** Out of a roll: low, from behind, and up. */
    {
      ...lash, id: 'chainstar.swing', pose: 'chainstar.swing', through: true,
      steps: 42, windup: 11, spans: [{ from: 11, to: 16, box: { ...STAR, x1: 58, z: 12 } }], cancelFrom: 23, moves: [{ from: 1, to: 11, speed: 3.4 }],
      harm: 14, poiseHarm: 14, knockback: 18, hold: 5,
    },
    /** Let go after Hit was held: it has been going round beside him all that time. */
    {
      ...lash, id: 'chainstar.cast', pose: 'chainstar.cast', through: true,
      steps: 50, windup: 6, spans: [{ from: 6, to: 11, box: { ...STAR, x1: 88 } }], cancelFrom: 28, moves: [{ from: 1, to: 6, speed: 2.4 }],
      harm: 22, poiseHarm: 26, knockback: 26, hold: 7,
    },

    // ---- In the Big hand.
    /** Round his head, and round again while Big is held. */
    {
      ...great, id: 'chainstar.whirl', pose: 'chainstar.whirl',
      steps: 52, windup: 12, spans: [{ from: 12, to: 26, box: { x0: -54, x1: 54, y0: 8, y1: 50, z: 25 } }], cancelFrom: 34, returns: 28,
      whirls: { from: 12, to: 26, stamina: 15, walks: 0.6 },
      harm: 7, poiseHarm: 7, knockback: 10, stamina: 20, moves: [{ from: 2, to: 12, speed: 1.2 }], hold: 2,
    },
    /** Over the top and as far as the chain goes. */
    {
      ...great, id: 'chainstar.throw', pose: 'chainstar.throw',
      steps: 56, windup: 15, spans: [{ from: 15, to: 20, box: { x0: 6, x1: 112, y0: 0, y1: 60, z: 10 } }], cancelFrom: 36, returns: 26,
      harm: 21, poiseHarm: 21, knockback: 18, knocksDown: true, stamina: 28, moves: [{ from: 6, to: 15, speed: 1 }], hold: 7,
    },
    /** From standing: three times round, and down on the road. */
    {
      ...great, id: 'chainstar.heavy', pose: 'chainstar.heavy',
      steps: 78, windup: 36, spans: [{ from: 36, to: 40, box: { x0: 4, x1: 84, y0: 0, y1: 60, z: 11 } }, { from: 36, to: 42, box: { x0: 36, x1: 104, y0: 0, y1: 6, z: 26 }, gives: shaken }], cancelFrom: 60, returns: 48,
      harm: 34, poiseHarm: 42, knockback: 26, knocksDown: true, stamina: 38, moves: [{ from: 29, to: 36, speed: 1.6 }], hold: 8,
    },
  ],
  great: ['chainstar.cast', 'chainstar.whirl', 'chainstar.throw', 'chainstar.heavy'],
  hidden: true,
};
