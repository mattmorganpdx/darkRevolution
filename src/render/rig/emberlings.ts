// Emberlings (GDD §7.4): newts of the fire, on two legs and with no arms, flat heads low, a fringe of burning gills, and
// quills of black glass along the back that light up from the tail before they act. The Brute carries its quills in one
// great broken stand on its shoulders, higher than its head, and a lump of slag at the end of its tail.
import type { Vec } from '../pixels';
import { ANKLE, beside, bendTo, solve, towards, turned, type Body, type Build } from './body';
import { breathe, keyed, stride, strikeFor, strikeNow, through } from './motion';
import { BRUTE, BRUTE_STRIKES, BRUTE_WALK, CLIMB, DOWN, EMBERLING, EMBERLING_STRIKES, EMBERLING_WALK, FALLS, HURT, REELS, RISE, SINKS, STAGGER } from './moves/emberlings';
import { airInk, ink, type Ink, type Plate } from './plate';
import { clamp, inward, outward, pose, type Pose } from './pose';
import { strikePose, type Strike } from './timing';
import type { Look, RigDef } from './types';

/** What one of them is painted in. */
interface Coat {
  hide: Ink;
  far: Ink;
  belly: Ink;
  /** Bands across its back. */
  band: Ink;
}
const EMBER_COAT: Coat = {
  hide: ink('#9a4530', { light: '#c2603c', dark: '#6a2c28', rim: '#ffb27a' }),
  far: ink('#57272a', { light: '#73342f', dark: '#3c1b20', rim: '#a85a48' }),
  belly: ink('#d99a62', { light: '#efbb7e', dark: '#a86a48', rim: '#ffdca4' }),
  band: ink('#5e2828'),
};
const BRUTE_COAT: Coat = {
  hide: ink('#5b4650', { light: '#7b606a', dark: '#3b2e38', rim: '#e59a78' }),
  far: ink('#362a34', { light: '#483843', dark: '#241c25', rim: '#8c5f58' }),
  belly: ink('#a8705a', { light: '#c98d6c', dark: '#744a44', rim: '#f0b48c' }),
  band: ink('#33262f'),
};
const GLASS = ink('#2b2330', { light: '#463a50', dark: '#17121b', rim: '#7c6480' });
const GLASS_WARM = ink('#c04a26', { light: '#f08a3c', dark: '#7e2c22', rim: '#ffc070', glows: true });
const GLASS_HOT = ink('#ffd07a', { light: '#fff3c8', dark: '#f08a3c', rim: '#ffffff', glows: true });
const GILL = ink('#f07838', { light: '#ffc060', dark: '#b03c28', rim: '#ffe09a', glows: true });
const CRACK = ink('#e8783c', { glows: true });
const CRACK_HOT = ink('#ffe09a', { glows: true });
const EYE = ink('#ffe680', { glows: true });
const EYE_HOT = ink('#ffffff', { glows: true });
const LID = ink('#241318');
const MAW = ink('#ff9a3c', { glows: true });
const MAW_DARK = ink('#4a1518');
const TOOTH = ink('#f4e6c8');
const CLAW = ink('#1d171f', { light: '#5a4a58', rim: '#a08a90' });
const SLAG = ink('#3a3038', { light: '#5e4e58', dark: '#221b22', rim: '#c08a78' });
const SAND = ink('#2c262e', { light: '#4a4048', dark: '#1c181e', rim: '#8a6a66' });
const FLAMES = [ink('#a83c24', { glows: true, lined: false }), ink('#e8783c', { glows: true, lined: false }), ink('#ffd07a', { glows: true, lined: false }), ink('#fff8e0', { glows: true, lined: false })];
const SMOKE = airInk('rgba(120, 100, 104, 0.45)');

interface Kind {
  id: string;
  build: Build;
  coat: Coat;
  stance: Partial<Pose>;
  walk: Partial<Pose>;
  stride: { long: number; lift: number };
  strikes: Record<string, Strike>;
  /** Of the body at its hips, its middle and its neck. */
  girth: readonly [number, number, number];
  tail: { long: number; thick: number };
  /** The head is this much larger. */
  head: number;
  /** The foot, from the hock to the toes. */
  foot: number;
  great: boolean;
}

/** Steps it takes to come down when it is felled. */
const FALL = { small: 20, great: 26 };

