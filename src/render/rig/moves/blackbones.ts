// Every pose of the Blackbones, and the straw dummy's. As `elf.ts`.
import type { Key, Pose } from '../pose';
import type { Strike } from '../timing';

/** Hunched, knees bent, a knife low in front and one held back. */
export const KNIFER: Partial<Pose> = { lean: 22, bend: 20, nod: -24, y: -3, arm: -72, reach: 0.8, aim: 8, off: 8, offReach: 0.85, offAim: 62, nearX: -8, farX: 8 };
export const KNIFER_WALK: Partial<Pose> = { lean: 26, bend: 18, nod: -30, y: -3, arm: -110, reach: 0.85, aim: -24, off: -10, offReach: 0.8, offAim: 40 };

/** One knife and then the other, short: it has to come close. */
const CUTS: Strike['blows'] = [
  [
    [0, { lean: 28, bend: 16, nod: -26, y: -5, turn: 1, arm: -4, reach: 0.72, aim: -4, off: 96, offReach: 0.9, offAim: 96, x: -3, nearX: -13, farX: 9 }],
    [1, { lean: 34, bend: 16, nod: -28, y: -5, turn: 1, arm: -52, reach: 0.9, aim: -46, off: 100, offReach: 0.9, offAim: 100, x: -2, nearX: -13, farX: 9 }],
  ],
  [
    [0, { lean: 28, bend: 16, nod: -26, y: -5, turn: -0.6, arm: -110, reach: 0.9, aim: -60, off: 0, offReach: 0.72, offAim: 0, x: -3, nearX: -13, farX: 10 }],
    [1, { lean: 34, bend: 16, nod: -28, y: -5, turn: -0.8, arm: -118, reach: 0.9, aim: -70, off: -48, offReach: 0.9, offAim: -46, x: -2, nearX: -13, farX: 10 }],
  ],
];
const OPEN: Partial<Pose> = { lean: 36, bend: 18, nod: -20, y: -6, turn: 0, arm: -96, reach: 0.9, aim: -56, off: -74, offReach: 0.9, offAim: -40, x: -2, nearX: -13, farX: 10 };
/** Stands open, then hops out backwards. */
const HOP: readonly Key[] = [
  [0.2, OPEN],
  [0.4, OPEN],
  [0.52, { lean: 8, bend: 16, nod: -14, y: 3, arm: -40, off: -10, offAim: 40, nearX: -9, nearY: 7, farX: 6, farY: 5 }],
  [0.7, { lean: 12, bend: 18, nod: -18, y: 0, arm: -50, off: 0, offAim: 50, nearX: -9, nearY: 3, farX: 8, farY: 1 }],
  [0.8, { y: -7 }],
];

export const KNIFER_STRIKES: Record<string, Strike> = {
  'knifer.cuts': {
    // Both knives up and back, then one and the other.
    wind: [
      [0.3, { lean: 10, bend: 12, nod: -14, y: -7, turn: -0.8, arm: 132, reach: 0.9, aim: 112, off: 98, offReach: 0.9, offAim: 88, x: -4, nearX: -9, farX: 6 }],
      [0.88, { lean: 6, bend: 12, nod: -12, y: -8, turn: -1, arm: 138, reach: 0.9, aim: 124, off: 104, offReach: 0.9, offAim: 96, x: -6, nearX: -9, farX: 6 }],
    ],
    blows: CUTS,
    rest: HOP,
  },
  'knifer.dart': {
    // Down on its haunches with the knives crossed behind it, then a low run in.
    wind: [
      [0.25, { lean: 30, bend: 22, nod: -34, y: -10, turn: -0.6, arm: 158, reach: 0.9, aim: 160, off: 176, offReach: 0.8, offAim: 176, x: -5, nearX: -10, farX: 6 }],
      [0.56, { lean: 34, bend: 22, nod: -38, y: -11, turn: -0.8, arm: 160, reach: 0.95, aim: 164, off: 178, offReach: 0.85, offAim: 180, x: -7, nearX: -10, farX: 5 }],
      [0.72, { lean: 44, bend: 14, nod: -36, y: -6, turn: -0.4, arm: 150, reach: 0.95, aim: 150, off: 168, offReach: 0.9, offAim: 164, x: 0, nearX: -15, nearY: 5, farX: 12, farY: 2 }],
      [0.88, { lean: 38, bend: 14, nod: -32, y: -5, turn: -0.8, arm: 136, reach: 0.95, aim: 128, off: 110, offReach: 0.9, offAim: 104, x: -2, nearX: 10, nearY: 3, farX: -13, farY: 4 }],
    ],
    blows: CUTS,
    rest: HOP,
  },
};

