// Every pose of Grusk. As `elf.ts`, in his own units: twice as large in pixels.
import { fighters } from '../../../data/fighters';
import type { Key, Pose } from '../pose';
import type { Strike } from '../timing';

const TWO = { both: 1 } as const;

/** Hunched under what he carries, the axe held up before him. */
export const STANCE: Partial<Pose> = { ...TWO, lean: 18, bend: 18, nod: -6, y: -1.6, arm: -42, reach: 0.86, aim: 50, hold: -9, nearX: -11, farX: 11 };
export const WALK: Partial<Pose> = { ...TWO, lean: 22, bend: 18, nod: -10, arm: -46, reach: 0.86, aim: 54, hold: -9 };

/** Held close and upright, the blade edge on. */
export const UNDER_THE_ARCH: Partial<Pose> = { ...TWO, lean: 16, bend: 16, nod: -4, arm: -40, reach: 0.72, aim: 88, hold: -9, edge: 0.4, nearX: -8, farX: 8 };

/** The axe held out flat, for going round with. */
const ROUND: Partial<Pose> = { ...TWO, lean: 14, bend: 6, nod: -8, y: -3, turn: 0.6, arm: -28, reach: 0.72, aim: -3, grip: 9, hold: -7, edge: 1, nearX: -11, farX: 11 };
/** Turned right away, with the axe far out behind him and low. */
const COILED: Partial<Pose> = { ...ROUND, yaw: -158, lean: 20, y: -4.5, turn: 0, arm: -34, reach: 0.95, aim: 4, grip: 0, hold: -11 };
const STUCK: Partial<Pose> = { ...TWO, lean: 42, bend: 14, nod: -30, y: -3.5, turn: 0.4, arm: -48, reach: 0.93, aim: -3, grip: 2, hold: -8, x: 0, nearX: -11, farX: 12 };
/** Head down behind the shoulder, the axe trailing. */
const RAM: Partial<Pose> = { lean: 46, bend: 22, nod: -34, y: -4, turn: 1, arm: -164, reach: 0.85, aim: -172, off: -30, offReach: 0.5, both: 0, edge: -1, under: 1, trail: 30 };

/** Held away behind him in one hand, the blade up. */
const BEHIND: Partial<Pose> = { both: 0, arm: -156, reach: 0.95, aim: -174, under: 1 };