function poseOf(kind: Kind, look: Look): Pose {
  const { fighter: f, def, time } = look;
  const { action } = f;
  const stance = pose(kind.stance);
  const t = through(f);
  switch (action.kind) {
    case 'attack': {
      const now = strikeNow(f)!;
      const p = strikePose(strikeFor(kind.strikes, now.def.id, []), now.def, stance, now.at);
      // It shakes with what it is holding back, and with what it lets out.
      const shakes = now.winding ? now.at > now.def.windup * 0.5 : p.reach > 0.8;
      return shakes ? { ...p, nod: p.nod + Math.sin(now.step * 1.9) * 2.4, x: p.x + Math.sin(now.step * 1.9) * 0.3 } : p;
    }
    case 'enter':
    case 'move': {
      if (action.kind === 'enter' && action.from === 'ground') return keyed(CLIMB, stance, t);
      if (action.kind === 'enter' && action.from === 'wall') return pose(stance, { lean: 30, off: 150, offAim: -30, nearX: -4, farX: 6, nearY: 3, farY: 4 });
      const speed = Math.max(0.5, Math.hypot(f.vx, f.vz * 1.4) || def.speed.along);
      const back = f.vx * f.facing < 0 ? -1 : 1;
      const phase = (back * action.step * speed) / (kind.stride.long * kind.build.scale * 4);
      const p = stride(pose(kind.stance, kind.walk), phase, kind.stride.long, kind.stride.lift);
      // The head goes forward with every step and waits for the body, as a hen's does.
      return { ...p, nod: p.nod + Math.sin(phase * 4 * Math.PI) * 5, off: p.off + Math.sin(phase * 2 * Math.PI) * 7 };
    }
    case 'hurt':
      return keyed(kind.great ? [REELS[0], [1, {}]] : HURT, stance, t);
    case 'stagger': {
      const p = keyed(kind.great ? REELS : STAGGER, stance, t);
      return { ...p, x: p.x + Math.sin(action.step / 7), nod: p.nod + Math.sin(action.step / 7) * 7 };
    }
    case 'down':
      return keyed(DOWN, stance, t);
    case 'rise':
      return keyed(RISE, stance, t);
    case 'dead':
    case 'pile':
      return keyed(kind.great ? SINKS : FALLS, stance, inward(clamp(action.step / (kind.great ? FALL.great : FALL.small))));
    default: {
      const at = time + f.id * 23;
      const p = breathe(stance, at);
      // It looks about.
      return { ...p, arm: 0, aim: 90, nod: p.nod + Math.sin(at / 31) * 5, off: p.off + Math.sin(at / 24) * 6, offAim: p.offAim + Math.sin(at / 17) * 8 };
    }
  }
}

// ---- Its parts

/** A ragged tongue of flame from a place, `long` the way `turn` points. */
function lick(plate: Plate, at: Vec, turn: number, long: number, wide: number, c: Ink): void {
  const s = (x: number, y: number) => beside(at, turn, x, y);
  plate.polygon([s(0, -wide), s(long * 0.55, -wide * 0.7), s(long, wide * 0.3), s(long * 0.5, wide * 0.8), s(0, wide)], c);
}

/** From the hips back: where each joint of the tail is. */
function tailOf({ hips }: Body, p: Pose, { long }: Kind['tail'], sway: number): Vec[] {
  const joints = 6;
  const points: Vec[] = [hips];
  for (let i = 0; i < joints; i++) points.push(towards(points[i], p.off + p.spin + ((p.offAim + sway) * i) / (joints - 1), (long * p.offReach) / joints));
  return points;
}

