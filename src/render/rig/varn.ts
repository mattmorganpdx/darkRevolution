// Varn the Barrow Rider (GDD §7.3): a knight dug out of his own barrow, in mail gone green. On foot and in the saddle he is
// the same figure; the horse is another (`horse.ts`), and he is drawn over it.
import { fighters } from '../../data/fighters';
import type { Vec } from '../pixels';
import { beside, solve, turned, type Body, type Build, type Held, type Limb } from './body';
import { breathe, keyed, paintTrail, stride, strikeFor, strikeNow, through } from './motion';
import { BREATH, COUCHED, FALL, FALLS, FLIES, KNEEL, LIES, RIDES, SHOUTS, STANCE, STRIKES, TURNS_BACK, WALK, WHISTLES } from './moves/varn';
import { ink, type Ink, type Plate } from './plate';
import { clamp, pose, type Pose } from './pose';
import { strikePose } from './timing';
import type { Look, RigDef } from './types';
import { lance, paintWeapon, type Sheen } from './weapons';

const BUILD: Build = { scale: 1.3, hips: 20, thigh: 10.4, shin: 10, torso: 15, neck: 5.4, upper: 8.2, fore: 8, drop: 1.8, apart: 7 };

const MAIL = ink('#3d5660', { light: '#5f8088', dark: '#24363f', rim: '#a4d0cc' });
const MAIL_FAR = ink('#24343d', { light: '#334a54', dark: '#17222a', rim: '#5a7c82' });
const RING = ink('#2a3f49');
const PLATE = ink('#7a8a92', { light: '#a4b4b8', dark: '#4c5a64', rim: '#dcecea' });
const PLATE_FAR = ink('#48545e', { light: '#5e6c74', dark: '#303a44', rim: '#84969c' });
const BRONZE = ink('#a8844a', { light: '#d0ac68', dark: '#6c5228', rim: '#f0d8a0' });
const CLOAK = ink('#4a2f56', { light: '#684676', dark: '#30203a', rim: '#9a74a8' });
const BONE = ink('#17141c', { light: '#3a4350', dark: '#0d0b11', rim: '#8ea8b8' });
const DARK = ink('#0a090d');
const EYE = ink('#b9f2cf', { glows: true });
const EYE_HOT = ink('#ffffff', { glows: true });
const EYE_ANGRY = ink('#ffb060', { glows: true });
const STAR = ink('#ffe89a', { glows: true });

const riding = (look: Look) => look.fighter.rides !== null;

