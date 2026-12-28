// The elf: long ears, pale hair, a green half-cloak with its hood down, tarnished silver.
import { fighters } from '../../data/fighters';
import { gifts } from '../../data/gifts';
import { FIRST_HANDS, weapons } from '../../data/weapons';
import type { Vec } from '../pixels';
import { beside, onWeapon, solve, towards, turned, type Body, type Build, type Held } from './body';
import { breathe, keyed, paintTrail, stride, strikeFor, strikeNow, through } from './motion';
import { AIMS, CAST, DOWN, DRAWS, DRINK, FALLEN, HURT, RISE, ROLL, STAGGER, STANCES, STRIKES, WALKS } from './moves/elf';
import { ink, shade, type Ink, type Plate } from './plate';
import { clamp, pose, type Pose } from './pose';
import { strikePose, type Strike } from './timing';
import type { Look, RigDef } from './types';
import { paintWeapon, weaponArt, type WeaponArt } from './weapons';

const BUILD: Build = { scale: 1, hips: 19.5, thigh: 10, shin: 9.5, torso: 13, neck: 5.6, upper: 7.5, fore: 7.5, drop: 2, apart: 5 };

interface Cloth {
  cloak: Ink;
  lining: Ink;
  tunic: Ink;
}
const cloth = (cloak: string, tunic: string): Cloth => ({
  cloak: ink(cloak, { light: shade(cloak, 1.3), dark: shade(cloak, 0.66), rim: shade(cloak, 1.75) }),
  lining: ink(shade(cloak, 0.55), { dark: shade(cloak, 0.42), rim: shade(cloak, 1.1) }),
  tunic: ink(tunic, { light: shade(tunic, 1.25), dark: shade(tunic, 0.7), rim: shade(tunic, 1.7) }),
});
/** By `PlayerSlot.colour`. */
const CLOTHS = [cloth('#3f7d4e', '#2f5c3f'), cloth('#a8452f', '#7c3226')];

const SKIN = ink('#e2b48c', { light: '#f2cda6', dark: '#b27f5d', rim: '#ffe3bf' });
const SKIN_FAR = ink('#a87a5c', { dark: '#855c46', rim: '#d0a07a' });
const HAIR = ink('#dcb345', { light: '#f0d070', dark: '#94702a', rim: '#ffeaa0' });
const SILVER = ink('#8e9a9c', { light: '#bcc7c6', dark: '#5f6a6e', rim: '#e6efea' });
const SILVER_FAR = ink('#5a6468', { dark: '#434b50', rim: '#9aa6a6' });
const HOSE = ink('#3a3440', { light: '#4d4654', dark: '#28232d', rim: '#75697a' });
const HOSE_FAR = ink('#28232d', { rim: '#51485a' });
const BOOT = ink('#5c4030', { light: '#7a5842', dark: '#3f2b21', rim: '#a07858' });
const BOOT_FAR = ink('#3f2b21', { rim: '#6e5140' });
const LEATHER = ink('#5c4030', { light: '#7a5842', dark: '#3f2b21', rim: '#8d6a50' });
const EYE = ink('#173b36');
const WHITE = ink('#fdf6ea');
const FIRE = ink('#4fa0ff', { light: '#6fb8ff', dark: '#2f6ad8', rim: '#a8d8ff', lined: false, glows: true });
const FIRE_HEART = ink('#e4f6ff', { lined: false, glows: true });
const GEM = ink('#7df0b0');
const GOLD = ink('#f0c860', { light: '#ffe9a8', dark: '#b88a30', rim: '#fff4cc' });
const GLASS = ink('#58c8c0', { light: '#a8f0e4', dark: '#2f8a8c', rim: '#e0fff8' });

const stanceOf = (weapon: string | null): Pose => pose(STANCES[weapon ?? 'sword'] ?? STANCES.sword);

const strikeOf = (attack: string): Strike => strikeFor(STRIKES, attack, []);

