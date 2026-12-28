// Every pose of the elf. See `../pose.ts` for what the numbers are and `../timing.ts` for when they are due.
import type { Key, Pose } from '../pose';
import type { Strike } from '../timing';

/** How each weapon is held when nothing is happening. */
export const STANCES: Record<string, Partial<Pose>> = {
  sword: { lean: 8, y: -1.5, arm: -32, reach: 0.72, aim: 48, off: -100, offReach: 0.62, nearX: -7, farX: 7 },
  twinhead: { lean: 8, y: -1.5, arm: -78, reach: 0.72, aim: 62, both: 1, hold: 13, nearX: -8, farX: 8 },
  spear: { lean: 10, y: -2.5, turn: -0.3, arm: -98, reach: 0.72, aim: 14, both: 1, hold: 15, nearX: -9, farX: 8 },
};

/** Walking, on top of the stance. The feet are worked out in `../elf.ts`. */
export const WALKS: Record<string, Partial<Pose>> = {
  sword: { lean: 15, arm: -58, reach: 0.74, aim: 24 },
  twinhead: { lean: 14, arm: -84, reach: 0.7, aim: 70 },
  spear: { lean: 15, arm: -100, reach: 0.7, aim: 22 },
};

/** Reaching for a weapon that has just come to hand, and bringing it out. */
export const DRAWS: Record<string, readonly Key[]> = {
  sword: [[0, { arm: -120, reach: 0.55, aim: 100, off: -90 }], [0.45, { arm: 20, reach: 0.95, aim: 105 }], [1, {}]],
  twinhead: [[0, { arm: 125, reach: 0.6, aim: 128, both: 0, off: -60 }], [0.45, { arm: 70, reach: 0.9, aim: 118, both: 0 }], [1, {}]],
  spear: [[0, { arm: 110, reach: 0.6, aim: 100, both: 0, off: -60 }], [0.45, { arm: 20, reach: 0.9, aim: 60, both: 0 }], [1, {}]],
};

const TWO = { both: 1 } as const;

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
