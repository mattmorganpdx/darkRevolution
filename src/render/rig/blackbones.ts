// Blackbones: bones as black as coal with a cold light along their edges, and a dim glow where the eyes were.
import type { AttackDef } from '../../data/types';
import type { Vec } from '../pixels';
import { beside, onWeapon, solve, type Body, type Build, type Held, type Limb } from './body';
import { breathe, keyed, paintTrail, stride, strikeFor, strikeNow, through } from './motion';
import { BLADE, BLADE_STRIKES, BLADE_WALK, BONES_HURT, BONES_STAGGER, CLIMB, DROP, GUARD, KNIFER, KNIFER_STRIKES, KNIFER_WALK } from './moves/blackbones';
import { BOWMAN, BOWMAN_STRIKES, BOWMAN_WALK, DRAWS, PIKEMAN, PIKEMAN_STRIKES, PIKEMAN_WALK } from './moves/moor';
import { DOWN, RISE } from './moves/elf';
import { ink, type Ink, type Plate } from './plate';
import { clamp, inward, outward, pose, smooth, type Pose } from './pose';
import { strikePose, type Strike } from './timing';
import type { Look, RigDef } from './types';
import { arrow, BOW_ENDS, knife, longbow, longsword, paintWeapon, pike, type Sheen, type WeaponArt } from './weapons';

export const BONE = ink('#17141c', { light: '#3a4350', dark: '#0d0b11', rim: '#8ea8b8', lined: false });
export const BONE_FAR = ink('#0f0d13', { light: '#1b1b24', dark: '#0a080d', rim: '#46545f', lined: false });
const HOLLOW = ink('#060508');
const RIB = ink('#5b6b78');
const TOOTH = ink('#93a5ae');
const GLOW = ink('#b9f2cf');
const GLOW_DIM = ink('#5f9c7c');
const FLARE = ink('#ffffff');
const RAG = ink('#4a3a55', { light: '#65506f', dark: '#33273d', rim: '#8a7397' });
const HOOD = ink('#39503f', { light: '#567359', dark: '#26372d', rim: '#86a582' });
const HELM = ink('#59636f', { light: '#8a97a4', dark: '#3a424d', rim: '#c3d0da' });
const STRING = ink('#c9d2cc', { lined: false });
const FLETCH = ink('#c8c0a8', { rim: '#efe8d2' });
const DIRT = ink('#3a3036', { light: '#54474c', dark: '#271f25', rim: '#6e5e60' });

interface Kind {
  id: string;
  build: Build;
  stance: Partial<Pose>;
  walk: Partial<Pose>;
  /** Steps a stride takes it, and how high it lifts its feet. */
  stride: { long: number; lift: number };
  strikes: Record<string, Strike>;
  weapon: WeaponArt;
  /** One in each hand. */
  pair: boolean;
  rag: boolean;
  /** A bow, in the far hand, and arrows for the near one. */
  bow?: boolean;
  wears?: 'hood' | 'helm';
}

/** For an attack that has no poses of its own yet. */
const likeIt = ({ kind }: AttackDef) => (kind === 'pierce' ? ['blade.thrust'] : []);

const isUpAgain = (look: Look) => look.fighter.action.kind === 'rise' && look.fighter.hasRisen;

