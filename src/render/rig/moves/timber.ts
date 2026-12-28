// Every pose of the three of the Thornwood. As `elf.ts`, but they are no men, and of a pose's numbers these mean something
// else here:
//
//   The Twigling: `y` is how high its bundle hangs, `lean` tips it forward; `edge` spreads its twigs, 0 to 1; `reach` is how
//   far its legs are thrown out before it, 0 to 1; `grip` is how far round it is in its stride.
//   The Briar: `lean` bends all of it; `arm` and `off` are where its two long canes set out, `aim` and `offAim` how far they
//   bend on from there, `reach` and `offReach` how much of them is seen; `edge` is how far the thorn on the near one is out.
//   The Stumpback is posed as anybody; `edge` is how far it is up: at 0 it is a stump by the road, and nothing else.
import type { Key, Pose } from '../pose';
import type { Strike } from '../timing';

// ---- The Twigling

export const TWIGLING: Partial<Pose> = { lean: 0, edge: 0.45, reach: 0, y: 0 };
const SUNK: Partial<Pose> = { y: -5, lean: -14, edge: 0, reach: 0 };
const FLIES: Partial<Pose> = { y: 13, lean: 6, edge: 1, reach: 1, loose: 1 };
export const TWIGLING_STRIKES: Record<string, Strike> = {
  'twigling.leap': {
    // Down on its legs, everything drawn in; and then all of it at once.
    wind: [[0.35, { ...SUNK, y: -4, edge: 0.15 }], [0.86, { ...SUNK, x: -4 }]],
    blows: [[[0, { ...FLIES, y: 5, lean: -16 }], [0.3, { ...FLIES, y: 15 }], [0.62, FLIES], [1, { y: 3, lean: 22, edge: 1, reach: 0.9, loose: 1 }]]],
    // It missed: on its face in the leaves, and a while finding its legs.
    rest: [[0.1, { y: -6, lean: 40, edge: 0.6, reach: 0.6 }], [0.62, { y: -6, lean: 34, edge: 0.3, reach: 0.4 }], [0.8, { y: -2, lean: -8, edge: 0.5 }]],
  },
};
export const TWIGLING_HOLDS: Partial<Pose> = { y: 0, lean: 8, edge: 0.8, reach: 1, loose: 1 };
export const TWIGLING_REELS: readonly Key[] = [[0, { y: 2, lean: -40, edge: 1, reach: 0.6, loose: 1 }], [0.2, { y: -5, lean: -76, edge: 0.7, reach: 0.5, loose: 1 }], [0.76, { y: -5, lean: -70, edge: 0.4, reach: 0.4, loose: 1 }], [1, {}]];
export const TWIGLING_FALLS: readonly Key[] = [[0, { y: 3, lean: -50, edge: 1, reach: 0.7, loose: 1 }], [0.3, { y: -7, lean: -20, edge: 1.4, reach: 0.2, loose: 1 }], [1, { y: -9, lean: -6, edge: 1.7, reach: 0, loose: 1 }]];
export const TWIGLING_CLIMBS: readonly Key[] = [[0, { y: -20, edge: 0 }], [0.5, { y: -8, edge: 0.9, lean: -20 }], [0.75, { y: 2, edge: 1 }], [1, {}]];

// ---- The Briar

