// Every pose of the elf. See `../pose.ts` for what the numbers are and `../timing.ts` for when they are due.
import type { Key, Pose } from '../pose';
import type { Strike } from '../timing';

/** How each weapon is held when nothing is happening. */
export const STANCES: Record<string, Partial<Pose>> = {
  sword: { lean: 8, y: -1.5, arm: -32, reach: 0.72, aim: 48, off: -100, offReach: 0.62, nearX: -7, farX: 7 },
  twinhead: { lean: 8, y: -1.5, arm: -78, reach: 0.72, aim: 62, both: 1, hold: 13, nearX: -8, farX: 8 },
  spear: { lean: 10, y: -2.5, turn: -0.3, arm: -98, reach: 0.72, aim: 14, both: 1, hold: 15, nearX: -9, farX: 8 },
  fangs: { lean: 16, y: -4, turn: -0.2, arm: -66, reach: 0.66, aim: 24, off: -34, offReach: 0.74, offAim: 38, nearX: -9, farX: 9 },
  reaper: { lean: 9, y: -2, turn: -0.2, arm: -84, reach: 0.72, aim: 66, both: 1, hold: 15, nearX: -9, farX: 8 },
  chainstar: { lean: 9, y: -2, arm: -20, reach: 0.72, aim: 52, edge: 0, off: -104, offReach: 0.62, nearX: -8, farX: 7 },
};

/** Walking, on top of the stance. The feet are worked out in `../elf.ts`. */
export const WALKS: Record<string, Partial<Pose>> = {
  sword: { lean: 15, arm: -58, reach: 0.74, aim: 24 },
  twinhead: { lean: 14, arm: -84, reach: 0.7, aim: 70 },
  spear: { lean: 15, arm: -100, reach: 0.7, aim: 22 },
  fangs: { lean: 22, arm: -100, reach: 0.7, aim: -8, off: -60, offReach: 0.72, offAim: 20 },
  reaper: { lean: 15, arm: -88, reach: 0.7, aim: 74 },
  chainstar: { lean: 15, arm: -34, reach: 0.7, aim: 44, edge: 0 },
};

/** Reaching for a weapon that has just come to hand, and bringing it out. */
export const DRAWS: Record<string, readonly Key[]> = {
  sword: [[0, { arm: -120, reach: 0.55, aim: 100, off: -90 }], [0.45, { arm: 20, reach: 0.95, aim: 105 }], [1, {}]],
  twinhead: [[0, { arm: 125, reach: 0.6, aim: 128, both: 0, off: -60 }], [0.45, { arm: 70, reach: 0.9, aim: 118, both: 0 }], [1, {}]],
  spear: [[0, { arm: 110, reach: 0.6, aim: 100, both: 0, off: -60 }], [0.45, { arm: 20, reach: 0.9, aim: 60, both: 0 }], [1, {}]],
  fangs: [[0, { arm: -150, reach: 0.6, aim: -160, off: -140, offReach: 0.6, offAim: -150 }], [0.45, { arm: -10, reach: 0.95, aim: 30, off: 20, offReach: 0.95, offAim: 60 }], [1, {}]],
  reaper: [[0, { arm: 118, reach: 0.6, aim: 112, both: 0, off: -60 }], [0.45, { arm: 50, reach: 0.9, aim: 92, both: 0 }], [1, {}]],
  chainstar: [[0, { arm: -130, reach: 0.6, aim: -100, edge: 0.3 }], [0.45, { arm: 40, reach: 0.95, aim: 80, edge: 0.7 }], [1, {}]],
};

const TWO = { both: 1 } as const;

/** Once round on the heel over a blow, at an even pace: each piece of it alone would slow down. `turns` from `from`, in degrees. */
const round = (held: Partial<Pose>, from: number, turns: number, pieces = 12): Key[] => Array.from({ length: pieces + 1 }, (_, i): Key => [i / pieces, { ...held, yaw: from + (turns * i) / pieces }]);

/** Low, everything behind the spear, the point level. */
const COILED: Partial<Pose> = { ...TWO, lean: 12, y: -7, turn: -1, arm: 20, reach: -0.85, aim: 3, hold: 17, x: -7, nearX: -12, farX: 7 };