function poseOf(kind: Kind, look: Look): Pose {
  const { fighter: f, def, time } = look;
  const { action } = f;
  const stance = pose(kind.stance);
  const t = through(f);
  switch (action.kind) {
    case 'attack': {
      const now = strikeNow(f)!;
      const p = strikePose(strikeFor(kind.strikes, now.def.id, likeIt(now.def)), now.def, stance, now.at);
      // It trembles while it holds the blow back.
      return now.winding && now.at > now.def.windup * 0.35 && !now.def.moves.some((m) => now.at >= m.from) ? { ...p, arm: p.arm + Math.sin(now.step * 1.9) * 1.6 } : p;
    }
    case 'enter':
    case 'move': {
      if (action.kind === 'enter' && action.from === 'ground') return keyed(CLIMB, stance, t);
      if (action.kind === 'enter' && action.from === 'wall') return keyed(DROP, stance, t);
      const speed = Math.max(0.5, Math.hypot(f.vx, f.vz * 1.4) || def.speed.along);
      const back = f.vx * f.facing < 0 ? -1 : 1;
      return stride(pose(kind.stance, kind.walk), (back * action.step * speed) / (kind.stride.long * 4), kind.stride.long, kind.stride.lift);
    }
    case 'guard':
      return pose(stance, GUARD, { x: Math.sin(time / 16) * 0.6 });
    case 'hurt':
      return keyed(BONES_HURT, stance, t);
    case 'stagger': {
      const p = keyed(BONES_STAGGER, stance, t);
      return { ...p, x: p.x + Math.sin(action.step / 6) * 1.5, nod: p.nod + Math.sin(action.step / 6) * 6 };
    }
    case 'down':
      return keyed(DOWN, stance, t);
    case 'rise':
      return isUpAgain(look) ? stance : keyed(RISE, stance, t);
    case 'dead':
    case 'pile':
      return pose(stance, { lean: -8, nod: -10, both: 0, off: -40 });
    default:
      return breathe(stance, time + f.id * 17);
  }
}

// ---- The bones, each drawn about its own middle, so that a heap is made of the same ones that stood.

function long(plate: Plate, a: Vec, b: Vec, c: Ink): void {
  plate.together(() => {
    plate.limb(a, b, 1.1, 1.1, c);
    plate.disc(a, 1.7, c);
    plate.disc(b, 1.6, c);
  });
}

export function skull(plate: Plate, at: Vec, turn: number, eye: Ink | null, open = 0): void {
  const h = (x: number, y: number) => beside(at, turn, x, y);
  // The jaw, hanging a little.
  plate.polygon([h(-0.8, -2.6), h(4.6, -3.4 - open), h(4.2, -5.6 - open), h(0.8, -5.8 - open)], BONE);
  plate.together(() => {
    plate.disc(h(-0.9, 1.6), 5, BONE);
    plate.polygon([h(-1, 3), h(4.6, 3.4), h(5.4, 0.2), h(5, -2.8), h(-0.2, -3)], BONE);
  });
  plate.inlay(() => {
    // Brow, cheek, the hole of the nose, teeth.
    plate.line(h(0.6, 3.2), h(4.4, 3), RIB);
    plate.line(h(-0.4, -1.6), h(3, -1.6), RIB);
    plate.disc(h(2.4, 1), 1.9, HOLLOW);
    plate.disc(h(4.8, -1), 0.8, HOLLOW);
    for (const x of [1.4, 3.2, 5]) plate.line(h(x, -2.7), h(x, -2.7), TOOTH);
  });
  if (eye) plate.inlay(() => plate.polygon([h(1.6, 2), h(3.6, 2), h(3.6, 0), h(1.6, 0)], eye));
}

export function ribs(plate: Plate, neck: Vec, turn: number, torso: number): void {
  const r = (x: number, y: number) => beside(neck, turn, x, y);
  const depth = torso * 0.7;
  plate.polygon([r(-4, -0.4), r(2.4, 0.2), r(5.8, -2.4), r(6, -depth * 0.72), r(2.6, -depth), r(-3.6, -depth * 0.9)], BONE);
  plate.inlay(() => {
    // Three ribs, bowed, with the dark between them.
    for (let i = 0; i < 3; i++) {
      const y = -2.2 - i * 2.4;
      plate.line(r(-2.2, y + 0.4), r(1.6, y - 0.6), RIB);
      plate.line(r(1.6, y - 0.6), r(5.4, y + 0.2), RIB);
    }
  });
}

export function pelvis(plate: Plate, at: Vec, turn: number): void {
  const h = (x: number, y: number) => beside(at, turn, x, y);
  plate.polygon([h(-4, 2.6), h(-1, 1.2), h(1.4, 1.2), h(4.4, 2.8), h(3.6, -1), h(0.6, -2.6), h(-2.8, -1.2)], BONE);
}

export const limbBones = (plate: Plate, { root, joint, end }: Limb, c: Ink) => {
  long(plate, root, joint, c);
  long(plate, joint, end, c);
};

export function foot(plate: Plate, { end }: Limb, turn: number, c: Ink): void {
  plate.polygon([beside(end, turn, -2, 0.4), beside(end, turn, 1, 1), beside(end, turn, 5.6, -0.8), beside(end, turn, 5.6, -2), beside(end, turn, -2, -2)], c);
}