function poseOf(look: Look): Pose {
  const { fighter: f, time, memory } = look;
  const { action } = f;
  const weapon = f.weapon ?? 'sword';
  const stance = stanceOf(f.weapon);
  const t = through(f);
  switch (action.kind) {
    case 'attack': {
      const now = strikeNow(f)!;
      return strikePose(strikeOf(now.def.id), now.def, stance, now.at);
    }
    case 'move':
    case 'enter': {
      const base = drawing(pose(STANCES[weapon], WALKS[weapon]), weapon, memory?.drawn ?? null);
      const speed = Math.max(1, Math.hypot(f.vx, f.vz * 1.4) || fighters.get(f.def).speed.along);
      return stride(base, (action.step * speed) / 44, 10.5, 6);
    }
    case 'aim': {
      const p = keyed(AIMS[weapon] ?? AIMS.sword, stance, clamp(action.step / drawsOf(weapon)));
      const speed = Math.hypot(f.vx, f.vz * 1.4);
      if (speed > 0.05) return { ...stride(p, (action.step * speed) / 30, 5, 3), y: p.y, turn: p.turn };
      // Drawn all the way back, it strains to go.
      return action.step > drawsOf(weapon) ? { ...p, x: p.x + Math.sin(time / 2.2) * 0.45 } : p;
    }
    case 'roll': {
      const p = keyed(ROLL, stance, t);
      // Backwards if that is the way he goes.
      return action.dirX === -f.facing ? { ...p, spin: -p.spin } : p;
    }
    case 'hurt':
      return keyed(HURT, stance, t);
    case 'stagger':
      return keyed(STAGGER, stance, t);
    case 'down':
      return keyed(DOWN, stance, t);
    case 'rise':
      return keyed(RISE, stance, t);
    case 'dead':
    case 'pile':
      return keyed(FALLEN, stance, t);
    case 'drink':
      return keyed(DRINK, stance, t);
    case 'cast':
      return keyed(CAST, stance, t);
    default:
      return breathe(drawing(stance, weapon, memory?.drawn ?? null), time);
  }
}

/** Steps it takes to bring out another weapon. */
export const DRAW_STEPS = 14;
function drawing(base: Pose, weapon: string, drawn: number | null): Pose {
  if (drawn === null || drawn >= DRAW_STEPS || !DRAWS[weapon]) return base;
  const { nearX, nearY, farX, farY, lean, y } = base;
  return { ...keyed(DRAWS[weapon], base, drawn / DRAW_STEPS), nearX, nearY, farX, farY, lean, y };
}

const drawsOf = (weapon: string): number => weapons.get(weapon).hit.draws;

/** Where the other weapon hangs: a sword at the hip, anything long across the back. */
function stowed(id: string, b: Body): Held {
  if (id === 'sword') return { at: beside(b.hips, b.hipTurn, 6, 3), turn: b.hipTurn + 214, long: 0.72, wide: 0.8 };
  if (id === 'twinhead') return { at: beside(b.neck, b.chestTurn, 6, -20), turn: b.chestTurn + 152, long: 0.68, wide: 0.62 };
  return { at: beside(b.neck, b.chestTurn, -6, -9), turn: b.chestTurn + 87, long: 0.65, wide: 0.75 };
}

