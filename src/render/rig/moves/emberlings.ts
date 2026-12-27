// Every pose of the Emberlings. They have no arms, so of a pose's numbers these mean something else here:
//
//   edge       how far along the back the quills are lit, from the tail (0) to the neck (1)
//   reach      how far the jaw is open, 0 to 1
//   off        which way the tail sets out from the hips: 180 is straight back, more is down
//   offAim     how far it bends on from there, all of it together
//   offReach   how much of its length is seen
import type { Key, Pose } from '../pose';
import type { Strike } from '../timing';

const BODY = { arm: 0, aim: 90, edge: 0, reach: 0 } as const;

// ---- The Emberling: low and quick, its neck never still.

export const EMBERLING: Partial<Pose> = { ...BODY, x: -3, lean: 56, bend: 10, nod: -18, off: 192, offAim: -62, offReach: 1, nearX: -2, farX: 5 };
export const EMBERLING_WALK: Partial<Pose> = { lean: 62, bend: 12, nod: -22, off: 184, offAim: -34 };

const LOW: Partial<Pose> = { x: -8, y: -5, lean: 74, bend: 8, nod: -8, off: 160, offAim: -70, nearX: -6, farX: 6 };
const REARED: Partial<Pose> = { x: -8, y: 0.2, lean: 32, bend: 2, nod: 4, off: 206, offAim: -80, nearX: -6, farX: 4 };

export const EMBERLING_STRIKES: Record<string, Strike> = {
  // Down like a cat, and then all neck.
  'emberling.bite': {
    wind: [[0.3, { ...LOW, x: -5, y: -3, edge: 0.3 }], [0.66, { ...LOW, edge: 0.8, reach: 0.3 }], [0.92, { ...LOW, x: -10, y: -5.6, edge: 1, reach: 1 }]],
    blows: [[[0, { x: 7, y: -2, lean: 74, bend: 8, nod: -16, edge: 1, reach: 0.25, off: 178, offAim: -10, nearX: -9, farX: 12 }], [1, { x: 8, y: -2.4, lean: 78, bend: 8, nod: -14, edge: 0.7, reach: 0, off: 184, offAim: -6, nearX: -9, farX: 12 }]]],
    rest: [[0.3, { x: 5, y: -2.4, lean: 74, bend: 10, nod: -4, edge: 0.2, reach: 0.1, off: 190, offAim: -20, nearX: -8, farX: 11 }], [0.55, { x: -4, y: 1, lean: 50, bend: 6, nod: -22, off: 196, offAim: -40, nearX: 2, nearY: 3, farX: 7, farY: 4 }]],
  },
  // Upright, its throat full, and its head flung forward.
  'emberling.spit': {
    wind: [[0.24, { ...REARED, lean: 40, nod: 0, edge: 0.3 }], [0.6, { ...REARED, edge: 0.75 }], [0.93, { ...REARED, x: -9, lean: 24, nod: 18, edge: 1, reach: 0.15 }]],
    blows: [[[0, { x: 1, y: -1, lean: 50, bend: 10, nod: -34, edge: 1, reach: 1, off: 176, offAim: -20, nearX: -6, farX: 9 }], [1, { x: 2, y: -1.6, lean: 58, bend: 12, nod: -26, edge: 0.6, reach: 0.9, off: 180, offAim: -20, nearX: -6, farX: 9 }]]],
    rest: [[0.4, { x: 0, y: -1.6, lean: 60, bend: 14, nod: -8, reach: 0.35, off: 188, offAim: -30, nearX: -5, farX: 8 }]],
  },
};

// ---- The Brute: its head hangs lower than its shoulders.

export const BRUTE: Partial<Pose> = { ...BODY, x: -1, y: -0.6, lean: 66, bend: 16, nod: 0, off: 196, offAim: -78, offReach: 0.9, nearX: -5, farX: 5 };
export const BRUTE_WALK: Partial<Pose> = { lean: 68, bend: 18, nod: 2, off: 190, offAim: -60 };

/** Its back to you, and its tail held off to one side. */
const TURNED: Partial<Pose> = { yaw: 140, y: -2.4, lean: 58, bend: 12, nod: -6, off: 172, offAim: -16, offReach: 1, nearX: -7, farX: 7 };
/** The tail low and straight, for going round with. */
const ROUND: Partial<Pose> = { y: -3.4, lean: 62, bend: 14, nod: 0, off: 200, offAim: -24, offReach: 1, nearX: -8, farX: 8 };
/** Squat, its head drawn back between its shoulders. It never stands up straight. */
const FULL: Partial<Pose> = { x: -6, y: -2.6, lean: 58, bend: -14, nod: 6, off: 200, offAim: -70, nearX: -7, farX: 5 };