export const STRIKES: Record<string, Strike> = {
  // ---- Sword. Quick and light: one hand, the other thrown back for balance.
  'sword.light1': {
    // Down, from over the shoulder.
    wind: [[0.55, { lean: 0, turn: -0.8, arm: 118, reach: 0.75, aim: 142, off: -20, x: -2, nearX: -8, farX: 7 }]],
    blows: [[
      [0, { lean: 14, turn: 0.9, arm: 4, reach: 0.72, aim: 8, off: -130, offReach: 0.8, x: -2, nearX: -10, farX: 9 }],
      [1, { lean: 20, turn: 1, arm: -44, reach: 0.85, aim: -50, off: -140, offReach: 0.8, x: -2, nearX: -10, farX: 9 }],
    ]],
  },
  'sword.light2': {
    // Back up, from where the first ended.
    wind: [[0.5, { lean: 16, turn: 0.4, arm: -95, reach: 0.8, aim: -118, off: -110, nearX: -9, farX: 9 }]],
    blows: [[
      [0, { lean: 12, turn: 0.9, arm: -10, reach: 0.72, aim: -6, off: -150, offReach: 0.8, x: -2, nearX: -10, farX: 9 }],
      [1, { lean: 0, turn: 0.6, arm: 62, reach: 0.95, aim: 84, off: -150, offReach: 0.8, y: 0, nearX: -9, farX: 9 }],
    ]],
  },
  'sword.light3': {
    // Across, from behind the back, coming round towards the viewer.
    wind: [[0.5, { lean: 4, turn: -1, arm: 165, reach: 0.75, aim: 172, off: -10, offReach: 0.8, x: -2, nearX: -9, farX: 8 }]],
    blows: [[
      [0, { lean: 18, turn: 1, arm: -8, reach: 0.72, aim: -8, off: -165, offReach: 0.85, y: -3, x: -2, nearX: -11, farX: 10 }],
      [1, { lean: 18, turn: 1, arm: -52, reach: 0.8, aim: -28, long: 0.55, off: -165, offReach: 0.85, y: -3, x: -2, nearX: -11, farX: 10 }],
    ]],
  },
  'sword.light4': {
    // The last: both hands, all of the body, down to the ground.
    wind: [[0.6, { ...TWO, lean: -10, y: 1, turn: 0, arm: 98, reach: 0.85, aim: 140, hold: -5, x: -3, nearX: -8, farX: 6 }]],
    blows: [[
      [0, { ...TWO, lean: 24, turn: 0.4, arm: 2, reach: 0.68, aim: 2, hold: -5, y: -3, x: -2, nearX: -13, farX: 11 }],
      [1, { ...TWO, lean: 34, turn: 0.5, arm: -46, reach: 0.9, aim: -40, hold: -5, y: -5, x: -2, nearX: -13, farX: 11 }],
    ]],
    rest: [[0.45, { ...TWO, lean: 34, turn: 0.5, arm: -48, reach: 0.9, aim: -42, hold: -5, y: -5, x: -2, nearX: -13, farX: 11 }]],
  },
  'sword.back': {
    // After a blow of the other hand: out of the scabbard and up.
    wind: [[0.5, { lean: 26, y: -7, turn: 0.2, arm: -118, reach: 0.8, aim: -138, off: -60, x: -2, nearX: -10, farX: 9 }]],
    blows: [[
      [0, { lean: 10, y: -2, turn: 1, arm: 0, reach: 0.85, aim: 14, off: -150, offReach: 0.9, nearX: -11, farX: 9, trail: 20 }],
      [1, { lean: -8, y: 2, turn: 0.8, arm: 84, reach: 1, aim: 98, off: -140, offReach: 0.9, nearX: -9, nearY: 2, farX: 8 }],
    ]],
  },

  'sword.dash': {
    // Out of the roll, low, and flat across everybody in front.
    wind: [[0.5, { lean: 26, y: -8, turn: -1, arm: 172, reach: 0.7, aim: 176, off: -10, offReach: 0.8, x: -4, nearX: -12, farX: 6, trail: 25 }]],
    blows: [[
      [0, { lean: 34, y: -7, turn: 1, arm: -2, reach: 0.95, aim: 2, off: -170, offReach: 0.9, x: 0, nearX: -20, farX: 12, trail: 40 }],
      [1, { lean: 30, y: -6, turn: 1, arm: -48, reach: 0.9, aim: -34, long: 0.6, off: -165, offReach: 0.9, x: 0, nearX: -19, farX: 12, trail: 40 }],
    ]],
    rest: [[0.35, { lean: 28, y: -6, turn: 1, arm: -56, reach: 0.9, aim: -44, long: 0.6, off: -150, offReach: 0.85, x: 0, nearX: -18, farX: 12 }]],
  },
  'sword.spin': {
    // From where `AIMS` has it: once round on the heel, the blade held out flat.
    wind: [[0.4, { yaw: -120, lean: 6, y: -4, turn: 0, arm: -4, reach: 0.9, aim: 0, off: 170, offReach: 0.8, nearX: -9, farX: 8, trail: 25 }]],
    blows: [[
      [0, { lean: 14, y: -4, turn: 1, arm: 0, reach: 1, aim: 2, off: -170, offReach: 0.9, x: 2, nearX: -13, farX: 10, trail: 50 }],
      [0.12, { yaw: 14, lean: 14, y: -4, turn: 1, arm: 0, reach: 1, aim: 2, off: -170, offReach: 0.9, x: 2, nearX: -13, farX: 10, trail: 50 }],
      [1, { yaw: 360, lean: 14, y: -4, turn: 1, arm: -4, reach: 1, aim: 0, off: -170, offReach: 0.9, x: 1, nearX: -13, farX: 10, trail: 70 }],
    ]],
    rest: [[0.35, { yaw: 360, lean: 18, y: -4, turn: 1, arm: -40, reach: 0.95, aim: -34, off: -150, offReach: 0.9, nearX: -12, farX: 10 }], [1, { yaw: 360 }]],
  },
  'sword.rise': {
    // Both hands, from behind the knee and up across all of them.
    wind: [[0.55, { ...TWO, lean: 26, y: -7, turn: -0.4, arm: -128, reach: 0.8, aim: -150, hold: -5, x: -3, nearX: -11, farX: 9 }]],
    blows: [[
      [0, { ...TWO, lean: 24, y: -4, turn: 1, arm: -4, reach: 0.95, aim: 4, hold: -5, x: 0, nearX: -14, farX: 11, trail: 25 }],
      [1, { ...TWO, lean: -10, y: 2, turn: 0.6, arm: 78, reach: 1, aim: 108, hold: -5, x: -1, nearX: -10, nearY: 2, farX: 9, trail: 10 }],
    ]],
    rest: [[0.35, { ...TWO, lean: -10, y: 1, turn: 0.6, arm: 84, reach: 0.95, aim: 118, hold: -5, x: -1, nearX: -10, farX: 9 }]],
  },
  'sword.cleave': {
    // Up on the toes, and straight down through him.
    wind: [
      [0.4, { ...TWO, lean: -4, y: 2, turn: 0, arm: 84, reach: 0.9, aim: 118, hold: -5, x: -3, nearX: -8, farX: 6 }],
      [0.75, { ...TWO, lean: -14, y: 7, turn: 0, arm: 108, reach: 0.95, aim: 158, hold: -5, x: -3, nearX: -8, nearY: 6, farX: 6, farY: 9, trail: 25 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 36, y: -5, turn: 0.6, arm: -14, reach: 0.95, aim: -8, hold: -5, x: 1, nearX: -16, farX: 12, trail: 20 }],
      [1, { ...TWO, lean: 42, y: -8, turn: 0.6, arm: -40, reach: 0.95, aim: -30, hold: -5, x: 1, nearX: -16, farX: 12 }],
    ]],
    rest: [[0.45, { ...TWO, lean: 42, y: -8, turn: 0.6, arm: -42, reach: 0.95, aim: -32, hold: -5, x: 1, nearX: -16, farX: 12 }]],
  },
  'sword.heavy': {
    // The point laid back over the shoulder, and a long step into it.
    wind: [
      [0.35, { ...TWO, lean: 0, y: -2, turn: -0.6, arm: 60, reach: 0.7, aim: 100, hold: -5, x: -4, nearX: -10, farX: 6 }],
      [0.85, { ...TWO, lean: -16, y: 1, turn: -0.4, arm: 112, reach: 0.9, aim: 172, hold: -5, x: -6, nearX: -11, farX: 4, farY: 3 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 42, y: -7, turn: 0.8, arm: -10, reach: 1, aim: -8, hold: -5, x: 4, nearX: -20, farX: 14, trail: 25 }],
      [1, { ...TWO, lean: 46, y: -9, turn: 0.8, arm: -36, reach: 0.95, aim: -28, hold: -5, x: 4, nearX: -20, farX: 14 }],
    ]],
    rest: [[0.5, { ...TWO, lean: 46, y: -9, turn: 0.8, arm: -38, reach: 0.95, aim: -30, hold: -5, x: 4, nearX: -20, farX: 14 }]],
  },

  // ---- Twinhead. Slow and heavy: the head drags the elf after it. `edge` 1 leads a downward swing with the axe.
  'twinhead.heavy': {
    // The hammer: turned over on the way up, held there, and brought down on the ground in front.
    wind: [
      [0.3, { ...TWO, lean: 2, turn: -0.4, arm: 60, reach: 0.8, aim: 95, edge: 0.2, hold: -9, x: -2, nearX: -9, farX: 7 }],
      [0.6, { ...TWO, lean: -14, y: 2, turn: 0, arm: 98, reach: 0.95, aim: 134, edge: -1, hold: -9, x: -4, nearX: -8, farX: 5 }],
      [0.9, { ...TWO, lean: -19, y: 2.5, turn: 0, arm: 102, reach: 0.95, aim: 148, edge: -1, hold: -9, x: -5, nearX: -8, farX: 5, farY: 3 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 38, y: -7, turn: 0.5, arm: -34, reach: 0.72, aim: -5, edge: -1, grip: 5, hold: -7, x: -1, nearX: -14, farX: 11 }],
      [1, { ...TWO, lean: 40, y: -8, turn: 0.5, arm: -40, reach: 0.72, aim: -4, edge: -1, grip: 5, hold: -7, x: -1, nearX: -14, farX: 11 }],
    ]],
    rest: [[0.5, { ...TWO, lean: 40, y: -8, turn: 0.5, arm: -40, reach: 0.72, aim: -4, edge: -1, grip: 5, hold: -7, x: -1, nearX: -14, farX: 11 }]],
  },
  'twinhead.sweep': {
    // All the way round on the heel, with the axe held out.
    wind: [[0.35, { ...TWO, yaw: -170, lean: 8, turn: 0, arm: -20, reach: 0.8, aim: -4, grip: 5, hold: -8, y: -2, nearX: -9, farX: 8, trail: 20 }]],
    blows: [[
      [0, { ...TWO, lean: 12, turn: 1, arm: -10, reach: 0.85, aim: 0, grip: 5, hold: -8, y: -3, nearX: -11, farX: 9, trail: 40 }],
      [0.12, { ...TWO, yaw: 14, lean: 12, turn: 1, arm: -10, reach: 0.85, aim: 0, grip: 5, hold: -8, y: -3, nearX: -11, farX: 9, trail: 40 }],
      [1, { ...TWO, yaw: 360, lean: 12, turn: 1, arm: -14, reach: 0.9, aim: -8, grip: 5, hold: -8, y: -3, nearX: -11, farX: 9, trail: 60 }],
    ]],
    rest: [[0.4, { ...TWO, yaw: 360, lean: 20, turn: 1, arm: -52, reach: 0.85, aim: -30, grip: 5, hold: -8, y: -4, nearX: -11, farX: 9 }], [1, { yaw: 360 }]],
  },

  'twinhead.slam': {
    // Off the back and up in one swing, both feet leaving the road, and down with all of him behind the hammer.
    wind: [
      [0.3, { ...TWO, lean: 4, y: 0, turn: -0.5, arm: 118, reach: 0.75, aim: 118, edge: -1, hold: -9, x: -2, nearX: -8, farX: 7 }],
      [0.72, { ...TWO, lean: -16, y: 10, turn: 0, arm: 104, reach: 0.95, aim: 146, edge: -1, hold: -9, x: -3, nearX: -9, nearY: 9, farX: 6, farY: 13, trail: 30 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 38, y: -7, turn: 0.5, arm: -34, reach: 0.72, aim: -5, edge: -1, grip: 5, hold: -7, x: -1, nearX: -14, farX: 11 }],
      [1, { ...TWO, lean: 40, y: -8, turn: 0.5, arm: -40, reach: 0.72, aim: -4, edge: -1, grip: 5, hold: -7, x: -1, nearX: -14, farX: 11 }],
    ]],
    rest: [[0.45, { ...TWO, lean: 40, y: -8, turn: 0.5, arm: -40, reach: 0.72, aim: -4, edge: -1, grip: 5, hold: -7, x: -1, nearX: -14, farX: 11 }]],
  },

  'twinhead.swing': {
    // The axe, from behind the back and across, level with their belts.
    wind: [[0.6, { ...TWO, lean: 2, y: -2, turn: -1, arm: 158, reach: 0.7, aim: 168, hold: -9, x: -4, nearX: -10, farX: 7 }]],
    blows: [[
      [0, { ...TWO, lean: 18, y: -4, turn: 1, arm: -14, reach: 0.72, aim: -2, grip: 5, hold: -8, x: -2, nearX: -12, farX: 10, trail: 30 }],
      [1, { ...TWO, lean: 22, y: -5, turn: 1, arm: -62, reach: 0.8, aim: -40, long: 0.7, grip: 5, hold: -8, x: -2, nearX: -12, farX: 10, trail: 40 }],
    ]],
    rest: [[0.4, { ...TWO, lean: 22, y: -5, turn: 1, arm: -70, reach: 0.8, aim: -56, long: 0.7, grip: 5, hold: -8, x: -2, nearX: -12, farX: 10 }]],
  },
  'twinhead.drop': {
    // On round from there: up behind him, over the shoulder, and the hammer down.
    wind: [
      [0.3, { ...TWO, lean: 6, y: -2, turn: -0.5, arm: -150, reach: 0.8, aim: -190, edge: 0, hold: -9, x: -3, nearX: -9, farX: 7 }],
      [0.7, { ...TWO, lean: -12, y: 2, turn: 0, arm: 104, reach: 0.95, aim: 140, edge: -1, hold: -9, x: -3, nearX: -8, farX: 6, farY: 3 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 34, y: -6, turn: 0.5, arm: -30, reach: 0.74, aim: -4, edge: -1, grip: 5, hold: -7, x: -1, nearX: -13, farX: 10 }],
      [1, { ...TWO, lean: 38, y: -8, turn: 0.5, arm: -40, reach: 0.72, aim: -4, edge: -1, grip: 5, hold: -7, x: -1, nearX: -13, farX: 10 }],
    ]],
    rest: [[0.4, { ...TWO, lean: 38, y: -8, turn: 0.5, arm: -40, reach: 0.72, aim: -4, edge: -1, grip: 5, hold: -7, x: -1, nearX: -13, farX: 10 }]],
  },
  'twinhead.shoulder': {
    // All of him behind the shoulder, the head trailing; then it catches up, over the top, axe first.
    wind: [[0.5, { ...TWO, lean: 22, y: -8, turn: 1, arm: -130, reach: 0.7, aim: -168, hold: 9, x: -4, nearX: -12, farX: 6, trail: 20 }]],
    blows: [
      [
        [0, { ...TWO, lean: 42, y: -6, turn: 1, nod: -10, arm: -140, reach: 0.75, aim: -172, hold: 9, x: 3, nearX: -20, farX: 10, trail: 40 }],
        [1, { ...TWO, lean: 36, y: -5, turn: 1, nod: -8, arm: -150, reach: 0.75, aim: -184, hold: 9, x: 3, nearX: -18, farX: 10, trail: 40 }],
      ],
      [
        [0, { ...TWO, lean: 34, y: -6, turn: 0.6, arm: -28, reach: 0.76, aim: -4, grip: 5, hold: -7, x: -1, nearX: -14, farX: 11, trail: 20 }],
        [1, { ...TWO, lean: 38, y: -8, turn: 0.6, arm: -44, reach: 0.78, aim: -14, grip: 5, hold: -7, x: -1, nearX: -14, farX: 11 }],
      ],
    ],
    between: [[[0.55, { ...TWO, lean: -4, y: 1, turn: -0.2, arm: -262, reach: 0.95, aim: -222, hold: -8, x: 0, nearX: -10, farX: 8 }]]],
    rest: [[0.4, { ...TWO, lean: 38, y: -8, turn: 0.6, arm: -46, reach: 0.78, aim: -16, grip: 5, hold: -7, x: -1, nearX: -14, farX: 11 }]],
  },
  'twinhead.wound': {
    // From where `AIMS` has it, far back over the shoulder.
    wind: [[0.5, { ...TWO, lean: -20, y: 5, turn: -0.2, arm: 108, reach: 1, aim: 160, edge: -1, hold: -9, x: -3, nearX: -9, nearY: 4, farX: 6, farY: 7, trail: 20 }]],
    blows: [[
      [0, { ...TWO, lean: 40, y: -7, turn: 0.5, arm: -34, reach: 0.72, aim: -5, edge: -1, grip: 5, hold: -7, x: -1, nearX: -15, farX: 12 }],
      [1, { ...TWO, lean: 42, y: -8.5, turn: 0.5, arm: -40, reach: 0.72, aim: -4, edge: -1, grip: 5, hold: -7, x: -1, nearX: -15, farX: 12 }],
    ]],
    rest: [[0.5, { ...TWO, lean: 42, y: -8.5, turn: 0.5, arm: -40, reach: 0.72, aim: -4, edge: -1, grip: 5, hold: -7, x: -1, nearX: -15, farX: 12 }]],
  },

  // ---- Spear. The far hand guides the shaft, the near one drives from behind it. Straight arms again: reach below 0.
  'spear.lunge': {
    // Up out of the roll and into one long line, in one hand.
    wind: [[0.5, { ...TWO, lean: 14, y: -7, turn: -1, arm: 16, reach: -0.8, aim: 3, hold: 16, x: -6, nearX: -11, farX: 6 }]],
    blows: [[
      [0, { lean: 36, y: -7, turn: 1, arm: 0, reach: 0.88, aim: 0, grip: 6, off: 178, offReach: 0.9, x: -1, nearX: -21, farX: 12, trail: 35 }],
      [1, { lean: 38, y: -7.5, turn: 1, arm: 0, reach: 0.95, aim: 0, grip: 4, off: 178, offReach: 0.9, x: -1, nearX: -21, farX: 12, trail: 35 }],
    ]],
  },
  'spear.thrust': {
    // From where `AIM` has it: the whole body goes into it, and the shaft runs out through the far hand.
    wind: [[0.5, COILED]],
    blows: [[
      [0, { ...TWO, lean: 32, y: -6, turn: 0.9, arm: -8, reach: 0.95, aim: 1, grip: -4, hold: 8, x: 2, nearX: -21, farX: 12, trail: 35 }],
      [1, { lean: 38, y: -7.5, turn: 1, arm: 0, reach: 0.95, aim: 0, grip: -4, off: 178, offReach: 0.9, x: 1, nearX: -22, farX: 13, trail: 45 }],
    ]],
    rest: [[0.3, { lean: 36, y: -7, turn: 1, arm: -4, reach: 0.9, aim: -1, grip: -2, off: 178, offReach: 0.9, nearX: -21, farX: 12 }]],
  },
  'spear.jab1': {
    // Straight out, level with the chest.
    wind: [[0.5, { ...TWO, lean: 8, y: -4, turn: -1, arm: 14, reach: -0.7, aim: 3, hold: 16, x: -4, nearX: -10, farX: 7 }]],
    blows: [[
      [0, { ...TWO, lean: 22, y: -4, turn: 0.7, arm: 0, reach: 0.5, aim: 1, hold: 14, x: 0, nearX: -14, farX: 10, trail: 12 }],
      [1, { ...TWO, lean: 24, y: -4, turn: 0.8, arm: -4, reach: 0.6, aim: 1, hold: 13, x: 0, nearX: -14, farX: 10, trail: 12 }],
    ]],
  },
  'spear.jab2': {
    // Again, from the hip, the point coming up.
    wind: [[0.5, { ...TWO, lean: 14, y: -6, turn: -1, arm: -40, reach: -0.35, aim: 10, hold: 16, x: -4, nearX: -11, farX: 8 }]],
    blows: [[
      [0, { ...TWO, lean: 26, y: -6, turn: 0.8, arm: -30, reach: 0.55, aim: 9, hold: 14, x: 0, nearX: -15, farX: 11, trail: 12 }],
      [1, { ...TWO, lean: 26, y: -6, turn: 0.9, arm: -26, reach: 0.65, aim: 11, hold: 13, x: 0, nearX: -15, farX: 11, trail: 12 }],
    ]],
  },
  'spear.jab3': {
    // The last with a long step, and all the shaft there is.
    wind: [[0.55, COILED]],
    blows: [[
      [0, { ...TWO, lean: 30, y: -6, turn: 1, arm: -6, reach: 0.85, aim: 0, hold: 11, x: 0, nearX: -19, farX: 12, trail: 28 }],
      [1, { ...TWO, lean: 34, y: -7, turn: 1, arm: -4, reach: 0.95, aim: 0, hold: 10, x: 1, nearX: -20, farX: 13, trail: 30 }],
    ]],
    rest: [[0.3, { ...TWO, lean: 32, y: -6, turn: 1, arm: -8, reach: 0.85, aim: 0, hold: 11, x: 0, nearX: -19, farX: 12 }]],
  },
  'spear.brush': {
    // Held by the end, and swung about him with his back in it.
    wind: [[0.5, { ...TWO, yaw: -130, lean: 8, y: -3, turn: 0, arm: -20, reach: 0.7, aim: 2, grip: 2, hold: -10, nearX: -9, farX: 8, trail: 20 }]],
    blows: [[
      [0, { ...TWO, yaw: -24, lean: 14, y: -4, turn: 1, arm: -14, reach: 0.7, aim: 0, grip: 4, hold: -10, nearX: -12, farX: 10, trail: 35 }],
      [1, { ...TWO, yaw: 120, lean: 14, y: -4, turn: 1, arm: -18, reach: 0.7, aim: -4, grip: 4, hold: -10, nearX: -12, farX: 10, trail: 50 }],
    ]],
    rest: [[0.3, { ...TWO, yaw: 140, lean: 14, y: -4, turn: 0.8, arm: -30, reach: 0.7, aim: -10, grip: 4, hold: -10, nearX: -11, farX: 9 }], [0.85, {}]],
  },
  'spear.vault': {
    // Up over the planted butt, both feet off the road, and down behind the point.
    wind: [
      [0.3, { ...TWO, lean: 20, y: -7, turn: 0, arm: -30, reach: 0.7, aim: 98, hold: -14, x: 0, nearX: -11, farX: 8 }],
      [0.75, { ...TWO, lean: 4, y: 17, turn: -0.6, arm: 74, reach: 0.8, aim: -2, hold: 15, x: -2, nearX: -12, nearY: 20, farX: 5, farY: 22, trail: 40 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 38, y: -4, turn: 0.8, arm: -14, reach: 0.8, aim: -19, hold: 13, x: 1, nearX: -18, farX: 12, trail: 35 }],
      [1, { ...TWO, lean: 44, y: -8, turn: 0.8, arm: -28, reach: 0.85, aim: -24, hold: 12, x: 2, nearX: -18, farX: 13, trail: 25 }],
    ]],
    rest: [[0.45, { ...TWO, lean: 44, y: -8, turn: 0.8, arm: -28, reach: 0.85, aim: -24, hold: 12, x: 2, nearX: -18, farX: 13 }]],
  },
  'spear.heavy': {
    // Down behind it, held there, and then the whole length of the road in one line.
    wind: [
      [0.35, { ...TWO, lean: 10, y: -6, turn: -1, arm: 24, reach: -0.6, aim: 6, hold: 17, x: -5, nearX: -11, farX: 7 }],
      [0.88, { ...COILED, lean: 6, y: -9, reach: -1, x: -10, nearX: -14, farX: 8 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 40, y: -8, turn: 1, arm: -2, reach: 1, aim: 0, grip: -9, hold: 3, x: 3, nearX: -25, farX: 15, trail: 45 }],
      [1, { lean: 42, y: -9, turn: 1, arm: 0, reach: 1, aim: 0, grip: -10, off: 178, offReach: 0.95, x: 3, nearX: -26, farX: 15, trail: 55 }],
    ]],
    rest: [[0.45, { lean: 42, y: -9, turn: 1, arm: -2, reach: 1, aim: -1, grip: -10, off: 178, offReach: 0.95, x: 3, nearX: -26, farX: 15 }]],
  },

  // ---- Fangs. One in each hand, by turns, and always low and close.
  'fangs.cut1': {
    wind: [[0.5, { lean: 10, y: -4, turn: -0.7, arm: 124, reach: 0.7, aim: 118, off: -60, offReach: 0.6, offAim: 20, nearX: -9, farX: 8 }]],
    blows: [[
      [0, { lean: 24, y: -5, turn: 1, arm: 4, reach: 0.8, aim: 10, off: -120, offReach: 0.7, offAim: -20, nearX: -13, farX: 11, trail: 12 }],
      [1, { lean: 26, y: -5, turn: 1, arm: -56, reach: 0.85, aim: -58, off: -130, offReach: 0.7, offAim: -20, nearX: -13, farX: 11, trail: 12 }],
    ]],
  },
  'fangs.cut2': {
    // The far hand, while the near one goes back.
    wind: [[0.5, { lean: 16, y: -5, turn: 0.4, arm: -90, reach: 0.7, aim: -80, off: 118, offReach: 0.75, offAim: 116, nearX: -11, farX: 10 }]],
    blows: [[
      [0, { lean: 26, y: -5, turn: -1, arm: -140, reach: 0.75, aim: -120, off: 4, offReach: 0.5, offAim: 8, nearX: -13, farX: 12, trail: 12 }],
      [1, { lean: 28, y: -5, turn: -1, arm: -150, reach: 0.75, aim: -130, off: -54, offReach: 0.8, offAim: -56, nearX: -13, farX: 12, trail: 12 }],
    ]],
  },
  'fangs.cut3': {
    // Up from below.
    wind: [[0.5, { lean: 26, y: -7, turn: -0.4, arm: -124, reach: 0.8, aim: -116, off: -70, offReach: 0.7, offAim: -30, nearX: -11, farX: 9 }]],
    blows: [[
      [0, { lean: 20, y: -4, turn: 1, arm: -6, reach: 0.85, aim: 2, off: -130, offReach: 0.7, offAim: -40, nearX: -13, farX: 11, trail: 14 }],
      [1, { lean: 10, y: -1, turn: 1, arm: 58, reach: 0.95, aim: 76, off: -140, offReach: 0.7, offAim: -40, nearX: -12, farX: 11, trail: 14 }],
    ]],
  },
  'fangs.cut4': {
    wind: [[0.5, { lean: 22, y: -7, turn: 0.4, arm: 40, reach: 0.7, aim: 70, off: -118, offReach: 0.8, offAim: -110, nearX: -11, farX: 9 }]],
    blows: [[
      [0, { lean: 20, y: -4, turn: -1, arm: 120, reach: 0.6, aim: 100, off: -4, offReach: 0.55, offAim: 4, nearX: -13, farX: 12, trail: 14 }],
      [1, { lean: 12, y: -1, turn: -1, arm: 140, reach: 0.6, aim: 110, off: 56, offReach: 1, offAim: 74, nearX: -12, farX: 12, trail: 14 }],
    ]],
  },
  'fangs.cut5': {
    // Straight in, past the shoulder.
    wind: [[0.5, { lean: 14, y: -5, turn: -1, arm: 8, reach: -0.6, aim: 2, off: 20, offReach: 0.7, offAim: 60, nearX: -11, farX: 8 }]],
    blows: [[
      [0, { lean: 28, y: -5, turn: 1, arm: 0, reach: 0.72, aim: 0, off: -150, offReach: 0.7, offAim: 20, nearX: -16, farX: 12, trail: 18 }],
      [1, { lean: 30, y: -5, turn: 1, arm: -2, reach: 0.95, aim: 0, off: -150, offReach: 0.75, offAim: 20, nearX: -16, farX: 12, trail: 18 }],
    ]],
  },
  'fangs.cut6': {
    // Both at once, crossed over his head and torn apart.
    wind: [[0.55, { lean: -4, y: 3, turn: 0, arm: 108, reach: 0.85, aim: 60, off: 96, offReach: 0.85, offAim: 130, x: -2, nearX: -8, nearY: 2, farX: 7, farY: 3 }]],
    blows: [[
      [0, { lean: 28, y: -6, turn: 0.4, arm: 6, reach: 0.9, aim: 16, off: -6, offReach: 0.95, offAim: -14, nearX: -15, farX: 12, trail: 20 }],
      [1, { lean: 34, y: -8, turn: 0.4, arm: -58, reach: 0.95, aim: -70, off: -34, offReach: 1, offAim: -50, nearX: -15, farX: 12, trail: 20 }],
    ]],
    rest: [[0.35, { lean: 34, y: -8, turn: 0.4, arm: -64, reach: 0.95, aim: -78, off: -40, offReach: 1, offAim: -56, nearX: -15, farX: 12 }]],
  },
  'fangs.through': {
    // As low as he goes, one blade before him and one behind: seen from either side it is the same.
    wind: [[0.5, { lean: 30, y: -9, turn: -0.4, arm: 150, reach: 0.6, aim: 120, off: 150, offReach: 0.6, offAim: 100, nearX: -12, farX: 6, trail: 25 }]],
    blows: [[
      [0, { lean: 44, y: -9, turn: 1, nod: -14, arm: -2, reach: 0.5, aim: 4, off: 176, offReach: 0.95, offAim: 176, nearX: -20, farX: 12, trail: 45 }],
      [1, { lean: 40, y: -9, turn: 1, nod: -12, arm: -40, reach: 0.95, aim: -26, off: 196, offReach: 0.95, offAim: 208, nearX: -19, farX: 13, trail: 45 }],
    ]],
    rest: [[0.25, { lean: 24, y: -9, turn: 0.6, arm: -50, reach: 0.95, aim: -30, off: 200, offReach: 0.95, offAim: 208, nearX: -17, farX: 13, trail: 10 }]],
  },
  'fangs.cross': {
    // From where `AIMS` has it: one over the other, and then each its own way.
    wind: [[0.5, { lean: 22, y: -8, turn: -0.2, arm: 130, reach: 0.7, aim: 80, off: 120, offReach: 0.7, offAim: 110, x: -2, nearX: -12, farX: 9 }]],
    blows: [
      [
        [0, { lean: 32, y: -6, turn: 0.4, arm: 2, reach: 0.9, aim: 24, off: -14, offReach: 0.9, offAim: -26, nearX: -18, farX: 12, trail: 25 }],
        [1, { lean: 32, y: -6, turn: 0.4, arm: -14, reach: 0.9, aim: -10, off: 2, offReach: 0.9, offAim: 8, nearX: -18, farX: 12, trail: 25 }],
      ],
      [
        [0, { lean: 24, y: -4, turn: 1, arm: -2, reach: 1, aim: 4, off: 8, offReach: 1, offAim: 30, nearX: -17, farX: 12, trail: 20 }],
        [1, { lean: 14, y: -3, turn: 1, arm: -96, reach: 1, aim: -120, off: 74, offReach: 1, offAim: 96, nearX: -15, farX: 12, trail: 15 }],
      ],
    ],
    rest: [[0.35, { lean: 14, y: -3, turn: 1, arm: -100, reach: 1, aim: -126, off: 80, offReach: 1, offAim: 104, nearX: -15, farX: 12 }]],
  },
  'fangs.flurry': {
    // Left and right and left and right, and the last with both.
    wind: [[0.6, { lean: 14, y: -6, turn: -1, arm: 8, reach: -0.7, aim: 2, off: -20, offReach: 0.3, offAim: 0, nearX: -12, farX: 9 }]],
    blows: [
      ...([[1, 1], [-1, 9], [1, -8], [-1, -2]] as const).map(([side, up]): Key[] => [
        [0, { lean: 28, y: -5, turn: side, arm: side > 0 ? up : 10, reach: side > 0 ? 0.8 : -0.5, aim: side > 0 ? up : 4, off: side > 0 ? -30 : up, offReach: side > 0 ? 0.25 : 0.85, offAim: side > 0 ? 0 : up, nearX: -15, farX: 12, trail: 20 }],
        [1, { lean: 29, y: -5, turn: side, arm: side > 0 ? up : 10, reach: side > 0 ? 1 : -0.6, aim: side > 0 ? up : 4, off: side > 0 ? -30 : up, offReach: side > 0 ? 0.25 : 1, offAim: side > 0 ? 0 : up, nearX: -15, farX: 12, trail: 20 }],
      ]),
      [
        [0, { lean: 34, y: -6, turn: 0.3, arm: 0, reach: 0.95, aim: 0, off: 4, offReach: 1, offAim: 3, nearX: -18, farX: 12, trail: 30 }],
        [1, { lean: 36, y: -7, turn: 0.3, arm: -2, reach: 1, aim: 0, off: 2, offReach: 1, offAim: 3, nearX: -19, farX: 12, trail: 30 }],
      ],
    ],
    rest: [[0.35, { lean: 34, y: -6, turn: 0.3, arm: -6, reach: 0.95, aim: -4, off: 0, offReach: 1, offAim: 0, nearX: -18, farX: 12 }]],
  },
  'fangs.leap': {
    // Off both feet, the points turned down, and all of him on top of them.
    wind: [
      [0.25, { lean: 24, y: -9, turn: 0, arm: -120, reach: 0.7, aim: -100, off: -100, offReach: 0.7, offAim: -100, nearX: -11, farX: 8 }],
      [0.75, { lean: -4, y: 17, turn: 0, arm: 96, reach: 0.95, aim: 20, off: 84, offReach: 0.95, offAim: 20, x: -2, nearX: -11, nearY: 22, farX: 4, farY: 19, trail: 45 }],
    ],
    blows: [[
      [0, { lean: 42, y: -4, turn: 0.3, arm: -8, reach: 0.95, aim: -34, off: -2, offReach: 0.95, offAim: -30, x: 1, nearX: -17, farX: 12, trail: 35 }],
      [1, { lean: 50, y: -9, turn: 0.3, arm: -34, reach: 0.95, aim: -48, off: -28, offReach: 0.95, offAim: -44, x: 2, nearX: -17, farX: 13, trail: 20 }],
    ]],
    rest: [[0.45, { lean: 50, y: -9, turn: 0.3, arm: -34, reach: 0.95, aim: -48, off: -28, offReach: 0.95, offAim: -44, x: 2, nearX: -17, farX: 13 }]],
  },
  'fangs.heavy': {
    // Down on his heels with his arms round himself, and then both blades one way, and back the other.
    wind: [
      [0.35, { lean: 22, y: -9, turn: -0.8, arm: 170, reach: 0.6, aim: 150, off: 140, offReach: 0.5, offAim: 140, x: -3, nearX: -12, farX: 8 }],
      [0.85, { lean: 28, y: -11, turn: -1, arm: 186, reach: 0.8, aim: 190, off: 160, offReach: 0.7, offAim: 176, x: -6, nearX: -14, farX: 8 }],
    ],
    blows: [
      [
        [0, { lean: 34, y: -7, turn: 1, arm: 2, reach: 1, aim: 6, off: -8, offReach: 1, offAim: -4, x: 2, nearX: -20, farX: 14, trail: 35 }],
        [1, { lean: 34, y: -7, turn: 1, arm: -66, reach: 1, aim: -80, off: -60, offReach: 1, offAim: -70, x: 2, nearX: -20, farX: 14, trail: 35 }],
      ],
      [
        [0, { lean: 28, y: -5, turn: 0.4, arm: -4, reach: 1, aim: 4, off: 4, offReach: 1, offAim: 10, x: 2, nearX: -19, farX: 14, trail: 25 }],
        [1, { lean: 10, y: -1, turn: 0.2, arm: 76, reach: 1, aim: 100, off: 70, offReach: 1, offAim: 90, x: 1, nearX: -16, farX: 12, trail: 15 }],
      ],
    ],
    rest: [[0.4, { lean: 8, y: -1, turn: 0.2, arm: 82, reach: 1, aim: 108, off: 76, offReach: 1, offAim: 98, x: 1, nearX: -16, farX: 12 }]],
  },

  // ---- Reaper. It never stops: each sweep is the wind-up of the next. The shaft is held level and he turns with it.
  'reaper.sweep1': {
    wind: [[0.6, { ...TWO, yaw: -24, lean: 2, y: -3, turn: -1, arm: 162, reach: 0.75, aim: 172, hold: 13, x: -3, nearX: -10, farX: 8, trail: 10 }]],
    blows: [[
      [0, { ...TWO, yaw: -20, lean: 18, y: -4, turn: 0.8, arm: -14, reach: 0.95, aim: -4, hold: 14, nearX: -13, farX: 11, trail: 30 }],
      [1, { ...TWO, yaw: 138, lean: 18, y: -5, turn: 0.8, arm: -26, reach: 0.75, aim: -8, hold: 14, nearX: -13, farX: 11, trail: 40 }],
    ]],
    rest: [[0.3, { ...TWO, yaw: 156, lean: 14, y: -4, turn: 0.6, arm: -30, reach: 0.72, aim: -4, hold: 14, nearX: -12, farX: 10 }], [0.85, {}]],
  },
  'reaper.sweep2': {
    // And back the other way.
    wind: [[0.55, { ...TWO, yaw: 20, lean: 22, y: -5, turn: 0.2, arm: -140, reach: 0.75, aim: -168, hold: 13, x: -1, nearX: -11, farX: 9 }]],
    blows: [[
      [0, { ...TWO, yaw: 18, lean: 20, y: -4, turn: -0.3, arm: -10, reach: 1, aim: 0, hold: 14, nearX: -12, farX: 12, trail: 30 }],
      [1, { ...TWO, yaw: -138, lean: 16, y: -4, turn: -0.8, arm: -10, reach: 0.8, aim: 4, hold: 14, nearX: -12, farX: 12, trail: 40 }],
    ]],
    rest: [[0.3, { ...TWO, yaw: -156, lean: 12, y: -4, turn: -0.6, arm: -20, reach: 0.75, aim: 10, hold: 14, nearX: -11, farX: 10 }], [0.85, {}]],
  },
  'reaper.sweep3': {
    // Up over his shoulder, and down across all of them.
    wind: [
      [0.35, { ...TWO, lean: 0, y: -2, turn: -0.6, arm: 150, reach: 0.7, aim: 150, hold: 13, x: -3, nearX: -9, farX: 7 }],
      [0.75, { ...TWO, lean: -14, y: 3, turn: -0.2, arm: 110, reach: 0.95, aim: 138, hold: 13, x: -4, nearX: -9, farX: 5, farY: 4, trail: 15 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 32, y: -6, turn: 0.8, arm: 4, reach: 0.95, aim: 8, hold: 13, x: 1, nearX: -17, farX: 12, trail: 30 }],
      [1, { ...TWO, lean: 40, y: -8, turn: 0.8, arm: -48, reach: 0.95, aim: -34, hold: 13, x: 1, nearX: -17, farX: 12, trail: 20 }],
    ]],
    rest: [[0.4, { ...TWO, lean: 40, y: -8, turn: 0.8, arm: -52, reach: 0.95, aim: -38, hold: 13, x: 1, nearX: -17, farX: 12 }]],
  },
  'reaper.mow': {
    // Bent double, the blade along the ground.
    wind: [[0.5, { ...TWO, yaw: -20, lean: 26, y: -9, turn: -1, arm: -166, reach: 0.75, aim: -172, hold: 13, x: -3, nearX: -12, farX: 7, trail: 25 }]],
    blows: [[
      [0, { ...TWO, yaw: -18, lean: 38, y: -8, turn: 1, arm: -36, reach: 0.95, aim: -12, hold: 14, nearX: -18, farX: 12, trail: 45 }],
      [1, { ...TWO, yaw: 140, lean: 34, y: -8, turn: 1, arm: -46, reach: 0.85, aim: -12, hold: 14, nearX: -17, farX: 12, trail: 45 }],
    ]],
    rest: [[0.35, { ...TWO, yaw: 156, lean: 26, y: -7, turn: 0.8, arm: -46, reach: 0.8, aim: -8, hold: 14, nearX: -15, farX: 11 }], [0.85, {}]],
  },
  'reaper.harvest': {
    // From where `AIMS` has it.
    wind: [[0.5, { ...TWO, yaw: -34, lean: 2, y: -5, turn: -1, arm: 150, reach: 0.9, aim: 158, hold: 12, x: -4, nearX: -13, farX: 7, trail: 20 }]],
    blows: [[
      [0, { ...TWO, yaw: -20, lean: 26, y: -6, turn: 1, arm: -12, reach: 0.95, aim: -4, hold: 11, x: 2, nearX: -19, farX: 13, trail: 45 }],
      [1, { ...TWO, yaw: 170, lean: 22, y: -6, turn: 1, arm: -18, reach: 0.95, aim: -6, hold: 11, x: 2, nearX: -17, farX: 13, trail: 60 }],
    ]],
    rest: [[0.35, { ...TWO, yaw: 186, lean: 18, y: -6, turn: 0.8, arm: -28, reach: 0.9, aim: -6, hold: 12, nearX: -15, farX: 12 }], [0.8, { yaw: 360 }], [1, { yaw: 360 }]],
  },
  'reaper.circle': {
    wind: [[0.5, { ...TWO, yaw: -150, lean: 6, y: -3, turn: 0, arm: -10, reach: 0.8, aim: 4, hold: 13, nearX: -10, farX: 8, trail: 25 }]],
    blows: [round({ ...TWO, lean: 14, y: -4, turn: 0.8, arm: -10, reach: 0.9, aim: -2, hold: 13, nearX: -13, farX: 10, trail: 60 }, 0, 360)],
    rest: [[0.3, { ...TWO, yaw: 380, lean: 16, y: -5, turn: 0.8, arm: -40, reach: 0.85, aim: -14, hold: 13, nearX: -12, farX: 10 }], [0.9, { yaw: 360 }], [1, { yaw: 360 }]],
  },
  'reaper.gather': {
    // Out over their heads at the end of the shaft, the blade behind them, and home with a heave.
    wind: [
      [0.4, { ...TWO, lean: -4, y: -2, turn: -0.8, arm: 120, reach: 0.8, aim: 126, hold: 13, x: -3, nearX: -10, farX: 7 }],
      [0.8, { ...TWO, lean: 6, y: 3, turn: 0, arm: 80, reach: 1, aim: 64, grip: -8, hold: 4, x: 0, nearX: -12, farX: 9, farY: 5, trail: 25 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 38, y: -6, turn: 1, arm: 6, reach: 1, aim: 2, grip: -16, hold: -6, x: 4, nearX: -23, farX: 15, trail: 35 }],
      [1, { ...TWO, lean: 40, y: -8, turn: 1, arm: -8, reach: 1, aim: -10, grip: -16, hold: -6, x: 4, nearX: -23, farX: 15, trail: 25 }],
    ]],
    rest: [
      [0.28, { ...TWO, lean: -20, y: -7, turn: -0.8, arm: 6, reach: 0.4, aim: -10, grip: -12, hold: 4, x: -6, nearX: -10, farX: 14, trail: -10 }],
      [0.45, { ...TWO, lean: -20, y: -7, turn: -0.8, arm: 6, reach: 0.35, aim: -8, grip: -10, hold: 4, x: -6, nearX: -10, farX: 14 }],
    ],
  },
  'reaper.heavy': {
    // Turned away from them, as far as his back lets him, and a breath; then the whole field.
    wind: [
      [0.35, { ...TWO, lean: 2, y: -4, turn: -0.7, arm: 136, reach: 0.75, aim: 146, hold: 13, x: -3, nearX: -11, farX: 7 }],
      [0.88, { ...TWO, yaw: -34, lean: 0, y: -8, turn: -1, arm: 168, reach: 0.95, aim: 184, hold: 11, x: -7, nearX: -15, farX: 7 }],
    ],
    blows: [[
      [0, { ...TWO, yaw: -20, lean: 32, y: -7, turn: 1, arm: -10, reach: 1, aim: -4, grip: -6, hold: 6, x: 4, nearX: -22, farX: 15, trail: 45 }],
      [1, { ...TWO, yaw: 190, lean: 30, y: -8, turn: 1, arm: -18, reach: 1, aim: -8, grip: -6, hold: 6, x: 4, nearX: -20, farX: 15, trail: 60 }],
    ]],
    rest: [[0.45, { ...TWO, yaw: 204, lean: 28, y: -8, turn: 1, arm: -30, reach: 1, aim: -10, grip: -6, hold: 6, x: 3, nearX: -18, farX: 14 }], [0.85, { yaw: 360 }], [1, { yaw: 360 }]],
  },

  // ---- Chainstar. The hand goes first and the star comes after it. `edge` 1 is a taut chain, 0 one that hangs.
  'chainstar.lash1': {
    // Back over the shoulder, a beat, and over.
    wind: [
      [0.4, { lean: 2, y: -1, turn: -0.8, arm: 140, reach: 0.75, aim: 200, edge: 0.7, off: -10, offReach: 0.7, x: -2, nearX: -9, farX: 7 }],
      [0.8, { lean: 8, y: 0, turn: 0, arm: 96, reach: 0.95, aim: 150, edge: 1, off: -60, offReach: 0.7, x: -1, nearX: -10, farX: 8 }],
    ],
    blows: [[
      [0, { lean: 20, y: -3, turn: 1, arm: -4, reach: 0.8, aim: 4, edge: 1, off: -140, offReach: 0.8, nearX: -13, farX: 10, trail: 12 }],
      [1, { lean: 24, y: -4, turn: 1, arm: -44, reach: 0.85, aim: -30, edge: 1, off: -150, offReach: 0.8, nearX: -13, farX: 10, trail: 12 }],
    ]],
    rest: [[0.4, { lean: 22, y: -4, turn: 1, arm: -60, reach: 0.85, aim: -80, edge: 0.6, off: -140, offReach: 0.8, nearX: -12, farX: 10 }]],
  },
  'chainstar.lash2': {
    // On round, from below and up.
    wind: [[0.5, { lean: 24, y: -5, turn: -0.2, arm: -120, reach: 0.8, aim: -150, edge: 1, off: -90, offReach: 0.7, x: -1, nearX: -11, farX: 9 }]],
    blows: [[
      [0, { lean: 16, y: -3, turn: 1, arm: -14, reach: 0.85, aim: -4, edge: 1, off: -150, offReach: 0.8, nearX: -13, farX: 11, trail: 14 }],
      [1, { lean: 4, y: 0, turn: 0.8, arm: 54, reach: 0.95, aim: 60, edge: 1, off: -150, offReach: 0.8, nearX: -11, farX: 10, trail: 14 }],
    ]],
    rest: [[0.4, { lean: 2, y: 0, turn: 0.6, arm: 74, reach: 0.95, aim: 104, edge: 0.7, off: -150, offReach: 0.8, nearX: -11, farX: 10 }]],
  },
  'chainstar.lash3': {
    // Once round over his head, and down with both hands.
    wind: [
      [0.35, { ...TWO, lean: 0, y: -1, turn: -0.4, arm: 104, reach: 0.9, aim: 250, edge: 1, hold: -6, x: -2, nearX: -9, farX: 7 }],
      [0.8, { ...TWO, lean: -12, y: 4, turn: 0, arm: 104, reach: 1, aim: 146, edge: 1, hold: -6, x: -3, nearX: -9, nearY: 3, farX: 6, farY: 5, trail: 15 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 32, y: -6, turn: 0.5, arm: -4, reach: 0.9, aim: 0, edge: 1, hold: -6, x: 0, nearX: -15, farX: 12, trail: 15 }],
      [1, { ...TWO, lean: 38, y: -8, turn: 0.5, arm: -42, reach: 0.9, aim: -28, edge: 1, hold: -6, x: 0, nearX: -15, farX: 12 }],
    ]],
    rest: [[0.4, { ...TWO, lean: 38, y: -8, turn: 0.5, arm: -46, reach: 0.9, aim: -36, edge: 0.8, hold: -6, x: 0, nearX: -15, farX: 12 }]],
  },
  'chainstar.swing': {
    wind: [[0.55, { lean: 26, y: -8, turn: -0.8, arm: -160, reach: 0.8, aim: -190, edge: 1, off: 0, offReach: 0.8, x: -3, nearX: -12, farX: 6, trail: 25 }]],
    blows: [[
      [0, { lean: 32, y: -6, turn: 1, arm: -18, reach: 0.95, aim: -8, edge: 1, off: -170, offReach: 0.9, x: 1, nearX: -19, farX: 12, trail: 40 }],
      [1, { lean: 14, y: -2, turn: 1, arm: 48, reach: 1, aim: 66, edge: 1, off: -160, offReach: 0.9, x: 1, nearX: -16, farX: 12, trail: 25 }],
    ]],
    rest: [[0.35, { lean: 8, y: -1, turn: 0.8, arm: 70, reach: 0.95, aim: 112, edge: 0.7, off: -150, offReach: 0.85, nearX: -14, farX: 11 }]],
  },
  'chainstar.cast': {
    // From where `AIMS` has it: let go, and the chain runs out.
    wind: [[0.5, { lean: 14, y: -4, turn: -0.2, arm: 108, reach: 0.95, aim: 124, edge: 1, long: 1.2, off: -30, offReach: 0.8, x: -1, nearX: -13, farX: 9, trail: 15 }]],
    blows: [[
      [0, { lean: 32, y: -5, turn: 1, arm: 6, reach: 1, aim: 3, edge: 1, long: 1.75, off: -170, offReach: 0.9, x: 2, nearX: -20, farX: 13, trail: 35 }],
      [1, { lean: 36, y: -7, turn: 1, arm: -8, reach: 1, aim: -7, edge: 1, long: 1.85, off: -170, offReach: 0.9, x: 2, nearX: -21, farX: 13, trail: 35 }],
    ]],
    rest: [[0.45, { lean: 26, y: -6, turn: 0.8, arm: -20, reach: 0.9, aim: -20, edge: 0.7, long: 1.2, off: -150, offReach: 0.85, x: 1, nearX: -18, farX: 12 }]],
  },
  'chainstar.whirl': {
    // Round over his head. It begins again where it ends, so nobody sees the seam.
    wind: [[0.5, { yaw: -150, lean: 2, y: -2, turn: 0, arm: 40, reach: 0.95, aim: 10, edge: 1, off: -110, offReach: 0.8, nearX: -10, farX: 8, trail: 20 }]],
    blows: [round({ lean: 4, y: -2, turn: 0.4, arm: 30, reach: 1, aim: 6, edge: 1, off: -140, offReach: 0.9, nearX: -11, farX: 10, trail: 50 }, 0, 360)],
    rest: [[0.35, { yaw: 380, lean: 12, y: -4, turn: 0.6, arm: -10, reach: 0.95, aim: -30, edge: 0.7, off: -140, offReach: 0.85, nearX: -12, farX: 10 }], [0.8, { yaw: 360 }], [1, { yaw: 360 }]],
  },
  'chainstar.throw': {
    // From behind his heels, over the top, and all the chain there is.
    wind: [
      [0.35, { ...TWO, lean: 0, y: -3, turn: -0.8, arm: 170, reach: 0.8, aim: 214, edge: 1, hold: -6, x: -4, nearX: -11, farX: 7 }],
      [0.8, { ...TWO, lean: -10, y: 3, turn: 0, arm: 104, reach: 1, aim: 112, edge: 1, long: 1.5, hold: -5, x: -2, nearX: -11, farX: 7, farY: 6, trail: 15 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 34, y: -5, turn: 0.7, arm: 2, reach: 1, aim: 4, edge: 1, long: 2.35, hold: -3, x: 3, nearX: -20, farX: 14, trail: 25 }],
      [1, { ...TWO, lean: 42, y: -8, turn: 0.7, arm: -22, reach: 1, aim: -10, edge: 1, long: 2.4, hold: -3, x: 3, nearX: -21, farX: 14, trail: 15 }],
    ]],
    rest: [
      [0.3, { ...TWO, lean: 42, y: -8, turn: 0.7, arm: -24, reach: 1, aim: -11, edge: 1, long: 2.35, hold: -3, x: 3, nearX: -21, farX: 14 }],
      [0.65, { ...TWO, lean: 4, y: -5, turn: -0.6, arm: -40, reach: 0.6, aim: -14, edge: 0.7, long: 1.2, hold: -5, x: -2, nearX: -13, farX: 11 }],
    ],
  },
  'chainstar.heavy': {
    // Three times round over his head, faster each time, and everything down on the road.
    wind: [
      [0.2, { ...TWO, lean: 0, y: -2, turn: -0.4, arm: 98, reach: 0.9, aim: 100, edge: 1, hold: -6, x: -2, nearX: -10, farX: 7 }],
      [0.45, { ...TWO, lean: -4, y: 0, turn: 0, arm: 100, reach: 0.95, aim: 460, edge: 1, hold: -6, x: -3, nearX: -10, farX: 7 }],
      [0.68, { ...TWO, lean: -8, y: 1, turn: 0, arm: 102, reach: 0.95, aim: 820, edge: 1, long: 1.15, hold: -6, x: -4, nearX: -10, farX: 6 }],
      [0.92, { ...TWO, lean: -16, y: 4, turn: 0, arm: 108, reach: 1, aim: 862, edge: 1, long: 1.3, hold: -6, x: -5, nearX: -10, farX: 5, farY: 7 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 38, y: -7, turn: 0.6, arm: -14, reach: 1, aim: 718, edge: 1, long: 1.75, hold: -4, x: 2, nearX: -19, farX: 14, trail: 25 }],
      [1, { ...TWO, lean: 46, y: -9, turn: 0.6, arm: -34, reach: 1, aim: 708, edge: 1, long: 1.8, hold: -4, x: 2, nearX: -19, farX: 14 }],
    ]],
    rest: [[0.45, { ...TWO, lean: 46, y: -9, turn: 0.6, arm: -34, reach: 1, aim: 706, edge: 0.9, long: 1.7, hold: -4, x: 2, nearX: -19, farX: 14 }], [0.9, { aim: 720, edge: 0.2 }], [1, { aim: 720 }]],
  },
};

