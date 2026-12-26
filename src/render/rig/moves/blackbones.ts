// Every pose of the Blackbones, and the straw dummy's. As `elf.ts`.
import type { Key, Pose } from '../pose';
import type { Strike } from '../timing';

/** Hunched, knees bent, a knife low in front and one held back. */
export const KNIFER: Partial<Pose> = { lean: 22, bend: 20, nod: -24, y: -3, arm: -72, reach: 0.8, aim: 8, off: 8, offReach: 0.85, offAim: 62, nearX: -8, farX: 8 };
export const KNIFER_WALK: Partial<Pose> = { lean: 26, bend: 18, nod: -30, y: -3, arm: -110, reach: 0.85, aim: -24, off: -10, offReach: 0.8, offAim: 40 };

export const KNIFER_STRIKES: Record<string, Strike> = {
  'knifer.cuts': {
    // Both knives up and back, then one and the other.
    wind: [
      [0.3, { lean: 10, bend: 12, nod: -14, y: -7, turn: -0.8, arm: 132, reach: 0.9, aim: 112, off: 98, offReach: 0.9, offAim: 88, x: -4, nearX: -9, farX: 6 }],
      [0.88, { lean: 6, bend: 12, nod: -12, y: -8, turn: -1, arm: 138, reach: 0.9, aim: 124, off: 104, offReach: 0.9, offAim: 96, x: -6, nearX: -9, farX: 6 }],
    ],
    blows: [
      [
        [0, { lean: 32, bend: 16, nod: -28, y: -5, turn: 1, arm: -4, reach: 1, aim: -4, off: 96, offReach: 0.9, offAim: 96, x: 4, nearX: -11, farX: 12 }],
        [1, { lean: 38, bend: 16, nod: -30, y: -5, turn: 1, arm: -46, reach: 1, aim: -52, off: 100, offReach: 0.9, offAim: 100, x: 5, nearX: -11, farX: 12 }],
      ],
      [
        [0, { lean: 34, bend: 16, nod: -28, y: -5, turn: -0.6, arm: -100, reach: 0.9, aim: -60, off: 0, offReach: 1, offAim: 0, x: 6, nearX: -11, farX: 13 }],
        [1, { lean: 38, bend: 16, nod: -30, y: -5, turn: -0.8, arm: -112, reach: 0.9, aim: -70, off: -44, offReach: 1, offAim: -50, x: 7, nearX: -11, farX: 13 }],
      ],
    ],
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
      [0, { ...TWO, lean: 22, y: -4, arm: -2, reach: 1, aim: -14, x: 3, nearX: -11, farX: 12 }],
      [1, { ...TWO, lean: 32, y: -6, arm: -40, reach: 1, aim: -34, x: 4, nearX: -11, farX: 12 }],
    ]],
    rest: [[0.5, { ...TWO, lean: 32, y: -6, arm: -42, reach: 1, aim: -35, x: 4, nearX: -11, farX: 12 }]],
  },
  'blade.thrust': {
    wind: [
      [0.4, { ...TWO, lean: 0, y: -3, turn: -1, arm: 196, reach: 0.7, aim: 4, x: -4, nearX: -10, farX: 6 }],
      [0.9, { ...TWO, lean: -2, y: -4, turn: -1, arm: 194, reach: 0.8, aim: 2, x: -6, nearX: -10, farX: 6 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 24, y: -5, turn: 0.8, arm: 2, reach: 1, aim: 0, x: 4, nearX: -14, farX: 13 }],
      [1, { ...TWO, lean: 28, y: -5.5, turn: 1, arm: 1, reach: 1, aim: 0, x: 6, nearX: -15, farX: 14 }],
    ]],
    rest: [[0.4, { ...TWO, lean: 26, y: -5, turn: 1, arm: -2, reach: 0.95, aim: -2, x: 5, nearX: -14, farX: 13 }]],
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
  [0.55, { loose: 1, nearX: -5, nearY: 6, farX: 7, farY: 8, arm: 70, off: 80, offReach: 1, both: 0 }],
  [0.62, { y: -11, lean: 34, arm: -60, off: -50, both: 0 }],
  [0.75, { y: -10, lean: 32, both: 0 }],
  [1, {}],
];
