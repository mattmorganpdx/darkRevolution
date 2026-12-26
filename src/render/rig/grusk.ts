// Grusk the Toll-Taker (GDD §4.4): twice the elf's height and three times his width. He carries the takings chained to his
// back, and coins on strings that swing as he moves.
import { ENTRANCE } from '../../data/crowd';
import { fighters } from '../../data/fighters';
import type { Vec } from '../pixels';
import { beside, solve, turned, type Body, type Build, type Held, type Limb } from './body';
import { breathe, keyed, paintTrail, stride, strikeFor, strikeNow, through } from './motion';
import { BREATH, FALL, FALLS, KNEEL, PLANTS, ROARS, STANCE, STRIKES, UNDER_THE_ARCH, WALK } from './moves/grusk';
import { ink, type Ink, type Plate } from './plate';
import { clamp, inward, mix, pose, smooth, type Pose } from './pose';
import { strikePose } from './timing';
import type { Look, RigDef } from './types';
import { paintWeapon, tollAxe, type Sheen } from './weapons';

const BUILD: Build = { scale: 2, hips: 15, thigh: 8, shin: 8, torso: 18, neck: 4.6, upper: 9.6, fore: 10, drop: 3, apart: 11 };

const HIDE = ink('#6a7a45', { light: '#8a9c5c', dark: '#475330', rim: '#cfe08e' });
/** His head, a little paler, to stand out from the rest of him. */
const FACE = ink('#83965a', { light: '#a3b574', dark: '#566339', rim: '#dcec9e' });
const HIDE_FAR = ink('#414c2f', { light: '#56633c', dark: '#2c3421', rim: '#7d8d55' });
const BELLY = ink('#8b9660', { light: '#a3ad74', dark: '#6a7a45', rim: '#cfe08e' });
const CREASE = ink('#3c4629');
const IRON = ink('#55505c', { light: '#7b7584', dark: '#332f3a', rim: '#bdb6c6' });
const IRON_FAR = ink('#35313b', { light: '#48434f', dark: '#221f27', rim: '#6d6776' });
const LEATHER = ink('#553a29', { light: '#77543b', dark: '#372418', rim: '#a87a54' });
const WOOD = ink('#6b4429', { light: '#8a5c39', dark: '#452a18', rim: '#c08a56' });
const GRAIN = ink('#523220');
const RAG = ink('#6b2433', { light: '#8a3445', dark: '#451622', rim: '#b8586a' });
const TUSK = ink('#efe5c8', { light: '#fff8e2', dark: '#b3a37c', rim: '#ffffff' });
const COIN = ink('#dba73a', { light: '#ffd976', dark: '#8f6a20', rim: '#fff0b4' });
const COIN_DARK = ink('#8f6a20', { light: '#b98b30', dark: '#5e4412', rim: '#dba73a' });
const EYE = ink('#ff9a3c', { glows: true });
const EYE_HOT = ink('#fff0c0');
const EYE_RED = ink('#ff5a3c');
const MOUTH = ink('#2a0f14');
const HAIR = ink('#1d1820', { light: '#372f3c', dark: '#120f15', rim: '#6d6074' });
const DUST = ink('#5a4c50', { light: '#75656a', dark: '#40363a', rim: '#8f7d80' });
const FLARE = ink('#ffffff');

/** Steps into a roar at which it goes out. */
const roarAt = () => fighters.get('grusk').roar!.at;