function paint(plate: Plate, p: Pose, look: Look): void {
  const { fighter: f, time, colour } = look;
  const b = solve(BUILD, p);
  const c = CLOTHS[colour ?? 0] ?? CLOTHS[0];
  const now = strikeNow(f);
  const weapon = f.weapon ?? 'sword';
  const art = weaponArt[weapon] ?? weaponArt.sword;
  if (now) paintTrail(plate, BUILD, f, strikeOf(now.def.id), stanceOf(f.weapon), art);

  if (p.yaw) plate.bend((v) => turned(v, b.hips[0], p.yaw));
  const lying = Math.abs(p.spin % 360) > 25;

  // Drawn in close for a roll.
  const tucked = (h: Held): Held => (f.action.kind === 'roll' && lying ? { ...h, long: h.long * 0.6 } : h);
  if (lying && f.action.kind !== 'roll') plate.floor(-3);
  const { hit, big } = f.hands ?? FIRST_HANDS;
  const other = weapon === hit ? big : hit;
  if (other !== 'sword' && weaponArt[other]) paintWeapon(plate, weaponArt[other], tucked(stowed(other, b)), 'dull');
  const casting = f.action.kind === 'cast';
  const sheen = (casting && through(f) > 0.3) || f.glow > 90 || f.glow % 16 > 6 ? 'holy' : (look.memory?.drawn ?? 99) < 3 || (f.action.kind === 'aim' && Math.abs(f.action.step - drawsOf(weapon) - 1) < 2) ? 'flash' : 'bright';
  const behind = p.under > 0.5;
  const held = look.gifts?.[weapon];
  const wield = () => {
    paintWeapon(plate, art, b.weapon, sheen, held);
    if (held?.some((id) => gifts.get(id).aflame)) paintFlames(plate, art, b.weapon, time);
  };
  if (behind) wield();

  // The cloak streams behind as he goes, and hangs when he stands.
  const going = f.facing * f.vx;
  const wave = Math.sin(time / 7) * (2 + Math.abs(going) * 3);
  const sway = clamp(20 + p.trail + p.lean * 0.5 + going * 24 + wave, -20, 100);
  paintCloak(plate, b, c, lying ? 20 : sway, wave, lying);

  paintArm(plate, b, 'farArm', SILVER_FAR, SKIN_FAR, c.lining);
  paintLeg(plate, b.farLeg, HOSE_FAR, BOOT_FAR, p.spin);
  if (other === 'sword') paintWeapon(plate, weaponArt.sword, tucked(stowed('sword', b)), 'dull');
  paintLeg(plate, b.nearLeg, HOSE, BOOT, p.spin);

  // Tunic, belt and breastplate.
  const chest = (x: number, y: number) => beside(b.neck, b.chestTurn, x, y);
  const hip = (x: number, y: number) => beside(b.hips, b.hipTurn * 0.6, x, y);
  plate.polygon([hip(-4.2, 4), hip(4.2, 4), hip(5.6, -5), hip(2.4, -4), hip(0.4, -6.6), hip(-2.2, -4), hip(-5.6, -5.4)], c.tunic);
  plate.polygon([chest(-4.4, 0), chest(3.6, 0.4), chest(5.8, -4.4), hip(4, 3), hip(-4, 3), chest(-5, -4)], SILVER);
  plate.polygon([hip(-4.3, 4.2), hip(4.3, 4.2), hip(4.3, 1.8), hip(-4.3, 1.8)], LEATHER);
  plate.inlay(() => plate.disc(hip(2.8, 3), 1.1, GOLD));

  paintHead(plate, b, clamp(p.trail * 0.7 + going * 16 + wave, -10, 70), lying);

  if (f.action.kind === 'drink' && through(f) > 0.12 && through(f) < 0.88) paintFlask(plate, b);
  if (!behind) wield();
  paintArm(plate, b, 'nearArm', SILVER, SKIN, c.tunic);
  // The hood, down about his neck, and the shoulder-plate.
  plate.polygon([chest(-6.6, -2.4), chest(-5.8, 1.6), chest(-2, 2.6), chest(3.4, 1.6), chest(4.6, -1.2), chest(0.5, -3.4)], c.cloak);
  const { root, joint } = b.nearArm;
  plate.limb(root, [root[0] + (joint[0] - root[0]) * 0.3, root[1] + (joint[1] - root[1]) * 0.3], 3.1, 2.6, SILVER);
  plate.bend(null);
}

/** Small flames all along the striking part of a weapon. They stand up, however it is held. */
function paintFlames(plate: Plate, art: WeaponArt, held: Held, time: number): void {
  const [low, high] = art.sweep;
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    const [x, y] = onWeapon(held, low[0] + (high[0] - low[0]) * t, low[1] + (high[1] - low[1]) * t);
    const tall = 4.2 + 2.6 * Math.sin(time / 5 + i * 2.1);
    const lick = Math.sin(time / 7 + i) * 1.4;
    plate.polygon([[x - 1.9, y - 0.6], [x + lick, y + tall], [x + 1.9, y - 0.6]], FIRE);
    plate.polygon([[x - 0.9, y - 0.4], [x + lick * 0.6, y + tall * 0.55], [x + 0.9, y - 0.4]], FIRE_HEART);
  }
}

function paintCloak(plate: Plate, b: Body, c: Cloth, sway: number, wave: number, lying: boolean): void {
  const back = beside(b.neck, b.chestTurn, -6, 0.5);
  const front = beside(b.neck, b.chestTurn, 2, -1);
  const hang = (from: Vec, by: number, lengths: readonly number[]): Vec[] => {
    const points = [from];
    lengths.forEach((l, i) => points.push(towards(points[i], -90 - by * (0.75 + i * 0.22) - Math.sin(i * 1.7) * wave * 0.6, l)));
    return points;
  };
  const outer = hang(back, sway, lying ? [5, 5, 4] : [8, 9, 9]);
  const inner = hang(front, sway * 0.72, lying ? [5, 5, 3] : [8, 8, 7]);
  const [o, i] = [outer.at(-1)!, inner.at(-1)!];
  const mid = (t: number, by: number): Vec => towards([o[0] + (i[0] - o[0]) * t, o[1] + (i[1] - o[1]) * t], -90 - sway, by);
  // Its hem is cut into points, like leaves.
  plate.polygon([...outer, mid(0.25, -2.2), mid(0.42, 1.6), mid(0.62, -2), mid(0.8, 1), ...inner.toReversed()], c.cloak);
}

