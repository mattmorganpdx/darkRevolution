// How a body stands, as plain numbers, so that any pose can be blended into any other.
//
// Lengths are in pixels at the elf's size. x is forward, the way the fighter faces, and y up from the ground. Angles are
// degrees: 0 points forward, 90 up, -90 down. They are not measured from the parent: an arm at 0 points forward however
// far the body leans. That is what makes it possible to say where a blade is.

export const REST = {
  /** Of the hips, from where they are when standing. */
  x: 0,
  y: 0,
  /** Of the whole body forward from the hips, and of the chest beyond that. */
  lean: 0,
  bend: 0,
  /** Of the head forward. */
  nod: 0,
  /** Turns the whole figure about its hips. 90 lies on its back. */
  spin: 0,
  /** Turns it about the upright: 180 faces the other way. */
  yaw: 0,
  /** Brings the near shoulder forward, or back. */
  turn: 0,
  /** The near hand, from its shoulder: which way, and how far of an arm's length. Below 0 it is the other way, for a hand that goes straight past the shoulder. */
  arm: -70,
  reach: 0.8,
  /** The far hand, if it is not on the weapon. */
  off: -75,
  offReach: 0.8,
  /** 1 with both hands on the weapon. */
  both: 0,
  /** Where along the weapon the far hand holds it. */
  hold: -8,
  /** Where along the weapon the near hand holds it. */
  grip: 0,
  /** Which way the weapon points. */
  aim: 45,
  /** How much of its length is seen: less when it points towards the viewer or away, negative when it points back. */
  long: 1,
  /** Which side of the weapon leads a downward swing: 1 its edge, -1 its back. Between them it is turning over. */
  edge: 1,
  /** The far hand's own weapon. */
  offAim: 45,
  /** More than a half: the weapon passes behind the body. */
  under: 0,
  /** The feet, forward of the hips and up from the ground. */
  nearX: -4,
  nearY: 0,
  farX: 5,
  farY: 0,
  /** 1 when the feet hang from the hips and do not stand on the ground. */
  loose: 0,
  /** Lifts the cloak and the hair, in degrees back. */
  trail: 0,
};

export type Pose = typeof REST;
export type PoseKey = keyof Pose;
const KEYS = Object.keys(REST) as PoseKey[];

export const pose = (...parts: Array<Partial<Pose>>): Pose => Object.assign({ ...REST }, ...parts);

/** Part of the way from one pose to another. */
export function mix(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const out = { ...a };
  for (const key of KEYS) out[key] = a[key] + (b[key] - a[key]) * t;
  return out;
}

/** As `mix`, for two poses that know nothing of each other: goes the short way round. */
export function settle(a: Pose, b: Pose, t: number): Pose {
  const from = { ...a };
  for (const key of ['spin', 'yaw', 'arm', 'off', 'aim', 'offAim'] as const) from[key] = b[key] + near(a[key] - b[key]);
  return mix(from, b, t);
}
const near = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180;

export type Ease = (t: number) => number;
export const smooth: Ease = (t) => t * t * (3 - 2 * t);
export const outward: Ease = (t) => 1 - (1 - t) * (1 - t);
export const inward: Ease = (t) => t * t;
export const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n));

/** A pose at a time from 0 to 1. What it leaves out is as in the stance. */
export type Key = readonly [at: number, pose: Partial<Pose>];

/** The pose a list of keys gives at a time. Before the first it is the first, after the last the last. */
export function sample(keys: readonly Key[], stance: Pose, at: number, ease: Ease = smooth): Pose {
  const next = keys.findIndex(([time]) => time > at);
  if (next === 0) return pose(stance, keys[0][1]);
  if (next < 0) return pose(stance, keys.at(-1)![1]);
  const [[from, a], [to, b]] = [keys[next - 1], keys[next]];
  return mix(pose(stance, a), pose(stance, b), ease((at - from) / (to - from)));
}

/** Round and round: the keys run from 0 to 1, and the last is followed by the first. */
export const cycle = (keys: readonly Key[], stance: Pose, at: number): Pose => sample([...keys, [1, keys[0][1]]], stance, ((at % 1) + 1) % 1);
