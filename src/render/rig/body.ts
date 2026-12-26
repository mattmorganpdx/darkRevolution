// From a pose to where every joint is.
import type { Vec } from '../pixels';
import { clamp, type Pose } from './pose';

/** The lengths of a body, in units. Everything a figure of another shape needs to be posed by the same numbers. */
export interface Build {
  /** Pixels to a unit. */
  scale: number;
  /** Hips above the ground, standing. A little less than a leg's length, so that the knees are not locked. */
  hips: number;
  thigh: number;
  shin: number;
  /** Hips to neck. */
  torso: number;
  /** Neck to the middle of the head. */
  neck: number;
  upper: number;
  fore: number;
  /** Shoulders below the neck, and how far apart they look from the side. */
  drop: number;
  apart: number;
}

export interface Limb {
  /** Shoulder or hip. */
  root: Vec;
  /** Elbow or knee. */
  joint: Vec;
  /** Hand or ankle. */
  end: Vec;
}

/** Where a weapon is: its zero, the way it points, and how much of its length and width is seen. */
export interface Held {
  at: Vec;
  turn: number;
  long: number;
  wide: number;
}

export interface Body {
  hips: Vec;
  waist: Vec;
  neck: Vec;
  head: Vec;
  /** Degrees each is turned from upright: 0 upright, negative forward. */
  hipTurn: number;
  chestTurn: number;
  headTurn: number;
  nearArm: Limb;
  farArm: Limb;
  nearLeg: Limb;
  farLeg: Limb;
  weapon: Held;
  offWeapon: Held;
}

const RAD = Math.PI / 180;
export const towards = ([x, y]: Vec, angle: number, by: number): Vec => [x + Math.cos(angle * RAD) * by, y + Math.sin(angle * RAD) * by];
const between = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const distance = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Bends a limb of two lengths so that it ends at `to`, or as near as it can. `side` 1 puts the joint on the left of the way there. */
export function bendTo(root: Vec, to: Vec, a: number, b: number, side: 1 | -1): Limb {
  const far = distance(root, to);
  const reach = clamp(far, Math.abs(a - b) + 0.01, a + b - 0.01);
  const way = far < 0.01 ? -90 : Math.atan2(to[1] - root[1], to[0] - root[0]) / RAD;
  const corner = Math.acos(clamp((a * a + reach * reach - b * b) / (2 * a * reach), -1, 1)) / RAD;
  return { root, joint: towards(root, way + side * corner, a), end: towards(root, way, reach) };
}

/** A point of a weapon: `u` along it from the main grip, `v` across it on the side of its edge. */
export function onWeapon({ at, turn, long, wide }: Held, u: number, v: number): Vec {
  const [cos, sin] = [Math.cos(turn * RAD), Math.sin(turn * RAD)];
  return [at[0] + cos * u * long + sin * v * wide, at[1] + sin * u * long - cos * v * wide];
}

/** A point beside a joint: `x` forward and `y` up when `turn` is 0. */
export function beside([ox, oy]: Vec, turn: number, x: number, y: number): Vec {
  const [cos, sin] = [Math.cos(turn * RAD), Math.sin(turn * RAD)];
  return [ox + cos * x - sin * y, oy + sin * x + cos * y];
}

export function solve(build: Build, p: Pose): Body {
  const hips: Vec = [p.x, build.hips + p.y];
  const about = (v: Vec): Vec => (p.spin ? beside(hips, p.spin, v[0] - hips[0], v[1] - hips[1]) : v);

  const waist = towards(hips, 90 - p.lean, build.torso * 0.45);
  const chestTurn = -(p.lean + p.bend);
  const neck = towards(waist, 90 + chestTurn, build.torso * 0.55);
  const headTurn = chestTurn * 0.35 - p.nod;
  const head = towards(neck, 90 + chestTurn * 0.6 - p.nod * 0.6, build.neck);

  const shoulder = (side: 1 | -1) => beside(neck, chestTurn, side * (p.turn - 1) * build.apart * 0.5, -build.drop);
  const arm = build.upper + build.fore;
  const [nearRoot, farRoot] = [shoulder(1), shoulder(-1)];
  const nearArm = bendTo(nearRoot, towards(nearRoot, p.arm, p.reach * arm), build.upper, build.fore, -1);

  const held: Held = { at: towards(nearArm.end, p.aim, -p.grip * p.long), turn: p.aim, long: p.long, wide: p.edge };
  let farHand = towards(farRoot, p.off, p.offReach * arm);
  if (p.both > 0) {
    // The far hand goes to its place on the haft, or slides along it to where it can reach.
    let u = p.hold;
    const step = (p.grip - p.hold) / 8;
    for (let i = 0; i < 6 && distance(farRoot, onWeapon(held, u, 0)) > arm; i++) u += step;
    farHand = between(farHand, onWeapon(held, u, 0), Math.min(1, p.both));
  }
  const farArm = bendTo(farRoot, farHand, build.upper, build.fore, -1);
  const offWeapon: Held = { at: farArm.end, turn: p.offAim, long: 1, wide: 1 };

  const leg = (side: 1 | -1, x: number, y: number): Limb => {
    const root: Vec = [hips[0] + side * 1, hips[1]];
    const ground = p.loose * (hips[1] - build.hips);
    return bendTo(root, [hips[0] - p.x * (1 - p.loose) + x, ground + y + ANKLE], build.thigh, build.shin, 1);
  };
  const [nearLeg, farLeg] = [leg(-1, p.nearX, p.nearY), leg(1, p.farX, p.farY)];

  const spun = ({ root, joint, end }: Limb): Limb => ({ root: about(root), joint: about(joint), end: about(end) });
  const spunHeld = (h: Held): Held => ({ ...h, at: about(h.at), turn: h.turn + p.spin });
  return {
    hips,
    waist: about(waist),
    neck: about(neck),
    head: about(head),
    hipTurn: p.spin - p.lean,
    chestTurn: p.spin + chestTurn,
    headTurn: p.spin + headTurn,
    nearArm: spun(nearArm),
    farArm: spun(farArm),
    nearLeg: spun(nearLeg),
    farLeg: spun(farLeg),
    weapon: spunHeld(held),
    offWeapon: spunHeld(offWeapon),
  };
}

/** A point of a figure turned about the upright through its hips. What comes round towards the viewer is lower on the picture. */
export function turned([x, y]: Vec, hips: number, yaw: number): Vec {
  if (!yaw) return [x, y];
  const by = x - hips;
  return [hips + by * Math.cos(yaw * RAD), y - by * Math.sin(yaw * RAD) * 0.25];
}

/** The ankle, above the sole. */
export const ANKLE = 2;