function poseOf(look: Look): Pose {
  const { fighter: f, time } = look;
  const stance = pose(STANCE);
  const { action } = f;
  const t = through(f);
  switch (action.kind) {
    case 'attack': {
      const now = strikeNow(f)!;
      const p = strikePose(strikeFor(STRIKES, now.def.id, ['grusk.chop']), now.def, stance, now.at);
      const { from, to } = now.def.spans[0];
      if (now.def.charges && now.at >= from && now.at < to) return { ...stride(p, now.step / 15, 13, 6), lean: p.lean };
      // It shakes in his hands as he holds it back.
      return now.winding && now.at > now.def.windup * 0.6 ? { ...p, arm: p.arm + Math.sin(now.step * 1.7) * 1.4, x: p.x + Math.sin(now.step * 1.7) * 0.25 } : p;
    }
    case 'enter': {
      const { opens, walks, stands } = ENTRANCE;
      if (action.from !== 'gate') return walking(f.action.step, 0.9, 1);
      // Held upright and edge on, to come under the arch with.
      const narrow = pose(stance, UNDER_THE_ARCH);
      if (action.step < opens) return breathe(narrow, time);
      if (action.step < opens + walks) {
        const { nearX, nearY, farX, farY, y, turn, ...rest } = walking(action.step - opens, 0.9, 1);
        return { ...mix(narrow, pose(stance, rest), smooth(clamp((action.step - opens - 16) / 30))), nearX, nearY, farX, farY, y, turn };
      }
      return keyed(PLANTS, stance, (action.step - opens - walks) / stands);
    }
    case 'move': {
      const speed = Math.max(0.6, Math.hypot(f.vx, f.vz * 1.4));
      return walking(action.step, speed, f.vx * f.facing < 0 ? -1 : 1);
    }
    case 'roar': {
      const at = roarAt();
      const p = action.step < at ? keyed(BREATH, stance, action.step / at) : keyed(ROARS, stance, (action.step - at) / (action.length - at));
      const shakes = action.step >= at && action.step < at + 34 ? Math.sin(action.step * 2.4) : 0;
      return { ...p, x: p.x + shakes * 0.4, nod: p.nod + shakes * 3 };
    }
    case 'hurt':
      return keyed(KNEEL, stance, t * 0.07);
    case 'stagger': {
      const p = keyed(KNEEL, stance, t);
      // He pants.
      return { ...p, y: p.y + Math.sin(action.step / 9) * 0.4, bend: p.bend + Math.sin(action.step / 9) * 2 };
    }
    case 'down':
      return pose(stance, KNEEL[3][1]);
    case 'rise':
      return keyed([KNEEL[4], [1, {}]], stance, t);
    case 'dead':
    case 'pile':
      return fallen(action.step);
    default:
      return breathe(stance, time);
  }
}
const walking = (step: number, speed: number, way: 1 | -1): Pose => stride(pose(STANCE, WALK), (way * step * speed) / 52, 9, 4.5);

function fallen(step: number): Pose {
  const t = clamp(step / FALL.steps);
  const next = FALLS.findIndex(([at]) => at > t);
  // The last of it goes faster and faster.
  return keyed(FALLS, pose(STANCE), next === 5 ? FALLS[4][0] + (FALLS[5][0] - FALLS[4][0]) * inward((t - FALLS[4][0]) / (FALLS[5][0] - FALLS[4][0])) : t);
}

// ---- What hangs on him

/** A string of coins, `many` of them, that hangs down and swings by so many degrees. */
function string(plate: Plate, from: Vec, many: number, swing: number, size = 1.15): void {
  let at = from;
  for (let i = 0; i < many; i++) {
    const by = ((-90 + swing * (0.6 + i * 0.16)) * Math.PI) / 180;
    at = [at[0] + Math.cos(by) * size * 1.75, at[1] + Math.sin(by) * size * 1.75];
    plate.disc(at, size, i % 2 ? COIN_DARK : COIN);
  }
}

/** A chain from one place to another, hanging by `sag`. */
function chain(plate: Plate, a: Vec, b: Vec, sag: number): void {
  const links = Math.max(3, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.7));
  for (let i = 0; i <= links; i++) {
    const t = i / links;
    plate.disc([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag], i % 2 ? 0.6 : 1, IRON);
  }
}

/** The toll-chest: iron-bound, and so full that the lid will not shut. `open` is how far it has burst. */
function chest(plate: Plate, b: Body, swing: number, open: number): void {
  const c = (x: number, y: number) => beside(b.neck, b.chestTurn, x - 9.5, y - 4);
  const lid = (x: number, y: number) => beside(c(-7, 4.4), b.chestTurn + 7 + open * 75, x, y);
  plate.polygon([c(-6.4, 3), c(5.8, 3), c(5, 6.4), c(-5.6, 6)], COIN_DARK);
  if (open < 0.6) for (const [x, y] of [[-4.6, 5.6], [-1.6, 6.4], [1.6, 6], [4.4, 6.2]]) plate.disc(c(x, y), 1.4, COIN);
  plate.polygon([lid(0, 0), lid(13.4, 0), lid(12.2, 4), lid(9, 5.6), lid(4, 5.6), lid(1, 4)], WOOD);
  plate.inlay(() => {
    plate.line(lid(0.6, 0.8), lid(13, 0.8), IRON, 0.7);
    for (const x of [3, 10]) plate.line(lid(x, 0), lid(x, 5.4), IRON, 0.8);
  });
  plate.polygon([c(-7, 4), c(6.2, 4), c(5.4, -9), c(-6.4, -9)], WOOD);
  plate.inlay(() => {
    plate.line(c(-6.6, -0.4), c(5.8, -0.4), GRAIN, 0.5);
    plate.line(c(-6.6, -4.6), c(5.6, -4.6), GRAIN, 0.5);
    plate.line(c(-7, 3.4), c(6, 3.4), IRON, 1);
    plate.line(c(-6.4, -8.4), c(5.4, -8.4), IRON, 1);
    plate.line(c(-4, 4), c(-3.6, -9), IRON, 1);
    plate.line(c(3, 4), c(2.8, -9), IRON, 1);
  });
  plate.disc(c(-0.4, 1.6), 1.9, COIN);
  plate.inlay(() => plate.disc(c(-0.4, 1.4), 0.6, GRAIN));
  string(plate, c(-6.6, -6), 5, swing * 1.2);
  string(plate, c(-7, 3), 7, swing);
}