/** The weapon of the Hit hand drawn back, for as long as Hit is held. Times are over the set's `draws`. */
export const AIMS: Record<string, readonly Key[]> = {
  sword: [
    [0, {}],
    [0.5, { lean: 10, y: -4, turn: -0.6, arm: -150, reach: 0.7, aim: -170, off: 10, offReach: 0.7, nearX: -9, farX: 8 }],
    [1, { lean: 16, y: -6, turn: -1, arm: 184, reach: 0.85, aim: 186, off: -4, offReach: 0.8, x: -3, nearX: -11, farX: 8 }],
  ],
  twinhead: [
    [0, {}],
    [0.4, { ...TWO, lean: 4, y: -1, turn: -0.4, arm: 56, reach: 0.8, aim: 92, edge: -0.4, hold: -9, x: -2, nearX: -9, farX: 7 }],
    [1, { ...TWO, lean: -12, y: -2, turn: -0.3, arm: 106, reach: 0.9, aim: 168, edge: -1, hold: -9, x: -5, nearX: -11, farX: 6 }],
  ],
  spear: [
    [0, { arm: 110, reach: 0.6, aim: 70, both: 0, off: -60 }],
    [0.45, { ...TWO, lean: 8, y: -4, turn: -0.4, arm: 10, reach: -0.4, aim: 14, hold: 16, x: -2, nearX: -10, farX: 8 }],
    [1, COILED],
  ],
  fangs: [
    [0, {}],
    [1, { lean: 20, y: -8, turn: -0.4, arm: 176, reach: 0.7, aim: 120, off: 150, offReach: 0.55, offAim: 96, x: -3, nearX: -12, farX: 8 }],
  ],
  reaper: [
    [0, {}],
    [0.5, { ...TWO, lean: 6, y: -4, turn: -0.8, yaw: -30, arm: -130, reach: 0.7, aim: 150, hold: 13, x: -2, nearX: -10, farX: 7 }],
    [1, { ...TWO, lean: 4, y: -6, turn: -1, yaw: -40, arm: 170, reach: 0.8, aim: 176, hold: 13, x: -4, nearX: -12, farX: 7 }],
  ],
  chainstar: [
    [0, {}],
    [0.4, { lean: 4, y: -3, turn: -0.8, arm: -120, reach: 0.8, aim: -120, edge: 0.9, off: 10, offReach: 0.7, nearX: -10, farX: 7 }],
    [0.7, { lean: 0, y: -4, turn: -1, arm: 150, reach: 0.8, aim: -260, edge: 1, off: 14, offReach: 0.8, x: -3, nearX: -11, farX: 7 }],
    [1, { lean: 2, y: -5, turn: -1, arm: 150, reach: 0.85, aim: -205, edge: 1, off: 14, offReach: 0.8, x: -4, nearX: -12, farX: 7 }],
  ],
};

