// The Marrow King (GDD §7.5): a Blackbone twice the elf's height and no wider than he is, in what is left of a king's robe.
// His seat and his reins are in `src/render/giants/throne.ts`, for they stay where they are when he comes down.
import { THRONE } from '../../data/fighters/marrow-king';
import { fighters } from '../../data/fighters';
import type { Vec } from '../pixels';
import { beside, solve, type Body, type Build, type Limb } from './body';
import { breathe, keyed, paintTrail, stride, strikeFor, strikeNow, through } from './motion';
import { BREATH, DROPS, FALL, FALLS, KNEEL, LANDED, ROARS, SEATED, STANCE, STRIKES, WAKES, WALK } from './moves/marrow-king';
import { ink, type Ink, type Plate } from './plate';
import { clamp, pose, type Pose } from './pose';
import { strikePose } from './timing';
import type { Look, RigDef } from './types';
import { kingSword, paintWeapon, type Sheen } from './weapons';

const BUILD: Build = { scale: 2, hips: 22, thigh: 11.6, shin: 11.2, torso: 15, neck: 5.4, upper: 9.4, fore: 9.4, drop: 1.8, apart: 7 };

const BONE = ink('#221d2a', { light: '#4a4658', dark: '#121019', rim: '#a9b8cc' });
const BONE_FAR = ink('#15121b', { light: '#25212e', dark: '#0c0a10', rim: '#56607a' });
const RIB = ink('#77869a');
const HOLLOW = ink('#050407');
const TOOTH = ink('#c2ccd2');
const ROBE = ink('#5a1a34', { light: '#7d2a48', dark: '#380f22', rim: '#b0506c' });
const ROBE_FAR = ink('#300c1e', { light: '#441429', dark: '#1e0713', rim: '#6a2a42' });
const FUR = ink('#b7ad9c', { light: '#ded6c4', dark: '#7b7264', rim: '#fff6e4' });
const GOLD = ink('#d9a43a', { light: '#ffdc80', dark: '#8c6420', rim: '#fff2bc' });
const GEM = ink('#b9f2cf', { glows: true });
const EYE = ink('#d2ffe2', { glows: true });
const EYE_HOT = ink('#ffffff', { glows: true });
const EYE_FIRE = ink('#ff8a3c', { glows: true });
const EYE_OUT = ink('#2c3630');

const reigns = (look: Look) => look.fighter.warded;

function poseOf(look: Look): Pose {
  const { fighter: f, time } = look;
  const { action } = f;
  const stance = pose(reigns(look) ? SEATED : STANCE);
  const t = through(f);
  switch (action.kind) {
    case 'attack': {
      const now = strikeNow(f)!;
      const p = strikePose(strikeFor(STRIKES, now.def.pose, ['king.chain']), now.def, stance, now.at);
      // The sword shakes in his hands as he holds it back; the chain shakes him.
      return now.winding && now.at > now.def.windup * 0.5 ? { ...p, arm: p.arm + Math.sin(now.step * 1.8) * 1.3 } : p;
    }
    case 'enter':
      return keyed(WAKES, stance, t);
    case 'drop':
      return keyed(DROPS, stance, t);
    case 'move': {
      const speed = Math.max(0.6, Math.hypot(f.vx, f.vz * 1.4));
      return stride(pose(STANCE, WALK), ((f.vx * f.facing < 0 ? -1 : 1) * action.step * speed) / 60, 10, 5);
    }
    case 'roar': {
      const { at } = fighters.get('marrow-king').roar!;
      const p = action.step < at ? keyed(BREATH, stance, action.step / at) : keyed(ROARS, stance, (action.step - at) / (action.length - at));
      return action.step >= at && action.step < at + 36 ? { ...p, nod: p.nod + Math.sin(action.step * 2.2) * 4 } : p;
    }
    case 'hurt':
      return reigns(look) ? keyed([[0, { ...SEATED, lean: -26, nod: -26, arm: 110, reach: 1, off: 60, offReach: 1 }], [0.6, { ...SEATED, lean: 10, nod: 16 }], [1, SEATED]], stance, t) : keyed(KNEEL, stance, t * 0.08);
    case 'stagger': {
      // Only once has nobody hurt him yet.
      const p = keyed(f.health === f.maxHealth ? LANDED : KNEEL, stance, t);
      return { ...p, y: p.y + Math.sin(action.step / 10) * 0.3, bend: p.bend + Math.sin(action.step / 10) * 1.6 };
    }
    case 'down':
      return pose(stance, KNEEL[3][1]);
    case 'rise':
      return keyed([KNEEL[4], [1, {}]], stance, t);
    case 'dead':
    case 'pile':
      return keyed(FALLS, stance, clamp(action.step / FALL.steps));
    default:
      return breathe(stance, time);
  }
}

