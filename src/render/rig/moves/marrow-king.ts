// Every pose of the Marrow King. As `elf.ts`, in his own units: twice as large in pixels.
import { THRONE } from '../../../data/fighters/marrow-king';
import { fighters } from '../../../data/fighters';
import type { Key, Pose } from '../pose';
import type { Strike } from '../timing';

const TWO = { both: 1, hold: -7 } as const;

/** Upright and still, the sword low before him in both hands, its point towards whoever he looks at. */
export const STANCE: Partial<Pose> = { ...TWO, lean: 6, bend: 4, nod: 4, y: -1, arm: -58, reach: 0.78, aim: 24, nearX: -8, farX: 8 };
export const WALK: Partial<Pose> = { ...TWO, lean: 12, bend: 4, nod: 0, arm: -64, reach: 0.8, aim: 30 };

// ---- On his seat, a chain in each hand

export const SEATED: Partial<Pose> = { lean: -4, bend: 6, nod: 10, y: -10.5, x: 0, both: 0, arm: -14, reach: 0.78, off: -30, offReach: 0.82, nearX: 9, farX: 13 };
export const ASLEEP: Partial<Pose> = { ...SEATED, lean: 6, bend: 22, nod: 44, arm: -62, reach: 0.72, off: -70, offReach: 0.7 };
/** Leans out over his knees, then throws himself back with the chain. */
const reaches: Partial<Pose> = { ...SEATED, lean: 20, bend: 16, nod: -6, arm: 6, reach: 1, off: -8, offReach: 1 };
const HAULED: Partial<Pose> = { ...SEATED, lean: -16, bend: -8, nod: 0, arm: 158, reach: 0.8, off: -30, offReach: 0.8 };
const pulls = (hauled: Partial<Pose>): Strike => ({
  stance: SEATED,
  wind: [[0.35, reaches], [0.72, reaches]],
  blows: [[[0, hauled], [1, { ...hauled, lean: (hauled.lean ?? 0) - 3 }]]],
  rest: [[0.45, { ...hauled, lean: (hauled.lean ?? 0) - 3 }]],
});
/** As he wakes. Times are of his whole entrance. */
const when = (step: number) => step / THRONE.enters;
export const WAKES: readonly Key[] = [
  [0, ASLEEP],
  [when(THRONE.wakes), ASLEEP],
  [when(THRONE.wakes + 16), { ...SEATED, nod: 2 }],
  [when(THRONE.pulls - 12), reaches],
  [when(THRONE.pulls), HAULED],
  [when(THRONE.snaps - 2), { ...HAULED, lean: -18 }],
  // It gives, and he goes over backwards with it, and forwards again.
  [when(THRONE.snaps + 5), { ...SEATED, lean: -30, bend: -14, nod: -22, arm: 120, reach: 1, off: 70, offReach: 1, farY: 5 }],
  [when(THRONE.snaps + 20), { ...SEATED, lean: 12, nod: 14 }],
  [when(THRONE.shouts - 10), { ...SEATED, lean: 18, bend: 18, nod: 16 }],
  [when(THRONE.shouts), { ...SEATED, lean: -14, bend: -10, nod: -18, arm: 40, reach: 1, off: 150, offReach: 1 }],
  [when(THRONE.shouts + 26), { ...SEATED, lean: -16, bend: -10, nod: -20, arm: 44, reach: 1, off: 152, offReach: 1 }],
  [1, SEATED],
];
/** The chains go slack in his hands. Then down, sword over his head, onto one knee. */
const length = THRONE.hangs + THRONE.leaps + 1;
export const DROPS: readonly Key[] = [
  [0, { ...SEATED, lean: -28, bend: -14, nod: -24, arm: 110, reach: 1, off: 70, offReach: 1 }],
  [14 / length, { ...SEATED, lean: 24, bend: 16, nod: 20, arm: -40, reach: 1, off: -60, offReach: 1 }],
  [30 / length, { ...SEATED, y: -12, lean: 30, bend: 18, nod: -10, arm: -150, reach: 0.9, off: -60, offReach: 0.8, nearX: 2, farX: 8 }],
  [THRONE.hangs / length, { ...TWO, lean: 24, bend: 10, y: -8, arm: 60, reach: 0.9, aim: 100, nearX: -6, farX: 8 }],
  [(THRONE.hangs + 14) / length, { ...TWO, lean: -8, bend: -8, nod: -6, loose: 1, arm: 100, reach: 0.95, aim: 130, nearX: -9, nearY: 7, farX: 5, farY: 10 }],
  [1, { ...TWO, lean: 28, bend: 16, nod: -12, y: -9, arm: -20, reach: 0.9, aim: -24, nearX: -12, farX: 9 }],
];

