// Every pose of Varn. As `elf.ts`, in his own units.
import { fighters } from '../../../data/fighters';
import type { Key, Pose } from '../pose';
import type { Strike } from '../timing';

const TWO = { both: 1 } as const;

/** Side on behind the lance, the point low. */
export const STANCE: Partial<Pose> = { ...TWO, lean: 6, bend: 8, nod: -2, y: -1.5, turn: 0.4, arm: -48, reach: 0.7, aim: 14, hold: -14, nearX: -9, farX: 9 };
export const WALK: Partial<Pose> = { ...TWO, lean: 9, bend: 8, nod: -4, arm: -46, reach: 0.72, aim: 24, hold: -14 };

/** In the saddle: his legs hang from him. `y` brings his hips down onto the horse's back. */
const SEAT: Partial<Pose> = { y: -14, loose: 1, nearX: 6, nearY: 1, farX: 6, farY: 1, lean: 2, bend: 6 };
/** The lance upright, its butt by his knee. */
export const RIDES: Partial<Pose> = { ...SEAT, both: 0, arm: -46, reach: 0.72, aim: 80, off: -34, offReach: 0.7, nod: -2 };
/** Low over the horse's neck, the lance under his arm and all of it before him. */
export const COUCHED: Partial<Pose> = { ...SEAT, lean: 26, bend: 14, nod: -18, both: 0, arm: -62, reach: 0.62, aim: -7, grip: -4, off: -20, offReach: 0.8, trail: 40 };

const THRUST: Partial<Pose> = { ...TWO, lean: 24, bend: 8, nod: -14, y: -4, x: 3, turn: 1, arm: -12, reach: 0.98, aim: -2, hold: -13, nearX: -14, farX: 12 };
const DRAWN: Partial<Pose> = { ...TWO, lean: -8, bend: 2, nod: 2, y: -3, x: -4, turn: 0, arm: -150, reach: 0.5, aim: -1, hold: 16, nearX: -10, farX: 9 };
/** The lance held out flat, for going round with. */
const ROUND: Partial<Pose> = { ...TWO, lean: 12, bend: 4, nod: -6, y: -3, turn: 0.8, arm: -24, reach: 0.86, aim: -3, grip: 6, hold: -9, nearX: -11, farX: 11 };
const COILED: Partial<Pose> = { ...ROUND, yaw: -150, lean: 12, y: -4, arm: -28, reach: 0.95, grip: 4 };
const LOW: Partial<Pose> = { ...TWO, lean: 34, bend: 14, nod: -22, y: -7, turn: 0.6, arm: -60, reach: 0.88, aim: -20, grip: 16, hold: -8, nearX: -12, farX: 10 };
/** In the air, going back. */
const LEAPS: Partial<Pose> = { ...TWO, lean: 10, bend: 10, nod: -6, y: 5, loose: 1, arm: -40, reach: 0.7, aim: 6, hold: -14, nearX: -2, nearY: 4, farX: 8, farY: 6, trail: -30 };
const LANDS: Partial<Pose> = { ...TWO, lean: 20, bend: 10, y: -5.5, arm: -52, reach: 0.7, aim: 8, hold: -14, nearX: -12, farX: 10 };

const back: Strike['wind'] = [[0.2, { ...STANCE, aim: 6, lean: 2 }], [0.55, DRAWN], [0.92, { ...DRAWN, x: -5.5, lean: -11 }]];
const low: Strike['wind'] = [[0.35, { ...LOW, aim: 34, arm: -30, lean: 18, y: -4 }], [0.6, { ...LOW, aim: 46, arm: -20, lean: 22, y: -6 }], [0.92, { ...LOW, aim: 52, arm: -16, lean: 24, y: -7.5 }]];
const into: ReadonlyArray<Key> = [[0, THRUST], [1, { ...THRUST, x: 4 }]];
/** Drawn back again at once: there is more to come. */
const again: ReadonlyArray<Key> = [[0, THRUST], [0.45, { ...THRUST, x: 4 }], [1, DRAWN]];
/** Of the hop that is not over when he lands, from there to the thrust. */
export const TURNS_BACK: readonly Key[] = [[0, LEAPS], [0.3, LANDS], [0.62, DRAWN], [0.86, { ...DRAWN, x: -5.5, lean: -11 }], [1, THRUST]];

