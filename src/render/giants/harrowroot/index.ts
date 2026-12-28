// Harrowroot, the Old Oak (GDD §11.4): an oak at the back of the picture with a crack in it, and something green alive
// inside. No face, and nothing that is an arm. The sim's parts and the step he is at say where everything is.
import { fighters } from '../../../data/fighters';
import { OAK } from '../../../data/fighters/harrowroot';
import { ROAD, VIEW } from '../../../data/tuning';
import { isAlive } from '../../../sim';
import { partOf } from '../../../sim/parts';
import { stampingFoot } from '../../../sim/systems/harrowroot';
import type { Fighter } from '../../../sim/types';
import { glow } from '../../light';
import { FLASH } from '../../rig/figure';
import type { Vec } from '../../pixels';
import type { Ctx } from '../../types';
import { project } from '../../view';
import { shadowOf, windOf } from '../skarn/common';
import { clamp01, lay, noise } from '../skarn/paint';
import type { GiantDef, GiantLook, Piece } from '../types';
import { hangingBough, limb } from './limbs';
import { burrowArt, clodArt, crownArt, FIRST, GREEN, holeArt, LIT, PAINTS, PLANTED, plantedArt, podArt, tornArt, trunkArt, type Crack } from './paint';

const { roar, stoops, falls } = fighters.get('harrowroot');
/** The steps of his roar at which each of his roots comes out, in the order of `PLANTED`, and he with them. */
const RIPS = roar!.rips!;
const [LANDS] = falls!.lands;
/** How high he carries himself once he walks, and how far he goes down when he sags. */
const CARRIES = 17;
const SAGS = 13;

const inward = (t: number) => clamp01(t) ** 2;
const outward = (t: number) => 1 - (1 - clamp01(t)) ** 2;
/** Goes past where it is going, and comes back. */
const thrown = (t: number) => (t >= 1 ? 1 : outward(t) + Math.sin(clamp01(t) * Math.PI) * 0.35);

/** How he stands now: how high off the ground, how far each root is out of it, how far he leans, and how his crack is. */
interface Stance {
  high: number;
  /** By `PLANTED`: 0 is in the ground, and 1 is out and under him. */
  out: readonly number[];
  /** Pixels aside at the top for each one up. */
  lean: number;
  shake: number;
  crack: Crack;
  /** How bright the light in him is, 0 to 1. */
  light: number;
}

function stanceOf({ fighter: f, time }: GiantLook): Stance {
  const { action, memory } = f;
  const walks = f.phase > 1;
  const left = partOf(f, 'crack').health ?? 0;
  const taken = Math.min(3, 1 + OAK.pods - Math.round(left / OAK.each)) as Crack;
  const beat = 0.62 + 0.1 * Math.sin(time / 15);
  const stands: Stance = { high: walks ? CARRIES : 0, out: PLANTED.map(() => (walks ? 1 : 0)), lean: Math.sin(time / 70) * 0.008, shake: 0, crack: taken, light: beat };
  // A pod in the crack knocks him back.
  const reel = (memory.reel ?? 0) / OAK.reels;
  if (reel > 0) Object.assign(stands, { lean: stands.lean + Math.sin(reel * 9) * 0.07 * reel, shake: reel > 0.6 ? 2 : 0, light: beat + reel * 0.6 });
  switch (action.kind) {
    case 'enter': {
      const { stirs, lights } = OAK.wakes;
      const lit = clamp01((action.step - stirs) / (lights - stirs));
      return { ...stands, crack: lit > 0.55 ? 1 : 0, light: lit * beat, shake: action.step > stirs && action.step < OAK.wakes.shouts + 20 && action.step % 26 < 7 ? 1 : 0 };
    }
    case 'roar': {
      const { step } = action;
      const out = PLANTED.map((_, i) => thrown((step - RIPS[i]) / 16));
      const near = RIPS.some((at) => step > at - 14 && step < at);
      return { ...stands, high: CARRIES * thrown((step - RIPS[4]) / 20), out, crack: 1, light: 0.5 + 0.5 * clamp01(step / RIPS[4]), shake: near ? 2 : step < RIPS[4] ? 1 : 0, lean: Math.sin(step / 11) * 0.05 * clamp01(step / 30) * (step < RIPS[4] ? 1 : Math.max(0, 1 - (step - RIPS[4]) / 30)) };
    }
    case 'stoop': {
      const { comes, goes } = stoops!;
      const down = Math.min(outward(action.step / comes), clamp01((action.length - action.step) / goes));
      const lies = action.step >= comes - 8 && action.step < action.length - goes + 6;
      return { ...stands, high: stands.high - (SAGS + stands.high * 0.75) * down, lean: stands.lean + 0.045 * down + (action.step < comes ? Math.sin(action.step / 3) * 0.02 : 0), crack: lies ? 'open' : 3, light: 0.7 + 0.3 * down * beat };
    }
    case 'attack': {
      const now = windOf(f);
      if (!now) return stands;
      if (stampingFoot(f)) {
        const side = action.attack.endsWith('left') ? -1 : 1;
        const { up, stays } = OAK.stamp;
        const lifts = Math.min(outward((now.at - 2) / (up + 12)), 1 - inward((now.at - now.windup + 7) / 7));
        const open = now.at >= up && now.at < now.windup + stays;
        const lands = now.at >= now.windup ? Math.max(0, 1 - (now.at - now.windup) / 26) : 0;
        // Away from the foot that is up, and down with it.
        return { ...stands, lean: -side * 0.075 * lifts + side * 0.05 * lands, high: stands.high - 9 * lifts - 7 * lands, crack: open ? 'open' : taken, light: open ? 0.75 + beat * 0.3 : beat };
      }
      const winds = now.at < now.windup ? now.t : Math.max(0, 1 - (now.at - now.windup) / 40);
      return { ...stands, lean: stands.lean + Math.sin(time / 2.4) * 0.012 * winds, light: beat + 0.35 * winds };
    }
    default:
      return stands;
  }
}

