// The three of the Thornwood (GDD §11.4), all of wood, and none of them with a face. What moves them is the green rot that
// burns in the wood's lamps: it shows through the Twigling's bundle, deep in the Briar, and under the Stumpback's stump.
import type { Vec } from '../pixels';
import { beside, bendTo, solve, towards, type Build } from './body';
import { breathe, keyed, strikeFor, strikeNow, stride, through } from './motion';
import * as M from './moves/timber';
import { ink, type Ink, type Plate } from './plate';
import { clamp, inward, pose, smooth, type Pose } from './pose';
import { strikePose } from './timing';
import type { Look, RigDef } from './types';

const BARK = ink('#5a4433', { light: '#7f6349', dark: '#38291f', rim: '#b7a07c' });
const BARK_FAR = ink('#33271f', { light: '#46362a', dark: '#211913', rim: '#6d5d49' });
const GROOVE = ink('#2a1e17');
const CUT = ink('#a98a5e', { light: '#cdb080', dark: '#7a6242', rim: '#e8d3a0' });
const RINGS = ink('#7a5f3e');
const MOSS = ink('#4f6b3a', { light: '#6d8c4c', dark: '#354a29', rim: '#a4c274' });
const TWIG = ink('#85643f', { light: '#ab875a', dark: '#553d2c', rim: '#e0c48c' });
const TWIG_FAR = ink('#4a382b', { light: '#654d3a', dark: '#30241c', rim: '#8e7656' });
const LEAF = ink('#a8842c', { light: '#d0ac44', dark: '#74581f', rim: '#ecd074' });
const CANE = ink('#6b2f45', { light: '#92465c', dark: '#44202f', rim: '#d07f8c' });
const CANE_FAR = ink('#3f2030', { light: '#592d40', dark: '#29141f', rim: '#82495a' });
const HEART = ink('#1d1218', { light: '#2c1b24', dark: '#120b0f', rim: '#4a3040' });
const SPINE = ink('#d9c8a0', { light: '#f4ead0', dark: '#9c8a68', rim: '#fff8e0' });
const HIP = ink('#c23a34', { light: '#e8685a', dark: '#84262a', rim: '#ff9c88' });
const IRON = ink('#59606a', { light: '#848e98', dark: '#383d45', rim: '#b4bec6' });
const RUST = ink('#7c4a34');
const ROT = ink('#8fe08a', { glows: true });
const ROT_HOT = ink('#f0ffd8', { glows: true });
const ROT_DIM = ink('#41703f', { glows: true });
const SOIL = ink('#2c2a20', { light: '#454231', dark: '#1b1a14', rim: '#6a664c' });

/** How the light in one of them is now: out when it is felled, white while it is about to strike. */
function rotOf({ fighter: { action, id }, time, lessFlashing }: Look, winding: boolean): Ink | null {
  if (action.kind === 'dead' || action.kind === 'pile') return action.step > 10 ? null : ROT_HOT;
  if (winding) return ROT_HOT;
  return !lessFlashing && Math.sin(time / 11 + id * 2) > 0.9 ? ROT_DIM : ROT;
}
/** The flash of a wind-up that has just begun. */
const flashes = (now: ReturnType<typeof strikeNow>, lessFlashing: boolean): boolean => !!now?.winding && now.step < 10 && (lessFlashing || now.step % 4 < 3);

/** Dirt and leaves thrown up round something that comes out of the ground. */
function soil(plate: Plate, t: number, wide: number): void {
  const big = Math.sin(clamp(t * 1.1) * Math.PI);
  if (big <= 0.02) return;
  plate.polygon([[-wide * big - 2, 0], [-wide * 0.6, 3 * big], [-wide * 0.2, 2 * big], [wide * 0.2, 4 * big], [wide * 0.6, 2.4 * big], [wide * big + 2, 0]], SOIL);
  for (let i = 0; i < 6; i++) {
    const s = (t * 3 + i / 6) % 1;
    if (t < 0.8) plate.disc([(i - 2.5) * wide * 0.3 * (0.6 + s), 2 + Math.sin(s * Math.PI) * (7 + (i % 3) * 4)], 1, i % 2 ? SOIL : LEAF);
  }
}

/** Gone to dust after it has lain there a while. */
const rots = ({ fighter: { action } }: Look): number => (action.kind === 'dead' ? clamp((action.step - action.length * 0.62) / (action.length * 0.36)) : 0);

