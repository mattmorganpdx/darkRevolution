// Every pose of the Bowman and the Pikeman. As `elf.ts`. What they share with the other Blackbones is in `blackbones.ts`.
import type { Pose } from '../pose';
import type { Strike } from '../timing';

/** Shares of the Bowman's wind-up: from when there is an arrow in his hand, when it is on the string, and when that is all the way back. */
export const DRAWS = { taken: 0.2, nocked: 0.36, full: 0.62 };

/** Upright and narrow, the bow held out before him. */
export const BOWMAN: Partial<Pose> = { lean: 0, nod: 4, arm: -82, reach: 0.85, aim: 0, off: -34, offReach: 0.85, offAim: 12, nearX: -5, farX: 6 };
/** Bent low, the bow carried level so as not to catch. */
export const BOWMAN_WALK: Partial<Pose> = { lean: 16, bend: 8, nod: -14, arm: -96, reach: 0.8, off: -50, offReach: 0.8, offAim: -36 };

const DRAWN: Partial<Pose> = { lean: -5, nod: 6, turn: -1, arm: 8, reach: -0.34, aim: 0, off: 3, offReach: 1, offAim: 0, nearX: -9, farX: 8 };
export const BOWMAN_STRIKES: Record<string, Strike> = {
  'bowman.loose': {
    wind: [
      // To the quiver, to the string, and back to the cheek.
      [0.16, { lean: 2, nod: 6, turn: -0.6, arm: 142, reach: 0.72, aim: 100, off: -14, offReach: 0.95, offAim: 4, nearX: -8, farX: 8 }],
      [DRAWS.nocked, { lean: 4, nod: 6, turn: 0, arm: -6, reach: 0.62, aim: 0, off: 0, offReach: 1, offAim: 0, nearX: -8, farX: 8 }],
      [DRAWS.full, DRAWN],
      [0.96, { ...DRAWN, lean: -6, reach: -0.38 }],
    ],
    blows: [[
      [0, { ...DRAWN, arm: 20, reach: -0.7 }],
      [1, { ...DRAWN, lean: -7, arm: 30, reach: -0.95, off: 6 }],
    ]],
    rest: [[0.45, { ...DRAWN, lean: -4, arm: 26, reach: -0.9, off: 0, offAim: -6 }]],
  },
};

/** The pike upright, as tall as a door and a half: up, it is no danger to anybody. */
export const PIKEMAN: Partial<Pose> = { lean: 0, nod: 4, arm: -46, reach: 0.66, aim: 84, both: 1, hold: 14, nearX: -7, farX: 7 };
export const PIKEMAN_WALK: Partial<Pose> = { lean: 5, arm: -48, reach: 0.64, aim: 80, both: 1, hold: 14 };

const LEVEL: Partial<Pose> = { lean: 14, nod: 0, y: -5, turn: 0, arm: -52, reach: 0.62, aim: 1, both: 1, hold: 15, x: -2, nearX: -15, farX: 10 };
export const PIKEMAN_STRIKES: Record<string, Strike> = {
  'pikeman.level': {
    wind: [
      [0.3, { lean: -8, nod: 2, arm: -20, reach: 0.6, aim: 98, both: 1, hold: 14, x: -3, nearX: -9, farX: 7 }],
      [0.62, { lean: 4, y: -3, arm: -40, reach: 0.6, aim: 44, both: 1, hold: 14, x: -3, nearX: -12, farX: 8 }],
      [0.86, { ...LEVEL, reach: 0.4, aim: 8, x: -5 }],
    ],
    // A short jab, and slowly back for the next.
    blows: [[
      [0, { ...LEVEL, reach: 0.8, x: 1 }],
      [0.35, LEVEL],
      [1, { ...LEVEL, reach: 0.5, x: -3 }],
    ]],
    rest: [[0.3, { ...LEVEL, aim: -4 }], [0.7, { lean: 4, y: -2, aim: 50, arm: -44, reach: 0.62, both: 1, hold: 14 }]],
  },
  'pikeman.shove': {
    // The point goes up and back over his shoulder, and the butt comes round from below.
    wind: [
      [0.4, { lean: -6, arm: -60, reach: 0.5, aim: 116, both: 1, hold: 14, turn: -0.8, x: -3, nearX: -9, farX: 6 }],
      [0.9, { lean: -12, nod: -4, arm: 178, reach: 0.3, aim: 138, both: 1, hold: 14, turn: -1, x: -5, nearX: -10, farX: 6 }],
    ],
    blows: [[
      [0, { lean: 18, y: -3, arm: -14, reach: 0.82, aim: 166, both: 1, hold: 14, turn: 0.6, x: 0, nearX: -15, farX: 9 }],
      [1, { lean: 22, y: -4, arm: -8, reach: 0.95, aim: 172, both: 1, hold: 14, turn: 0.8, x: 1, nearX: -15, farX: 9 }],
    ]],
    rest: [[0.35, { lean: 20, y: -4, arm: -12, reach: 0.9, aim: 168, both: 1, hold: 14, turn: 0.6, x: 0, nearX: -15, farX: 9 }]],
  },
};