function paintTail(plate: Plate, kind: Kind, points: readonly Vec[]): void {
  const { thick } = kind.tail;
  const last = points.length - 1;
  const at = (i: number) => thick * (1 - (i / last) * (kind.great ? 0.62 : 0.8));
  plate.together(() => {
    for (let i = 0; i < last; i++) plate.limb(points[i], points[i + 1], at(i), at(i + 1), kind.coat.hide);
  });
  plate.inlay(() => {
    for (let i = 1; i < last; i++) plate.line(points[i], beside(points[i], 90, at(i), 0), kind.coat.band, kind.great ? 0.8 : 1);
  });
  const [before, end] = [points[last - 1], points[last]];
  const turn = (Math.atan2(end[1] - before[1], end[0] - before[0]) * 180) / Math.PI;
  const e = (x: number, y: number) => beside(end, turn, x, y);
  // A newt's fin, or a lump of slag with the fire still in its cracks.
  if (!kind.great) return plate.polygon([e(-5, 1), e(-1, 3.8), e(4, 2.2), e(6.5, 0), e(3, -2.6), e(-2, -3), e(-5, -1)], kind.coat.far);
  plate.polygon([e(-2.4, 2), e(-0.4, 3.8), e(2.4, 3.2), e(4.4, 1), e(4, -2), e(1.4, -3.6), e(-1.6, -3)], SLAG);
  plate.inlay(() => {
    plate.line(e(-0.6, 2.4), e(1.4, 0), CRACK, 0.5);
    plate.line(e(1.4, 0), e(3.4, 0.6), CRACK, 0.5);
    plate.line(e(1.4, 0), e(0.8, -2.4), CRACK, 0.5);
  });
}

const glassOf = (lit: number): Ink => (lit > 0.7 ? GLASS_HOT : lit > 0.05 ? GLASS_WARM : GLASS);

/** One quill of glass. `turn` is the way it points. */
function quill(plate: Plate, at: Vec, turn: number, long: number, wide: number, lit: number): void {
  const s = (x: number, y: number) => beside(at, turn, x, y);
  plate.polygon([s(-1, -wide), s(long * 0.6, -wide * 0.7), s(long, wide * 0.2), s(long * 0.45, wide), s(-1, wide)], glassOf(lit));
}

/** The quills. `heat` goes from the tail (0) up to the neck (1): each lights in its turn. */
function quills(plate: Plate, kind: Kind, b: Body, tail: readonly Vec[], heat: number): void {
  const lit = (i: number, of: number) => clamp(heat * (of + 1) - i);
  const back = (from: Vec, to: Vec, t: number): Vec => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
  const up = b.chestTurn + 180;
  if (kind.great) {
    // Leaning every way, like what is left of a broken window.
    const stand: Array<readonly [t: number, lean: number, long: number, wide: number]> = [[0.02, 48, 7, 1.4], [0.24, 34, 11.4, 1.9], [0.44, 10, 14.6, 2.3], [0.64, 24, 11, 1.8], [0.8, -8, 12, 2], [0.98, 8, 7, 1.5]];
    quill(plate, tail[1], up + 40, 5, 1.2, lit(0, 7));
    stand.forEach(([t, lean, long, wide], i) => {
      const on = back(b.hips, b.neck, t);
      quill(plate, beside(on, up, kind.girth[1] * 0.7, 0), up + lean, long, wide, lit(i + 1, 7));
    });
    return;
  }
  const spine: Vec[] = [tail[2], tail[1], ...[0.05, 0.36, 0.68, 0.98].map((t) => back(b.hips, b.neck, t))];
  const longs = [4, 5.4, 7, 8.4, 8, 6];
  spine.forEach((on, i) => quill(plate, beside(on, up, i < 2 ? 1.4 : kind.girth[1] * 0.6, 0), up + 26 - i * 3, longs[i], 1.3, lit(i, 6)));
}

function leg(plate: Plate, kind: Kind, p: Pose, b: Body, near: boolean): void {
  const { build, coat, foot, great } = kind;
  const c = near ? coat.hide : coat.far;
  const own = near ? b.nearLeg : b.farLeg;
  const hung = p.loose > 0.5 || Math.abs(p.spin) > 25;
  const turn = hung ? p.spin * 0.8 : -Math.min(38, Math.max(0, own.end[1] - ANKLE) * 6);
  // It goes on its toes: the hock is above and behind them.
  const toes: Vec = own.end;
  const hock = beside(toes, turn, -foot * 0.62, foot * 0.86);
  const root: Vec = [own.root[0], own.root[1]];
  const { joint, end } = bendTo(root, hock, build.thigh, build.shin, 1);
  const w = great ? 1.5 : 1;
  plate.together(() => {
    plate.limb(root, joint, 4.2 * w, 2.5 * w, c);
    plate.limb(joint, end, 2.3 * w, 1.3 * w, c);
    plate.limb(end, toes, 1.3 * w, 1.5 * w, c);
  });
  const s = (x: number, y: number) => beside(toes, turn, x * w, y * w);
  plate.polygon([s(-1.8, 1), s(1.6, 1), s(4.4, -0.8), s(4.4, -2 / w), s(-2, -2 / w)], c);
  for (const x of great ? [1.6, 3, 4.4] : [2.4, 4.4]) plate.polygon([s(x, -0.6), s(x + 1.8, -2 / w), s(x - 0.4, -2 / w)], CLAW);
}