const strideOf = ({ fighter: f, def }: Look, long: number): number => {
  const speed = Math.max(0.5, Math.hypot(f.vx, f.vz * 1.4) || def.speed.along);
  return ((f.vx * f.facing < 0 ? -1 : 1) * (f.action.step * speed)) / (long * 4);
};

// ---- The Twigling: a bundle of twigs on four thin legs, no higher than the elf's belt.

const TWIGLING_BUILD: Build = { scale: 1, hips: 11, thigh: 6, shin: 6, torso: 6, neck: 3, upper: 4, fore: 4, drop: 0, apart: 2 };

function twiglingPose(look: Look): Pose {
  const { fighter: f, time } = look;
  const { action } = f;
  const stance = pose(M.TWIGLING);
  const t = through(f);
  switch (action.kind) {
    case 'attack': {
      const now = strikeNow(f)!;
      const p = strikePose(strikeFor(M.TWIGLING_STRIKES, now.def.id, []), now.def, stance, now.at);
      return now.winding ? { ...p, x: p.x + Math.sin(now.step * 2.3) * 0.8 } : p;
    }
    case 'cling':
      // It tugs.
      return pose(M.TWIGLING_HOLDS, { x: Math.sin(action.step / 3) * 1.2, lean: 8 + Math.sin(action.step / 5) * 9 });
    case 'enter':
    case 'move': {
      if (action.kind === 'enter' && action.from === 'ground') return keyed(M.TWIGLING_CLIMBS, stance, t);
      const phase = strideOf(look, 6);
      return { ...stance, grip: phase, hold: 1, y: Math.abs(Math.sin(phase * 2 * Math.PI)) * 2, lean: Math.sin(phase * 4 * Math.PI) * 5 };
    }
    case 'hurt':
      return keyed([M.TWIGLING_REELS[0], [1, {}]], stance, t);
    case 'stagger':
    case 'down':
      return keyed(M.TWIGLING_REELS, stance, action.kind === 'down' ? Math.min(0.7, t) : t);
    case 'rise':
      return keyed(M.TWIGLING_REELS, stance, 0.76 + t * 0.24);
    case 'dead':
    case 'pile':
      return keyed(M.TWIGLING_FALLS, stance, clamp(action.step / 26));
    default: {
      // Never still: it bobs, and its twigs stir.
      const at = time + f.id * 31;
      return { ...stance, y: Math.sin(at / 9) * 1.2, lean: Math.sin(at / 17) * 7, edge: 0.45 + Math.sin(at / 13) * 0.15 };
    }
  }
}