export const STRIKES: Record<string, Strike> = {
  'varn.thrust': { wind: back, blows: [into], rest: [[0.45, { ...THRUST, x: 4, y: -4.6 }], [0.7, { ...STANCE, lean: 14, y: -3 }]] },
  'varn.thrusts': { wind: back, blows: [again, into], rest: [[0.5, { ...THRUST, x: 4, y: -5 }], [0.72, { ...STANCE, lean: 14, y: -3 }]] },
  // His back to you, and the lance behind him.
  'varn.sweep': {
    wind: [[0.16, { ...ROUND, yaw: -30 }], [0.3, { ...COILED, yaw: -128 }], [0.64, COILED], [0.92, { ...COILED, yaw: -162, y: -5 }]],
    blows: [[[0, ROUND], [0.15, { ...ROUND, yaw: 14 }], [1, { ...ROUND, yaw: 118, turn: 0 }]]],
    rest: [[0.14, { ...ROUND, yaw: 140, lean: 16 }], [0.5, { ...ROUND, yaw: 136, lean: 18, y: -4 }], [0.66, { ...ROUND, yaw: 16 }]],
  },
  'varn.hop': { wind: low, blows: [[[0, LOW], [0.4, { ...LOW, aim: -26 }], [1, LEAPS]]], rest: [[0.16, LEAPS], [0.32, LANDS], [0.7, { ...LANDS, y: -4 }]] },
  'varn.hops': { wind: low, blows: [[[0, LOW], [0.4, { ...LOW, aim: -26 }], [1, LEAPS]], into], rest: [[0.5, { ...THRUST, x: 4, y: -5 }], [0.72, { ...STANCE, lean: 14, y: -3 }]] },
  // Standing in the stirrups, the lance over his shoulder.
  'varn.lance': {
    stance: RIDES,
    wind: [[0.3, { arm: 110, reach: 0.7, aim: 6, lean: -8, bend: -2 }], [0.6, { arm: 128, reach: 0.95, aim: -8, lean: -18, bend: -6, y: -12, off: 10, offReach: 0.95 }], [0.94, { arm: 134, reach: 1, aim: -10, lean: -22, bend: -8, y: -12, off: 14, offReach: 1 }]],
    blows: [[[0, { arm: 10, reach: 1, aim: -8, lean: 24, bend: 10, off: -120, offReach: 0.7 }], [1, { arm: -30, reach: 1, aim: -20, lean: 30, bend: 12, off: -130, offReach: 0.7 }]]],
    rest: [[0.5, { arm: -60, reach: 0.8, aim: 30, lean: 14 }]],
  },
};

/** Two fingers to his helm, and his head back. Of the first steps of it. */
export const WHISTLES: readonly Key[] = [
  [0, {}],
  [0.5, { both: 0, lean: -6, bend: -4, nod: -14, arm: -74, reach: 0.9, aim: 86, grip: 4, off: 48, offReach: 0.52, nearX: -7, farX: 7 }],
  [1, { both: 0, lean: -9, bend: -6, nod: -20, arm: -74, reach: 0.9, aim: 88, grip: 4, off: 50, offReach: 0.52, nearX: -7, farX: 7 }],
];