function bone(plate: Plate, a: Vec, b: Vec, c: Ink, thick = 1): void {
  plate.together(() => {
    plate.limb(a, b, 0.95 * thick, 0.85 * thick, c);
    plate.disc(a, 1.5 * thick, c);
    plate.disc(b, 1.35 * thick, c);
  });
}
const limb = (plate: Plate, { root, joint, end }: Limb, c: Ink) => {
  bone(plate, root, joint, c);
  bone(plate, joint, end, c);
};

/** Fingers, spread or shut. */
function hand(plate: Plate, { joint, end }: Limb, c: Ink, open: boolean): void {
  if (!open) return plate.disc(end, 1.7, c);
  const way = (Math.atan2(end[1] - joint[1], end[0] - joint[0]) * 180) / Math.PI;
  for (const by of [-34, -10, 14, 40]) plate.limb(end, beside(end, way + by, 4.6, 0), 0.6, 0.35, c);
}

function foot(plate: Plate, { joint, end }: Limb, lying: boolean, c: Ink): void {
  const turn = lying ? (Math.atan2(end[1] - joint[1], end[0] - joint[0]) * 180) / Math.PI + 70 : -Math.min(45, Math.max(0, end[1] - 3) * 6);
  const s = (x: number, y: number) => beside(end, turn, x, y);
  // A pointed iron shoe, for a king.
  plate.polygon([s(-1.8, 1), s(1.4, 1.4), s(6.4, -0.8), s(8.4, -2), s(-2, -2)], c === BONE ? GOLD : c);
}

/** What hangs from his shoulders, down to the floor in rags. Blown back as he goes. */
function robe(plate: Plate, b: Body, blow: number, lying: boolean, seated: boolean): void {
  const s = (x: number, y: number) => beside(b.neck, b.chestTurn, x, y);
  const top = s(-4, 0);
  const long = seated ? 26 : 36;
  const d = (x: number, down: number): Vec => (lying ? beside(top, b.chestTurn, x * 0.7, -down * 0.9) : [top[0] + x - (blow * down) / 30 - (seated ? down * 0.1 : 0), Math.max(seated ? -14 : 0.5, top[1] - down)]);
  plate.polygon([s(4, 0.4), s(-5, 1.8), d(-5, 12), d(-7.4, long - 5), d(-4.6, long - 9), d(-3.6, long), d(-1, long - 6), d(1.6, long - 1), d(3, long - 8), d(4.4, 13), s(2, -5)], ROBE_FAR);
  plate.polygon([s(2.6, 0.8), s(-5, 1.8), d(-5.4, 12), d(-7, long - 12), d(-4.4, long - 15), d(-3, long - 8), d(-0.8, long - 14), d(0.8, 12)], ROBE);
}

function trunk(plate: Plate, b: Body): void {
  const r = (x: number, y: number) => beside(b.neck, b.chestTurn, x, y);
  const h = (x: number, y: number) => beside(b.hips, b.hipTurn, x, y);
  bone(plate, b.hips, b.waist, BONE, 0.9);
  bone(plate, b.waist, b.neck, BONE, 0.9);
  plate.polygon([h(-3.6, 2.4), h(-0.8, 1), h(1.4, 1), h(4, 2.6), h(3.2, -1.2), h(0.4, -2.4), h(-2.6, -1.4)], BONE);
  plate.polygon([r(-4.4, -0.4), r(2.6, 0.2), r(5.8, -2.4), r(6, -7), r(2.8, -10), r(-3.6, -9)], BONE);
  plate.inlay(() => {
    for (let i = 0; i < 4; i++) {
      const y = -2 - i * 2.1;
      plate.line(r(-2.6, y + 0.4), r(1.6, y - 0.5), RIB, 0.5);
      plate.line(r(1.6, y - 0.5), r(5.5, y + 0.3), RIB, 0.5);
    }
  });
  // A belt of gold plates, and the end of it.
  plate.polygon([h(-4, 3.4), h(4.2, 3.6), h(4, 1.8), h(-3.8, 1.6)], GOLD);
  plate.polygon([h(2, 1.8), h(3.6, 1.8), h(3.8, -4.4), h(2.8, -6), h(1.8, -4.4)], ROBE);
}

/** The Crown: seven points of bone in a band of gold. */
export function paintCrown(plate: Plate, at: (x: number, y: number) => Vec): void {
  for (const [x, high, lean] of [[-4.2, 4.2, -1.6], [-2.4, 6, -0.9], [-0.2, 8, 0], [2, 6, 0.9], [3.8, 4.2, 1.6]]) plate.polygon([at(x - 1, 0.8), at(x + lean, high), at(x + 1, 0.8)], FUR);
  plate.polygon([at(-5.2, 1.6), at(4.8, 1.6), at(4.5, -0.8), at(-4.9, -0.8)], GOLD);
  plate.inlay(() => {
    for (const x of [-2.6, 2.2]) plate.disc(at(x, 0.4), 0.6, ROBE);
    plate.disc(at(-0.2, 0.4), 0.8, GEM);
  });
}