function paintTwigling(plate: Plate, p: Pose, look: Look): void {
  const { fighter: f, time, lessFlashing } = look;
  const now = strikeNow(f);
  const climbs = f.action.kind === 'enter' && f.action.from === 'ground';
  if (climbs || f.action.kind !== 'cling') plate.floor(0);
  const middle: Vec = [p.x, 12 + p.y];
  const b = (x: number, y: number) => beside(middle, -p.lean, x, y);
  const flash = flashes(now, lessFlashing);
  const grabs = clamp(p.reach);
  const leg = (i: number, near: boolean) => {
    const c = near ? TWIG : TWIG_FAR;
    const front = i === 0;
    const root = b(front ? 4 : -4, -2);
    const at = (((p.grip + (front ? 0 : 0.5) + (near ? 0 : 0.25)) % 1) + 1) % 1;
    const steps = p.hold > 0.5 ? (at < 0.5 ? [4 * (1 - 4 * at), 0] : [4 * (-3 + 4 * at), Math.sin((at - 0.5) * 2 * Math.PI) * 4]) : [0, 0];
    const stands: Vec = [p.x + (front ? 8 : -8) + (near ? 1 : -1) + steps[0], 1 + steps[1]];
    // Thrown out before it, to take hold with.
    const holds = b(front ? 13 : 8, front ? (near ? 5 : 8) : near ? -7 : -4);
    const hangs = b(front ? 7 : -7, -9);
    const to: Vec = p.loose > 0.5 ? [hangs[0] + (holds[0] - hangs[0]) * grabs, Math.max(f.action.kind === 'cling' ? -9 : 1, hangs[1] + (holds[1] - hangs[1]) * grabs)] : [stands[0] + (holds[0] - stands[0]) * grabs, stands[1]];
    const { joint, end } = bendTo(root, to, 7.5, 7.5, front ? 1 : -1);
    plate.limb(root, joint, 1.3, 1, c);
    plate.limb(joint, end, 1, 0.6, c);
  };
  // What stands up from its back: longer and wider apart the more it is stirred.
  const twigs = (from: number, to: number, c: Ink) => {
    for (let i = from; i < to; i++) {
      const spread = (i - 3) * (9 + 15 * p.edge);
      const long = 7 + ((i * 5) % 4) + 3 * p.edge;
      const root = b(-5 + i * 1.5, 2.6);
      const turn = 104 - p.lean + -spread + Math.sin(time / 9 + i * 2) * 3;
      const end = towards(root, turn, long);
      plate.line(root, end, c, 1.2);
      plate.line(towards(root, turn, long * 0.55), towards(towards(root, turn, long * 0.55), turn + (i % 2 ? 38 : -38), 3.4), c, 1);
    }
  };
  leg(0, false);
  leg(1, false);
  twigs(0, 3, TWIG_FAR);
  // The bundle, tied with a blade of its own grass.
  plate.together(() => {
    plate.limb(b(-6.5, 0.4), b(4, 0.8), 4, 4.6, TWIG);
    plate.polygon([b(-9.6, 2), b(-6, 3.4), b(-6, -3), b(-10.6, -1.6)], TWIG);
  });
  plate.inlay(() => {
    for (const y of [2.4, 0.2, -2]) plate.line(b(-9, y * 0.7), b(7, y), GROOVE);
    plate.line(b(-3.4, 4), b(-3, -4), MOSS, 1.4);
  });
  const rot = rotOf(look, !!now?.winding);
  if (rot) plate.inlay(() => plate.polygon([b(1.6, 2.6), b(5.6, 2), b(6, -0.8), b(2, -1.4)], rot));
  twigs(3, 7, flash ? SPINE : TWIG);
  const leaf = towards(b(-2, 2.6), 118 - p.lean, 9);
  plate.polygon([beside(leaf, 30, -2.4, 0), beside(leaf, 30, 0, 1.8), beside(leaf, 30, 3, 0), beside(leaf, 30, 0, -1.6)], LEAF);
  leg(0, true);
  leg(1, true);
  if (climbs) soil(plate, through(f), 9);
}

export const twigling: RigDef = { id: 'twigling', build: TWIGLING_BUILD, glint: 4, pose: twiglingPose, gone: rots, paint: paintTwigling };

// ---- The Briar: brambles arched over a dark middle, with what is left of a soldier's helm grown into them.

const BRIAR_BUILD: Build = { scale: 1, hips: 12, thigh: 6, shin: 7, torso: 14, neck: 3, upper: 12, fore: 14, drop: 0, apart: 3 };

function briarPose(look: Look): Pose {
  const { fighter: f, time } = look;
  const { action } = f;
  const stance = pose(M.BRIAR);
  const t = through(f);
  const at = time + f.id * 23;
  const stirs = (p: Pose): Pose => ({ ...p, aim: p.aim + Math.sin(at / 21) * 9, offAim: p.offAim + Math.sin(at / 26 + 1) * 9, arm: p.arm + Math.sin(at / 33) * 4, lean: p.lean + Math.sin(at / 41) * 2 });
  switch (action.kind) {
    case 'attack': {
      const now = strikeNow(f)!;
      const p = strikePose(strikeFor(M.BRIAR_STRIKES, now.def.id, []), now.def, stance, now.at);
      return now.winding && now.at > now.def.windup * 0.5 ? { ...p, aim: p.aim + Math.sin(now.step * 1.9) * 3 } : p;
    }
    case 'enter':
    case 'move': {
      if (action.kind === 'enter' && action.from === 'ground') return keyed(M.BRIAR_CLIMBS, stance, t);
      const phase = strideOf(look, 5);
      return stirs({ ...stance, grip: phase, hold: 1, y: Math.abs(Math.sin(phase * 2 * Math.PI)) * 1.4, lean: Math.sin(phase * 2 * Math.PI) * 5 });
    }
    case 'hurt':
      return keyed([M.BRIAR_REELS[0], [1, {}]], stance, t);
    case 'stagger':
    case 'down':
      return keyed(M.BRIAR_REELS, stance, action.kind === 'down' ? Math.min(0.7, t) : t);
    case 'rise':
      return keyed(M.BRIAR_REELS, stance, 0.8 + t * 0.2);
    case 'dead':
    case 'pile':
      return keyed(M.BRIAR_FALLS, stance, clamp(action.step / 30));
    default:
      return stirs(stance);
  }
}