/** Behind everybody, whatever depth the sim has him at. */
const BACK = ROAD.depth + 1;

function crown(look: GiantLook, { lean }: Stance, gone = 0): Piece[] {
  const { ctx, time, camera, fighter: f } = look;
  const now = windOf(f);
  // His leaves shake before he lets go of anything.
  const stirs = now?.id === 'harrowroot.pods' && now.at < now.windup + 40 ? Math.round(Math.sin(time * 1.4) * 1.6) : 0;
  const x = look.at(null).x;
  const put = (layer: 'far' | 'near', sway: number) => {
    lay(ctx, crownArt(layer), Math.round(x + lean * 190 + sway + stirs * (layer === 'far' ? -1 : 1)), camera.shakeY - 4);
    if (gone <= 0) return;
    ctx.globalAlpha = gone;
    lay(ctx, crownArt(layer, 'asleep'), Math.round(x + lean * 190 + sway), camera.shakeY - 4);
    ctx.globalAlpha = 1;
  };
  return [
    { z: BACK + 3, draw: () => put('far', Math.sin(time / 60) * 3) },
    { z: BACK - 0.2, draw: () => put('near', Math.sin(time / 47 + 1) * 4) },
  ];
}

/** Pods hang in his crown by their stalks. Those he is about to throw swell, and shine. */
function hanging(look: GiantLook): Piece[] {
  const { ctx, fighter: f, time } = look;
  const now = windOf(f);
  const def = fighters.get(f.def).attacks.find((a) => a.id === 'harrowroot.pods')!;
  const throws = now?.id === def.id ? now.at : null;
  return [{ z: BACK - 0.3, draw() {
    for (const [i, make] of def.makes!.entries()) {
      if (!('missile' in make)) continue;
      const { x, y } = look.at(null, make.x, make.y);
      // Another grows where one was.
      const since = throws === null ? 999 : throws - make.at;
      if (since >= 0 && since < 50) continue;
      const near = throws === null || since > 0 ? 0 : clamp01(1 + since / make.at);
      const swings = Math.round(Math.sin(time / 21 + i * 2) * 2 + Math.sin(time * 1.3) * 2 * near);
      ctx.fillStyle = '#3a3433';
      ctx.fillRect(x + Math.round(swings / 2), y - 34, 2, 24);
      if (near > 0) glow(ctx, x + swings, y, 26 + 14 * near, GREEN, 0.35 + 0.5 * near);
      lay(ctx, podArt(near > 0.6 ? 1 : 0), x + swings, y + Math.round(near * 5));
    }
  } }];
}

