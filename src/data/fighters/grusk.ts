import type { AttackDef, FighterDef } from '../types';

/** For `src/sim/ai/grusk.ts`. Distances are along the road, from the middle of one to the middle of the other. */
export const GRUSK = {
  /** Nearer than this he may stamp. */
  stamp: 46,
  stamps: 0.5,
  /** The farthest he begins each from. */
  sweep: 68,
  chop: 86,
  /** From here on he may charge, with this much road at least to run on. Not twice running, or it would be nothing but running, unless he has been kept waiting so many steps. */
  charge: { from: 54, road: 90, again: 300 },
  /** How well he lines up across the road first. The sweep is wide enough for less. */
  aim: 6,
  sweepAim: 16,
  /** Where he stands between attacks. */
  near: 54,
};

const his = { through: true, stamina: 0, knocksDown: true } as const;
/** Shorter than the spear: from its longest reach nothing of him but the axe's own length comes this far. */
const wide = { x0: -30, x1: 66, y0: 6, y1: 56, z: 22 };
const sweep = { ...his, kind: 'cut', harm: 32, mild: 0.75, poiseHarm: 30, knockback: 44, hold: 7 } as const;

/** Each hits for fewer steps than a roll is safe for, so that a roll always gets through. */
const attacks: AttackDef[] = [
  {
    ...sweep,
    id: 'grusk.sweep',
    steps: 112,
    windup: 48,
    spans: [{ from: 48, to: 55, box: wide }],
    moves: [{ from: 42, to: 48, speed: 1 }],
    cancelFrom: 112,
    pose: 'grusk.sweep',
  },
  // His second phase: round once, and back again with a step after whoever backed away.
  {
    ...sweep,
    id: 'grusk.sweeps',
    steps: 154,
    windup: 48,
    spans: [{ from: 48, to: 55, box: wide }, { from: 92, to: 99, box: wide, blow: 1 }],
    moves: [{ from: 42, to: 48, speed: 1 }, { from: 76, to: 92, speed: 1.6 }],
    cancelFrom: 154,
    pose: 'grusk.sweeps',
  },
  // Straight down, and it sticks.
  {
    ...his,
    id: 'grusk.chop',
    steps: 156,
    windup: 62,
    spans: [{ from: 62, to: 67, box: { x0: 8, x1: 90, y0: 0, y1: 90, z: 9 } }],
    harm: 39,
    mild: 0.9,
    kind: 'cut',
    poiseHarm: 40,
    knockback: 40,
    moves: [],
    cancelFrom: 156,
    pose: 'grusk.chop',
    hold: 10,
  },
  {
    ...his,
    id: 'grusk.charge',
    steps: 142,
    windup: 58,
    spans: [{ from: 58, to: 100, box: { x0: 0, x1: 38, y0: 0, y1: 70, z: 11 } }],
    harm: 21,
    kind: 'crush',
    poiseHarm: 30,
    knockback: 60,
    moves: [{ from: 58, to: 100, speed: 5.4 }, { from: 100, to: 110, speed: 1.5 }],
    passes: true,
    charges: true,
    onRock: 'staggers',
    cancelFrom: 142,
    pose: 'grusk.charge',
    hold: 8,
  },
  {
    ...his,
    id: 'grusk.stamp',
    steps: 88,
    windup: 42,
    spans: [{ from: 42, to: 47, box: { x0: -46, x1: 46, y0: 0, y1: 10, z: 24 } }],
    harm: 15,
    kind: 'crush',
    poiseHarm: 30,
    knockback: 50,
    moves: [],
    cancelFrom: 88,
    pose: 'grusk.stamp',
    hold: 6,
  },
];

export const grusk: FighterDef = {
  id: 'grusk',
  name: 'Grusk the Toll-Taker',
  health: 2300,
  mild: { health: 0.84 },
  speed: { along: 0.9, across: 0.7 },
  poise: 180,
  poiseReturns: 900,
  staggers: 190,
  staggerTakes: 1.5,
  steady: true,
  size: { width: 44, height: 90, depth: 16 },
  takes: { cut: 1.38, crush: 0.9 },
  attacks,
  weapons: [],
  mind: 'grusk',
  waits: { ring: 60, rest: 30 },
  rig: 'grusk',
  boss: true,
  roar: { steps: 100, at: 46, radius: 170, push: 80 },
  phases: [{ below: 0.5, speed: 1.35, windup: 0.85, rest: 0.55 }],
  // To his knees, and then on his face.
  falls: { steps: 600, lands: [34, 112] },
  sparks: 200,
};