/** Along a line of joints, thinner towards its end, with a thorn at every one, on either side by turns. */
function cane(plate: Plate, line: readonly Vec[], thick: number, c: Ink, thorn: Ink | null = c): void {
  const last = line.length - 1;
  const at = (i: number) => thick * (1 - (i / last) * 0.55);
  plate.together(() => {
    for (let i = 0; i < last; i++) plate.limb(line[i], line[i + 1], at(i), at(i + 1), c);
  });
  if (!thorn) return;
  for (let i = 1; i < last; i++) {
    const [a, z] = [line[i - 1], line[i + 1]];
    const turn = (Math.atan2(z[1] - a[1], z[0] - a[0]) * 180) / Math.PI;
    const side = i % 2 ? 1 : -1;
    const s = (x: number, y: number) => beside(line[i], turn, x, y * side);
    plate.polygon([s(-1.4, at(i) * 0.6), s(-1, at(i) + 2.8), s(1.4, at(i) * 0.6)], thorn);
  }
}

/** Where each joint of one of its long canes is. */
export const caneOf = (root: Vec, turn: number, bends: number, long: number): Vec[] => {
  const joints = 6;
  const line: Vec[] = [root];
  for (let i = 0; i < joints; i++) line.push(towards(line[i], turn + (bends * i) / (joints - 1), long / joints));
  return line;
};
const CANE_LONG = 30;
/** Where the end of its near cane is, for the test that has a thorn fly from there. */
export const briarTip = (p: Pose): Vec => caneOf(beside([p.x, 11 + p.y], -p.lean, 3, 15), p.arm - p.lean * 0.4, p.aim, CANE_LONG * p.reach).at(-1)!;

function paintBriar(plate: Plate, p: Pose, look: Look): void {
  const { fighter: f, time, lessFlashing } = look;
  const { action } = f;
  const now = strikeNow(f);
  plate.floor(0);
  const base: Vec = [p.x, 11 + p.y];
  // The higher up, the further it bends.
  const b = (x: number, y: number): Vec => beside(base, -p.lean * clamp(0.3 + y / 26), x, y);
  const flash = flashes(now, lessFlashing);
  // Four roots to walk on.
  const root = (x: number, lag: number, c: Ink) => {
    const at = (((p.grip + lag) % 1) + 1) % 1;
    const [dx, up] = p.hold > 0.5 ? (at < 0.5 ? [3.4 * (1 - 4 * at), 0] : [3.4 * (-3 + 4 * at), Math.sin((at - 0.5) * 2 * Math.PI) * 3]) : [0, 0];
    const { joint, end } = bendTo([p.x + x * 0.6, base[1]], [p.x + x + dx, 1 + up], 7, 7.4, x > 0 ? 1 : -1);
    plate.limb([p.x + x * 0.6, base[1]], joint, 2.2, 1.6, c);
    plate.limb(joint, end, 1.6, 0.9, c);
  };
  root(9, 0.25, CANE_FAR);
  root(-6, 0.75, CANE_FAR);
  cane(plate, caneOf(b(-3, 15), p.off - p.lean * 0.4, p.offAim, CANE_LONG * p.offReach), 1.9, CANE_FAR);
  // The dark in the middle of it, and the canes that go up out of it and over.
  const sway = Math.sin(time / 37 + f.id) * 1.2;
  plate.polygon([b(-11, 0), b(-12, 8), b(-8, 17), b(0, 21), b(7, 17), b(10, 8), b(9, 0), b(0, -3)], HEART);
  const rot = rotOf(look, !!now?.winding);
  if (rot) plate.inlay(() => {
    plate.disc(b(3, 9), 2.6, rot);
    plate.line(b(-4, 5), b(-1, 8), rot);
    plate.line(b(5, 14), b(6, 12), rot);
  });
  const arch = (points: ReadonlyArray<readonly [number, number]>, thick: number, c: Ink) => cane(plate, points.map(([x, y]) => b(x + (sway * y) / 24, y)), thick, c);
  arch([[-8, -1], [-13, 6], [-13, 14], [-8, 21], [-1, 24], [6, 22], [10, 16]], 1.7, CANE_FAR);
  arch([[8, -1], [13, 6], [12, 14], [6, 21], [-2, 25], [-9, 24], [-14, 19]], 1.8, CANE);
  arch([[-3, -2], [-9, 5], [-7, 13], [0, 18], [8, 17], [13, 11]], 1.6, CANE);
  // The helm, on its side, brow outwards.
  if (action.kind !== 'dead' || action.step < 30) {
    const h = (x: number, y: number) => beside(b(-4, 11), 24 - p.lean, x, y);
    plate.polygon([h(-5, -3), h(-5, 1.6), h(-2.4, 4.8), h(1.8, 4.8), h(4.4, 1.6), h(4.4, -3)], IRON);
    plate.inlay(() => {
      plate.line(h(-5, -1.2), h(4.4, -1.2), RUST, 1);
      plate.line(h(0, 4.6), h(0, -3), RUST, 1);
    });
  }
  arch([[1, -3], [6, 3], [5, 10], [-1, 14], [-8, 13], [-12, 8]], 1.5, CANE);
  // Hips, the only bright thing on it.
  for (const [x, y] of [[-6, 23], [9, 19], [12, 8], [-13, 10]]) plate.disc(b(x, y), 1.5, HIP);
  root(4, 0.5, CANE);
  root(-10, 0, CANE);
  const near = caneOf(b(3, 15), p.arm - p.lean * 0.4, p.aim, CANE_LONG * p.reach);
  cane(plate, near, 2.2, flash ? SPINE : CANE, flash ? SPINE : CANE);
  // The one it is going to throw, white against the wood.
  if (p.edge > 0.1) {
    const [before, end] = [near.at(-2)!, near.at(-1)!];
    const turn = (Math.atan2(end[1] - before[1], end[0] - before[0]) * 180) / Math.PI - 70;
    const s = (x: number, y: number) => beside(end, turn, x * p.edge, y * p.edge);
    plate.polygon([s(-4, 2.2), s(3, 1.6), s(11, 0), s(3, -1.6), s(-4, -2.2)], SPINE);
  }
  if (action.kind === 'enter' && action.from === 'ground') soil(plate, through(f), 13);
}