/** Upright and square, the long sword in both hands. */
export const BLADE: Partial<Pose> = { lean: 2, nod: 2, y: -0.5, arm: -48, reach: 0.72, aim: 66, both: 1, hold: -8, nearX: -7, farX: 7 };
export const BLADE_WALK: Partial<Pose> = { lean: 5, arm: -52, reach: 0.68, aim: 76, both: 1, hold: -8 };

const TWO = { both: 1, hold: -8 } as const;
export const BLADE_STRIKES: Record<string, Strike> = {
  'blade.overhead': {
    wind: [
      [0.3, { ...TWO, lean: -4, nod: -4, arm: 84, reach: 0.9, aim: 96, x: -2 }],
      [0.6, { ...TWO, lean: -12, nod: -6, y: 1, arm: 98, reach: 0.92, aim: 142, x: -4, nearX: -8, farX: 5 }],
      [0.9, { ...TWO, lean: -15, nod: -6, y: 1.5, arm: 100, reach: 0.92, aim: 150, x: -5, nearX: -8, farX: 5 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 22, y: -4, arm: -2, reach: 0.68, aim: -10, x: -3, nearX: -14, farX: 9 }],
      [1, { ...TWO, lean: 32, y: -6, arm: -44, reach: 0.9, aim: -31, x: -3, nearX: -14, farX: 9 }],
    ]],
    rest: [[0.5, { ...TWO, lean: 32, y: -6, arm: -46, reach: 0.9, aim: -32, x: -3, nearX: -14, farX: 9 }]],
  },
  'blade.thrust': {
    wind: [
      [0.4, { ...TWO, lean: 0, y: -3, turn: -1, arm: 12, reach: -0.6, aim: 3, x: -4, nearX: -10, farX: 6 }],
      [0.9, { ...TWO, lean: -2, y: -4, turn: -1, arm: 12, reach: -0.75, aim: 1, x: -6, nearX: -10, farX: 6 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 24, y: -5, turn: 0.8, arm: 2, reach: 0.85, aim: 0, x: -1, nearX: -17, farX: 9 }],
      [1, { ...TWO, lean: 28, y: -5.5, turn: 1, arm: 1, reach: 0.95, aim: 0, x: 0, nearX: -17, farX: 9 }],
    ]],
    rest: [[0.4, { ...TWO, lean: 26, y: -5, turn: 1, arm: -2, reach: 0.9, aim: -2, x: 0, nearX: -17, farX: 9 }]],
  },
};
/** The sword upright before it, the flat towards whoever is there. */
export const GUARD: Partial<Pose> = { lean: 6, y: -3, nod: 6, arm: -16, reach: 0.74, aim: 97, both: 1, hold: -8, nearX: -9, farX: 8 };

export const BONES_HURT: readonly Key[] = [
  [0, { lean: -24, bend: -8, nod: -20, x: -4, arm: -4, reach: 0.95, aim: 60, off: 24, offReach: 0.95, offAim: 80, both: 0 }],
  [0.45, { lean: -16, nod: -6, x: -4, arm: -36, reach: 0.85, aim: 44, off: -20, both: 0 }],
  [1, {}],
];
export const BONES_STAGGER: readonly Key[] = [
  [0, { lean: -22, nod: -24, x: -4, arm: 10, reach: 0.95, aim: 70, off: 30, offReach: 0.95, both: 0 }],
  [0.18, { lean: 24, bend: 20, nod: 28, y: -6, arm: -88, reach: 1, aim: -38, off: -94, offReach: 1, offAim: -50, both: 0, nearX: -8, farX: 7 }],
  [0.88, { lean: 27, bend: 22, nod: 30, y: -7, arm: -88, reach: 1, aim: -40, off: -94, offReach: 1, offAim: -52, both: 0, nearX: -8, farX: 7 }],
  [1, {}],
];
/** Out of the ground, hands first. How high it has come is in `../blackbones.ts`. */
export const CLIMB: readonly Key[] = [
  [0, { lean: 6, arm: 84, reach: 1, aim: 60, off: 70, offReach: 1, both: 0 }],
  [0.5, { arm: 60, reach: 1, aim: 30, off: 30, offReach: 1, both: 0, lean: 30 }],
  [0.8, { y: -7, lean: 34, both: 0 }],
  [1, {}],
];
/** Down from above, and a landing on bent knees. */
export const DROP: readonly Key[] = [
  [0, { loose: 1, nearX: -5, nearY: 6, farX: 7, farY: 9, arm: 60, off: 70, offReach: 1, both: 0 }],
  [0.68, { loose: 1, nearX: -5, nearY: 6, farX: 7, farY: 8, arm: 70, off: 80, offReach: 1, both: 0 }],
  [0.72, { y: -11, lean: 34, arm: -60, off: -50, both: 0 }],
  [0.84, { y: -10, lean: 32, both: 0 }],
  [1, {}],
];
