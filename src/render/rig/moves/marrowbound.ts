// Every pose of the Marrowbound. As `elf.ts`. `long` is how much of its chain is paid out, and `edge` how much of the
// rest hangs down between the hand and the iron: 0 is taut.
import type { Key, Pose } from '../pose';
import type { Strike } from '../timing';

/** Bent under the piece of wall it still carries, the chain dragging from one hand. */
export const MARROWBOUND: Partial<Pose> = { lean: 26, bend: 26, nod: -26, y: -3, arm: -58, reach: 0.86, aim: -48, long: 0.3, edge: 0.5, off: -100, offReach: 0.8, nearX: -11, farX: 10 };
export const MARROWBOUND_WALK: Partial<Pose> = { lean: 32, bend: 24, nod: -30, arm: -76, aim: -62, long: 0.28 };

const TWO = { off: 40, offReach: 0.9 } as const;
export const MARROWBOUND_STRIKES: Record<string, Strike> = {
  'marrowbound.lash': {
    // The chain goes back over the shoulder, hangs there while it leans away, and comes down along the road.
    wind: [
      [0.22, { lean: 12, bend: 12, nod: -10, arm: -150, reach: 0.9, aim: -156, long: 0.6, edge: 0.4, off: -30, offReach: 0.8, x: -3 }],
      [0.5, { lean: -8, bend: -4, nod: -6, y: 0, arm: 122, reach: 0.95, aim: 158, long: 0.8, edge: 0.7, off: 24, offReach: 0.95, x: -6, nearX: -12, farX: 8 }],
      [0.9, { lean: -18, bend: -8, nod: -8, y: 1, arm: 130, reach: 1, aim: 172, long: 0.9, edge: 0.9, off: 34, offReach: 1, x: -8, nearX: -12, farX: 8 }],
    ],
    blows: [[
      [0, { lean: 30, bend: 16, nod: -22, y: -5, turn: 1, arm: 2, reach: 0.95, aim: -14, long: 0.98, edge: 0, off: -140, offReach: 0.8, x: 2, nearX: -17, farX: 13 }],
      [1, { lean: 40, bend: 18, nod: -28, y: -8, turn: 1, arm: -26, reach: 1, aim: -14, long: 0.98, edge: 0, off: -150, offReach: 0.8, x: 2, nearX: -17, farX: 13 }],
    ]],
    // It lies there. Then he hauls it in.
    rest: [
      [0.5, { lean: 42, bend: 20, nod: -26, y: -9, turn: 1, arm: -34, reach: 1, aim: -12, long: 0.98, edge: 0.2, off: -120, offReach: 0.8, x: 2, nearX: -17, farX: 13 }],
      [0.72, { lean: 14, bend: 18, nod: -14, y: -4, turn: -0.4, arm: -90, reach: 0.6, aim: -16, long: 0.6, edge: 0.3, off: -40, offReach: 0.8, nearX: -14, farX: 11 }],
    ],
  },
  'marrowbound.round': {
    // Whirled in a ring over its head, faster and faster.
    wind: [
      [0.2, { lean: 4, bend: 8, nod: -8, arm: 78, reach: 0.9, aim: 12, long: 0.42, edge: 0.25, ...TWO }],
      [0.35, { lean: 2, bend: 8, nod: -8, arm: 84, reach: 1, aim: 8, long: -0.42, edge: 0.25, ...TWO }],
      [0.5, { lean: 0, bend: 6, nod: -8, arm: 80, reach: 1, aim: 10, long: 0.44, edge: 0.2, ...TWO }],
      [0.62, { lean: 0, bend: 6, nod: -8, arm: 86, reach: 1, aim: 8, long: -0.44, edge: 0.2, ...TWO }],
      [0.74, { lean: -2, bend: 6, nod: -8, arm: 82, reach: 1, aim: 10, long: 0.46, edge: 0.15, ...TWO }],
      [0.9, { lean: -4, bend: 4, nod: -8, y: -2, arm: 96, reach: 1, aim: 8, long: -0.46, edge: 0.15, off: 60, offReach: 0.9 }],
    ],
    blows: [[
      [0, { lean: 16, bend: 12, nod: -16, y: -7, turn: 1, arm: -10, reach: 0.95, aim: -8, long: 0.5, edge: 0, off: 170, offReach: 0.9, nearX: -16, farX: 14 }],
      [0.5, { lean: 16, bend: 12, nod: -16, y: -8, turn: 0, arm: -60, reach: 0.5, aim: -4, long: -0.62, edge: 0, off: 120, offReach: 0.8, nearX: -16, farX: 14 }],
      [1, { lean: 18, bend: 12, nod: -16, y: -8, turn: 0.6, arm: -20, reach: 0.9, aim: -14, long: 0.52, edge: 0.1, off: -160, offReach: 0.9, nearX: -16, farX: 14 }],
    ]],
    rest: [[0.45, { lean: 32, bend: 20, nod: -14, y: -8, arm: -50, reach: 0.95, aim: -40, long: 0.4, edge: 0.5, off: -110, offReach: 0.9, nearX: -15, farX: 13 }]],
  },
};

/** Up in the wall by its wrists, its head down and its feet off the ground. */
export const HUNG: Partial<Pose> = { loose: 1, y: 13, lean: 4, bend: 8, nod: 44, arm: 118, reach: 0.95, off: 62, offReach: 0.95, aim: -84, long: 0.42, edge: 0.4, nearX: -4, nearY: 0, farX: 3, farY: 2 };
/** It pulls, and pulls again, and comes down on bent knees. */
export const TEAR: readonly Key[] = [
  [0, HUNG],
  [0.16, { ...HUNG, lean: 20, bend: 20, nod: -20, arm: 132, off: 90 }],
  [0.28, { ...HUNG, lean: 2, nod: -6 }],
  [0.44, { ...HUNG, lean: 32, bend: 24, nod: -30, arm: 146, off: 120 }],
  [0.54, { ...HUNG, lean: 6, nod: -10 }],
  [0.64, { ...HUNG, lean: 42, bend: 24, nod: -34, arm: 150, off: 140, y: 14 }],
  [0.76, { lean: 48, bend: 26, nod: -20, y: -13, arm: -60, off: -50, offReach: 0.95, aim: -50 }],
  [0.88, { lean: 44, bend: 26, nod: -24, y: -11 }],
  [1, {}],
];
/** Onto its knees, then away backwards by the slab on its back, and up. */
export const HAULED: readonly Key[] = [
  [0, { lean: -18, nod: -20, arm: 10, reach: 1, off: 30, offReach: 1 }],
  [0.16, { lean: 40, bend: 30, nod: 40, y: -15, arm: -86, reach: 0.9, off: -92, offReach: 0.9, nearX: -13, farX: 4 }],
  [0.3, { lean: 42, bend: 30, nod: 44, y: -15, arm: -86, reach: 0.9, off: -92, offReach: 0.9, nearX: -13, farX: 4 }],
  [0.42, { lean: 34, bend: 34, nod: 40, y: -6, arm: -20, reach: 1, off: -30, offReach: 1, aim: -14, long: 0.7, nearX: 15, farX: 19 }],
  [0.76, { lean: 34, bend: 34, nod: 44, y: -4, arm: -24, reach: 1, off: -36, offReach: 1, aim: -14, long: 0.7, nearX: 14, farX: 18 }],
  [0.94, HUNG],
  [1, HUNG],
];
