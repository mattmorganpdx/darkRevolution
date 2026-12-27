import type { AttackDef, StrikeBox, WeaponDef } from '../types';

// Long and narrow: everything in a line, and nothing beside it. It is for getting in, and for whoever is best not stood next to.
const LINE: StrikeBox = { x0: 6, x1: 68, y0: 14, y1: 40, z: 5 };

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

export const spear: WeaponDef = {
  id: 'spear',
  name: 'Spear',
  attacks: [
    /** Out of a roll. It counts as the first cut of a chain, and lets go soon enough that a Hit pressed as it lands follows it. */
    { ...point, id: 'spear.lunge', pose: 'spear.lunge', steps: 34, windup: 8, spans: [{ from: 8, to: 14, box: LINE }], cancelFrom: 16, moves: [{ from: 1, to: 10, speed: 3 }] },
    /** Let go after Hit was held. The wind-up is `THRUST` in `tuning.ts`: he has drawn it back already. Only a pike is longer. */
    {
      ...point, id: 'spear.thrust', pose: 'spear.thrust',
      steps: 36, windup: 4, spans: [{ from: 4, to: 10, box: { ...LINE, x1: 76, z: 7 } }], cancelFrom: 20, moves: [{ from: 1, to: 7, speed: 3 }],
      harm: 17, poiseHarm: 18, knockback: 30, hold: 6,
    },
  ],
  great: ['spear.thrust'],
};
