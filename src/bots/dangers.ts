// What a bot sees coming that is nobody's blow: things in the air, and ground that harms.
import { fighters } from '../data/fighters';
import { missiles } from '../data/missiles';
import { patches } from '../data/patches';
import { ROAD, VIEW } from '../data/tuning';
import type { Axis, InputFrame } from '../core/types';
import { hurtBox, livesNow } from '../sim';
import { overlap, type WorldBox } from '../sim/boxes';
import { missileBox } from '../sim/missiles';
import { isUnder, sizeNow } from '../sim/patches';
import { goRound } from '../sim/rocks';
import { stages } from '../data/stages';
import type { Fighter, Patch, SimState } from '../sim/types';

/** Ground that can harm an elf, and not one that only carries them along or is only for show. */
const harmsElves = (p: Patch): boolean => patches.get(p.patch).harms !== 'enemies' && patches.get(p.patch).harm > 0 && patches.get(p.patch).lives > 0;
const WELL = 0.25;
/** The same for one elf: what he laid himself burns nobody else, and while he is well he fights on in it. */
const harmsMe = (p: Patch, me: Fighter): boolean => harmsElves(p) || (p.by === me.id && !!patches.get(p.patch).own && me.health < me.maxHealth * WELL);
/** A piece of the road from its near edge to its far one that burns where it lies: it is walked out of, along the road, and never rolled through. */
export const isWall = (p: Patch): boolean => {
  const { shape, moves } = patches.get(p.patch);
  return shape.is === 'strip' && shape.depth >= ROAD.depth && !moves && harmsElves(p);
};

/** Steps until something in the air or on the ground reaches whoever stays where they are, or null if nothing does within `most`. And the way it comes from. */
export function reachesIn(state: SimState, me: Fighter, most: number): { steps: number; from: 1 | -1 } | null {
  const mine = hurtBox(me);
  let soonest: { steps: number; from: 1 | -1 } | null = null;
  const sees = (steps: number, x: number) => {
    if (!soonest || steps < soonest.steps) soonest = { steps, from: x < me.x ? -1 : 1 };
  };
  for (const m of state.missiles) {
    // One that can be hit back is no danger, but a chance.
    if (m.team === me.team || missiles.get(m.missile).returns) continue;
    for (let k = 0; k <= most; k++) {
      if (!overlap(missileBox({ ...m, x: m.x + m.vx * k, z: m.z + m.vz * k }), mine)) continue;
      sees(k, m.x);
      break;
    }
  }
  for (const p of state.patches) {
    const { harms, moves = 0 } = patches.get(p.patch);
    if (harms === 'enemies' || !harmsElves(p) || isWall(p) || p.struck.some((s) => s.id === me.id)) continue;
    for (let k = 0; k <= most; k++) {
      const then: Patch = { ...p, step: p.step + k, x: p.x + p.dir * moves * Math.max(0, Math.min(k, p.step + k - p.warns)) };
      if (!livesNow(then) || !isUnder(then, mine)) continue;
      sees(k, p.x);
      break;
    }
  }
  return soonest;
}

/** Whether somebody at a place would stand on a round patch, warning or burning. Out of a ring or a wall there is no way but through. */
function burns(state: SimState, { x, z }: { x: number; z: number }, me: Fighter): boolean {
  const at = hurtBox({ ...me, x, z });
  const wide: WorldBox = { ...at, x0: at.x0 - 3, x1: at.x1 + 3 };
  return state.patches.some((p) => {
    const { moves, shape } = patches.get(p.patch);
    return harmsMe(p, me) && !moves && (shape.is === 'spot' || (p.by === me.id && shape.is === 'strip')) && isUnder(p, wide);
  });
}

const WAYS = ([-1, 0, 1] as const).flatMap((moveX) => ([-1, 0, 1] as const).map((moveZ) => ({ moveX, moveZ }))).filter((w) => w.moveX || w.moveZ);

/** The way out of what is under somebody: first off a stretch that burns right across, then out of the circles, warning or burning: whichever is out of all of them soonest. Null if they stand well, or there is none. */
export function wayOut(state: SimState, me: Fighter): { moveX: Axis; moveZ: Axis; roll?: boolean } | null {
  if (!state.patches.length) return null;
  const wall = outOfWalls(state, me);
  if (wall) return wall;
  if (!burns(state, me, me)) return null;
  const { along, across } = fighters.get(me.def).speed;
  const { scroll } = state.stage;
  for (let steps = 4; steps <= 60; steps += 4) {
    for (const way of WAYS) {
      const to = { x: me.x + way.moveX * along * steps, z: me.z + way.moveZ * across * steps };
      if (to.z < 0 || to.z > ROAD.depth || to.x < scroll + ROAD.margin || to.x > scroll + VIEW.width - ROAD.margin) continue;
      if (!burns(state, to, me)) return way;
    }
  }
  return null;
}