/** Lying on the back, for whoever is down. */
export const LYING: Partial<Pose> = { spin: 86, y: -13.5, x: -2, loose: 1, lean: 0, nod: -8, arm: 88, reach: 0.95, aim: 92, off: -62, offReach: 0.7, nearX: 1, farX: 7, farY: 4, both: 0 };

/** Knocked off the feet and onto the back. */
export const DOWN: readonly Key[] = [
  [0, { spin: 12, lean: -14, arm: 40, reach: 0.9, aim: 110, off: 50, loose: 0.3, both: 0, nearX: 2, farX: 10 }],
  [0.14, { spin: 58, y: 0, lean: -10, loose: 1, arm: 70, reach: 0.95, aim: 110, off: 40, both: 0, nearX: 6, nearY: 3, farX: 12, farY: 8 }],
  [0.27, LYING],
  // One small bounce.
  [0.34, { ...LYING, y: -11, farY: 7 }],
  [0.42, LYING],
];

export const RISE: readonly Key[] = [
  [0, LYING],
  [0.35, { spin: 40, y: -13, lean: 20, loose: 0.6, arm: -120, reach: 0.9, aim: 20, off: -50, both: 0, nearX: 2, nearY: 2, farX: 10 }],
  [0.65, { spin: 0, y: -11, lean: 38, nod: 14, arm: -70, reach: 0.85, aim: 10, off: -40, both: 0, nearX: -9, farX: 8 }],
  [1, {}],
];

