// What can be seen in the state from one look to the next but no event says: a weapon coming round, a foot on the
// ground. The picture and the sound each have a watch of their own, and read nothing else of a fighter's timing.
import { sizeOf, slamOf } from './data/blows';
import { ENTRANCE, PILES } from './data/crowd';
import { fighters } from './data/fighters';
import { attackOf } from './sim';
import type { AttackDef } from './data/types';
import type { Action, Fighter, Point, Side, SimState, Team } from './sim/types';

interface Seen {
  who: number;
  team: Team;
  at: Point;
}
export type Sight =
  /** A weapon on its way into a blow, a moment before it can hit. */
  | (Seen & { type: 'swing'; attack: AttackDef; weapon: string | null; size: number; dir: Side })
  /** A blow has struck the road, whoever it hit. */
  | (Seen & { type: 'slam'; size: number; dir: Side })
  | (Seen & { type: 'footfall'; heavy: boolean })
  /** A horse's, one of the four. */
  | (Seen & { type: 'hoof'; hard: boolean })
  /** Came down: knocked off its feet, off a wall, or felled. */
  | (Seen & { type: 'landed'; heavy: boolean; knocked: boolean })
  /** A pile that is about to stand up. `near` goes from 0 to 1. */
  | (Seen & { type: 'stirred'; near: number });

/** Steps before a blow that its weapon is heard and seen to come round. */
const LEAD = 3;
/** A pile stirs for this long before it rises, every so many steps. */
export const STIRS = { from: 70, every: 9 };
/** Steps to a footfall of one who walks out of a gate. */
const GATE_STRIDE = 29;
/** From this height on, a body shakes the ground. */
const GIANT = 70;

interface Last {
  action: Action;
  kind: Action['kind'];
  attack: string | null;
  step: number;
  /** The step of its attack it was at. */
  at: number;
  y: number;
  /** Strides, for a horse. */
  gait: number;
}

export interface Watch {
  /** What has come to pass since the last look. */
  look(state: SimState): Sight[];
}

export function createWatch(): Watch {
  let last = new Map<number, Last>();
  return {
    look(state) {
      const sights: Sight[] = [];
      const now = new Map<number, Last>();
      for (const f of state.fighters) {
        const { action } = f;
        const attack = attackOf(f);
        const is: Last = { action, kind: action.kind, attack: attack?.def.id ?? null, step: action.step, at: attack?.at ?? 0, y: f.y, gait: f.memory.gait ?? 0 };
        now.set(f.id, is);
        const was = last.get(f.id);
        // Seen for the first time, it did whatever it is doing before.
        if (was) see(f, was, is, attack?.def ?? null, sights);
      }
      last = now;
      return sights;
    },
  };
}

function see(f: Fighter, was: Last, is: Last, attack: AttackDef | null, sights: Sight[]): void {
  const { action } = f;
  const def = fighters.get(f.def);
  const heavy = def.size.height >= GIANT;
  const one = { who: f.id, team: f.team, at: { x: f.x, y: f.y, z: f.z } };
  const same = was.action === action || (was.kind === is.kind && was.attack === is.attack && is.step >= was.step);
  const before = same ? was.step : -1;

  if (attack) {
    const from = same ? was.at : -1;
    const passed = (step: number) => from < step && is.at >= step;
    const blows = new Map<number, number>();
    for (const s of attack.spans) blows.set(s.blow ?? 0, Math.min(blows.get(s.blow ?? 0) ?? Infinity, s.from));
    for (const [blow, at] of blows) {
      if (passed(Math.max(0, at - LEAD))) sights.push({ ...one, type: 'swing', attack, weapon: f.weapon, size: sizeOf(attack), dir: f.facing });
      const slam = passed(at) ? slamOf(attack, blow) : null;
      if (slam) sights.push({ ...one, type: 'slam', size: slam.size, dir: f.facing, at: { x: f.x + f.facing * slam.ahead, y: 0, z: f.z } });
    }
  }
  if (action.kind === 'move' || (action.kind === 'enter' && (action.from === 'left' || action.from === 'right'))) {
    // As `stride` in `render/rig/motion.ts`: a step is about half the height of whoever takes it.
    const speed = Math.max(0.5, Math.hypot(f.vx, f.vz * 1.4));
    const steps = (step: number) => Math.floor((step * speed * 2) / def.size.height);
    if (steps(is.step) > steps(Math.max(0, before))) sights.push({ ...one, type: 'footfall', heavy });
  }
  if (def.mount) {
    // As `foot` in `render/rig/horse.ts`: at a trot two feet come down together, at a gallop one after another.
    const hard = action.kind === 'attack';
    const beats = (gait: number) => (hard ? [0, 0.12, 0.5] : [0, 0.5]).reduce((sum, at) => sum + Math.floor(gait - at + 1), 0);
    if (beats(is.gait) > beats(was.gait)) sights.push({ ...one, type: 'hoof', hard });
  }
  if (action.kind === 'enter' && action.from === 'gate') {
    const steps = (step: number) => Math.floor(Math.min(ENTRANCE.walks, Math.max(0, step - ENTRANCE.opens)) / GATE_STRIDE);
    if (steps(is.step) > steps(Math.max(0, before))) sights.push({ ...one, type: 'footfall', heavy });
  }
  if (action.kind === 'dead') for (const at of def.falls?.lands ?? []) if (before < at && is.step >= at) sights.push({ ...one, type: 'landed', heavy, knocked: false });
  if (was.y > 0 && is.y === 0) sights.push({ ...one, type: 'landed', heavy, knocked: action.kind !== 'enter' });
  if (action.kind === 'pile' && action.rises) {
    const left = PILES.knits - is.step;
    const stirs = (step: number) => Math.floor((step - (PILES.knits - STIRS.from)) / STIRS.every);
    if (left <= STIRS.from && left > 0 && stirs(is.step) > stirs(Math.max(0, before))) sights.push({ ...one, type: 'stirred', near: 1 - left / STIRS.from });
  }
}
