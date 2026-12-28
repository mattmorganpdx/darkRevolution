// The Marrowbound: a Blackbone that the wall had grown over. It still has a piece of the wall on its back, an iron collar,
// and in its hand the length of chain that held it.
import type { Vec } from '../pixels';
import { BONE, BONE_FAR, foot, limbBones, pelvis, ribs, skull } from './blackbones';
import { beside, onWeapon, solve, type Body, type Build, type Held, type Limb } from './body';
import { breathe, keyed, paintTrail, stride, strikeFor, strikeNow, through } from './motion';
import { BONES_HURT, BONES_STAGGER } from './moves/blackbones';
import { DOWN, RISE } from './moves/elf';
import { HAULED, MARROWBOUND, MARROWBOUND_STRIKES, MARROWBOUND_WALK, TEAR, WAITS } from './moves/marrowbound';
import { ink, type Ink, type Plate } from './plate';
import { pose, type Pose } from './pose';
import { strikePose } from './timing';
import type { Look, RigDef } from './types';
import type { WeaponArt } from './weapons';

const BUILD: Build = { scale: 1, hips: 23, thigh: 12, shin: 11.4, torso: 19, neck: 5.6, upper: 10, fore: 10, drop: 2, apart: 7 };

const WALL = ink('#5a3a38', { light: '#7d524a', dark: '#38211f', rim: '#a8735f' });
const CRACK = ink('#2a1514');
const EMBER = ink('#e8783c');
const IRON = ink('#33303c', { light: '#5a5668', dark: '#1c1a22', rim: '#9a96aa' });
const LINK = ink('#2a2731', { light: '#6b677a', dark: '#17151c', rim: '#8a859c' });
const FLASH = ink('#fff6d8');
const GLOW = ink('#b9f2cf');
const GLOW_DIM = ink('#5f9c7c');
const FLARE = ink('#ffffff');

/** How far the iron at its end goes when all of it is out. */
const LONG = 78;
const IRON_AT: readonly Vec[] = [[LONG - 7, 0], [LONG - 4, 5], [LONG + 1, 4], [LONG + 3, 0], [LONG + 1, -4], [LONG - 4, -5]];
/** Only what the trail and the tests ask of a weapon. It is drawn below, for it bends. */
export const boundChain: WeaponArt = { id: 'boundChain', tip: LONG, striking: IRON_AT, sweep: [[24, 0], [LONG, 0]], paint() {} };

/** Along the chain, from the hand to the iron. What is not paid out hangs, and lies on the ground when it gets there. */
function curveOf(held: Held): Vec[] {
  const [from, to] = [onWeapon(held, 0, 0), onWeapon({ ...held, wide: 0 }, LONG, 0)];
  const sag = held.wide * 26;
  return Array.from({ length: 17 }, (_, i): Vec => {
    const t = i / 16;
    return [from[0] + (to[0] - from[0]) * t, Math.max(1.6, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t))];
  });
}

/** Links, one flat and one on its edge, along any line. */
function links(plate: Plate, line: readonly Vec[], c: Ink): void {
  let left = 0;
  let flat = false;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; left < far; left += 3.4) {
      const t = left / far;
      const at: Vec = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const [ux, uy] = [(b[0] - a[0]) / far, (b[1] - a[1]) / far];
      if (flat) plate.disc(at, 1.7, c);
      else plate.limb([at[0] - ux * 1.6, at[1] - uy * 1.6], [at[0] + ux * 1.6, at[1] + uy * 1.6], 0.9, 0.9, c);
      flat = !flat;
    }
    left -= far;
  }
}

function paintChain(plate: Plate, held: Held, flash: boolean): void {
  const line = curveOf(held);
  links(plate, line, flash ? FLASH : LINK);
  // The bolt it was let into the wall by, with some of the wall on it.
  const [x, y] = line.at(-1)!;
  const [px, py] = line.at(-3)!;
  const turn = (Math.atan2(y - py, x - px) * 180) / Math.PI;
  const at = (u: number, v: number): Vec => {
    const p = beside([x, y], turn, u, v);
    return [p[0], Math.max(0, p[1])];
  };
  plate.polygon([at(-2, 3), at(1.5, 5.4), at(6, 4), at(7, -1), at(4.4, -5), at(-1, -4)], flash ? FLASH : WALL);
  if (!flash) plate.inlay(() => plate.line(at(1, 3), at(4, -2), CRACK));
  plate.polygon([at(-4, 2), at(1.4, 2.4), at(1.4, -2.4), at(-4, -2)], flash ? FLASH : IRON);
}