// ---- On the floor

const HIGH: Partial<Pose> = { ...TWO, lean: -14, bend: -4, nod: 0, y: 0.6, arm: 100, reach: 0.95, aim: 128, x: -3, nearX: -9, farX: 6 };
const DOWN: Partial<Pose> = { ...TWO, lean: 30, bend: 10, nod: -22, y: -5, turn: 0.4, arm: -30, reach: 0.95, aim: -16, x: 0, nearX: -14, farX: 11 };
/** Flat, for going across. */
const ACROSS: Partial<Pose> = { ...TWO, lean: 14, bend: 6, nod: -10, y: -3.4, turn: 0.4, arm: -22, reach: 0.76, aim: 0, nearX: -12, farX: 11 };
const PLANTED: Partial<Pose> = { ...TWO, lean: 24, bend: 18, nod: 6, y: -8, arm: -24, reach: 0.62, aim: -88, long: 0.86, nearX: -12, farX: 8 };

export const STRIKES: Record<string, Strike> = {
  'king.breath': pulls(HAULED),
  'king.tilt': pulls({ ...HAULED, arm: -30, off: 150, offReach: 0.8, lean: -20 }),
  'king.call': pulls({ ...HAULED, arm: 80, reach: 1, off: 100, offReach: 1, lean: -8, nod: -20 }),
  // Over his shoulder; across; back again; and the third from over the crown.
  'king.chain': {
    wind: [
      [0.34, { ...TWO, lean: 0, bend: -2, turn: -0.8, y: -2, arm: 138, reach: 0.7, aim: 122, hold: -6, x: -2 }],
      [0.88, { ...TWO, lean: -8, bend: -8, turn: -1, y: -5, arm: 152, reach: 0.8, aim: 150, hold: -6, x: -4, nearX: -12, farX: 9 }],
    ],
    blows: [
      [[0, { ...ACROSS, aim: -4 }], [1, { ...ACROSS, lean: 18, turn: 0.9, arm: 40, aim: 58 }]],
      [[0, { ...ACROSS, arm: -14, aim: 6, x: 1 }], [1, { ...ACROSS, lean: 22, arm: -84, aim: -46, x: 1 }]],
      [[0, { ...DOWN, aim: 6, arm: -10, reach: 0.72 }], [1, DOWN]],
    ],
    between: [null, [[0.45, HIGH], [0.84, { ...HIGH, lean: -17, arm: 104, aim: 134 }]]],
    rest: [[0.5, DOWN], [0.72, { ...DOWN, lean: 20, arm: -50, aim: -10 }]],
  },
  // The hilt at his ear, the point at you.
  'king.thrust': {
    wind: [
      [0.36, { ...TWO, lean: -2, y: -4, turn: -1, arm: 30, reach: -0.5, aim: 2, hold: -6, x: -3, nearX: -12, farX: 6 }],
      [0.9, { ...TWO, lean: -8, y: -5, turn: -1, arm: 26, reach: -0.7, aim: 0, hold: -6, x: -5, nearX: -13, farX: 6 }],
    ],
    blows: [[
      [0, { ...TWO, lean: 24, bend: 4, nod: -16, y: -6.4, turn: 1, arm: -5, reach: 0.92, aim: 0, x: 1, nearX: -19, farX: 12 }],
      [1, { ...TWO, lean: 29, bend: 4, nod: -20, y: -7, turn: 1, arm: -5, reach: 1, aim: 0, x: 3, nearX: -20, farX: 12 }],
    ]],
    rest: [[0.4, { ...TWO, lean: 28, bend: 4, nod: -18, y: -7, turn: 1, arm: -4, reach: 0.96, aim: -3, x: 2, nearX: -20, farX: 12 }]],
  },
  // Up over him point down, held; and into the floor to the lugs.
  'king.ring': {
    wind: [
      [0.4, { ...TWO, lean: -10, bend: -8, nod: -10, y: 0.4, arm: 78, reach: 0.9, aim: -86, long: 0.9 }],
      [0.9, { ...TWO, lean: -14, bend: -10, nod: -14, y: 1, arm: 84, reach: 1, aim: -90, long: 0.9, farY: 2 }],
    ],
    blows: [[[0, PLANTED], [1, { ...PLANTED, y: -9, lean: 27 }]]],
    rest: [[0.55, { ...PLANTED, y: -9, lean: 27 }], [0.75, { ...PLANTED, y: -4, lean: 10, reach: 0.8 }]],
  },
  // One arm held out over the bones with the fingers spread, and lifted as if on strings.
  'king.knit': {
    wind: [
      [0.24, { lean: 14, bend: 14, nod: 10, y: -3, both: 0, arm: -120, reach: 0.9, aim: -60, off: -36, offReach: 1 }],
      [0.6, { lean: 18, bend: 16, nod: 12, y: -4, both: 0, arm: -122, reach: 0.9, aim: -62, off: -30, offReach: 1 }],
      [0.92, { lean: 0, bend: 0, nod: -8, y: 0, both: 0, arm: -118, reach: 0.9, aim: -58, off: 34, offReach: 0.95 }],
    ],
    blows: [[[0, { lean: -12, bend: -8, nod: -16, y: 0.8, both: 0, arm: -120, reach: 0.95, aim: -56, off: 74, offReach: 1 }], [1, { lean: -13, bend: -8, nod: -17, y: 0.8, both: 0, arm: -120, reach: 0.95, aim: -56, off: 78, offReach: 1 }]]],
    rest: [[0.5, { lean: -12, bend: -8, nod: -16, both: 0, arm: -120, reach: 0.95, aim: -56, off: 76, offReach: 1 }]],
  },
};