/** What is alive in there: a shoot curled up on itself round a light, that beats and turns. */
function heartIn(ctx: Ctx, x: number, y: number, time: number, light: number): void {
  const beat = Math.max(0, Math.sin(time / 9)) ** 3;
  glow(ctx, x, y, 58, GREEN, 0.55 * light + 0.2 * beat);
  const MANY = 64;
  for (const dark of [true, false]) for (let i = 0; i < MANY; i++) {
    const t = i / MANY;
    const turn = t * 9.4 + time / 26;
    const r = 3 + t * 15 + beat * 1.5;
    const [px, py] = [Math.round(x + Math.cos(turn) * r * 0.8), Math.round(y + Math.sin(turn) * r)];
    const size = t < 0.45 ? 3 : t < 0.85 ? 2 : 1;
    ctx.fillStyle = dark ? '#1d4a1c' : LIT[t < 0.4 ? 4 : 3];
    if (dark) ctx.fillRect(px - 1, py - 1, size + 2, size + 2);
    else ctx.fillRect(px, py, size, size);
  }
  ctx.fillStyle = LIT[4];
  const core = 3 + Math.round(beat * 2);
  ctx.fillRect(Math.round(x) - core, Math.round(y) - core + 1, core * 2, core * 2 - 2);
  ctx.fillRect(Math.round(x) - core + 1, Math.round(y) - core, core * 2 - 2, core * 2);
}

function trunk(look: GiantLook, { high, lean, shake, crack, light }: Stance): Piece[] {
  const { ctx, time, camera } = look;
  const foot = look.at(null);
  const x = foot.x + (shake ? Math.round(Math.sin(time * 1.9) * shake) : 0);
  const y = foot.y - Math.round(high);
  const leans = (up: number) => up * lean;
  const is = trunkArt(crack);
  const id = `oak trunk ${crack} awake`;
  return [{ z: BACK, draw() {
    ctx.save();
    // What goes down goes into the ground.
    ctx.beginPath();
    ctx.rect(0, 0, VIEW.width, project(camera, 0, 0, ROAD.depth).y + (high > 4 ? 40 : 7));
    ctx.clip();
    if (high > 4) lay(ctx, tornArt(), x, y, { lean: (up) => (up < 0 ? (up / 26) * Math.sin(time / 19) * 4 : 0) });
    lay(ctx, is, x, y, { lean: leans });
    if (look.flash('crack') || look.flash('hollow')) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 52, y - 126, 104, 134);
      ctx.clip();
      ctx.globalAlpha = 0.5;
      lay(ctx, is, x, y, { lean: leans, flat: { id, colour: FLASH } });
      ctx.restore();
    }
    ctx.restore();
    if (crack === 'open') {
      heartIn(ctx, x + 1 + leans(34), y - 36, time, light);
      glow(ctx, x + 1, y - 10, 96, GREEN, 0.4 * light, 0.5);
    } else if (light > 0) glow(ctx, x + 1 + leans(82), y - 82, crack === 0 ? 24 : 24 + 12 * crack, GREEN, light * (0.4 + 0.12 * crack));
  } }];
}

/** The roots that are still in the ground, and the hole that is left once they are not. */
function planted(look: GiantLook, { out, shake }: Stance): Piece[] {
  const { ctx, fighter: f, time } = look;
  const foot = look.at(null);
  const pieces: Piece[] = [];
  if (out.some((t) => t > 0)) {
    const home = look.place(f.memory.home ?? f.x, 0, ROAD.depth);
    pieces.push({ z: BACK + 0.5, draw: () => lay(ctx, holeArt(), home.x, home.y) });
  }
  out.forEach((t, i) => {
    if (t > 0) return;
    pieces.push({ z: BACK - 0.5 + i * 0.01, draw: () => lay(ctx, plantedArt(i), foot.x + (shake > 1 ? Math.round(Math.sin(time * 2.3 + i) * 1.5) : 0), foot.y) });
  });
  return pieces;
}

/** How far off the ground a foot is, and how far before or behind its place, as he walks. */
function strideOf(f: Fighter, i: number): { up: number; along: number } {
  if (f.action.kind !== 'move') return { up: 0, along: 0 };
  const long = 2 * fighters.get(f.def).strides!;
  const t = ((((f.x / long + (i % 2) * 0.5) % 1) + 1) % 1);
  // Half the time in the air, forward; and half on the ground, while he goes past it.
  return t < 0.5 ? { up: Math.sin(t * 2 * Math.PI) * 15, along: -13 + 52 * t } : { up: 0, along: 13 - 52 * (t - 0.5) };
}