function arm(plate: Plate, { root, joint, end }: Limb, near: boolean): void {
  const [skin, iron] = near ? [HIDE, IRON] : [HIDE_FAR, IRON_FAR];
  plate.limb(root, joint, 4.6, 3.4, skin);
  plate.limb(joint, end, 3.6, 2.8, skin);
  // An iron cuff, with a chain round it that has been broken.
  const on = (t: number): Vec => [joint[0] + (end[0] - joint[0]) * t, joint[1] + (end[1] - joint[1]) * t];
  plate.limb(on(0.4), on(0.82), 3.7, 3.4, iron);
  plate.disc(end, 3, skin);
  if (near) plate.inlay(() => plate.line(beside(end, 0, -1, -0.6), beside(end, 0, 1.8, -0.6), CREASE, 0.5));
}

function leg(plate: Plate, { root, joint, end }: Limb, near: boolean, lying: boolean): void {
  const [skin, iron] = near ? [HIDE, IRON] : [HIDE_FAR, IRON_FAR];
  plate.limb(root, joint, 5, 3.8, near ? LEATHER : HIDE_FAR);
  plate.limb(joint, end, 3.8, 3, skin);
  const turn = lying ? (Math.atan2(end[1] - joint[1], end[0] - joint[0]) * 180) / Math.PI + 90 : -Math.min(40, Math.max(0, end[1] - 3) * 4);
  const s = (x: number, y: number) => beside(end, turn, x, y);
  plate.polygon([s(-3.2, 3.4), s(2.8, 3.4), s(4, 1.2), s(7.4, -0.4), s(7.4, -2), s(-3.6, -2)], iron);
  // Studs, and a plate on the knee.
  plate.disc(joint, 2.8, iron);
  if (near) plate.polygon([beside(joint, 0, 1.6, 1.6), beside(joint, 0, 5, 0.4), beside(joint, 0, 1.6, -1.2)], iron);
}

function trunk(plate: Plate, b: Body, swing: number): void {
  const s = (x: number, y: number) => beside(b.neck, b.chestTurn, x, y);
  const w = (x: number, y: number) => beside(b.waist, b.hipTurn, x, y);
  const h = (x: number, y: number) => beside(b.hips, b.hipTurn * 0.5, x, y);
  plate.together(() => {
    plate.polygon([s(-9, 0.6), s(-3, 3), s(4, 2.4), s(9.4, -2.4), s(10, -7), w(10.4, 2), h(9, 1), h(-7, 0), w(-9, 0), s(-10.4, -6)], HIDE);
    plate.disc(w(2.6, -0.6), 9, HIDE);
  });
  plate.inlay(() => {
    plate.disc(w(5.4, -1.4), 6.2, BELLY);
    // The chest, and folds under it.
    plate.line(s(1.4, -7.4), s(9.6, -7.8), CREASE, 0.5);
    plate.line(s(5.6, -2.4), s(5.4, -7.4), CREASE, 0.5);
    plate.line(w(1.2, -4), w(9, -4.4), CREASE, 0.5);
  });
  // The Crown's cloth, under a belt as broad as the elf's chest.
  const f = (x: number, down: number): Vec => {
    const [x0, y0] = h(x, 0);
    return [x0 + (swing * down) / 90, y0 - down];
  };
  plate.polygon([f(-6.4, 0), f(8.6, 0), f(8.8, 7), f(6.6, 11), f(5, 8), f(2.6, 12.4), f(0.4, 8.4), f(-2.4, 11), f(-4, 7.4), f(-7, 9)], RAG);
  string(plate, f(6.6, 0.6), 5, swing * 1.1, 1.05);
  string(plate, f(-3.6, 0.6), 6, swing * 0.9, 1.05);
  plate.polygon([h(-8, 3), h(9.6, 3.6), h(9.4, -1.2), h(-7.6, -1.6)], LEATHER);
  plate.disc(h(5.6, 1), 3.1, COIN);
  plate.inlay(() => {
    // The crown on the great coin.
    plate.polygon([h(3.8, -0.4), h(3.8, 2.2), h(4.8, 1), h(5.6, 2.8), h(6.4, 1), h(7.4, 2.2), h(7.4, -0.4)], GRAIN);
  });
}

