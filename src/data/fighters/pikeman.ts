import type { FighterDef, StrikeSpan } from '../types';

/** For `src/sim/ai/pikeman.ts`. Distances are along the road, from the middle of one to the middle of the other; times are in steps. */
export const PIKEMAN = {
  /** From where he lowers it, and where he goes to do so. */
  lowers: { from: 46, to: 112 },
  stands: 92,
  /** Nearer than this he is past the point, and is shoved off. */
  shoves: 40,
  /** How well he lines up across the road first. */
  aim: 5,
  /** How long it takes him to turn round to somebody behind him. */
  turns: 55,
};

/** The point of the pike: well past the end of the elf's spear, and nothing nearer than that. A jab every so often, for as long as it is held level. */
const JABS = { from: 42, every: 30, count: 4 };
const point = (blow: number): StrikeSpan => ({
  blow,
  from: JABS.from + blow * JABS.every,
  to: JABS.from + (blow + 1) * JABS.every,
  box: { x0: 50, x1: 80, y0: 18, y1: 36, z: 5 },
});
const RAISES = JABS.from + JABS.count * JABS.every;

export const pikeman: FighterDef = {
  id: 'pikeman',
  name: 'Pikeman',
  health: 60,
  mild: { health: 0.6 },
  speed: { along: 0.75, across: 0.55 },
  poise: 26,
  staggers: 80,
  size: { width: 18, height: 46, depth: 8 },
  takes: { crush: 1.5, pierce: 0.6 },
  attacks: [
    // Lowers it, and walks it down the road. He cannot turn until he has raised it again.
    {
      id: 'pikeman.level',
      steps: RAISES + 44,
      windup: JABS.from,
      spans: Array.from({ length: JABS.count }, (_, i) => point(i)),
      harm: 11,
      kind: 'pierce',
      poiseHarm: 10,
      knockback: 34,
      knocksDown: false,
      through: true,
      catches: true,
      stamina: 0,
      moves: [{ from: JABS.from, to: RAISES, speed: 0.45 }],
      cancelFrom: RAISES + 44,
      pose: 'pikeman.level',
      hold: 3,
      mild: 0.44,
    },
    // The butt end, for somebody who has come past the point.
    {
      id: 'pikeman.shove',
      steps: 78,
      windup: 34,
      spans: [{ from: 34, to: 39, box: { x0: 0, x1: 36, y0: 6, y1: 36, z: 7 } }],
      harm: 11,
      kind: 'crush',
      poiseHarm: 14,
      knockback: 46,
      knocksDown: false,
      through: true,
      stamina: 0,
      moves: [{ from: 30, to: 36, speed: 1.4 }],
      cancelFrom: 78,
      pose: 'pikeman.shove',
      hold: 4,
      mild: 0.44,
    },
  ],
  weapons: [],
  mind: 'pikeman',
  waits: { ring: 100, rest: 60 },
  rig: 'pikeman',
  leavesPile: true,
  sparks: 12,
};