export const briar: RigDef = { id: 'briar', build: BRIAR_BUILD, glint: 20, pose: briarPose, gone: rots, paint: paintBriar };

// ---- The Stumpback, and every other stump.

const STUMPBACK_BUILD: Build = { scale: 1, hips: 17, thigh: 9.5, shin: 9.5, torso: 17, neck: 5, upper: 15, fore: 17, drop: 1, apart: 11 };

/** What is left of a tree, from the middle of its foot. Everything that hides as one is drawn by this too, so that nobody can tell by it. */
export function paintStump(plate: Plate, at: Vec, turn: number, { hurt = false, roots = true } = {}): void {
  const s = (x: number, y: number) => beside(at, turn, x, y);
  plate.together(() => {
    if (roots) {
      plate.polygon([s(-10, 9), s(-13, 4), s(-19, 1.4), s(-19, 0), s(-6, 0)], BARK);
      plate.polygon([s(10, 9), s(12.6, 4.6), s(18, 1.8), s(18.6, 0), s(5, 0)], BARK);
      plate.polygon([s(-3, 7), s(-4, 2), s(-7, 0), s(4, 0), s(3, 6)], BARK);
    }
    plate.polygon([s(-12, 1), s(-10.6, 8), s(-11.4, 17), s(-10.8, 22.6), s(10, 23.6), s(10.8, 16), s(10, 8), s(12, 1), s(0, -0.4)], BARK);
    // The side it broke off at, not sawn: a rag of it still stands.
    if (!hurt) plate.polygon([s(5, 22), s(6.4, 28.6), s(8.4, 25.4), s(9.6, 27.4), s(10.4, 21)], BARK);
  });
  plate.polygon([s(-10.6, 22.4), s(-6, 25), s(1, 25.8), s(7, 25.2), s(9.8, 23.6), s(5, 21.6), s(-2, 20.8), s(-8, 21.4)], CUT);
  plate.inlay(() => {
    plate.line(s(-6.6, 23.2), s(4.6, 23.8), RINGS);
    plate.line(s(-2.6, 22.4), s(2.6, 22.6), RINGS);
    for (const [x, from, to] of [[-8, 19, 9], [-4.4, 17, 4], [0.4, 18, 8], [4, 19, 5], [7.6, 17, 10]]) plate.line(s(x, from), s(x + 0.6, to), GROOVE);
    plate.line(s(-2, 5), s(-4, 1), GROOVE);
    plate.line(s(7, 7), s(11, 2), GROOVE);
    // Where a bough was.
    plate.disc(s(2.4, 12), 2.2, GROOVE);
    if (hurt) plate.polygon([s(-9, 22), s(-3, 21), s(-5, 13), s(-7.4, 15)], CUT);
  });
  plate.polygon([s(-12.6, 14), s(-11, 17.6), s(-6.4, 18.4), s(-7.6, 14.6), s(-9.4, 12.4)], MOSS);
  plate.polygon([s(10, 13.6), s(15, 13), s(14.4, 11.4), s(10, 11)], CUT);
  plate.polygon([s(9.6, 8.6), s(13.4, 8), s(12.8, 6.6), s(9.8, 6.4)], CUT);
}

