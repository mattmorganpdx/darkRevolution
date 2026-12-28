import type { AttackDef, StrikeBox, WeaponDef } from '../types';

// Long and narrow: everything in a line, and nothing beside it. It is for getting in, for whoever is best not stood next to,
// and for holding a line. Its great blows are made with all of the shaft.
const LINE: StrikeBox = { x0: 6, x1: 68, y0: 14, y1: 40, z: 5 };

/** Its point finds the gap in a link and the crack in a claw: what else it does to a foot or a rein is too little. */
const WRECKS = 1.25;

const point: Omit<AttackDef, 'id' | 'pose' | 'steps' | 'windup' | 'spans' | 'cancelFrom' | 'moves'> = {
  harm: 12,
  kind: 'pierce',
  poiseHarm: 10,
  knockback: 20,
  knocksDown: false,
  through: true,
  stamina: 0,
  hold: 5,
};
/** One of the three thrusts. A little slower than a cut, and it reaches twice as far. */
const jab: Omit<AttackDef, 'id' | 'pose'> = {
  ...point, wrecks: WRECKS,
  steps: 26, windup: 8, spans: [{ from: 8, to: 11, box: { ...LINE, x1: 62, z: 6 } }], cancelFrom: 15, moves: [{ from: 4, to: 9, speed: 1.2 }],
  harm: 9, poiseHarm: 7, knockback: 8, hold: 2,
};
const shaft = { ...point, clears: true, moves: [{ from: 2, to: 12, speed: 1.5 }] };

export const spear: WeaponDef = {
  id: 'spear',
  name: 'Spear',
  about: { hit: 'Long reach. Hits all in line.', big: 'Pushes a crowd. Reaches far.' },
  hit: { chain: ['spear.jab1', 'spear.jab2', 'spear.jab3'], dash: 'spear.lunge', held: 'spear.thrust', draws: 12 },
  big: { early: 'spear.brush', late: 'spear.vault', standing: 'spear.heavy' },
  attacks: [
    { ...jab, id: 'spear.jab1', pose: 'spear.jab1' },
    { ...jab, id: 'spear.jab2', pose: 'spear.jab2' },
    {
      ...jab, id: 'spear.jab3', pose: 'spear.jab3',
      steps: 34, windup: 9, spans: [{ from: 9, to: 13, box: { ...LINE, z: 6 } }], cancelFrom: 22, moves: [{ from: 3, to: 10, speed: 2 }],
      harm: 14, poiseHarm: 12, knockback: 20, hold: 4, patience: 14,
    },
    /** Out of a roll. It lets go soon enough that a Hit pressed as it lands follows it. */
    { ...point, wrecks: WRECKS, id: 'spear.lunge', pose: 'spear.lunge', steps: 34, windup: 8, spans: [{ from: 8, to: 14, box: LINE }], cancelFrom: 16, moves: [{ from: 1, to: 10, speed: 3 }] },
    /** Let go after Hit was held. The wind-up is the set's `draws`: he has drawn it back already. Only a pike is longer. */
    {
      ...point, wrecks: WRECKS, id: 'spear.thrust', pose: 'spear.thrust',
      steps: 36, windup: 4, spans: [{ from: 4, to: 10, box: { ...LINE, x1: 76, z: 7 } }], cancelFrom: 20, moves: [{ from: 1, to: 7, speed: 3 }],
      harm: 17, poiseHarm: 18, knockback: 30, hold: 6,
    },

    // ---- In the Big hand.
    /** The shaft, all the way across: little harm, and nobody is left standing near him. */
    {
      ...shaft, id: 'spear.brush', pose: 'spear.brush', kind: 'crush',
      steps: 44, windup: 12, spans: [{ from: 12, to: 20, box: { x0: -26, x1: 60, y0: 6, y1: 46, z: 22 } }], cancelFrom: 27, returns: 20,
      harm: 16, poiseHarm: 20, knockback: 48, stamina: 22, hold: 5,
    },
    /** Up over the shaft and down behind the point: one enemy, a long way off, held to the ground where he stood. */
    {
      ...shaft, id: 'spear.vault', pose: 'spear.vault', through: false,
      steps: 50, windup: 14, spans: [{ from: 14, to: 19, box: { x0: 4, x1: 72, y0: 0, y1: 60, z: 8 } }], cancelFrom: 32, returns: 23,
      harm: 28, poiseHarm: 20, knockback: 5, wrecks: 1.2, knocksDown: true, stamina: 24, moves: [{ from: 3, to: 14, speed: 4.5 }], hold: 8,
    },
    /** From standing: all of him behind one thrust, through everybody. */
    {
      ...shaft, id: 'spear.heavy', pose: 'spear.heavy',
      steps: 68, windup: 31, spans: [{ from: 31, to: 37, box: { ...LINE, x1: 86, z: 8 } }], cancelFrom: 51, returns: 42,
      harm: 32, poiseHarm: 32, knockback: 40, knocksDown: true, stamina: 34, moves: [{ from: 24, to: 34, speed: 2.5 }], hold: 8,
    },
  ],
  great: ['spear.thrust', 'spear.brush', 'spear.vault', 'spear.heavy'],
};
