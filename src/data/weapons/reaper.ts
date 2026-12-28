import type { AttackDef, StrikeBox, WeaponDef } from '../types';

// A war scythe. Slow and wide: it asks for room, and then takes in everybody there is. Against one alone it is the weakest.
const WIDE: StrikeBox = { x0: -8, x1: 54, y0: 4, y1: 48, z: 23 };

const sweep: Omit<AttackDef, 'id' | 'pose'> = {
  steps: 42, windup: 14, spans: [{ from: 14, to: 20, box: WIDE }], cancelFrom: 26,
  harm: 13,
  kind: 'cut',
  poiseHarm: 12,
  knockback: 8,
  knocksDown: false,
  through: true,
  stamina: 0,
  moves: [{ from: 5, to: 14, speed: 0.8 }],
  hold: 4,
  // A press made as it lands still counts. Any longer, and one from before an enemy drew back would come out after it.
  patience: 14,
};
const great = { ...sweep, clears: true };

export const reaper: WeaponDef = {
  id: 'reaper',
  name: 'Reaper',
  about: { hit: 'Slow and wide. Hits all.', big: 'Full circle. Drags far foes in.' },
  hit: { chain: ['reaper.sweep1', 'reaper.sweep2', 'reaper.sweep3'], dash: 'reaper.mow', held: 'reaper.harvest', draws: 18 },
  big: { early: 'reaper.circle', late: 'reaper.gather', standing: 'reaper.heavy' },
  attacks: [
    { ...sweep, id: 'reaper.sweep1', pose: 'reaper.sweep1' },
    { ...sweep, id: 'reaper.sweep2', pose: 'reaper.sweep2' },
    {
      ...sweep, id: 'reaper.sweep3', pose: 'reaper.sweep3',
      steps: 50, windup: 16, spans: [{ from: 16, to: 22, box: { ...WIDE, x1: 58 } }], cancelFrom: 29, patience: 15,
      harm: 21, poiseHarm: 19, knockback: 24, hold: 6,
    },
    /** Out of a roll: low, and he goes with it. */
    {
      ...sweep, id: 'reaper.mow', pose: 'reaper.mow',
      steps: 42, windup: 9, spans: [{ from: 9, to: 16, box: { ...WIDE, y0: 0 } }], cancelFrom: 23, moves: [{ from: 1, to: 12, speed: 3.4 }],
      harm: 13, poiseHarm: 12, knockback: 14, hold: 5,
    },
    /** Let go after Hit was held: from far behind him, all the way through. */
    {
      ...sweep, id: 'reaper.harvest', pose: 'reaper.harvest',
      steps: 48, windup: 6, spans: [{ from: 6, to: 13, box: { ...WIDE, x0: -30, x1: 64, z: 26 } }], cancelFrom: 27, moves: [{ from: 1, to: 8, speed: 2.6 }],
      harm: 21, poiseHarm: 22, knockback: 24, hold: 7,
    },

    // ---- In the Big hand.
    /** Once round, at arm's length. */
    {
      ...great, id: 'reaper.circle', pose: 'reaper.circle',
      steps: 50, windup: 14, spans: [{ from: 14, to: 24, box: { ...WIDE, x0: -58, x1: 58, z: 27 } }], cancelFrom: 32, returns: 25,
      harm: 15, poiseHarm: 13, knockback: 18, stamina: 26, hold: 5,
    },
    /** Out as far as it goes, over all of them, and back with whoever is on it. */
    {
      ...great, id: 'reaper.gather', pose: 'reaper.gather', pulls: 27,
      steps: 54, windup: 14, spans: [{ from: 14, to: 19, box: { ...WIDE, x0: 0, x1: 78, z: 26 } }], cancelFrom: 34, returns: 24,
      harm: 22, poiseHarm: 15, knockback: 0, stamina: 26, moves: [{ from: 4, to: 14, speed: 3 }, { from: 20, to: 28, speed: -1.6 }], hold: 6,
    },
    /** From standing: everything he has, across all of the road. */
    {
      ...great, id: 'reaper.heavy', pose: 'reaper.heavy',
      steps: 74, windup: 32, spans: [{ from: 32, to: 39, box: { ...WIDE, x0: -20, x1: 68, z: 30 } }], cancelFrom: 55, returns: 45,
      harm: 30, poiseHarm: 34, knockback: 30, knocksDown: true, stamina: 36, moves: [{ from: 25, to: 34, speed: 2 }], hold: 8,
    },
  ],
  great: ['reaper.harvest', 'reaper.circle', 'reaper.gather', 'reaper.heavy'],
  hidden: true,
};