function poseOf(look: Look): Pose {
  const { fighter: f, def, time } = look;
  const { action } = f;
  const stance = pose(MARROWBOUND);
  const t = through(f);
  switch (action.kind) {
    case 'attack': {
      const now = strikeNow(f)!;
      return strikePose(strikeFor(MARROWBOUND_STRIKES, now.def.id, []), now.def, stance, now.at);
    }
    case 'enter': {
      if (action.from !== 'bound') return stride(pose(MARROWBOUND, MARROWBOUND_WALK), (action.step * def.speed.along) / 40, 10, 3);
      if (action.step === 0) return pose(WAITS, { nod: WAITS.nod! + Math.sin(time / 50 + f.x) * 5, lean: WAITS.lean! + Math.sin(time / 34 + f.x) * 2, x: Math.sin(time / 70 + f.x) * 0.8 });
      const p = keyed(TEAR, stance, t);
      return t < 0.64 ? { ...p, x: p.x + Math.sin(action.step * 1.8) * 1.4 } : p;
    }
    case 'move': {
      const back = f.vx * f.facing < 0 ? -1 : 1;
      return stride(pose(MARROWBOUND, MARROWBOUND_WALK), (back * action.step * Math.max(0.5, Math.hypot(f.vx, f.vz * 1.4))) / 40, 10, 3);
    }
    case 'hurt':
      return keyed(BONES_HURT, stance, t);
    case 'stagger': {
      const p = keyed(BONES_STAGGER, stance, t);
      return { ...p, nod: p.nod + Math.sin(action.step / 6) * 6 };
    }
    case 'down':
      return keyed(DOWN, stance, t);
    case 'rise':
      return keyed(RISE, stance, t);
    case 'dead':
    case 'pile':
      return keyed(HAULED, stance, t);
    default:
      return breathe(stance, time + f.id * 17);
  }
}

/** What the wall let go of: a slab across its shoulders with the ends of two ribs of stone in it. */
function slab(plate: Plate, b: Body): void {
  const s = (x: number, y: number) => beside(b.neck, b.chestTurn, x, y);
  plate.polygon([s(-13, 9), s(-8, 11), s(-6, 16), s(-3, 8), s(0, 4), s(-2, -6), s(-3, -14), s(-8, -20), s(-10, -12), s(-15, -10), s(-13, -3), s(-17, 1)], WALL);
  plate.inlay(() => {
    plate.line(s(-12, 7), s(-7, -1), CRACK);
    plate.line(s(-7, -1), s(-9, -10), CRACK);
    plate.line(s(-7, -1), s(-3, 3), CRACK);
  });
  for (const y of [5, -7]) plate.disc(s(-10, y), 1.8, IRON);
  // A few links still in it.
  const from = s(-14, -8);
  links(plate, [from, [from[0] - 2, from[1] - 6], [from[0] - 1, from[1] - 13]], LINK);
}

const cuff = (plate: Plate, { joint, end }: Limb) => {
  const at = (t: number): Vec => [joint[0] + (end[0] - joint[0]) * t, joint[1] + (end[1] - joint[1]) * t];
  plate.limb(at(0.66), at(0.92), 2.7, 2.7, IRON);
};

function paint(plate: Plate, p: Pose, look: Look): void {
  const { fighter: f, time, lessFlashing } = look;
  const { action } = f;
  const t = through(f);
  const b = solve(BUILD, p);
  const now = strikeNow(f);
  const hangs = (action.kind === 'enter' && action.from === 'bound' && t < 0.66) || (action.kind === 'dead' && t > 0.8);
  const flash = !!now?.winding && now.step < (lessFlashing ? 10 : 8) && (lessFlashing || now.step % 4 < 3);
  if (now) paintTrail(plate, BUILD, f, strikeFor(MARROWBOUND_STRIKES, now.def.id, []), pose(MARROWBOUND), boundChain);

  // Out when it is felled. While it waits they are all there is to be seen of it from afar.
  const out = action.kind === 'dead' ? t > 0.16 : action.kind === 'pile';
  const flicker = Math.sin(time / 9 + f.id * 3) > 0.86 && !lessFlashing;
  const eye = out ? null : now?.winding ? FLARE : flicker ? GLOW_DIM : GLOW;
  if (hangs) {
    const slack = action.kind === 'dead' ? 1 : Math.min(1, t * 1.2);
    for (const [v, x] of [[5, -26], [-7, 26]] as const) {
      const from = beside(b.neck, b.chestTurn, -10, v);
      links(plate, [from, [(from[0] + x) / 2, (from[1] + 84) / 2 - 4 + slack * 3], [x, 84]], LINK);
    }
  }
  slab(plate, b);
  limbBones(plate, b.farArm, BONE_FAR);
  cuff(plate, b.farArm);
  const toes = (l: Limb) => (p.loose > 0.5 ? -50 : -Math.min(45, Math.max(0, l.end[1] - 3) * 7));
  limbBones(plate, b.farLeg, BONE_FAR);
  foot(plate, b.farLeg, toes(b.farLeg), BONE_FAR);
  limbBones(plate, b.nearLeg, BONE);
  foot(plate, b.nearLeg, toes(b.nearLeg), BONE);
  plate.limb(b.hips, b.waist, 1.7, 1.7, BONE);
  plate.limb(b.waist, b.neck, 1.7, 1.7, BONE);
  pelvis(plate, b.hips, b.hipTurn);
  ribs(plate, b.neck, b.chestTurn, BUILD.torso);
  if (!out) plate.inlay(() => plate.disc(beside(b.neck, b.chestTurn, 1.4, -8), 1.5, EMBER));
  skull(plate, b.head, b.headTurn, eye, now && !now.winding ? 1.6 : action.kind === 'hurt' ? 1.6 : 0);
  // The collar.
  plate.polygon([[-4.4, 2.4], [4.4, 2], [5, -1.2], [-4.6, -1]].map(([x, y]) => beside(b.neck, b.chestTurn, x, y)), IRON);
  paintChain(plate, b.weapon, flash);
  limbBones(plate, b.nearArm, BONE);
  cuff(plate, b.nearArm);
}

export const marrowbound: RigDef = { id: 'marrowbound', build: BUILD, glint: 60, pose: poseOf, paint };