export const BRIAR: Partial<Pose> = { lean: 0, y: 0, arm: 34, aim: -62, reach: 0.9, off: 118, offAim: 60, offReach: 0.8, edge: 0 };
const BENT: Partial<Pose> = { x: -5, lean: -24, arm: 112, aim: 74, reach: 1.1, off: 10, offAim: -30, offReach: 0.9 };
export const BRIAR_STRIKES: Record<string, Strike> = {
  'briar.throw': {
    // A bough bent back, further and further, with a thorn as long as a hand at the end of it.
    wind: [[0.3, { x: -2, lean: -8, arm: 92, aim: 20, reach: 1, off: 60, offAim: -20, edge: 0.5 }], [0.66, { ...BENT, edge: 1 }], [0.94, { ...BENT, x: -7, lean: -30, arm: 122, aim: 84, edge: 1 }]],
    blows: [[[0, { x: 4, lean: 20, arm: 24, aim: -26, reach: 1.15, off: 150, offAim: 40, edge: 0 }], [1, { x: 5, lean: 26, arm: -6, aim: -44, reach: 1.1, off: 160, offAim: 40, edge: 0 }]]],
    rest: [[0.3, { x: 3, lean: 20, arm: -18, aim: -50, reach: 1, off: 150, offAim: 40 }], [0.6, { x: 0, lean: -5, arm: 50, aim: -40, reach: 0.95 }]],
  },
  'briar.sow': {
    // Both canes high, and then down into the ground to the elbow.
    wind: [[0.4, { y: 2, lean: -10, arm: 100, aim: 6, reach: 1.1, off: 84, offAim: -6, offReach: 1.1 }], [0.88, { y: 3, lean: -16, arm: 108, aim: 10, reach: 1.15, off: 78, offAim: -10, offReach: 1.15 }]],
    blows: [[[0, { y: -4, x: 3, lean: 28, arm: -18, aim: -64, reach: 1, off: -8, offAim: -76, offReach: 1 }], [1, { y: -6, x: 3, lean: 32, arm: -26, aim: -62, reach: 1, off: -16, offAim: -72, offReach: 1 }]]],
    rest: [[0.55, { y: -6, x: 3, lean: 32, arm: -26, aim: -62, reach: 1, off: -16, offAim: -72, offReach: 1 }], [0.75, { y: 0, lean: 4, arm: 40, aim: -30, reach: 0.95, off: 90, offAim: 20 }]],
  },
};
export const BRIAR_REELS: readonly Key[] = [[0, { x: -6, lean: -30, arm: 80, aim: 60, off: 140, offAim: 60 }], [0.24, { x: -2, y: -5, lean: 14, arm: -30, aim: -40, off: 200, offAim: -20 }], [0.8, { x: -2, y: -5, lean: 18, arm: -36, aim: -40, off: 206, offAim: -20 }], [1, {}]];
export const BRIAR_FALLS: readonly Key[] = [[0, { x: -5, lean: -26, arm: 90, aim: 50, off: 130, offAim: 60 }], [0.4, { y: -8, lean: -10, arm: 0, aim: -50, off: 180, offAim: 40 }], [1, { y: -14, lean: 0, arm: -10, aim: -14, off: 188, offAim: 14 }]];
export const BRIAR_CLIMBS: readonly Key[] = [[0, { y: -40, arm: 90, aim: 0, off: 90, offAim: 0 }], [0.45, { y: -22, arm: 80, aim: -30, off: 100, offAim: 30 }], [0.8, { y: 1, arm: 50, aim: -40 }], [1, {}]];

// ---- The Stumpback