function head(plate: Plate, b: Body, look: { eye: Ink; jaw: number; hair: number }): void {
  const h = (x: number, y: number) => beside(b.head, b.headTurn, x * 1.12, y * 1.12);
  const j = (x: number, y: number) => beside(h(-0.6, -1.6), b.headTurn - look.jaw, x * 1.12, y * 1.12);
  // A topknot, tied with a coin.
  const knot = h(-1.6, 5.2);
  const k = (x: number, y: number) => beside(knot, b.headTurn + 28 + look.hair, x, y);
  plate.polygon([k(-1.4, 0), k(-2.4, 5), k(-6, 9.6), k(-1, 8.4), k(1.6, 4.4), k(1.6, 0)], HAIR);
  plate.limb(b.neck, h(-1.6, -1.4), 4.6, 4, HIDE);
  if (look.jaw > 4) plate.polygon([h(-0.4, -0.6), h(6.4, -0.6), j(7, -0.4), j(5, -2), j(0, -2)], MOUTH);
  // The jaw is the largest thing on his face.
  plate.polygon([j(-3, 0.6), j(5.6, 0.4), j(7.4, -0.8), j(6.8, -3.8), j(4, -5), j(-1, -3.8)], FACE);
  plate.together(() => {
    plate.disc(h(-0.6, 1.4), 4.5, FACE);
    plate.polygon([h(-3, 0), h(-1, 5.2), h(3.4, 4.6), h(6, 2.8), h(5.4, 1.2), h(7, -0.6), h(6.2, -1.8), h(0, -2.2)], FACE);
  });
  plate.inlay(() => {
    plate.polygon([h(0.4, 2), h(5, 1.8), h(4.4, -0.2), h(1.2, -0.2)], CREASE);
    plate.polygon([h(1.6, 1.6), h(4, 1.5), h(3.6, 0.2), h(2, 0.2)], look.eye);
    plate.line(h(5.6, -0.8), h(6.6, -0.8), CREASE, 0.5);
    // An old cut across the cheek.
    plate.line(h(0.2, 0.4), h(2.4, -1.8), BELLY, 0.5);
  });
  // A brow like a shelf.
  plate.polygon([h(-0.4, 3.4), h(3.6, 4), h(6.6, 2.6), h(6.4, 1.5), h(0.4, 2)], FACE);
  // Tusks up past his nose, the near one ringed.
  plate.polygon([j(6, -1), j(7.4, -1.2), j(9.2, 1.6), j(9.4, 4), j(7.6, 2)], TUSK);
  plate.polygon([j(3.4, -1), j(5.6, -1.2), j(7.2, 1.8), j(7.2, 5.4), j(5, 2.4)], TUSK);
  plate.inlay(() => plate.line(j(4, 0.8), j(6.6, 0.4), COIN, 0.8));
  // The ear, torn, with a coin in it.
  plate.polygon([h(-1.4, 2.4), h(-0.8, -0.4), h(-3.4, -0.2), h(-9, 3.4), h(-5.4, 3), h(-5.8, 4.4)], FACE);
  plate.disc(h(-4, -1.2), 1.2, COIN);
}