function trunk(plate: Plate, kind: Kind, b: Body, heat: number): void {
  const { coat, girth: [hip, middle, neck], great } = kind;
  plate.together(() => {
    plate.limb(b.hips, b.waist, hip, middle, coat.hide);
    plate.limb(b.waist, b.neck, middle, neck, coat.hide);
    plate.limb(b.neck, b.head, neck, neck * 0.8, coat.hide);
  });
  const under = (at: Vec, by: number) => beside(at, b.chestTurn, 0, 0).map((v, i) => v + (i ? -by : by * 0.35)) as unknown as Vec;
  plate.inlay(() => {
    plate.limb(under(b.waist, middle * 0.62), under(b.neck, neck * 0.7), middle * 0.5, neck * 0.55, coat.belly);
    plate.limb(under(b.neck, neck * 0.7), under(b.head, neck * 0.6), neck * 0.55, neck * 0.4, coat.belly);
    // The fire inside shows through, more as it fills.
    const c = heat > 0.55 ? CRACK_HOT : CRACK;
    const w = (x: number, y: number) => beside(b.waist, b.chestTurn + 90, x, y);
    const thick = great ? 0.6 : 1;
    plate.line(w(-middle * 0.1, middle * 0.9), w(middle * 0.3, middle * 0.1), c, thick);
    plate.line(w(middle * 0.3, middle * 0.1), w(-middle * 0.1, -middle * 0.5), c, thick);
    if (great) {
      plate.line(w(middle * 0.3, middle * 0.1), w(middle * 0.8, -middle * 0.3), c, thick);
      plate.line(w(0, -middle * 1.1), w(middle * 0.5, -middle * 1.4), c, thick);
      plate.line(beside(b.hips, 0, -2, 2), beside(b.hips, 0, 1, -1), c, thick);
    } else if (heat > 0.3) plate.disc(under(b.neck, neck * 0.5), 1.4 + heat, c);
  });
}

/** A flat wide head like a newt's. The fringe behind it burns, higher as it grows angry. */
function head(plate: Plate, kind: Kind, b: Body, { jaw, heat, eye, time }: { jaw: number; heat: number; eye: Ink; time: number }): void {
  const { coat, head: size, great } = kind;
  const h = (x: number, y: number) => beside(b.head, b.headTurn, x * size, y * size);
  const j = (x: number, y: number) => beside(h(-1.6, -0.8), b.headTurn - jaw * 38, x * size, y * size);
  for (const [i, turn] of [168, 138, 108].entries()) lick(plate, h(-2.6, 0.4 + i * 0.7), b.headTurn + turn + Math.sin(time / 7 + i * 1.7) * 9, (great ? 4 : 5.4) * size * (0.85 + heat * 0.5) - i * 0.6, 1.1 * size, GILL);
  if (jaw > 0.08) plate.polygon([h(-1.6, -0.6), h(8, -0.4), j(8.4, 0), j(0, -0.6)], heat > 0.5 ? MAW : MAW_DARK);
  // The Brute's lower jaw is the longer, and its teeth stand up out of it.
  plate.polygon(great ? [j(-1.6, 0.8), j(9.4, 1), j(10.8, 0.4), j(10, -2.2), j(4, -3.4), j(-1.6, -2)] : [j(-1.4, 0.4), j(8.6, 0.2), j(8.8, -0.8), j(4, -2.2), j(-1.4, -1.6)], great ? coat.hide : coat.belly);
  if (great) for (const x of [4.4, 6.8, 9]) plate.polygon([j(x - 0.8, 0.6), j(x + 0.2, 3), j(x + 1, 0.6)], TOOTH);
  plate.polygon(great ? [h(-4, 1), h(-2.4, 3.8), h(1.4, 4), h(5, 2.6), h(8.8, 1.8), h(9.4, 0.2), h(8.4, -0.8), h(-2, -1.4)] : [h(-4, 0.6), h(-2.6, 2.8), h(1.2, 3.4), h(4, 2.2), h(9.2, 1), h(10, 0), h(9.2, -0.9), h(-2, -1.3)], coat.hide);
  plate.inlay(() => {
    plate.line(h(-2, -0.9), h(8.8, -0.6), LID, 0.5);
    plate.line(h(7.6, 0.6), h(8, 0.6), LID, 0.5);
    plate.polygon([h(0.2, 2.6), h(3.4, 2.2), h(3.2, 0.4), h(0.6, 0.6)], LID);
    plate.polygon([h(0.8, 2.2), h(3, 1.9), h(2.8, 0.8), h(1, 0.9)], eye);
  });
  if (great) plate.polygon([h(-0.6, 2.8), h(0.6, 4.6), h(4.4, 2.8), h(4, 1.8)], coat.far);
}