/** Down for good: to the knees, then forward over them. */
export const FALLEN: readonly Key[] = [
  [0, { lean: -10, arm: -40, aim: 40, off: 20, both: 0 }],
  [0.3, { lean: 14, y: -11.5, nod: 20, arm: -70, reach: 0.9, aim: -20, off: -80, both: 0, nearX: -13, farX: -10 }],
  [0.5, { lean: 18, y: -12, nod: 30, arm: -72, reach: 0.9, aim: -20, off: -84, both: 0, nearX: -13, farX: -10 }],
  [0.85, { spin: -84, y: -13.5, x: 4, loose: 1, lean: 4, nod: -12, arm: 84, reach: 0.95, aim: 84, off: 60, offReach: 0.7, both: 0, nearX: -2, farX: -4, farY: 2 }],
];

export const HURT: readonly Key[] = [
  [0, { lean: -20, nod: -16, turn: -0.8, x: -4, arm: -10, reach: 0.9, aim: 70, off: 10, offReach: 0.9, both: 0, nearX: -7, farX: 8, farY: 2 }],
  [0.4, { lean: -14, nod: -4, turn: -0.6, x: -4, arm: -40, reach: 0.8, aim: 50, off: -20, both: 0, nearX: -8, farX: 7 }],
  [1, {}],
];