function poseOf(look: Look): Pose {
  const { fighter: f, time } = look;
  const { action, memory } = f;
  const stance = pose(STANCE);
  const t = through(f);
  if (riding(look) && action.kind !== 'attack') {
    // As far up as he has got: his legs come under him as he sits.
    const p = pose(stance, memory.couched ? COUCHED : RIDES);
    const bounce = Math.sin((memory.gait ?? 0) * Math.PI * 2 + 0.8);
    const { rears = 0 } = memory;
    return { ...p, y: p.y + bounce * 1.4, bend: p.bend + bounce * 3 - rears * 6, lean: p.lean - rears * 4, arm: p.arm + rears * 96, reach: p.reach + rears * 0.26, aim: p.aim + bounce * 1.6 + rears * 14, trail: p.trail + (memory.couched ? bounce * 8 : 0) };
  }
  switch (action.kind) {
    case 'attack': {
      const now = strikeNow(f)!;
      const [leap, next] = [now.def.moves[0], now.def.spans[1]];
      const turns = now.def.id === 'varn.hops' && now.at >= leap.to && now.at < next.from;
      const p = turns ? keyed(TURNS_BACK, stance, (now.at - leap.to) / (next.from - leap.to)) : strikePose(strikeFor(STRIKES, now.def.id, ['varn.thrust']), now.def, stance, now.at);
      return now.winding && now.at > now.def.windup * 0.55 ? { ...p, arm: p.arm + Math.sin(now.step * 1.8) * 1.6 } : p;
    }
    case 'enter':
    case 'move':
      return stride(pose(STANCE, WALK), ((f.vx * f.facing < 0 ? -1 : 1) * action.step * Math.max(0.6, Math.hypot(f.vx, f.vz * 1.4))) / 40, 9, 5);
    case 'thrown': {
      const air = clamp(action.step / 34);
      // Over the horse's head and down on his back; or only off it, on his feet.
      if (!action.stunned) return pose(stance, { ...FLIES, lean: 14, arm: 30, aim: 70, off: 20 });
      return pose(stance, FLIES, { spin: f.vx * f.facing >= 0 ? -274 * air : 86 * air, y: -14 * air });
    }
    case 'calls':
      return { ...keyed(WHISTLES, stance, clamp(action.step / 14)), y: Math.sin(time / 18) * 0.4 };
    case 'roar': {
      const { at } = fighters.get('varn').roar!;
      return action.step < at ? keyed(BREATH, stance, action.step / at) : keyed(SHOUTS, stance, (action.step - at) / (action.length - at));
    }
    case 'hurt':
      return keyed(KNEEL, stance, t * 0.08);
    case 'stagger': {
      const lies = action.length !== look.def.staggers;
      const p = keyed(lies ? LIES : KNEEL, stance, t);
      return { ...p, nod: p.nod + Math.sin(action.step / 8) * (lies ? 5 : 3) };
    }
    case 'down':
      return keyed(LIES, stance, 0.3);
    case 'rise':
      return keyed(LIES, stance, 0.75 + t * 0.25);
    case 'dead':
    case 'pile':
      return keyed(FALLS, stance, clamp(action.step / FALL.steps));
    default:
      return breathe(stance, time);
  }
}

function arm(plate: Plate, { root, joint, end }: Limb, near: boolean): void {
  const [mail, metal] = near ? [MAIL, PLATE] : [MAIL_FAR, PLATE_FAR];
  plate.limb(root, joint, 3, 2.4, mail);
  plate.limb(joint, end, 2.4, 1.8, metal);
  plate.disc(joint, 2.4, metal);
  plate.disc(end, 2.1, near ? BONE : MAIL_FAR);
}

function leg(plate: Plate, { root, joint, end }: Limb, near: boolean, loose: boolean): void {
  const [mail, metal] = near ? [MAIL, PLATE] : [MAIL_FAR, PLATE_FAR];
  plate.limb(root, joint, 3.6, 2.7, mail);
  plate.limb(joint, end, 2.6, 1.9, metal);
  plate.disc(joint, 2.7, metal);
  const turn = loose ? (Math.atan2(end[1] - joint[1], end[0] - joint[0]) * 180) / Math.PI + 78 : -Math.min(45, Math.max(0, end[1] - 3) * 7);
  const s = (x: number, y: number) => beside(end, turn, x, y);
  plate.polygon([s(-2, 1.6), s(1.6, 1.8), s(7, -0.6), s(7, -2), s(-2.4, -2)], metal);
}

function cloak(plate: Plate, b: Body, blow: number, lying: boolean, sits: boolean): void {
  const s = (x: number, y: number) => beside(b.neck, b.chestTurn, x, y);
  const from = s(-4.6, 0);
  const long = sits ? 0.86 : 1;
  // It swings out behind him about his shoulders.
  const d = (x: number, down: number): Vec => {
    if (lying) return s(x - 4, -down * 0.9);
    const [ax, ay] = beside(from, -blow * 2.1, x, -down * long);
    return [ax, Math.max(sits ? -99 : 1, ay)];
  };
  plate.polygon([s(4, 1), s(-5, 1.6), d(-4.6, 9), d(-6.6, 22), d(-4.4, 19), d(-3, 26), d(-0.6, 20), d(1.4, 25), d(3, 17), d(3.4, 9), s(2, -4)], CLOAK);
}