function stumpbackPose(look: Look): Pose {
  const { fighter: f, def, time } = look;
  const { action } = f;
  const stance = pose(M.STUMPBACK);
  const t = through(f);
  switch (action.kind) {
    case 'attack': {
      const now = strikeNow(f)!;
      const p = strikePose(strikeFor(M.STUMPBACK_STRIKES, now.def.id, ['stumpback.slam']), now.def, stance, now.at);
      return now.winding && now.at > now.def.windup * 0.6 ? { ...p, arm: p.arm + Math.sin(now.step * 1.7) * 2, off: p.off + Math.sin(now.step * 1.7) * 2 } : p;
    }
    case 'enter': {
      if (action.from !== 'hidden' && action.from !== 'ground') return stride(pose(M.STUMPBACK, M.STUMPBACK_WALK), (action.step * def.speed.along) / 32, 8, 4);
      if (action.step === 0) return pose(M.STUMPBACK_HIDES);
      const p = keyed(M.STUMPBACK_RISES, stance, t);
      // It shakes the ground off.
      return t < 0.56 ? { ...p, x: p.x + Math.sin(action.step * 1.5) * 1.3 } : p;
    }
    case 'move': {
      const back = f.vx * f.facing < 0 ? -1 : 1;
      return stride(pose(M.STUMPBACK, M.STUMPBACK_WALK), (back * action.step * Math.max(0.4, Math.hypot(f.vx, f.vz * 1.4))) / 32, 8, 4);
    }
    case 'hurt':
      return keyed([M.STUMPBACK_REELS[0], [1, {}]], stance, t);
    case 'stagger':
    case 'down': {
      const p = keyed(M.STUMPBACK_REELS, stance, action.kind === 'down' ? Math.min(0.7, t) : t);
      return { ...p, x: p.x + Math.sin(action.step / 7) };
    }
    case 'rise':
      return keyed(M.STUMPBACK_REELS, stance, 0.82 + t * 0.18);
    case 'dead':
    case 'pile':
      return keyed(M.STUMPBACK_FALLS, stance, clamp(action.step / 60));
    default:
      return breathe(stance, time + f.id * 17);
  }
}

/** Steps it stands there before it goes over, and the step it is down: `FighterDef.falls.lands`. */
const GOES = { from: 22, down: 66 };