function rag(plate: Plate, b: Body, time: number, going: number, upright: boolean): void {
  const s = (x: number, y: number) => beside(b.neck, b.chestTurn, x, y);
  const blow = clamp(going * 5 + Math.sin(time / 11) * 1.4 + 2, -2, 12);
  const y = upright ? 1 : 0.5;
  const from = s(-4, 0);
  const d = (x: number, down: number): Vec => [from[0] + x - (blow * down) / 14, from[1] - down * y];
  plate.polygon([s(3.6, 0.6), s(-4.6, 1.2), d(-3.4, 8), d(-4.6, 17), d(-2.8, 14.5), d(-1.8, 20), d(0.2, 15), d(1.4, 18), d(2.6, 9), s(1, -4)], RAG);
}

// ---- The pile

interface Loose {
  /** Where it lies in the heap: its middle, and its turn. */
  to: readonly [x: number, y: number, turn: number];
  from: Vec;
  turn: number;
  /** Later ones land later. */
  late: number;
  draw(at: Vec, turn: number): void;
}

const middle = (a: Vec, b: Vec): Vec => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const angle = (a: Vec, b: Vec) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;

/** The bones of a body, from standing (0) to a heap (1). `stir` shakes the heap. */
function paintHeap(plate: Plate, kind: Kind, b: Body, heap: number, stir: number, eye: Ink | null, look: Look): void {
  const bone = (l: [Vec, Vec], to: Loose['to'], late: number, c: Ink): Loose => {
    const half = Math.min(4.6, Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) / 2);
    return {
      to,
      late,
      from: middle(...l),
      turn: angle(...l),
      draw: (at, turn) => long(plate, beside(at, turn, -half, 0), beside(at, turn, half, 0), c),
    };
  };
  const held = (h: Held): [Vec, number] => [h.at, h.turn];
  const [weaponAt, weaponTurn] = held(kind.bow ? b.offWeapon : b.weapon);
  const parts: Loose[] = [
    // A bow lies on its side, or half of it would be in the ground.
    { to: kind.bow ? [6, 3, 260] : [9, 2, 24], from: weaponAt, turn: weaponTurn, late: 0.1, draw: (at, turn) => paintWeapon(plate, kind.weapon, { at, turn, long: 1, wide: 1 }, heap < 1 ? 'bright' : 'dull') },
    ...(kind.pair ? [{ to: [-7, 2, 158] as const, from: b.offWeapon.at, turn: b.offWeapon.turn, late: 0.2, draw: (at: Vec, turn: number) => paintWeapon(plate, kind.weapon, { at, turn, long: 1, wide: 1 }, heap < 1 ? 'bright' : 'dull') }] : []),
    bone([b.farLeg.root, b.farLeg.joint], [-8, 3, 28], 0.05, BONE_FAR),
    bone([b.farLeg.joint, b.farLeg.end], [8, 3, -22], 0, BONE_FAR),
    bone([b.farArm.root, b.farArm.joint], [3, 7, 40], 0.12, BONE_FAR),
    { to: [0, 5.5, 84], from: b.neck, turn: b.chestTurn, late: 0.12, draw: (at, turn) => ribs(plate, beside(at, turn, 0, 4), turn, kind.build.torso) },
    { to: [-6, 3, 20], from: b.hips, turn: b.hipTurn, late: 0.05, draw: (at, turn) => pelvis(plate, at, turn) },
    bone([b.nearLeg.root, b.nearLeg.joint], [-10, 1.6, 4], 0.03, BONE),
    bone([b.nearLeg.joint, b.nearLeg.end], [2, 1.6, -4], 0, BONE),
    bone([b.nearArm.root, b.nearArm.joint], [11, 1.6, 8], 0.15, BONE),
    bone([b.nearArm.joint, b.nearArm.end], [-3, 6, -34], 0.12, BONE),
    { to: [3, 9.4, -14], from: b.head, turn: b.headTurn, late: 0.25, draw: (at, turn) => skull(plate, at, turn, eye) },
  ];
  // One that will not get up again lies scattered. One that will is a neat heap, with a light left in the skull.
  const { action } = look.fighter;
  const wide = action.kind === 'pile' && !action.rises;
  parts.forEach(({ to: [x, y, lies], from, turn, late, draw }, i) => {
    const to = wide ? ([x * 1.7 + (i % 3) * 2 - 2, Math.max(i === parts.length - 1 ? 5 : 1.6, y * 0.45), lies * 0.4] as const) : [x, y, lies];
    const t = clamp((heap - late * 0.6) / (1 - late * 0.6));
    const away = Math.sin(i * 2.4) * 5 * Math.sin(t * Math.PI);
    const shake = stir ? Math.sin(look.fighter.action.step * 1.7 + i * 2) * stir : 0;
    // Falls faster and faster, with one small hop when it lands.
    const height = t < 0.75 ? from[1] + (to[1] - from[1]) * inward(t / 0.75) : to[1] + Math.sin(((t - 0.75) / 0.25) * Math.PI) * 2.5;
    draw([from[0] + (to[0] - from[0]) * outward(t) + away, height + Math.max(0, shake)], turn + (to[2] - turn) * smooth(t) + shake * 4);
  });
}