export const STUMPBACK: Partial<Pose> = { edge: 1, lean: 34, bend: 14, nod: -10, y: -1, arm: -84, reach: 0.96, off: -76, offReach: 0.96, nearX: -8, farX: 8 };
export const STUMPBACK_WALK: Partial<Pose> = { lean: 38, bend: 14, arm: -88, off: -72 };
/** Low, its roots about it. */
const SITS: Partial<Pose> = { edge: 0, y: -13, lean: 10, bend: 0, arm: -140, reach: 0.4, off: -40, offReach: 0.4, nearX: -6, farX: 6 };
export const STUMPBACK_STRIKES: Record<string, Strike> = {
  'stumpback.slam': {
    wind: [
      [0.3, { lean: 20, bend: 8, y: -2, arm: -20, reach: 0.95, off: -6, offReach: 0.95 }],
      [0.62, { lean: -4, bend: -6, y: 1, x: -3, arm: 74, reach: 1, off: 62, offReach: 1, nearX: -10, farX: 9 }],
      [0.92, { lean: -16, bend: -8, y: 2, x: -6, arm: 104, reach: 1, off: 92, offReach: 1, nearX: -11, farX: 9 }],
    ],
    blows: [[
      [0, { lean: 48, bend: 18, y: -5, x: 6, arm: -28, reach: 1, off: -22, offReach: 1, nearX: -14, farX: 13 }],
      [1, { lean: 56, bend: 20, y: -7, x: 7, arm: -38, reach: 1, off: -32, offReach: 1, nearX: -14, farX: 13 }],
    ]],
    rest: [
      [0.52, { lean: 56, bend: 20, y: -7, x: 7, arm: -38, reach: 1, off: -32, offReach: 1, nearX: -14, farX: 13 }],
      // Pulls, and it does not come, and pulls again.
      [0.62, { lean: 44, bend: 16, y: -4, x: 3, arm: -34, reach: 1, off: -30, offReach: 1, nearX: -14, farX: 12 }],
      [0.7, { lean: 54, bend: 20, y: -6, x: 6, arm: -38, reach: 1, off: -32, offReach: 1, nearX: -14, farX: 13 }],
      [0.82, { lean: 22, bend: 8, y: -1, arm: -40, reach: 0.95, off: -34, offReach: 0.95 }],
    ],
  },
  'stumpback.round': {
    wind: [[0.4, { lean: 30, y: -3, turn: -1, arm: -170, reach: 0.95, off: -50, offReach: 0.9 }], [0.9, { lean: 26, bend: 6, y: -5, x: -6, turn: -1.4, arm: -196, reach: 1, off: -40, offReach: 0.8, nearX: -13, farX: 9 }]],
    blows: [[[0, { lean: 40, y: -5, x: 5, turn: 1, arm: -14, reach: 1, off: -150, offReach: 0.9, nearX: -12, farX: 12 }], [0.5, { lean: 40, y: -5, x: 6, turn: 1.3, arm: 8, reach: 1, off: -170, offReach: 0.9, nearX: -12, farX: 12 }], [1, { lean: 38, y: -4, x: 6, turn: 1.5, arm: 34, reach: 0.8, off: -184, offReach: 0.9, nearX: -12, farX: 12 }]]],
    rest: [[0.45, { lean: 46, bend: 18, y: -5, x: 4, turn: 0.6, arm: -60, reach: 0.95, off: -110, offReach: 0.9, nearX: -11, farX: 11 }]],
  },
};
/** The stump shivers, lifts at one side, and goes up on what was under it. */
export const STUMPBACK_RISES: readonly Key[] = [
  [0, SITS],
  [0.22, { ...SITS, edge: 0.05 }],
  [0.42, { ...SITS, edge: 0.3, y: -10, lean: 30, arm: -70, reach: 0.8, off: -50, offReach: 0.8 }],
  [0.56, { edge: 0.5, y: -9, lean: 52, bend: 20, arm: -70, reach: 0.9, off: -56, offReach: 0.9 }],
  [0.78, { edge: 1, y: -3, lean: 10, bend: 0, arm: -20, reach: 0.95, off: 0, offReach: 0.95 }],
  [1, {}],
];
export const STUMPBACK_HIDES = SITS;
export const STUMPBACK_REELS: readonly Key[] = [
  [0, { x: -5, lean: 0, bend: -8, arm: 10, off: 30 }],
  [0.2, { y: -10, lean: 44, bend: 22, nod: 10, arm: -92, reach: 0.8, off: -78, offReach: 0.8, nearX: -13, farX: 7 }],
  [0.82, { y: -10, lean: 48, bend: 22, nod: 12, arm: -92, reach: 0.8, off: -78, offReach: 0.8, nearX: -13, farX: 7 }],
  [1, {}],
];
/** It stands there, with all of it going out of it, before it goes over: the falling itself is in `timber.ts`. */
export const STUMPBACK_FALLS: readonly Key[] = [[0, { x: -4, lean: 0, bend: -8, arm: 20, off: 40 }], [0.2, { lean: 14, bend: 6, arm: -70, off: -60, y: -2 }], [0.5, { lean: 4, bend: 0, arm: 10, off: 30 }], [1, { lean: 2, bend: 0, arm: 104, reach: 0.95, off: 84, offReach: 0.95 }]];