function paintArm(plate: Plate, b: Body, which: 'nearArm' | 'farArm', plateInk: Ink, skin: Ink, sleeve: Ink): void {
  const { root, joint, end } = b[which];
  plate.limb(root, joint, 2.3, 1.9, sleeve);
  plate.limb(joint, end, 2, 1.6, plateInk);
  plate.disc(end, 1.9, skin);
}

function paintLeg(plate: Plate, { root, joint, end }: Body['nearLeg'], hose: Ink, boot: Ink, spin: number): void {
  plate.limb(root, joint, 2.9, 2.2, hose);
  // Boots to below the knee, with a turned-up toe.
  const shin: Vec = [joint[0] + (end[0] - joint[0]) * 0.25, joint[1] + (end[1] - joint[1]) * 0.25];
  const leg = Math.atan2(end[1] - joint[1], end[0] - joint[0]) * (180 / Math.PI);
  const raised = Math.max(0, end[1] - 3);
  const turn = Math.abs(spin % 360) > 25 ? leg + 90 : -Math.min(50, raised * 7);
  plate.together(() => {
    plate.limb(shin, end, 2.4, 1.8, boot);
    plate.polygon([beside(end, turn, -2.2, 1.4), beside(end, turn, 1.6, 1.4), beside(end, turn, 6, -0.4), beside(end, turn, 5.4, -2), beside(end, turn, -2.4, -2)], boot);
  });
}

function paintHead(plate: Plate, b: Body, stream: number, lying: boolean): void {
  const h = (x: number, y: number): Vec => beside(b.head, b.headTurn, x, y);
  // Long hair, down the back.
  const fall = lying ? b.headTurn - 100 : -104 - stream;
  const mid = towards(h(-3, 0.5), fall, 6.5);
  const tip = towards(mid, fall + (lying ? 0 : 8), 8);
  plate.polygon([h(-0.6, 4.6), h(-5, 3), towards(mid, fall - 90, 2.6), tip, towards(mid, fall + 90, 2), h(0, -2.6)], HAIR);
  plate.limb(b.neck, h(-0.4, -3), 1.7, 1.7, SKIN);
  plate.together(() => {
    plate.disc(h(0.4, 0.4), 4, SKIN);
    // Nose and chin.
    plate.polygon([h(-2, -1), h(4.3, 1), h(5.6, -1), h(4.4, -1.6), h(3.6, -4.8), h(1, -4.6)], SKIN);
  });
  plate.inlay(() => {
    plate.polygon([h(1.6, 0.8), h(3.7, 0.8), h(3.7, -1.2), h(1.6, -1.2)], WHITE);
    plate.polygon([h(2.7, 0.8), h(3.7, 0.8), h(3.7, -1.2), h(2.7, -1.2)], EYE);
  });
  // Hair swept back from the brow, with a circlet across it.
  plate.polygon([h(5, 2), h(4, 4.8), h(0.6, 6.4), h(-3.4, 5.4), h(-5.6, 2), h(-5, -2.8), h(-2, -3), h(-0.4, 1.4), h(2.4, 2.2)], HAIR);
  plate.inlay(() => {
    plate.line(h(4.6, 2.6), h(-5, 3), SILVER);
    plate.disc(h(4, 2.8), 0.8, GEM);
  });
  // The ear is what makes him an elf: longer than his face, and over everything.
  plate.polygon([h(-0.2, -2), h(0.9, 0.8), h(-4, 3), h(-13.4, 7), h(-6, 0.4), h(-2.2, -2.4)], SKIN);
  plate.inlay(() => plate.line(h(-1.4, -0.6), h(-6, 2), SKIN_FAR));
}

function paintFlask(plate: Plate, b: Body): void {
  const { joint, end } = b.farArm;
  const tilt = Math.atan2(end[1] - joint[1], end[0] - joint[0]) * (180 / Math.PI) + 60;
  const at = (x: number, y: number) => beside(end, tilt - 90, x, y);
  plate.disc(at(1, 3), 2.8, GLASS);
  plate.polygon([at(0, 5), at(2, 5), at(2, 8), at(0, 8)], GLASS);
}

export const elf: RigDef = { id: 'elf', build: BUILD, pose: poseOf, paint };