/** Steps for a body to come down into its heap, and for a heap to stir before it gets up. */
const FALL = 20;
const STIR = 70;

/** How far a figure has gone to dust, 0 to 1. For `Finish`. */
export function gone(look: Look): number {
  const { action } = look.fighter;
  if (!look.def.leavesPile) return 0;
  // The bones fall first, and are dust by the end.
  if (action.kind === 'dead') return clamp((action.step - action.length * 0.45) / (action.length * 0.5));
  return 0;
}

function paintDirt(plate: Plate, t: number): void {
  const big = Math.sin(clamp(t * 1.15) * Math.PI);
  plate.polygon([[-13 * big - 2, 0], [-8, 3.4 * big], [-3, 2.4 * big], [2, 4.4 * big], [8, 2.6 * big], [13 * big + 2, 0]], DIRT);
  for (let i = 0; i < 6; i++) {
    const s = (t * 3 + i / 6) % 1;
    if (t < 0.75) plate.disc([(i - 2.5) * 4 * (0.6 + s), 2 + Math.sin(s * Math.PI) * (7 + (i % 3) * 4)], 0.9, DIRT);
  }
}

function paint(kind: Kind, plate: Plate, p: Pose, look: Look): void {
  const { fighter: f, time, lessFlashing } = look;
  const { action } = f;
  const t = through(f);
  let b = solve(kind.build, p);
  const now = strikeNow(f);
  // The light in the eyes flares as a blow is wound up, and is out when it is only bones.
  const flicker = Math.sin(time / 9 + f.id * 3) > 0.86 && !lessFlashing;
  const eye = now?.winding ? FLARE : flicker ? GLOW_DIM : GLOW;

  if (action.kind === 'pile' || action.kind === 'dead' || isUpAgain(look)) {
    const left = 'length' in action ? action.length - action.step : 0;
    const waking = action.kind === 'pile' && action.rises && left < STIR;
    const heap = action.kind === 'rise' ? 1 - smooth(clamp(t * 1.1)) : clamp(action.step / FALL);
    const eyes = action.kind === 'rise' || waking ? GLOW : heap < 1 || (action.kind === 'pile' && action.rises) ? GLOW_DIM : null;
    paintHeap(plate, kind, b, heap, waking ? 0.4 + (1 - left / STIR) * 1.2 : 0, eyes, look);
    return;
  }

  if (action.kind === 'enter' && action.from === 'ground') {
    // Up through the road, hands first.
    const up = -(kind.build.hips + kind.build.torso + 8) * (1 - outward(clamp(t * 1.25)));
    plate.floor(0);
    b = solve({ ...kind.build, hips: kind.build.hips }, { ...p, y: p.y + up, loose: 1 });
  }
  if (now && !kind.bow) {
    const strike = strikeFor(kind.strikes, now.def.id, likeIt(now.def));
    const stance = pose(kind.stance);
    const second = kind.pair && now.at >= (strike.blows.length > 1 ? (now.def.spans.find((s) => (s.blow ?? 0) !== (now.def.spans[0].blow ?? 0))?.from ?? Infinity) - 2 : Infinity);
    paintTrail(plate, kind.build, f, strike, stance, kind.weapon, second ? (x) => x.offWeapon : undefined);
  }

  // The weapon flashes at the start of a wind-up: that is the warning.
  const flash = now?.winding && now.step < (lessFlashing ? 10 : 8) && (lessFlashing || now.step % 4 < 3);
  const sheen: Sheen = flash ? 'flash' : 'bright';
  const going = f.vx * f.facing;
  const lying = Math.abs(p.spin) > 25;

  if (kind.rag) rag(plate, b, time, going, !lying);
  if (kind.pair) paintWeapon(plate, kind.weapon, b.offWeapon, sheen);
  if (kind.bow && !lying) quiver(plate, b);
  limbBones(plate, b.farArm, BONE_FAR);
  const toes = (l: Limb) => (lying || p.loose > 0.5 ? angle(l.joint, l.end) + 60 : -Math.min(45, Math.max(0, l.end[1] - 3) * 7));
  limbBones(plate, b.farLeg, BONE_FAR);
  foot(plate, b.farLeg, toes(b.farLeg), BONE_FAR);
  limbBones(plate, b.nearLeg, BONE);
  foot(plate, b.nearLeg, toes(b.nearLeg), BONE);
  // The spine shows between the ribs and the hips.
  plate.limb(b.hips, b.waist, 1.3, 1.3, BONE);
  plate.limb(b.waist, b.neck, 1.3, 1.3, BONE);
  pelvis(plate, b.hips, b.hipTurn);
  ribs(plate, b.neck, b.chestTurn, kind.build.torso);
  plate.limb(b.neck, beside(b.head, b.headTurn, -1.4, -2.6), 1.1, 1.1, BONE);
  skull(plate, b.head, b.headTurn, eye, now && !now.winding ? 1.4 : action.kind === 'hurt' ? 1.6 : 0);
  if (kind.rag && !lying) plate.polygon([beside(b.neck, b.chestTurn, -5, -1.6), beside(b.neck, b.chestTurn, -4.4, 1.6), beside(b.neck, b.chestTurn, 3.8, 1), beside(b.neck, b.chestTurn, 4.6, -1.6), beside(b.neck, b.chestTurn, 0, -3.4)], RAG);
  if (kind.wears === 'hood') hood(plate, b);
  if (kind.wears === 'helm') helm(plate, b);
  if (kind.bow) {
    const share = now?.winding ? now.at / now.def.windup : 0;
    bowInHand(plate, b, share, sheen);
  } else paintWeapon(plate, kind.weapon, b.weapon, sheen);
  limbBones(plate, b.nearArm, BONE);
  if (flash) glint(plate, kind.bow ? b.offWeapon : b.weapon, kind.weapon, now!.step);
  if (action.kind === 'enter' && action.from === 'ground') paintDirt(plate, t);
}