/**
 * What he walks on: a mat of thin roots on either side, low and spread out flat, no two alike. Those in `holds` have a clod of
 * earth in them: it is the sim's foot, and goes up with them into a stamp. The others only creep along the ground, and stay on it.
 * Where each leaves him, from the middle of his foot and up; where it ends, from its clod or from his own place; and how thick it is.
 */
const MAT: { holds: ReadonlyArray<{ hip: Vec; end: Vec; thick: number }>; creeps: ReadonlyArray<{ hip: Vec; end: Vec; thick: number; high: number }>; behind: ReadonlyArray<{ hip: Vec; end: Vec; thick: number; high: number }> } = {
  holds: [{ hip: [26, 6], end: [-15, 8], thick: 5 }, { hip: [30, 9], end: [-2, 12], thick: 6 }, { hip: [34, 12], end: [13, 9], thick: 5 }],
  creeps: [{ hip: [30, 6], end: [112, -16], thick: 6, high: 4 }, { hip: [34, 2], end: [142, -9], thick: 5, high: 3 }, { hip: [26, 2], end: [48, -33], thick: 4, high: 1 }, { hip: [30, 0], end: [129, -28], thick: 4, high: 2 }],
  behind: [{ hip: [36, 8], end: [158, -1], thick: 5, high: 5 }, { hip: [34, 4], end: [96, -4], thick: 4, high: 3 }],
};

function legs(look: GiantLook, { out, high }: Stance): Piece[] {
  const { ctx, fighter: f, time } = look;
  const now = windOf(f);
  const stamping = stampingFoot(f);
  const pieces: Piece[] = [];
  const root = look.at(null);
  /** From behind the foot of him to a place: soon down, a dip, and then along the ground with a hump in it, as roots lie. */
  const strand = (side: number, hip: Vec, end: Vec, thick: number, arch: number, half?: 'near him' | 'far') => {
    const from: Vec = [root.x + side * hip[0], root.y - high - hip[1]];
    const [dx, dy] = [end[0] - from[0], end[1] - from[1]];
    const mid: Vec = [from[0] + dx * 0.52, from[1] + dy * 0.74];
    const thin = Math.max(2, thick - 2);
    if (half !== 'far') limb(ctx, from, [from[0] + dx * 0.34, from[1] + Math.min(0, dy) * 0.6 - arch], mid, [thick, thin], 5);
    if (half !== 'near him') limb(ctx, mid, [mid[0] + dx * 0.26, mid[1] + Math.min(0, dy) * 0.3 - 3 - arch * 0.5], end, [thin, 2], 4);
  };
  out.forEach((t, i) => {
    if (t <= 0) return;
    const side = i % 2 ? 1 : -1;
    const front = i > 1;
    const come = Math.min(1, t);
    // As they are torn out they come up from where they lay, and fall.
    const tears = Math.sin(clamp01(t / 1.2) * Math.PI) * 26 * Number(t < 1 || f.action.kind === 'roar');
    const creep = ({ hip, end, thick, high: arch }: (typeof MAT.creeps)[number], k: number) => {
      // Each takes its own small step, one after another: he crawls, and does not stride.
      const { up, along } = strideOf(f, i + k * 0.7);
      const to: Vec = [root.x + side * (hip[0] + (end[0] - hip[0]) * come) + along * 0.6, root.y - end[1] - up * 0.35 - tears * (0.6 + 0.2 * k)];
      strand(side, hip, to, thick, arch + up * 0.3);
      if (up <= 0 && tears <= 0) lay(ctx, burrowArt(), Math.round(to[0]), Math.round(to[1]));
    };
    if (!front) {
      pieces.push({ z: BACK + 0.3, draw: () => MAT.behind.forEach(creep) });
      return;
    }
    const id = side < 0 ? 'left-foot' : 'right-foot';
    const part = partOf(f, id);
    const { up, along } = strideOf(f, i);
    const stamps = stamping?.id === id && !!now;
    let lifted = up * 0.7;
    if (stamps) lifted = 82 * Math.min(outward((now.at - 2) / (OAK.stamp.up + 10)), 1 - inward((now.at - now.windup + 6) / 6));
    const place = look.at(id, along);
    const from = look.at(null, PLANTED[i].foot);
    const x = Math.round(from.x + (place.x - from.x) * come);
    const y = Math.round(from.y + (place.y - from.y) * come - lifted - tears);
    if (stamps && lifted > 0) {
      const t = clamp01((now.at - OAK.stamp.up) / (now.windup - OAK.stamp.up));
      const on = look.at(id);
      pieces.push({ z: ROAD.depth + 0.9, draw: () => shadowOf(ctx, on.x, on.y - 3, t * 0.72, now.at >= now.windup - OAK.stamp.locks, time, '#c4ff7a') });
    }
    // They come out from behind him: nothing shows where one begins, or it would be a leg.
    const held = MAT.holds.map(({ hip, end, thick }) => ({ hip, thick, to: [x + side * end[0], y - end[1]] as Vec }));
    pieces.push({ z: BACK + 0.2, draw() {
      MAT.creeps.forEach(creep);
      for (const { hip, thick, to } of held) strand(side, hip, to, thick, 3 + lifted * 0.1, 'near him');
    } });
    pieces.push({ z: f.z + part.z, draw() {
      const loose = lifted + tears > 3;
      const sways = (k: number) => Math.round(Math.sin(time / 9 + k * 2) * 1.5);
      if (loose) for (const [k, [dx, long]] of HANGS.entries()) limb(ctx, [x + dx, y - 6], [x + dx + sways(k), y + long / 2], [x + dx + sways(k + 1) * 2, y - 2 + long], [2, 2]);
      lay(ctx, clodArt(), x, y);
      // Over the earth, and into it: they have it in their grip as any tree's do that has been blown down.
      for (const { hip, thick, to } of held) strand(side, hip, to, thick, 3 + lifted * 0.1, 'far');
    } });
  });
  return pieces;
}
/** What hangs out of the clod while it is off the ground: how far aside, and how long. */
const HANGS: ReadonlyArray<Vec> = [[-22, 12], [-14, 24], [-5, 17], [4, 29], [12, 15], [20, 21]];