// ---- What it breathes

const noise = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

/** The Brute's fire: a stream out of its mouth, and the tongue that rolls along the road, where the attack's boxes are. */
function breath(plate: Plate, kind: Kind, mouth: Vec, look: Look): void {
  const now = strikeNow(look.fighter);
  if (!now || now.winding || now.def.kind !== 'fire' || !now.def.spans.length) return;
  const { spans } = now.def;
  const { scale } = kind.build;
  const last = spans.at(-1)!;
  const late = now.at - last.to;
  if (late > 14) return;
  const span = spans.find((s) => now.at >= s.from && now.at < s.to) ?? last;
  const into = clamp((now.at - span.from) / (span.to - span.from));
  const [x0, x1, y1] = [span.box.x0 / scale, span.box.x1 / scale, span.box.y1 / scale];
  const fades = late < 0 ? 1 : 1 - late / 14;
  // It pours out of the mouth for as long as the tongue runs, and ends in smoke.
  const pours = Math.max(0, x0 - mouth[0]);
  const many = Math.round(pours / 2.4);
  for (const [c, thick] of late < 6 ? ([[0, 1], [1, 0.7], [2, 0.36]] as const) : ([[0, 0.7]] as const)) {
    plate.together(() => {
      for (let i = 0; i < many; i++) {
        const t = i / many;
        const y = mouth[1] * (1 - t) ** 1.7 + 3.4 * t + noise(i + now.step) * 1.4;
        plate.disc([mouth[0] + pours * t, y + Math.max(0, late - 5) * 0.4], (1.3 + t * 2.8) * thick * fades, late < 6 ? FLAMES[c] : SMOKE);
      }
    });
  }
  if (late >= 6) return;
  for (let layer = 0; layer < 4; layer++) {
    plate.together(() => {
      for (let i = 0; i < 10 - layer; i++) {
        const n = noise(i * 3.1 + layer * 7 + Math.floor(now.step / 2) * 0.37);
        const t = (i + 0.5) / (10 - layer);
        const x = x0 + (x1 - x0) * (0.1 * layer + t * (1 - 0.2 * layer)) + into * 2;
        const swell = Math.sin(clamp(t * 0.8 + 0.12) * Math.PI);
        const r = (4 - layer * 0.95) * (0.7 + n * 0.5) * fades;
        const y = r * 0.7 + n * y1 * 0.5 * swell * (1 - layer * 0.16);
        plate.disc([x, y], r, FLAMES[layer]);
        if (layer < 3) lick(plate, [x, y], 118 + n * 34, r * (1.6 + n * 1.5), r * 0.8, FLAMES[layer]);
      }
    });
  }
}

function sand(plate: Plate, t: number, size: number): void {
  const big = Math.sin(clamp(t * 1.15) * Math.PI);
  plate.polygon([[-13 * big - 2, 0], [-8, 3.4 * big], [-3, 2.4 * big], [2, 4.4 * big], [8, 2.6 * big], [13 * big + 2, 0]].map(([x, y]): Vec => [x * size, y * size]), SAND);
  for (let i = 0; i < 6; i++) {
    const s = (t * 3 + i / 6) % 1;
    if (t < 0.75) plate.disc([(i - 2.5) * 4 * (0.6 + s) * size, 2 + Math.sin(s * Math.PI) * (7 + (i % 3) * 4)], 0.9, SAND);
  }
}