export const BRUTE_STRIKES: Record<string, Strike> = {
  'emberling-brute.tail': {
    wind: [[0.3, { ...TURNED, yaw: 70, edge: 0.3 }], [0.56, { ...TURNED, edge: 0.7 }], [0.92, { ...TURNED, yaw: 122, y: -4, edge: 1 }]],
    blows: [[[0, { ...ROUND, yaw: 182, edge: 1 }], [1, { ...ROUND, yaw: 300, edge: 0.8 }]]],
    rest: [[0.14, { ...ROUND, yaw: 366, edge: 0.5, reach: 0.4 }], [0.6, { ...ROUND, yaw: 360, y: -2.4, reach: 0.3, off: 200, offAim: -40 }], [1, { yaw: 360 }]],
  },
  // It fills from the tail up. Then the head comes down, and it is let out.
  'emberling-brute.breath': {
    wind: [[0.26, { ...FULL, y: -1.4, bend: 0, edge: 0.3 }], [0.6, { ...FULL, edge: 0.75 }], [0.94, { ...FULL, x: -9, y: -3.8, lean: 55, bend: -20, nod: 10, edge: 1 }]],
    blows: [[[0, { x: 3, y: -3, lean: 66, bend: 12, nod: -26, edge: 1, reach: 1, off: 186, offAim: -30, nearX: -8, farX: 9 }], [1, { x: 4, y: -3.4, lean: 70, bend: 14, nod: -22, edge: 0.5, reach: 1, off: 188, offAim: -30, nearX: -8, farX: 9 }]]],
    // Empty: it hangs its head and smokes.
    rest: [[0.2, { x: 2, y: -3.6, lean: 72, bend: 18, nod: 8, reach: 0.6, off: 200, offAim: -40, nearX: -7, farX: 8 }], [0.62, { x: 2, y: -3.2, lean: 72, bend: 20, nod: 14, reach: 0.45, off: 202, offAim: -44, nearX: -7, farX: 8 }]],
  },
};

// ---- Both

export const HURT: readonly Key[] = [[0, { x: -6, lean: 34, bend: -6, nod: 24, reach: 0.8, off: 160, offAim: -30 }], [1, {}]];
/** Of the whole of a stagger: thrown back, swaying, and then it shakes its head clear. */
export const STAGGER: readonly Key[] = [
  [0, { x: -6, lean: 30, bend: -8, nod: 28, reach: 0.9, off: 156, offAim: -30 }],
  [0.18, { x: -4, y: -4, lean: 66, bend: 26, nod: 34, reach: 0.5, off: 208, offAim: -20, nearX: -8, farX: 7 }],
  [0.8, { x: -3, y: -4, lean: 70, bend: 28, nod: 30, reach: 0.4, off: 208, offAim: -20, nearX: -8, farX: 7 }],
  [1, {}],
];
/** The Brute's: too heavy to be thrown back, it goes down on its hocks. */
export const REELS: readonly Key[] = [[0, { x: -5, y: -1, lean: 54, bend: -12, nod: 12, reach: 0.9, off: 170, offAim: -40 }], ...STAGGER.slice(1)];
/** Knocked over onto its back, legs in the air. */
const OVER: Partial<Pose> = { spin: 128, y: -8, x: -2, lean: 52, bend: 4, nod: -20, loose: 1, reach: 0.5, off: 200, offAim: 30, nearX: 2, nearY: 1, farX: 7, farY: 3 };
export const DOWN: readonly Key[] = [[0, { x: -6, lean: 20, bend: -8, nod: 20, reach: 0.9, off: 160, offAim: -30 }], [0.24, { ...OVER, spin: 80, y: -2 }], [0.42, OVER], [1, OVER]];
export const RISE: readonly Key[] = [[0, OVER], [0.5, { spin: 20, y: -7, lean: 60, loose: 0.6, off: 190 }], [1, {}]];
/** Rolls over as the last of its fire goes out. By steps: see `FALL`. */
export const FALLS: readonly Key[] = [
  [0, { x: -5, lean: 24, bend: -10, nod: 26, reach: 1, edge: 1, off: 156, offAim: -30 }],
  [0.4, { x: -4, y: -1, lean: 30, bend: -6, nod: 22, reach: 0.9, edge: 0.8, spin: 30, off: 170, offAim: -20 }],
  [1, { ...OVER, edge: 0.15 }],
];
/** The Brute only folds at the knees, and its chin comes down on the road. */
export const SINKS: readonly Key[] = [
  [0, { x: -5, lean: 52, bend: -12, nod: 10, reach: 1, edge: 1, off: 170, offAim: -40 }],
  [0.5, { x: -3, y: -2, lean: 58, bend: -6, nod: 10, reach: 0.8, edge: 0.8, off: 184, offAim: -40 }],
  [1, { x: 3, y: -9.4, lean: 84, bend: 12, nod: -6, reach: 0.3, edge: 0.1, off: 186, offAim: -8, nearX: -8, farX: 8 }],
];
/** Out of the black sand, snout first. */
export const CLIMB: readonly Key[] = [[0, { lean: 10, bend: 0, nod: -40, reach: 0.2 }], [0.5, { lean: 26, bend: 0, nod: -20, reach: 0.7, edge: 0.6 }], [0.75, { lean: 70, nod: 10, edge: 0.3 }], [1, {}]];