export const STRIKES: Record<string, Strike> = {
  // Low and wound up like a spring, his back to you.
  'grusk.sweep': {
    wind: [[0.14, { ...ROUND, yaw: -30, lean: 10 }], [0.24, { ...COILED, yaw: -138, lean: 14, y: -2 }], [0.62, COILED], [0.9, { ...COILED, yaw: -168, y: -5.5 }]],
    blows: [[[0, ROUND], [0.15, { ...ROUND, yaw: 14 }], [1, { ...ROUND, yaw: 118, turn: 0 }]]],
    rest: [[0.12, { ...ROUND, yaw: 142, lean: 20, y: -4 }], [0.56, { ...ROUND, yaw: 138, lean: 22, y: -4.5 }], [0.66, { ...ROUND, yaw: 20, lean: 16 }]],
  },
  // The same, and then once more round on his heel.
  'grusk.sweeps': {
    wind: [[0.14, { ...ROUND, yaw: -30, lean: 10 }], [0.24, { ...COILED, yaw: -138, lean: 14, y: -2 }], [0.62, COILED], [0.9, { ...COILED, yaw: -168, y: -5.5 }]],
    blows: [
      [[0, ROUND], [0.15, { ...ROUND, yaw: 14 }], [1, { ...ROUND, yaw: 150, turn: 0, y: -5 }]],
      [[0, { ...ROUND, yaw: 360 }], [0.15, { ...ROUND, yaw: 374 }], [1, { ...ROUND, yaw: 478, turn: 0 }]],
    ],
    rest: [[0.12, { ...ROUND, yaw: 500, lean: 22, y: -5 }], [0.56, { ...ROUND, yaw: 498, lean: 26, y: -6 }], [0.68, { ...ROUND, yaw: 380, lean: 18 }], [1, { yaw: 360 }]],
  },
  // As tall as he can make himself, the axe over everything.
  'grusk.chop': {
    wind: [
      [0.3, { ...TWO, lean: 2, bend: 2, nod: 0, arm: 40, reach: 0.8, aim: 92, hold: -10, x: -1 }],
      [0.55, { ...TWO, lean: -12, bend: -4, nod: 4, y: 0.5, arm: 88, reach: 0.96, aim: 112, hold: -10, x: -3, nearX: -8, farX: 6 }],
      [0.92, { ...TWO, lean: -17, bend: -8, nod: 8, y: 0.8, arm: 92, reach: 1, aim: 122, hold: -10, x: -4, nearX: -8, farX: 6, farY: 3 }],
    ],
    blows: [[[0, STUCK], [1, { ...STUCK, lean: 44, y: -4.5 }]]],
    // It is in the ground. He heaves at it, and heaves again.
    rest: [
      [0.24, { ...STUCK, lean: 44, y: -4.5 }],
      [0.32, { ...STUCK, lean: 30, y: -3, x: -2, reach: 1 }],
      [0.4, { ...STUCK, lean: 44, y: -4.5 }],
      [0.52, { ...STUCK, lean: 28, y: -3, x: -2, reach: 1 }],
      [0.6, { ...STUCK, lean: 42, y: -4.5 }],
      [0.74, { ...STUCK, lean: 22, y: -2, x: -3, reach: 1 }],
      [0.84, { ...TWO, lean: -4, arm: 10, reach: 0.9, aim: 60, x: -3 }],
    ],
  },
  // Down behind one shoulder, a foot pawing at the road.
  'grusk.charge': {
    wind: [
      [0.24, { ...RAM, lean: 40, x: -3, nearX: -12, farX: 9 }],
      [0.38, { ...RAM, x: -4, nearX: -4, nearY: 5, farX: 9 }],
      [0.48, { ...RAM, x: -4, nearX: -14, farX: 9 }],
      [0.6, { ...RAM, x: -4, nearX: -4, nearY: 5, farX: 9 }],
      [0.7, { ...RAM, x: -4, nearX: -15, farX: 9 }],
      [0.94, { ...RAM, lean: 52, y: -6, x: -6, nearX: -15, farX: 8 }],
    ],
    // His feet are seen to in `../grusk.ts`.
    blows: [[[0, RAM], [1, RAM]]],
    rest: [[0.12, { ...RAM, lean: 10, bend: 4, y: -4, x: -4, nearX: -6, farX: 14 }], [0.45, { lean: 34, bend: 18, nod: 6, y: -4, both: 0, arm: -84, reach: 0.95, aim: -20, off: -88, offReach: 0.7, nearX: -10, farX: 9 }], [0.75, { lean: 30, bend: 18, nod: 2, y: -3.4, both: 0, arm: -84, reach: 0.95, aim: -20, off: -88, offReach: 0.7, nearX: -10, farX: 9 }]],
  },
  // One knee as high as it goes, arms out wide.
  'grusk.stamp': {
    wind: [
      [0.4, { ...BEHIND, lean: -4, bend: -2, nod: 4, y: 0.4, off: 40, offReach: 0.95, nearX: -3, farX: 13, farY: 7 }],
      [0.6, { ...BEHIND, lean: -13, bend: -4, nod: 10, y: 1, off: 54, offReach: 1, x: -1, nearX: -3, farX: 15, farY: 12 }],
      [0.93, { ...BEHIND, lean: -17, bend: -4, nod: 12, y: 1.2, off: 60, offReach: 1, x: -2, nearX: -3, farX: 15, farY: 14 }],
    ],
    blows: [[[0, { lean: 30, bend: 14, nod: -6, y: -5.5, ...BEHIND, off: -20, offReach: 0.9, nearX: -10, farX: 11 }], [1, { lean: 33, bend: 16, nod: -4, y: -6.5, ...BEHIND, off: -30, offReach: 0.9, nearX: -10, farX: 11 }]]],
    rest: [[0.45, { lean: 32, bend: 16, nod: -4, y: -6, ...BEHIND, off: -40, offReach: 0.9, nearX: -10, farX: 11 }]],
  },
};