/** The bough that is on its way down, before it is on the road. */
function bough(look: GiantLook): Piece[] {
  const { ctx, fighter: f, time } = look;
  const now = windOf(f);
  if (!now?.id.startsWith('harrowroot.branch')) return [];
  const side = now.id.endsWith('left') ? -1 : 1;
  // Until the patch that it is becomes live.
  const def = fighters.get(f.def).attacks.find((a) => a.id === now.id)!;
  const [make] = def.makes!;
  const lives = make.at + OAK.bough;
  if (now.at >= lives) return [];
  const comes = outward(now.at / 40);
  const strikes = inward((now.at - lives + 9) / 9);
  const edge = look.at(null, make.x);
  const x = Math.max(26, Math.min(VIEW.width - 26, edge.x)) + Math.sin(time / 3) * 3 * comes - side * 10 * (1 - strikes);
  return [{ z: ROAD.depth + 0.3, draw: () => hangingBough(ctx, side, [x, -50 + 150 * comes - 34 * clamp01((now.at - 40) / 30) + 90 * strikes], time) }];
}

/** Leaves come down all the time, and more when something shakes him. */
function falling({ ctx, fighter: f, time, camera }: GiantLook, many: number): Piece {
  return { z: -20, draw() {
    for (let i = 0; i < many; i++) {
      const t = ((time * (0.6 + noise(i, 3) * 0.5) + noise(i, 1) * 500) % 260) / 260;
      const x = Math.round(f.x - camera.x + camera.shakeX + (noise(i, 2) - 0.5) * 430 + Math.sin(t * 13 + i) * 11);
      ctx.fillStyle = i % 3 ? '#48693c' : '#86a04c';
      ctx.fillRect(x, Math.round(30 + t * 222), i % 2 ? 3 : 2, Math.sin(t * 26 + i) > 0 ? 2 : 1);
    }
  } };
}