/** Flat on his back, arms wide. */
const FLAT: Partial<Pose> = { spin: 86, y: -17, loose: 1, lean: 0, bend: 0, nod: 8, both: 0, arm: 30, reach: 0.95, aim: 40, off: -170, offReach: 0.95, nearX: 5, nearY: 2, farX: -3, farY: 3 };
/** Arms and legs all ways. */
export const FLIES: Partial<Pose> = { loose: 1, lean: 8, bend: 14, both: 0, arm: 70, reach: 1, aim: 100, off: 130, offReach: 1, nearX: -9, nearY: 5, farX: 10, farY: 7, trail: 30 };
/** Stunned: flat, an elbow under him, and up. Of the whole of it. */
export const LIES: readonly Key[] = [
  [0, { ...FLAT, y: -15 }],
  [0.05, { ...FLAT, y: -13.6, nearY: 6, farY: 7 }],
  [0.1, FLAT],
  [0.7, FLAT],
  [0.82, { spin: 34, y: -16, loose: 1, lean: 0, bend: 24, nod: 16, both: 0, arm: -84, reach: 0.9, aim: 96, off: -120, offReach: 0.9, nearX: 11, nearY: 1, farX: 13, farY: 2 }],
  [0.92, { lean: 24, bend: 20, nod: 14, y: -8, both: 1, hold: -10, arm: 0, reach: 0.72, aim: 90, grip: 6, nearX: -11, farX: 7 }],
  [1, {}],
];
/** On one knee, hanging on to the lance. When his poise breaks. */
const KNEELS: Partial<Pose> = { lean: 26, bend: 24, nod: 26, y: -10, both: 1, hold: -8, arm: 4, reach: 0.72, aim: 91, grip: 6, nearX: -13, farX: 7 };
export const KNEEL: readonly Key[] = [
  [0, { lean: -20, bend: -10, nod: -20, x: -4, both: 0, arm: 20, reach: 0.95, aim: 80, off: 40, offReach: 0.95, nearX: -9, farX: 8, farY: 2 }],
  [0.1, { ...KNEELS, y: -11 }],
  [0.2, KNEELS],
  [0.86, KNEELS],
  [1, {}],
];

/** The lance over his head, for the shout of his second phase. Times are of the wind-up, and of what follows. */
export const BREATH: readonly Key[] = [
  [0, {}],
  [0.7, { ...KNEELS, y: -7, lean: 22 }],
  [1, { lean: -12, bend: -8, nod: -10, y: 0.4, both: 0, arm: 84, reach: 1, aim: 96, off: 20, offReach: 1, nearX: -9, farX: 9 }],
];
export const SHOUTS: readonly Key[] = [[0, BREATH[2][1]], [0.6, { ...BREATH[2][1], lean: -15 }], [1, {}]];

/** How many steps his fall takes until he lies still, and when he hits the ground. */
const [knees, lands] = fighters.get('varn').falls!.lands;
export const FALL = { steps: 130, knees, lands };
const SAGS: Partial<Pose> = { lean: 8, bend: 14, nod: 24, y: -13, both: 0, arm: -84, reach: 0.9, off: -96, offReach: 0.9, nearX: -13, farX: -9 };
const FACE_DOWN: Partial<Pose> = { spin: -87, y: -17, x: 4, loose: 1, nod: -10, both: 0, arm: 60, reach: 0.9, off: 30, offReach: 0.9, nearX: -2, farX: 2, farY: 2 };
/** To his knees, a long sway, and onto his face. */
export const FALLS: readonly Key[] = [
  [0, { lean: -22, bend: -12, nod: -26, x: -3, both: 0, arm: 30, reach: 1, off: 60, offReach: 1, nearX: -9, farX: 8 }],
  [12 / 130, { lean: -16, bend: -8, nod: -20, x: -4, both: 0, arm: 10, reach: 1, off: 40, offReach: 1, nearX: -9, farX: 8 }],
  [knees / 130, SAGS],
  [72 / 130, { ...SAGS, lean: 18, nod: 34 }],
  [lands / 130, FACE_DOWN],
  [(lands + 6) / 130, { ...FACE_DOWN, y: -15.6 }],
  [(lands + 14) / 130, FACE_DOWN],
];