function paint(kind: Kind, plate: Plate, p: Pose, look: Look): void {
  const { fighter: f, time, lessFlashing } = look;
  const { action } = f;
  const climbs = action.kind === 'enter' && action.from === 'ground';
  const t = through(f);
  let posed = p;
  if (climbs) posed = { ...p, y: p.y - (kind.build.hips + kind.build.torso) * (1 - outward(clamp(t * 1.25))), loose: 1 };
  const b = solve(kind.build, posed);
  const now = strikeNow(f);
  plate.floor(0);
  if (p.yaw) plate.bend((v) => turned(v, b.hips[0], p.yaw));

  const dying = action.kind === 'dead' || action.kind === 'pile';
  const flash = !!now?.winding && now.step < 10 && (lessFlashing || now.step % 4 < 3);
  // Something always smoulders in the first of them.
  const heat = clamp(p.edge);
  const eye = dying && action.step > 12 ? LID : now?.winding ? EYE_HOT : EYE;
  const tail = tailOf(b, p, kind.tail, Math.sin(time / 19 + f.id) * 10 - f.vx * f.facing * 5);

  // Turned about, what was behind it is in front.
  const away = Math.cos((p.yaw * Math.PI) / 180) < -0.2;
  const rear = () => paintTail(plate, kind, tail);
  const front = () => head(plate, kind, b, { jaw: clamp(p.reach), heat, eye, time });
  leg(plate, kind, posed, b, false);
  if (away) front();
  else rear();
  quills(plate, kind, b, tail, flash ? 1 : heat);
  trunk(plate, kind, b, heat);
  leg(plate, kind, posed, b, true);
  if (away) rear();
  else front();
  plate.bend(null);
  breath(plate, kind, mouthOf(kind, b), look);
  if (climbs) sand(plate, t, kind.great ? 1.2 : 1);
}

/** Its open mouth, in its own units from its feet. */
const mouthOf = (kind: Kind, b: Body): Vec => beside(b.head, b.headTurn, 8 * kind.head, -0.8 * kind.head);

const emberlingOf = (kind: Kind): RigDef => ({
  id: kind.id,
  build: kind.build,
  // Over its shoulders, where the last of the quills is.
  glint: kind.great ? 14 : 9,
  pose: (look) => poseOf(kind, look),
  // It lies a moment, and then it is only cinders.
  gone: ({ fighter: { action } }) => (action.kind === 'dead' ? clamp((action.step - action.length * 0.55) / (action.length * 0.42)) : 0),
  paint: (plate, p, look) => paint(kind, plate, p, look),
});

/** Where the snout and the end of the tail are, in pixels from the feet. For the test that holds the poses to the boxes. */
export function endsOf(kind: Kind, p: Pose): { snout: Vec; tail: Vec } {
  const b = solve(kind.build, p);
  const s = kind.build.scale;
  const at = (v: Vec): Vec => {
    const [x, y] = turned(v, b.hips[0], p.yaw);
    return [x * s, y * s];
  };
  return { snout: at(beside(b.head, b.headTurn, 9.6 * kind.head, 0)), tail: at(towards(tailOf(b, p, kind.tail, 0).at(-1)!, p.off + p.offAim, kind.great ? 4 : 6)) };
}

export const KINDS = {
  emberling: {
    id: 'emberling',
    build: { scale: 1, hips: 14.5, thigh: 8, shin: 7.4, torso: 12.5, neck: 5.4, upper: 0.5, fore: 0.5, drop: 1, apart: 0 },
    coat: EMBER_COAT,
    stance: EMBERLING,
    walk: EMBERLING_WALK,
    stride: { long: 7, lift: 4 },
    strikes: EMBERLING_STRIKES,
    girth: [4.6, 5, 3],
    tail: { long: 24, thick: 3.6 },
    head: 1,
    foot: 5,
    great: false,
  },
  brute: {
    id: 'emberling-brute',
    build: { scale: 2, hips: 15, thigh: 8.6, shin: 7.6, torso: 15, neck: 6.4, upper: 0.5, fore: 0.5, drop: 1, apart: 0 },
    coat: BRUTE_COAT,
    stance: BRUTE,
    walk: BRUTE_WALK,
    stride: { long: 6.4, lift: 3 },
    strikes: BRUTE_STRIKES,
    girth: [6.4, 8.2, 5.2],
    tail: { long: 30, thick: 5 },
    head: 1.05,
    foot: 5,
    great: true,
  },
} satisfies Record<string, Kind>;

export const emberling = emberlingOf(KINDS.emberling);
export const emberlingBrute = emberlingOf(KINDS.brute);