/** The light goes up out of him and is gone. His roots go down where he stands, the black goes out of his bark, and he is an oak. */
function asleep(look: GiantLook): Piece[] {
  const { ctx, fighter: f, time } = look;
  const { step } = f.action;
  const settles = inward((step - 24) / (LANDS - 24));
  const walked = f.phase > 1;
  const stance: Stance = { high: walked ? CARRIES * (1 - settles) : 0, out: PLANTED.map(() => (walked && step < LANDS ? 1 : 0)), lean: Math.sin(step / 5) * 0.05 * Math.max(0, 1 - step / LANDS), shake: step < LANDS ? 1 : 0, crack: step < 34 ? 'open' : step < LANDS ? 2 : 0, light: step < LANDS ? 1 - step / LANDS : 0 };
  const gone = clamp01((step - LANDS - 10) / 90);
  const foot = look.at(null);
  const pieces = [...crown(look, stance, gone), ...trunk(look, stance), ...planted(look, stance), ...legs(look, stance), falling(look, Math.round(6 + 24 * Math.max(0, 1 - step / 170)))];
  if (gone > 0) pieces.push({ z: BACK - 0.6, draw() {
    ctx.globalAlpha = gone;
    PLANTED.forEach((_, i) => lay(ctx, plantedArt(i, 'asleep'), foot.x, foot.y));
    ctx.globalAlpha = 1;
  } }, { z: BACK - 0.1, draw() {
    ctx.globalAlpha = gone;
    lay(ctx, trunkArt(0, 'asleep'), foot.x, foot.y);
    ctx.globalAlpha = 1;
    // Something small grows out of the old crack.
    const grown = clamp01((step - LANDS - 80) / 70);
    if (grown <= 0) return;
    const [x, y] = [foot.x + 2, foot.y - 70];
    ctx.fillStyle = '#7ab04a';
    for (let up = 0; up < 11 * grown; up++) ctx.fillRect(x + Math.round(Math.sin(up / 4) * 2), y - up, 1, 1);
    if (grown > 0.6) for (const side of [-1, 1]) {
      ctx.fillStyle = side < 0 ? '#a8dc68' : '#7ab04a';
      ctx.fillRect(x + (side < 0 ? -3 : 2), y - 11, 4, 2);
      ctx.fillRect(x + (side < 0 ? -4 : 4), y - 12, 3, 1);
    }
  } });
  // The light, on its way up and out.
  if (step < 150) pieces.push({ z: -10, draw() {
    for (let i = 0; i < 26; i++) {
      const t = (step - 10 - i * 2.4) / 90;
      if (t <= 0 || t >= 1) continue;
      const x = foot.x + Math.sin(i * 2.1 + t * 7) * (8 + 46 * t);
      const y = foot.y - 40 - t * 170;
      glow(ctx, x, y, 12, GREEN, 0.6 * (1 - t));
      ctx.fillStyle = LIT[t < 0.4 ? 4 : 3];
      ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
    }
    if (step < 40) glow(ctx, foot.x, foot.y - 40, 130, GREEN, 0.7 * (1 - step / 40) + 0.05 * Math.sin(time));
  } });
  return pieces;
}

/** How many of `FIRST` are. */
let painted = 0;

export const harrowrootGiant: GiantDef = {
  id: 'harrowroot',
  pieces(look) {
    const { fighter: f } = look;
    // Only the tips of his leaves are in the picture yet: they can wait until he is painted.
    if (painted < FIRST.length && look.at(null).x > VIEW.width + 160) {
      FIRST[painted++]();
      return [];
    }
    if (f.action.kind === 'enter') PAINTS[f.action.step]?.();
    if (!isAlive(f)) return asleep(look);
    const stance = stanceOf(look);
    const { kind } = f.action;
    const sheds = kind === 'enter' && f.action.step < OAK.wakes.stirs ? 0 : kind === 'roar' ? 34 : kind === 'enter' || kind === 'stoop' || f.memory.reel > 0 ? 18 : 6;
    return [...crown(look, stance), ...hanging(look), ...trunk(look, stance), ...planted(look, stance), ...legs(look, stance), ...bough(look), falling(look, sheds)];
  },
  glint(look) {
    const now = windOf(look.fighter);
    const foot = stampingFoot(look.fighter);
    if (foot) return look.at(foot.id, 0, 84);
    if (now?.id === 'harrowroot.pods') return look.at(null, -74, 150);
    if (now?.id.startsWith('harrowroot.branch')) return { x: now.id.endsWith('left') ? 44 : VIEW.width - 44, y: 74 };
    return look.at(null, 0, 82);
  },
};

