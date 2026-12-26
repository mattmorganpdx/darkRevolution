// What the figures' animations have in common: which pose is due, the walk, the trail a weapon leaves.
import type { AttackDef } from '../../data/types';
import { attackOf } from '../../sim';
import type { Fighter } from '../../sim/types';
import type { Vec } from '../pixels';
import { onWeapon, solve, turned, type Body, type Build, type Held } from './body';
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

const TRAIL = [0.62, 0.5, 0.38, 0.28, 0.18, 0.1].map((a, i) => airInk(`rgba(${250 - i * 18}, ${252 - i * 16}, ${255 - i * 10}, ${a})`));
const HOLY = [0.7, 0.56, 0.42, 0.3, 0.2, 0.1].map((a, i) => airInk(`rgba(255, ${240 - i * 14}, ${190 - i * 22}, ${a})`));
/** Pieces of a trail for each step, and how many steps long it is. */
const FINE = 4;
const LONG = 5;

/** How far an attack's moves have carried a fighter by a step. */
const carried = ({ moves }: Pick<AttackDef, 'moves'>, at: number) => moves.reduce((sum, m) => sum + clamp(at - m.from, 0, m.to - m.from) * m.speed, 0);

/**
 * The trail of a weapon: every place its striking part has been in the last few steps, in its own shape, fainter with
 * age. Made from the poses alone, so that a held frame shows it too. To be drawn before the figure.
 */
export function paintTrail(plate: Plate, build: Build, f: Fighter, strike: Strike, stance: Pose, art: WeaponArt, which: (body: Body) => Held = (b) => b.weapon): void {
  const now = strikeNow(f);
  if (!now) return;
  const { def, at: here } = now;
  const blow = blowsOf(def).find(({ from, to }) => here >= from && here < to + LONG - 1);
  if (!blow) return;
  // The throw into the blow is part of it, but not the hanging back before.
  const first = Math.max(blow.from - 2.5, here - LONG);
  const last = Math.min(here, blow.to);
  const [a, z] = [strikePose(strike, def, stance, Math.max(0, blow.from - 2.5)), strikePose(strike, def, stance, blow.to)];
  const spins = a.yaw !== z.yaw;
  const [from, to] = [which(solve(build, a)).turn, which(solve(build, z)).turn];
  // A thrust sweeps nothing: there it is the shape itself that is stretched.
  const straight = !spins && Math.abs(from - to) < 25;
  const side = art.back && from >= to !== z.edge > 0 ? art.back : art;
  const inks = f.glow > 0 ? HOLY : TRAIL;
  let was: { inner: Vec; outer: Vec } | null = null;
  for (let at = first; at <= last + 0.001; at += 1 / FINE) {
    const p = strikePose(strike, def, stance, at);
    const body = solve(build, p);
    const held = which(body);
    const age = clamp((here - at) / LONG);
    const back = (carried(def, at) - carried(def, here)) / build.scale;
    const place = ([u, v]: Vec): Vec => {
      const [x, y] = turned(onWeapon(held, u, v), body.hips[0], p.yaw);
      return [x + back, y];
    };
    const c = inks[Math.min(inks.length - 1, Math.floor(age * inks.length))];
    const [low, high] = (spins && art.round) || side.sweep;
    // Older parts are thinner, so that the whole is a crescent and not a fan.
    const t = (spins ? 0 : 0.2) + 0.75 * age;
    const is = { inner: place([low[0] + (high[0] - low[0]) * t, low[1] + (high[1] - low[1]) * t]), outer: place(high) };
    if (straight) plate.polygon(side.striking.map(place), c);
    else if (was) plate.polygon([was.inner, was.outer, is.outer, is.inner], c);
    was = is;
  }
}