/** Stops short of a circle that burns or is about to, where `want` would walk into it. */
export function keepOut(state: SimState, me: Fighter, want: InputFrame): InputFrame {
  if (!state.patches.length || (!want.moveX && !want.moveZ) || want.roll) return want;
  const steps = 6;
  const { along, across } = fighters.get(me.def).speed;
  const clear = (moveX: Axis, moveZ: Axis) => !burns(state, { x: me.x + moveX * along * steps, z: me.z + moveZ * across * steps }, me);
  if (clear(want.moveX, want.moveZ)) return want;
  return { ...want, moveX: clear(want.moveX, 0) ? want.moveX : 0, moveZ: clear(0, want.moveZ) ? want.moveZ : 0 };
}

const CLEAR = 14;
const edgesOf = (p: Patch): [from: number, to: number] => {
  const size = sizeNow(p);
  const half = size.is === 'strip' ? size.width / 2 : size.radius;
  return [p.x - half - CLEAR, p.x + half + CLEAR];
};

/** Out of ground that burns right across the road, warning or burning: to the nearest place along the road that none of it covers. Rolls if walking takes too long. */
function outOfWalls(state: SimState, me: Fighter): { moveX: Axis; moveZ: Axis; roll?: boolean } | null {
  const walls = state.patches.filter(isWall).map((p) => ({ p, edges: edgesOf(p) }));
  const covers = (x: number) => walls.find(({ edges: [from, to] }) => x > from && x < to);
  const on = covers(me.x);
  if (!on) return null;
  const { scroll } = state.stage;
  const ways = walls.flatMap(({ edges }) => edges).filter((x) => x > scroll + ROAD.margin && x < scroll + VIEW.width - ROAD.margin && !covers(x)).sort((a, b) => Math.abs(a - me.x) - Math.abs(b - me.x));
  if (!ways.length) return null;
  const left = Math.max(0, on.p.warns - on.p.step);
  return { moveX: ways[0] < me.x ? -1 : 1, moveZ: 0, roll: (Math.abs(ways[0] - me.x) - CLEAR) / fighters.get(me.def).speed.along > left };
}

/** Nobody who minds the fire walks into it: stands before it until it is out. */
export function staysOut<T extends { moveX: Axis }>(state: SimState, me: Fighter, want: T): T {
  const next = me.x + want.moveX * 4;
  const enters = want.moveX && state.patches.some((p) => {
    if (!isWall(p)) return false;
    const [from, to] = edgesOf(p);
    return next > from && next < to;
  });
  return enters ? { ...want, moveX: 0 } : want;
}

/** The first ground that somebody stands on, warning or burning, that can be walked out of. */
export const burnsUnder = (state: SimState, me: Fighter): Patch | undefined => state.patches.find((p) => harmsMe(p, me) && !patches.get(p.patch).moves && !patches.get(p.patch).grows && isUnder(p, hurtBox(me)));

/** Round whatever rock is in the way to `goal`, or to wherever one is going. */
export const pastRocks = <T extends { moveX: Axis; moveZ: Axis }>(state: SimState, me: Fighter, want: T, goal?: { x: number; z: number } | null): T =>
  state.things.length ? { ...want, ...goRound({ state, stage: stages.get(state.stage.id) }, me, want, goal) } : want;

/** How far ahead somebody who walks on looks for fire. */
const AHEAD = 26;

/** With nobody to fight: walks on as they want to, but gets off ground that is about to burn, and waits for what is in the way to burn out. */
export function mindful<T extends { moveX: Axis; moveZ: Axis }>(state: SimState, me: Fighter, want: T): T {
  if (!state.patches.length) return want;
  const out = wayOut(state, me);
  if (out) return { ...want, ...out };
  if (!want.moveX) return want;
  const mine = hurtBox(me);
  const next: WorldBox = want.moveX > 0 ? { ...mine, x0: mine.x1, x1: mine.x1 + AHEAD } : { ...mine, x0: mine.x0 - AHEAD, x1: mine.x0 };
  const burns = state.patches.some((p) => patches.get(p.patch).harms !== 'enemies' && patches.get(p.patch).lives > 0 && !patches.get(p.patch).moves && isUnder(p, next));
  return burns ? { ...want, moveX: 0 } : want;
}