export const STAGGER: readonly Key[] = [
  [0, { lean: -18, nod: -10, x: -3, arm: -30, aim: 30, both: 0 }],
  [0.2, { lean: 16, nod: 24, y: -5, arm: -84, reach: 0.95, aim: -30, off: -92, offReach: 0.95, both: 0 }],
  [0.85, { lean: 18, nod: 26, y: -6, arm: -84, reach: 0.95, aim: -32, off: -92, offReach: 0.95, both: 0 }],
  [1, {}],
];

/** A forward roll: tucked, once round, and up on the front foot. */
export const ROLL: readonly Key[] = [
  [0, { lean: 34, y: -7, nod: 20, arm: -60, reach: 0.6, aim: 40, off: -50, offReach: 0.6, both: 0, nearX: -9, farX: 9 }],
  [0.14, { spin: -60, lean: 44, y: -10, nod: 30, loose: 1, arm: -80, reach: 0.5, aim: 60, off: -70, offReach: 0.5, both: 0, nearX: 4, nearY: 9, farX: 7, farY: 9 }],
  [0.74, { spin: -330, lean: 44, y: -10, nod: 30, loose: 1, arm: -80, reach: 0.5, aim: 60, off: -70, offReach: 0.5, both: 0, nearX: 4, nearY: 9, farX: 7, farY: 9 }],
  [0.86, { spin: -360, lean: 34, y: -8, nod: 6, arm: -60, reach: 0.7, aim: 30, off: -50, both: 0, nearX: -8, farX: 10 }],
  [1, { spin: -360 }],
];