/** Down on one knee over his sword. Of the whole of a stagger. */
const KNEELS: Partial<Pose> = { ...TWO, lean: 22, bend: 24, nod: 34, y: -11, hold: -4, arm: -4, reach: 0.62, aim: -88, long: 0.8, nearX: -13, farX: 7 };
export const KNEEL: readonly Key[] = [
  [0, { lean: -24, bend: -10, nod: -26, x: -4, arm: 30, reach: 1, aim: 70, off: 50, offReach: 1, both: 0, nearX: -10, farX: 8, farY: 2 }],
  [0.08, { lean: -14, bend: 0, nod: -12, x: -4, y: -3, arm: 0, reach: 0.95, aim: 40, off: 20, offReach: 0.95, both: 0, nearX: -12, farX: 7 }],
  [0.16, { ...KNEELS, y: -12 }],
  [0.21, KNEELS],
  [0.88, KNEELS],
  [1, {}],
];
/** From the landing he is on his knee already. */
export const LANDED: readonly Key[] = [[0, { ...DROPS.at(-1)![1] }], [0.05, { ...DROPS.at(-1)![1], y: -12 }], [0.14, KNEELS], [0.88, KNEELS], [1, {}]];

/** Bends over the sword; then his arms wide and the fire up behind him. Times are of the wind-up, and of what follows. */
export const BREATH: readonly Key[] = [
  [0, {}],
  [0.5, { lean: 30, bend: 26, nod: 26, y: -6, both: 0, arm: -100, reach: 0.8, aim: -40, off: -70, offReach: 0.6 }],
  [0.86, { lean: 33, bend: 28, nod: 30, y: -7, both: 0, arm: -104, reach: 0.8, aim: -44, off: -70, offReach: 0.55 }],
  [1, { lean: -16, bend: -12, nod: -20, y: 1, both: 0, arm: 34, reach: 1, aim: 60, off: 146, offReach: 1 }],
];
export const ROARS: readonly Key[] = [[0, BREATH[3][1]], [0.66, { ...BREATH[3][1], lean: -19 }], [1, {}]];

/** How many steps his fall takes until he lies still, when the crown leaves his head, and when he comes down. */
const [knees, lands] = fighters.get('marrow-king').falls!.lands;
export const FALL = { steps: 128, crown: 18, knees, lands };
const SAGS: Partial<Pose> = { lean: 8, bend: 16, nod: 30, y: -14, both: 0, arm: -86, reach: 0.95, off: -96, offReach: 0.95, aim: -20, nearX: -13, farX: -9 };
const LIES: Partial<Pose> = { spin: -86, y: -16, x: 8, loose: 1, nod: -10, both: 0, arm: 40, reach: 0.95, aim: -4, off: 20, offReach: 0.9, nearX: -2, farX: 2, farY: 2 };
/** Struck upright; both hands go to his head, and the crown is not there; to his knees; and down along the floor. */
export const FALLS: readonly Key[] = [
  [0, { lean: -26, bend: -14, nod: -34, x: -3, both: 0, arm: 40, reach: 1, aim: 60, off: 64, offReach: 1, nearX: -10, farX: 8 }],
  [FALL.crown / FALL.steps, { lean: -10, bend: 0, nod: 0, y: -1, both: 0, arm: 66, reach: 0.72, aim: -60, off: 70, offReach: 0.72, nearX: -9, farX: 8 }],
  [knees / FALL.steps, SAGS],
  [70 / FALL.steps, { ...SAGS, lean: 14, off: -6, offReach: 1 }],
  [lands / FALL.steps, LIES],
  [(lands + 7) / FALL.steps, { ...LIES, y: -14.6 }],
  [(lands + 15) / FALL.steps, LIES],
];