function head(plate: Plate, b: Body, eye: Ink, jaw: number, crowned: boolean): void {
  const h = (x: number, y: number) => beside(b.head, b.headTurn, x, y);
  bone(plate, b.neck, h(-1.2, -2.4), BONE, 0.8);
  plate.polygon([h(-0.6, -2.4), h(4.2, -3 - jaw), h(3.7, -5.6 - jaw), h(0.8, -5.6 - jaw)], BONE);
  // Longer than a Blackbone's.
  plate.together(() => {
    plate.disc(h(-0.7, 1.4), 4.4, BONE);
    plate.polygon([h(-1, 3), h(4, 3), h(4.9, 0), h(4.6, -3), h(0, -3.2)], BONE);
  });
  plate.inlay(() => {
    plate.line(h(0.4, 2.8), h(4, 2.4), RIB, 0.5);
    plate.line(h(-0.4, -1.6), h(2.6, -1.9), RIB, 0.5);
    plate.disc(h(2.4, 0.6), 1.7, HOLLOW);
    plate.disc(h(4.4, -1.2), 0.6, HOLLOW);
    for (const x of [1.2, 2.4, 3.6]) plate.line(h(x, -2.8), h(x, -2.8), TOOTH, 0.5);
    plate.polygon([h(1.6, 1.4), h(3.4, 1.2), h(3.3, -0.1), h(1.7, 0)], eye);
  });
  if (crowned) paintCrown(plate, (x, y) => h(x + 0.2, y + 3.8));
}

function paint(plate: Plate, p: Pose, look: Look): void {
  const { fighter: f, time, lessFlashing } = look;
  const { action } = f;
  const b = solve(BUILD, p);
  const now = strikeNow(f);
  const seated = reigns(look) && !(action.kind === 'drop' && action.step > THRONE.hangs - 8);
  const dead = action.kind === 'dead' || action.kind === 'pile';
  const lying = Math.abs(p.spin) > 25;
  plate.floor(seated || f.y > 0 ? null : 0);
  const strikes = !!now && now.def.spans.length > 0;
  if (strikes) paintTrail(plate, BUILD, f, strikeFor(STRIKES, now.def.pose, ['king.chain']), pose(STANCE), kingSword);

  const flash = !!now?.winding && !seated && now.step < 12 && (lessFlashing || now.step % 4 < 3);
  const sheen: Sheen = flash ? 'flash' : 'bright';
  const asleep = action.kind === 'enter' && action.step < THRONE.wakes;
  const roars = (action.kind === 'roar' && action.step >= 44 && action.step < 84) || (action.kind === 'enter' && action.step >= THRONE.shouts - 2 && action.step < THRONE.shouts + 24);
  const eye = (dead && action.step > FALL.lands) || asleep ? EYE_OUT : now?.winding ? EYE_HOT : f.phase > 2 ? EYE_FIRE : EYE;
  const open = action.kind === 'enter' || now?.def.id === 'king.knit' || dead;

  robe(plate, b, clamp(f.vx * f.facing * 9 + Math.sin(time / 14) * 2 + 3 + p.lean * -0.05, -6, 22), lying, seated);
  limb(plate, b.farArm, BONE_FAR);
  hand(plate, b.farArm, BONE_FAR, open && p.both < 0.5);
  for (const [leg, c] of [[b.farLeg, BONE_FAR], [b.nearLeg, BONE]] as const) {
    limb(plate, leg, c);
    foot(plate, leg, lying || p.loose > 0.5, c);
  }
  trunk(plate, b);
  const s = (x: number, y: number) => beside(b.neck, b.chestTurn, x, y);
  // White fur round his neck, gone to grey.
  plate.polygon([s(-6, -2.2), s(-5.4, 1.6), s(-1, 2.8), s(4, 1.6), s(6, -1.4), s(4, -3.4), s(1.4, -1.6), s(-2, -1.4), s(-4, -3.6)], FUR);
  head(plate, b, eye, roars ? 2.6 : now && !now.winding ? 1.4 : action.kind === 'hurt' ? 1.4 : 0, !(dead && action.step >= FALL.crown - 14));
  if (!seated) paintWeapon(plate, kingSword, b.weapon, sheen);
  limb(plate, b.nearArm, BONE);
  hand(plate, b.nearArm, BONE, seated && open && action.kind !== 'enter');
}

const eyes = (p: Pose): Vec => {
  const b = solve(BUILD, p);
  const [x, y] = beside(b.head, b.headTurn, 2.5, 0.6);
  return [x * BUILD.scale, y * BUILD.scale];
};

export const marrowKing: RigDef = { id: 'marrow-king', build: BUILD, glint: 30, pose: poseOf, eyes, paint };