function trunk(plate: Plate, b: Body, sits: boolean): void {
  const s = (x: number, y: number) => beside(b.neck, b.chestTurn, x, y);
  const h = (x: number, y: number) => beside(b.hips, b.hipTurn * (sits ? 0.4 : 0.6), x, y);
  const w = (x: number, y: number) => beside(b.waist, b.hipTurn, x, y);
  // A coat of mail to the knee, split for the saddle.
  plate.polygon([s(-5, 0.6), s(3.6, 1), s(6.6, -3), w(5.6, 0), h(6, 0), h(8, sits ? -5 : -8), h(4.4, -6.6), h(2, sits ? -5 : -8.6), h(-2, -6.4), h(-6.4, sits ? -5 : -8.4), h(-5.6, 0), w(-5, 0), s(-6, -4)], MAIL);
  plate.inlay(() => {
    for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) {
      const at = i < 4 ? s(-3.6 + k * 2.8 + (i % 2), -2 - i * 2.4) : h(-4.4 + k * 3 + (i % 2), 1 - (i - 4) * 2.4);
      plate.line(at, [at[0] + 0.7, at[1]], RING, 0.6);
    }
  });
  // A breastplate, with a barrow and the moon over it.
  plate.polygon([s(-1, -0.6), s(4, 0), s(7, -3.4), s(6.4, -8), s(1.4, -9), s(-2, -6)], PLATE);
  plate.inlay(() => {
    plate.disc(s(3.2, -3), 1.1, BRONZE);
    plate.line(s(0, -7), s(2.8, -5.2), BRONZE, 0.6);
    plate.line(s(2.8, -5.2), s(5.8, -6.8), BRONZE, 0.6);
  });
  plate.polygon([h(-5.8, 2.6), h(5.8, 3), h(5.8, 0.8), h(-5.8, 0.4)], BRONZE);
}

/** A round helm with a bronze brow, a bar down the nose, and a ragged crest of horsehair. */
function head(plate: Plate, b: Body, eye: Ink | null, trail: number): void {
  const h = (x: number, y: number) => beside(b.head, b.headTurn, x, y);
  plate.limb(b.neck, h(-0.6, -2), 2.4, 2.4, MAIL);
  const k = (x: number, y: number) => beside(h(-1, 6.4), b.headTurn + clamp(trail, -30, 50), x, y);
  plate.polygon([k(2.4, -0.6), k(3, 3), k(0.4, 5), k(-3.4, 5.4), k(-9, 2.6), k(-13, -3), k(-9, -1.4), k(-10, -6), k(-6, -2.6), k(-3, -1.4)], CLOAK);
  // The skull, in the dark under it.
  plate.polygon([h(-1, 2), h(5.4, 2), h(5.6, -1.4), h(4.4, -5), h(0.4, -5.4)], BONE);
  plate.together(() => {
    plate.disc(h(-0.4, 2), 5.6, PLATE);
    plate.polygon([h(-6, 2), h(-5.6, -4.6), h(-1.6, -5.4), h(0.8, 0), h(5.4, 1), h(5, 4)], PLATE);
  });
  plate.inlay(() => {
    plate.line(h(-3, 6.4), h(2.4, 6.8), PLATE_FAR, 0.6);
    plate.polygon([h(0.8, 1), h(5.4, 1.4), h(5.4, -0.8), h(1, -1)], DARK);
  });
  if (eye) plate.inlay(() => plate.polygon([h(2.4, 0.9), h(4.4, 1), h(4.4, -0.5), h(2.4, -0.6)], eye));
  plate.polygon([h(-5.8, 2.4), h(5.8, 3.2), h(5.8, 1.4), h(-5.8, 0.8)], BRONZE);
  plate.polygon([h(4.8, 2.4), h(6.4, 2.2), h(6.6, -3), h(5.2, -2.6)], BRONZE);
}