/** The bow, its string, and once there is one the arrow on it. `share` is how much of the wind-up is over. */
function bowInHand(plate: Plate, b: Body, share: number, sheen: Sheen): void {
  const drawn = smooth(clamp((share - DRAWS.nocked) / (DRAWS.full - DRAWS.nocked)));
  const bow: Held = { ...b.offWeapon, long: 1 + 0.7 * drawn };
  const nocked = share >= DRAWS.nocked;
  const ends = BOW_ENDS.map(([u, v]) => onWeapon(bow, u, v));
  const middle = nocked ? b.nearArm.end : onWeapon(bow, BOW_ENDS[0][0], 0);
  for (const end of ends) plate.line(end, middle, STRING);
  if (share >= DRAWS.taken) paintWeapon(plate, arrow, b.weapon, sheen);
  paintWeapon(plate, longbow, bow, sheen);
}

function quiver(plate: Plate, b: Body): void {
  const q = (x: number, y: number) => beside(b.neck, b.chestTurn, x, y);
  plate.polygon([q(-9, 2), q(-4.6, 3), q(-3, -13), q(-6.4, -14)], RAG);
  for (const [x, y] of [[-9.4, 8], [-7, 9], [-4.8, 7.6]]) {
    plate.line(q(x + 0.6, 2), q(x, y - 3), FLETCH);
    plate.polygon([q(x - 1.4, y), q(x + 1.4, y), q(x + 1, y - 3.6), q(x - 1, y - 3.6)], FLETCH);
  }
}