function paintStumpback(plate: Plate, p: Pose, look: Look): void {
  const { fighter: f, time, lessFlashing } = look;
  const { action } = f;
  const now = strikeNow(f);
  const flash = flashes(now, lessFlashing);
  const b = solve(STUMPBACK_BUILD, p);
  const up = clamp(p.edge);
  plate.floor(0);
  // Over backwards like a felled tree: slowly, and then not slowly.
  const over = action.kind === 'dead' || action.kind === 'pile' ? inward(clamp((action.step - GOES.from) / (GOES.down - GOES.from))) : 0;
  if (over > 0) {
    const jolt = action.step >= GOES.down && action.step < GOES.down + 8 ? Math.sin((action.step - GOES.down) * 0.8) * 3 : 0;
    plate.bend((v) => beside([-8, 2], over * 84 - Math.abs(jolt), v[0] + 8, v[1] - 2));
  }
  const rot = rotOf(look, !!now?.winding);

  const limb = (from: Vec, joint: Vec, end: Vec, thick: number, c: Ink) => plate.together(() => {
    plate.limb(from, joint, thick, thick * 0.82, c);
    plate.limb(joint, end, thick * 0.82, thick * 0.9, c);
  });
  /** A knot of roots, as large as a head. */
  const fist = (at: Vec, turn: number, c: Ink) => {
    const h = (x: number, y: number) => beside(at, turn, x, y);
    plate.polygon([h(-4, 4), h(2, 6), h(7, 4.4), h(8.6, 0), h(6.6, -4.6), h(1, -6), h(-4, -4)], c);
    for (const [x, y] of [[7, 3.4], [8.4, -0.4], [6, -4.4]]) plate.limb(h(x - 1, y), h(x + 3, y * 1.2), 1.7, 0.9, c);
    if (c === BARK) plate.inlay(() => {
      plate.line(h(-2, 2), h(5, 2.4), GROOVE);
      plate.line(h(-2, -1.4), h(6, -1.6), GROOVE);
    });
  };
  const turnOf = (a: Vec, z: Vec) => (Math.atan2(z[1] - a[1], z[0] - a[0]) * 180) / Math.PI;
  const foot = (at: Vec, c: Ink) => {
    plate.polygon([[at[0] - 5, 0], [at[0] - 3.4, 4], [at[0] + 2.4, 4.4], [at[0] + 6, 1.6], [at[0] + 7, 0]], c);
    for (const x of [-7.4, 9]) plate.limb([at[0], 2], [at[0] + x, 0.8], 1.6, 0.8, c);
  };

  // Not before the stump is well off the ground: until then it only shakes.
  const isOut = up > 0.26;
  if (isOut) {
    limb(b.farArm.root, b.farArm.joint, b.farArm.end, 3.4, BARK_FAR);
    fist(b.farArm.end, turnOf(b.farArm.joint, b.farArm.end), BARK_FAR);
    limb(b.farLeg.root, b.farLeg.joint, b.farLeg.end, 3.8, BARK_FAR);
    foot(b.farLeg.end, BARK_FAR);
    limb(b.nearLeg.root, b.nearLeg.joint, b.nearLeg.end, 4.4, BARK);
    foot(b.nearLeg.end, BARK);
    // Twisted wood, and the hollow under the stump where the light is.
    plate.together(() => {
      plate.limb(b.hips, b.waist, 7, 7.6, BARK);
      plate.limb(b.waist, b.neck, 7.6, 8, BARK);
    });
    const c = (x: number, y: number) => beside(b.neck, b.chestTurn, x, y);
    plate.inlay(() => {
      for (const x of [-3, 0.6, 4]) plate.line(c(x, -2), c(x - 1.4, -15), GROOVE);
      plate.polygon([c(1, 2.6), c(7, 2), c(8.4, -3), c(5, -6.4), c(0.6, -4)], GROOVE);
      if (rot) plate.polygon([c(3, 1), c(6.4, 0.6), c(7, -2.4), c(4.4, -4), c(2.4, -2.4)], rot);
    });
  }
  // On its back, roots and all, tipped so that the rings are seen.
  const back = beside(b.neck, b.chestTurn, -3, -9);
  const turn = (b.chestTurn + 28) * smooth(up);
  paintStump(plate, [back[0] * up, back[1] * up], turn, { roots: up < 0.9 });
  if (up < 0.3 && rot && action.kind === 'enter') {
    // All that tells it from the others, for whoever looks twice: now and then, something looks back.
    const woken = action.step > 0;
    const peeps = woken || (time + f.id * 53) % 150 < 34;
    if (peeps) plate.inlay(() => {
      plate.polygon([[0.8, 13.4], [4, 13.6], [4, 11.6], [0.8, 11.4]], woken ? ROT_HOT : ROT);
    });
  }
  if (isOut) {
    limb(b.nearArm.root, b.nearArm.joint, b.nearArm.end, 4.2, BARK);
    fist(b.nearArm.end, turnOf(b.nearArm.joint, b.nearArm.end), flash ? CUT : BARK);
  }
  plate.bend(null);
  if (action.kind === 'enter' && action.step > 0) soil(plate, through(f), 19);
}

export const stumpback: RigDef = { id: 'stumpback', build: STUMPBACK_BUILD, glint: 0, pose: stumpbackPose, gone: rots, paint: paintStumpback };