/** A Dewflask, in the far hand. The bottle is drawn in `../elf.ts`. */
export const DRINK: readonly Key[] = [
  [0, {}],
  [0.2, { lean: 2, arm: -80, reach: 0.9, aim: -20, off: -100, offReach: 0.5, both: 0 }],
  [0.36, { lean: -8, nod: -22, arm: -84, reach: 0.9, aim: -28, off: 48, offReach: 0.62, both: 0 }],
  [0.8, { lean: -12, nod: -28, arm: -84, reach: 0.9, aim: -28, off: 52, offReach: 0.62, both: 0 }],
  [1, {}],
];

/** Dawnburst: gathered low, then the weapon and the open hand thrown up. */
export const CAST: readonly Key[] = [
  [0, {}],
  [0.28, { lean: 20, y: -7, nod: 18, arm: -40, reach: 0.55, aim: 70, off: -30, offReach: 0.55, both: 0, nearX: -8, farX: 8 }],
  [0.4, { lean: -8, y: 1.5, nod: -20, arm: 84, reach: 1, aim: 90, off: 118, offReach: 1, both: 0, nearX: -8, farX: 8, trail: 45 }],
  [0.82, { lean: -8, y: 1, nod: -20, arm: 84, reach: 1, aim: 90, off: 118, offReach: 1, both: 0, nearX: -8, farX: 8, trail: 55 }],
  [1, {}],
];