/** Drawn up over the skull, with a long point that hangs behind. */
function hood(plate: Plate, b: Body): void {
  const h = (x: number, y: number) => beside(b.head, b.headTurn, x, y);
  plate.polygon([h(3.4, 5.6), h(-1, 7.6), h(-6, 5.6), h(-13, -1), h(-7, 0), h(-6.4, -6), h(-1, -7), h(-1.6, -2), h(0.4, 2.6)], HOOD);
}

/** Round, with a wide brim. */
function helm(plate: Plate, b: Body): void {
  const h = (x: number, y: number) => beside(b.head, b.headTurn, x, y);
  plate.polygon([h(-6, 2.4), h(-5.4, 6), h(-2, 8.6), h(1.8, 8.6), h(5, 6), h(5.8, 2.4)], HELM);
  plate.polygon([h(-10, 1.2), h(-6, 3.4), h(6, 3.4), h(10.6, 1.2), h(8, 1), h(-8, 0.8)], HELM);
  const s = (x: number, y: number) => beside(b.neck, b.chestTurn, x, y);
  // A plate over the shoulders.
  plate.polygon([s(-7, -4.4), s(-5.6, 0.2), s(-1, 1.6), s(3.6, 0.8), s(6, -3), s(2, -4.6)], HELM);
}

/** A four-pointed star on the weapon. */
function glint(plate: Plate, { at, turn }: Held, art: WeaponArt, step: number): void {
  const [x, y] = beside(at, turn, art.tip * 0.72, 0);
  const r = 3 + 4 * Math.sin((Math.min(step + 1, 8) / 8) * Math.PI);
  plate.together(() => {
    plate.polygon([[x - r, y], [x, y + 1.2], [x + r, y], [x, y - 1.2]], FLARE);
    plate.polygon([[x, y - r], [x + 1.2, y], [x, y + r], [x - 1.2, y]], FLARE);
  });
}

const blackbone = (kind: Kind): RigDef => ({ id: kind.id, build: kind.build, glint: kind.weapon.tip * 0.72, pose: (look) => poseOf(kind, look), paint: (plate, p, look) => paint(kind, plate, p, look) });

export const knifer = blackbone({
  id: 'knifer',
  build: { scale: 1, hips: 19, thigh: 10, shin: 9.5, torso: 13, neck: 5.4, upper: 8, fore: 8, drop: 1.6, apart: 5 },
  stance: KNIFER,
  walk: KNIFER_WALK,
  stride: { long: 9, lift: 6 },
  strikes: KNIFER_STRIKES,
  weapon: knife,
  pair: true,
  rag: false,
});

export const blade = blackbone({
  id: 'blade',
  build: { scale: 1, hips: 21, thigh: 10.8, shin: 10.4, torso: 14, neck: 5.4, upper: 8, fore: 8, drop: 1.6, apart: 5 },
  stance: BLADE,
  walk: BLADE_WALK,
  stride: { long: 8, lift: 4 },
  strikes: BLADE_STRIKES,
  weapon: longsword,
  pair: false,
  rag: true,
});


export const bowman = blackbone({
  id: 'bowman',
  build: { scale: 1, hips: 21.5, thigh: 11, shin: 10.8, torso: 14, neck: 5.4, upper: 8, fore: 8, drop: 1.6, apart: 5 },
  stance: BOWMAN,
  walk: BOWMAN_WALK,
  stride: { long: 10, lift: 6 },
  strikes: BOWMAN_STRIKES,
  weapon: longbow,
  pair: false,
  rag: false,
  bow: true,
  wears: 'hood',
});

export const pikeman = blackbone({
  id: 'pikeman',
  build: { scale: 1, hips: 20, thigh: 10.4, shin: 10, torso: 14.6, neck: 5.4, upper: 8.4, fore: 8.4, drop: 1.6, apart: 6 },
  stance: PIKEMAN,
  walk: PIKEMAN_WALK,
  stride: { long: 7, lift: 3 },
  strikes: PIKEMAN_STRIKES,
  weapon: pike,
  pair: false,
  rag: false,
  wears: 'helm',
});