/** Down on one knee, hanging on to the axe that he leans on. Of the whole of a stagger. */
const KNEELS: Partial<Pose> = { lean: 26, bend: 26, nod: 34, y: -8, both: 1, hold: -4, arm: 6, reach: 0.72, aim: 91, grip: 4, nearX: -12, farX: 7 };
export const KNEEL: readonly Key[] = [
  [0, { lean: -20, bend: -8, nod: -24, x: -4, arm: 20, reach: 0.95, aim: 80, off: 40, offReach: 0.95, both: 0, nearX: -9, farX: 8, farY: 2 }],
  [0.07, { lean: -12, bend: 0, nod: -10, x: -4, y: -2, arm: 0, reach: 0.95, aim: 86, off: 20, offReach: 0.95, both: 0, nearX: -11, farX: 7 }],
  [0.15, { ...KNEELS, y: -9 }],
  [0.2, KNEELS],
  [0.88, KNEELS],
  [1, {}],
];

/** Breath drawn in, low; then all of it let out. Times are of the wind-up, and of what follows. */
export const BREATH: readonly Key[] = [
  [0, {}],
  [0.45, { lean: 34, bend: 26, nod: 20, y: -5.5, both: 0, arm: -120, reach: 0.75, aim: 30, off: -60, offReach: 0.6, nearX: -10, farX: 9 }],
  [0.85, { lean: 38, bend: 28, nod: 24, y: -6.5, both: 0, arm: -126, reach: 0.75, aim: 28, off: -60, offReach: 0.55, nearX: -10, farX: 9 }],
  [1, { lean: -14, bend: -10, nod: -8, y: 0.6, both: 0, arm: 128, reach: 1, aim: 104, off: 30, offReach: 1, nearX: -10, farX: 10 }],
];
export const ROARS: readonly Key[] = [
  [0, BREATH[3][1]],
  [0.62, { ...BREATH[3][1], lean: -17, nod: -12 }],
  [1, {}],
];

/** Planting himself at the end of his way in, and a shout. */
export const PLANTS: readonly Key[] = [
  [0, {}],
  [0.36, { ...BREATH[2][1], y: -4 }],
  [0.44, BREATH[3][1]],
  [0.82, ROARS[1][1]],
  [1, {}],
];

/** How many steps his fall takes until he lies still, and when he hits the ground. */
const [knees, lands] = fighters.get('grusk').falls!.lands;
export const FALL = { steps: 140, knees, lands };
const SAGS: Partial<Pose> = { lean: 10, bend: 14, nod: 26, y: -10, both: 0, arm: -84, reach: 0.9, off: -96, offReach: 0.9, nearX: -12, farX: -9 };
const FACE_DOWN: Partial<Pose> = { spin: -87, y: -9, x: 6, loose: 1, lean: 0, bend: 0, nod: -14, both: 0, arm: 60, reach: 0.9, off: 30, offReach: 0.9, nearX: -2, farX: 2, farY: 2 };
/** Struck upright, to his knees, a long sway, and then like a tree. */
export const FALLS: readonly Key[] = [
  [0, { lean: -22, bend: -12, nod: -30, x: -3, both: 0, arm: 30, reach: 1, off: 60, offReach: 1, nearX: -9, farX: 8 }],
  [12 / 140, { lean: -16, bend: -8, nod: -24, x: -4, both: 0, arm: 10, reach: 1, off: 40, offReach: 1, nearX: -9, farX: 8 }],
  [knees / 140, SAGS],
  [56 / 140, { ...SAGS, lean: 2, nod: 14, x: -1 }],
  [80 / 140, { ...SAGS, lean: 16, nod: 30, x: 1 }],
  [lands / 140, FACE_DOWN],
  [(lands + 6) / 140, { ...FACE_DOWN, y: -7.4 }],
  [(lands + 14) / 140, FACE_DOWN],
];