function shoulder(plate: Plate, { root, joint }: Limb): void {
  const turn = (Math.atan2(joint[1] - root[1], joint[0] - root[0]) * 180) / Math.PI + 90;
  const s = (x: number, y: number) => beside(root, turn * 0.4, x, y);
  // Cut from a portcullis.
  for (const [x, y, tx, ty] of [[-4.4, 2, -8.6, 7.4], [-1, 4, -2.4, 11], [2.8, 3.4, 4.4, 9.4]]) plate.polygon([s(x - 1.5, y - 1), s(tx, ty), s(x + 1.7, y)], IRON);
  plate.polygon([s(-6.6, -3.4), s(-6.6, 1), s(-4, 4), s(0, 5.2), s(4, 4), s(6, 0.6), s(6, -3.4), s(3, -2), s(0, -3.6), s(-3, -2)], IRON);
  plate.inlay(() => {
    plate.line(s(-6, 0), s(5.6, 0), IRON_FAR, 0.6);
    for (const x of [-4, 0, 4]) plate.disc(s(x, -1.4), 0.7, COIN);
  });
}

/** The axe when he has let go of it: up out of his hand, over once, and into the road beside him. */
function dropped(step: number, hand: Vec): Held {
  const t = clamp(step / 40);
  const [x, y] = [20, 23];
  return { at: [hand[0] + (x - hand[0]) * t, hand[1] + (y - hand[1]) * t + Math.sin(t * Math.PI) * 12], turn: 66 - 330 * smooth(t) + (step > 40 && step < 52 ? Math.sin(step * 1.6) * (52 - step) * 0.35 : 0), long: 1, wide: 1 };
}

/** The takings, all over the road. Each coin goes up out of the chest, comes down, hops, and lies there. */
function scatter(plate: Plate, from: Vec, step: number): void {
  if (step < 0) return;
  for (let i = 0; i < 46; i++) {
    const late = i % 7;
    const t = step - late * 2;
    if (t < 0) continue;
    const [vx, vy] = [(((i * 37) % 46) - 21) * 0.045 + 0.1, 0.85 + ((i * 23) % 17) * 0.05];
    const air = (vy + Math.sqrt(vy * vy + 0.2 * from[1])) / 0.1;
    const second = 0.45 * air;
    const ground = (((i * 11) % 9) - 5) * 0.75;
    const x = from[0] + vx * Math.min(t, air) + vx * 0.5 * clamp(t - air, 0, second);
    const y = t < air ? from[1] + vy * t - 0.05 * t * t : t < air + second ? 0.05 * (t - air) * (air + second - t) + ground : ground;
    const flat = t >= air + second;
    if (flat) plate.polygon([[x - 1.3, y], [x + 1.3, y], [x + 1.3, y + 1], [x - 1.3, y + 1]], i % 3 ? COIN : COIN_DARK);
    else plate.polygon([[x - (Math.floor(t / 3 + i) % 2 ? 1.2 : 0.4), y], [x + (Math.floor(t / 3 + i) % 2 ? 1.2 : 0.4), y], [x + (Math.floor(t / 3 + i) % 2 ? 1.2 : 0.4), y + 2.2], [x - (Math.floor(t / 3 + i) % 2 ? 1.2 : 0.4), y + 2.2]], i % 3 ? COIN : COIN_DARK);
  }
}

/** Dirt thrown up at a place, for so many steps. */
function dirt(plate: Plate, x: number, step: number, size: number): void {
  if (step < 0 || step > 22) return;
  for (let i = 0; i < 9; i++) {
    const out = (i - 4) / 4;
    const t = step / 22;
    plate.disc([x + out * size * (0.5 + t), Math.sin(clamp(t * 1.2) * Math.PI) * size * (0.7 - Math.abs(out) * 0.4) * (0.6 + ((i * 5) % 4) / 5)], 1.9 * (1 - t), DUST);
  }
}

