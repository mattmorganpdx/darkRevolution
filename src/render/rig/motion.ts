// What the figures' animations have in common: which pose is due, the walk, the trail a weapon leaves.
import { attackOf } from '../../sim';
import type { Fighter } from '../../sim/types';
import type { Vec } from '../pixels';
import { onWeapon, solve, type Body, type Build, type Held } from './body';
import { airInk, type Plate } from './plate';
import { clamp, pose, sample, type Key, type Pose } from './pose';
import { blowsOf, evenStep, strikePose, type Strike } from './timing';
import type { WeaponArt } from './weapons';

/** How far through its action a fighter is, 0 to 1. For actions with a length. */
export function through(f: Fighter): number {
  const { action } = f;
  return 'length' in action ? clamp(action.step / Math.max(1, action.length)) : 0;
}

/** The attack a fighter is in, at an even pace. */
export function strikeNow(f: Fighter) {
  const now = attackOf(f);
  if (!now || f.action.kind !== 'attack') return null;
  return { def: now.def, at: evenStep(f.action.step, f.action.windup, now.def), winding: f.action.step < f.action.windup, step: f.action.step };
}

/** Moves the feet for a walk. `phase` goes up by 1 for every two steps. */
export function stride(p: Pose, phase: number, long: number, lift: number): Pose {
  const foot = (at: number): [number, number] => {
    const t = ((at % 1) + 1) % 1;
    // On the ground it goes back as the body goes on, then swings to the front.
    if (t < 0.5) return [long * (1 - 4 * t), 0];
    const s = (t - 0.5) * 2;
    return [long * (-1 + 2 * s), Math.sin(s * Math.PI) * lift];
  };
  const [near, far] = [foot(phase), foot(phase + 0.5)];
  const bob = Math.abs(Math.sin(phase * 2 * Math.PI)) * 1.6;
  return { ...p, nearX: near[0], nearY: near[1], farX: far[0], farY: far[1], y: p.y - 1.6 + bob, turn: p.turn - Math.cos(phase * 2 * Math.PI) * 0.5 };
}

/** A body that breathes. */
export const breathe = (p: Pose, time: number): Pose => {
  const t = Math.sin(time / 22);
  return { ...p, y: p.y + (t > 0.3 ? 0.6 : 0), arm: p.arm + t * 1.5, aim: p.aim + t * 1.5, off: p.off + t * 1.5 };
};

/** Finds the strike for an attack: its own, or one like it for an attack nobody has drawn yet. */
export function strikeFor(strikes: Readonly<Record<string, Strike>>, id: string, likely: readonly string[]): Strike {
  for (const name of [id, ...likely]) if (strikes[name]) return strikes[name];
  return Object.values(strikes)[0];
}

export const keyed = (keys: readonly Key[], stance: Partial<Pose>, t: number): Pose => sample(keys, pose(stance), t);

const TRAIL = [airInk('rgba(248, 252, 255, 0.6)'), airInk('rgba(214, 226, 238, 0.4)'), airInk('rgba(178, 192, 214, 0.24)'), airInk('rgba(150, 162, 194, 0.13)')];
/** Pieces of a trail for each step, and how many steps long it is. */
const FINE = 4;
const LONG = 5;

/**
 * The trail of a weapon: every place its striking part has been in the last few steps, in its own shape, fainter with
 * age. Made from the poses alone, so that a held frame shows it too. To be drawn before the figure.
 */
export function paintTrail(plate: Plate, build: Build, f: Fighter, strike: Strike, stance: Pose, art: WeaponArt, which: (body: Body) => Held = (b) => b.weapon): void {
  const now = strikeNow(f);
  if (!now) return;
  const blow = blowsOf(now.def).find(({ from, to }) => now.at >= from && now.at < to + LONG - 1);
  if (!blow) return;
  // The throw into the blow is part of it, but not the hanging back before.
  const first = Math.max(blow.from - 2.5, now.at - LONG);
  const last = Math.min(now.at, blow.to);
  const down = strikePose(strike, now.def, stance, first).aim >= strikePose(strike, now.def, stance, blow.to).aim;
  const straight = Math.abs(strikePose(strike, now.def, stance, first).aim - strikePose(strike, now.def, stance, blow.to).aim) < 25;
  const places: Array<{ held: Held; hips: number; yaw: number; age: number; side: Pick<WeaponArt, 'sweep' | 'striking'> }> = [];
  for (let at = first; at <= last + 0.001; at += 1 / FINE) {
    const p = strikePose(strike, now.def, stance, at);
    const body = solve(build, p);
    places.push({ held: which(body), hips: body.hips[0], yaw: p.yaw, age: now.at - at, side: art.back && down !== p.edge > 0 ? art.back : art });
  }
  const along = ({ held }: (typeof places)[number], [u, v]: Vec) => onWeapon(held, u, v);
  // Older parts are thinner, so that the whole is a crescent and not a fan.
  const inner = ({ age, side: { sweep: [a, b] } }: (typeof places)[number]): Vec => {
    const t = 0.25 + 0.7 * clamp(age / LONG);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  for (let i = 0; i < places.length; i++) {
    const here = places[i];
    const c = TRAIL[Math.min(TRAIL.length - 1, Math.floor((here.age / LONG) * TRAIL.length))];
    plate.squash(here.hips, Math.cos((here.yaw * Math.PI) / 180));
    const before = places[i - 1];
    if (before) plate.polygon([along(before, inner(before)), along(before, here.side.sweep[1]), along(here, here.side.sweep[1]), along(here, inner(here))], c);
    // A thrust sweeps nothing: there it is the shape itself that is stretched.
    if (straight) plate.polygon(here.side.striking.map((v) => along(here, v)), c);
  }
  plate.squash(0, 1);
}
