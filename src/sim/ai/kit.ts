// What minds have in common: whom to go after, where to wait, how to walk there.
import type { Axis } from '../../core/types';
import { fighters } from '../../data/fighters';
import { ROAD, VIEW } from '../../data/tuning';
import { isAlive } from '../fighter';
import { boxOfThing, rocksOf } from '../rocks';
import type { Fighter, Side, SimState } from '../types';
import type { MindView, Thought } from './types';

/** Nearer than this to where it wants to be is near enough. */
const SLACK = 5;
/** How far inside the screen they wait. */
const INSIDE = 30;

export interface Quarry {
  target: Readonly<Fighter>;
  /** Along the road, and whether it is in front or behind does not matter. */
  far: number;
  /** Across the road. */
  off: number;
  /** Towards it. */
  side: Side;
}

/** How much nearer somebody seems who Stands. */
const DARES = 400;

/** The player's elf to go after: the nearest, but not one that has its hands full, and it does not change its mind for little. One who Stands before any other. */
export function quarryOf({ state, me }: MindView): Quarry | null {
  const cost = (f: Fighter) =>
    Math.abs(f.x - me.x) + 2 * Math.abs(f.z - me.z) + 30 * state.fighters.filter((o) => o.id !== me.id && o.team === me.team && isAlive(o) && o.target === f.id).length - (f.id === me.target ? 60 : 0) - (f.stands > 0 ? DARES : 0);
  const standing = state.fighters.filter((f) => f.team !== me.team && isAlive(f)).sort((a, b) => cost(a) - cost(b));
  // In the middle of an attack it keeps to the one it began on.
  const target = (me.action.kind === 'attack' && standing.find((f) => f.id === me.target)) || standing[0];
  return target ? { target, far: Math.abs(target.x - me.x), off: Math.abs(target.z - me.z), side: target.x < me.x ? -1 : 1 } : null;
}

const towards = (d: number, slack: number): Axis => (Math.abs(d) <= slack ? 0 : d < 0 ? -1 : 1);

/** Walks to a place on the road, with its eyes on its target. */
export const walkTo = (me: Readonly<Fighter>, { x = me.x, z = me.z }: { x?: number; z?: number }, face: Side, slack = SLACK): Thought => ({
  moveX: towards(x - me.x, slack),
  moveZ: towards(z - me.z, Math.min(slack, 3)),
  face,
});

/** Whether something straight from one to the other along the road would end on a rock. */
export const rockBetween = (state: Readonly<SimState>, me: Readonly<Fighter>, target: Readonly<Fighter>): boolean =>
  rocksOf(state).map(boxOfThing).some((b) => b.z0 < me.z + 3 && b.z1 > me.z - 3 && b.x1 > Math.min(me.x, target.x) && b.x0 < Math.max(me.x, target.x));

/** Back and forth between -1 and 1. */
const sway = (step: number): number => Math.abs(((step % 400) / 100) - 2) - 1;

/** Waits its turn: at a distance from its target, some on either side of it, each in a lane of its own, and never quite still. */
export function holdPlace({ state, me }: MindView, { target, side, off }: Quarry): Thought {
  const { ring } = fighters.get(me.def).waits ?? { ring: 90 };
  const [least, most] = [state.stage.scroll + INSIDE, state.stage.scroll + VIEW.width - INSIDE];
  const sideOf = (f: Readonly<Fighter>): Side => (f.x < target.x ? -1 : 1);
  const waiting = state.fighters.filter((f) => f.team === me.team && f.mind && isAlive(f) && f.target === target.id && !f.turn.mine);
  const here = waiting.filter((f) => sideOf(f) === sideOf(me));
  const roomOn = (s: Side) => target.x + s * ring >= least && target.x + s * ring <= most;
  const crowded = here.length > waiting.length - here.length + 1 && here.at(-1)?.id === me.id;
  const other = -sideOf(me) as Side;
  const goes = roomOn(other) && (crowded || !roomOn(sideOf(me))) ? other : sideOf(me);

  if (goes !== sideOf(me) && off < 18 && me.x >= least && me.x <= most) {
    // Round its target, not through it. But one that was pushed off the screen comes back first, or a player at the edge could keep it there.
    return { ...walkTo(me, { z: target.z < ROAD.depth / 2 ? target.z + 24 : target.z - 24 }, side), moveX: 0 };
  }
  const lane = Math.max(0, here.findIndex((f) => f.id === me.id));
  const lanes = Math.max(1, here.length);
  const drift = sway(state.step + me.id * 137);
  const x = Math.max(least, Math.min(most, target.x + goes * (ring + 12 * (lane % 2) + 14 * drift)));
  const z = goes === sideOf(me) ? (ROAD.depth * (lane + 0.5)) / lanes + 8 * drift : me.z;
  return walkTo(me, { x, z }, side);
}