function paint(plate: Plate, p: Pose, look: Look): void {
  const { fighter: f, time, lessFlashing } = look;
  const { action } = f;
  const b = solve(BUILD, p);
  const now = strikeNow(f);
  const dead = action.kind === 'dead' || action.kind === 'pile';
  const lying = Math.abs(p.spin) > 25;
  // The blade goes into the road, and a foot goes no further.
  plate.floor(0);
  if (now && now.def.id !== 'grusk.stamp' && now.def.id !== 'grusk.charge') paintTrail(plate, BUILD, f, strikeFor(STRIKES, now.def.id, ['grusk.chop']), pose(STANCE), tollAxe);
  if (p.yaw) plate.bend((v) => turned(v, b.hips[0], p.yaw));

  // Everything loose goes the other way from him, and back.
  const going = f.vx * f.facing;
  const swing = clamp(Math.sin(time / 15) * 7 - going * 14 + (action.kind === 'move' || action.kind === 'enter' ? Math.sin(action.step / 7) * 12 : 0) - p.trail + (lying ? 0 : p.lean * -0.1) + (action.kind === 'roar' ? Math.sin(action.step * 0.9) * 14 : 0), -65, 65);
  const flash = !!now?.winding && now.step < 12 && (lessFlashing || now.step % 4 < 3);
  const sheen: Sheen = flash ? 'flash' : 'bright';
  const axe = dead ? dropped(action.step, [12, 30]) : b.weapon;
  const roars = (action.kind === 'roar' && action.step >= roarAt() && action.step < roarAt() + 38) || (action.kind === 'enter' && action.from === 'gate' && action.step >= ENTRANCE.opens + ENTRANCE.walks + ENTRANCE.shouts - 2 && action.step < ENTRANCE.opens + ENTRANCE.walks + ENTRANCE.shouts + 20);
  const jaw = roars ? 36 : now && !now.winding ? 14 : dead || action.kind === 'stagger' ? 12 : now?.winding ? 6 : 0;
  const eye = dead && action.step > FALL.knees ? CREASE : now?.winding ? EYE_HOT : f.phase > 1 ? EYE_RED : EYE;
  const burst = dead ? clamp((action.step - FALL.lands) / 6) : 0;

  if (dead && action.step >= 38) paintAxe(plate, axe, sheen, [axe.at[0], 0]);
  arm(plate, b.farArm, false);
  leg(plate, b.farLeg, false, lying);
  if (p.under > 0.5) paintAxe(plate, axe, sheen, null);
  chest(plate, b, swing, burst);
  leg(plate, b.nearLeg, true, lying);
  trunk(plate, b, swing);
  const s = (x: number, y: number) => beside(b.neck, b.chestTurn, x, y);
  chain(plate, s(-6, 1.6), s(9.6, -9), 1.6);
  chain(plate, s(3.6, 2), s(-7, -13), 1.4);
  head(plate, b, { eye, jaw, hair: clamp(-going * 10 + Math.sin(time / 13) * 3, -30, 30) });
  if (p.under <= 0.5 && !(dead && action.step >= 38)) paintAxe(plate, axe, sheen, null);
  arm(plate, b.nearArm, true);
  shoulder(plate, b.nearArm);
  if (flash) glint(plate, onAxe(axe), now!.step);
  if (now?.def.id === 'grusk.stamp') dirt(plate, 9, now.at - now.def.windup, 24);
  if (now?.def.id === 'grusk.chop') dirt(plate, 46, now.at - now.def.windup, 13);
  if (now?.def.charges && !lying) dirt(plate, -12, now.winding ? ((now.at / now.def.windup) * 58 - 20) % 13 : (now.step * 1.5) % 22, now.winding ? 6 : 9);
  if (dead) {
    dirt(plate, 0, action.step - FALL.knees, 16);
    dirt(plate, 16, action.step - FALL.lands, 30);
    plate.floor(-5);
    scatter(plate, [6, 12], action.step - FALL.lands);
  }
  plate.bend(null);
}

const onAxe = ({ at, turn }: Held): Vec => beside(at, turn, 20, 8);

/** The axe, and the coins on its butt. `stuck` is where it goes into the road, if it does. */
function paintAxe(plate: Plate, held: Held, sheen: Sheen, stuck: Vec | null): void {
  paintWeapon(plate, tollAxe, held, sheen);
  if (stuck) dirt(plate, stuck[0], 9, 3);
}

/** A four-pointed star on the blade: the warning. */
function glint(plate: Plate, [x, y]: Vec, step: number): void {
  const r = 2.5 + 5 * Math.sin((Math.min(step + 1, 12) / 12) * Math.PI);
  plate.together(() => {
    plate.polygon([[x - r, y], [x, y + 0.9], [x + r, y], [x, y - 0.9]], FLARE);
    plate.polygon([[x, y - r], [x + 0.9, y], [x, y + r], [x - 0.9, y]], FLARE);
  });
}

const eyes = (p: Pose): Vec => {
  const b = solve(BUILD, p);
  const [x, y] = beside(b.head, b.headTurn, 3, 1);
  return [x * BUILD.scale, y * BUILD.scale];
};

export const grusk: RigDef = { id: 'grusk', build: BUILD, pose: poseOf, eyes, paint };