/** The lance when he has lost it: out of his hand, over, and flat on the road. */
function dropped(step: number, from: Vec): Held {
  const t = clamp(step / 34);
  return { at: [from[0] + (4 - from[0]) * t, from[1] + (1.4 - from[1]) * t + Math.sin(t * Math.PI) * 10], turn: 70 - 250 * t, long: 1, wide: 1 };
}

function paint(plate: Plate, p: Pose, look: Look): void {
  const { fighter: f, time, lessFlashing } = look;
  const { action } = f;
  const b = solve(BUILD, p);
  const now = strikeNow(f);
  const sits = riding(look);
  const dead = action.kind === 'dead' || action.kind === 'pile';
  const lying = Math.abs(p.spin) > 25;
  if (!sits) plate.floor(action.kind === 'thrown' ? null : 0);
  if (now && now.def.spans.length) paintTrail(plate, BUILD, f, strikeFor(STRIKES, now.def.id, ['varn.thrust']), pose(STANCE), lance);
  if (p.yaw) plate.bend((v) => turned(v, b.hips[0], p.yaw));

  const going = sits ? (f.memory.couched ? 3 : 1) : f.vx * f.facing;
  const flash = !!now?.winding && now.step < 12 && (lessFlashing || now.step % 4 < 3);
  const sheen: Sheen = flash ? 'flash' : 'bright';
  const thrownAway = now?.def.id === 'varn.lance' && now.at >= now.def.windup;
  const holds = !thrownAway && action.kind !== 'thrown';
  const stunned = action.kind === 'stagger' && action.length !== look.def.staggers;
  // While he lies there it lies beside him, and he has it again once he sits up.
  const held = dead ? dropped(action.step, [10, 26]) : stunned && through(f) < 0.76 ? { at: [4, 1.6] as Vec, turn: 180, long: 1, wide: 1 } : b.weapon;
  const eye = dead && action.step > FALL.knees ? null : now?.winding || (sits && f.memory.couched) ? EYE_HOT : f.phase > 1 ? EYE_ANGRY : EYE;
  const under = held !== b.weapon;

  if (under) paintWeapon(plate, lance, held, 'bright');
  arm(plate, b.farArm, false);
  if (!sits) leg(plate, b.farLeg, false, lying || p.loose > 0.5);
  cloak(plate, b, clamp(going * 7 + Math.sin(time / 12) * 2 + p.trail * 0.5 + 2, -14, 34), lying, sits);
  leg(plate, b.nearLeg, true, lying || p.loose > 0.5);
  trunk(plate, b, sits);
  head(plate, b, eye, clamp(going * 6 + p.trail * 0.4 + Math.sin(time / 9) * 3, -30, 40));
  if (holds && !under) paintWeapon(plate, lance, held, sheen);
  arm(plate, b.nearArm, true);
  const s = beside(b.nearArm.root, b.chestTurn, 0, 0.4);
  plate.disc(s, 3.6, PLATE);
  plate.inlay(() => plate.disc(s, 1.2, BRONZE));
  // Seeing stars.
  if (stunned && through(f) < 0.8 && !lying === false) {
    const [x, y] = [b.head[0], b.head[1] + 11];
    for (let i = 0; i < 4; i++) {
      const a = action.step / 11 + (i * Math.PI) / 2;
      const at: Vec = [x + Math.cos(a) * 8, y + Math.sin(a) * 2.4];
      plate.together(() => {
        plate.polygon([[at[0] - 2.2, at[1]], [at[0], at[1] + 0.8], [at[0] + 2.2, at[1]], [at[0], at[1] - 0.8]], STAR);
        plate.polygon([[at[0], at[1] - 2.2], [at[0] + 0.8, at[1]], [at[0], at[1] + 2.2], [at[0] - 0.8, at[1]]], STAR);
      });
    }
  }
  plate.bend(null);
}

export const varn: RigDef = { id: 'varn', build: BUILD, glint: 48, pose: poseOf, paint };
