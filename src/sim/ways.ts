// The way a horse runs along the road: a line that goes round every rock but one that is hidden from its rider. Worked out
// from the rocks as they stand now, so it is right on any stage.
import { fighters } from '../data/fighters';
import { ROAD } from '../data/tuning';
import { boxOfThing, rocksOf } from './rocks';
import type { Fighter, SimState, Way } from './types';

type Line = Way['line'];

/** A place on the way is looked for every so many pixels along the road and across it, and from one to the next it goes aside no more than so many of the latter. */
const GRID = { along: 8, across: 2, aside: 2 };
const ROWS = ROAD.depth / GRID.across + 1;
/** As good as never, but if there is no other way it goes there. */
const BLOCKED = 1e4;
/** How far clear of a rock it stays, across the road. */
const CLEAR = 1;

/** Where across the road a line is, at a place along it. */
export function zAt(line: Line, x: number): number {
  const right = line.at(-1)!.x >= line[0].x;
  const next = line.findIndex((p) => (right ? p.x >= x : p.x <= x));
  if (next <= 0) return next ? line.at(-1)!.z : line[0].z;
  const [a, b] = [line[next - 1], line[next]];
  return a.x === b.x ? b.z : a.z + ((b.z - a.z) * (x - a.x)) / (b.x - a.x);
}

/**
 * From where the horse is to `to`, as near to `z` across the road as the rocks allow. `into` is one it does not see. If it
 * is off the screen it may begin anywhere across the road.
 */
export function findWay(state: SimState, horse: Fighter, { to, z, into = null, free = false }: { to: number; z: number; into?: number | null; free?: boolean }): Line {
  const { width, depth } = fighters.get(horse.def).size;
  const rocks = rocksOf(state).filter((r) => r.id !== into).map(boxOfThing);
  const dir = to < horse.x ? -1 : 1;
  const stops = Math.max(1, Math.ceil(Math.abs(to - horse.x) / GRID.along));
  const xs = Array.from({ length: stops + 1 }, (_, i) => (i === stops ? to : horse.x + dir * i * GRID.along));
  // The least it costs to be in each row, after what it costs to be there now.
  const add = (costs: Float64Array, x: number) => {
    for (let row = 0; row < ROWS; row++) costs[row] += Math.abs(row * GRID.across - z);
    for (const r of rocks) {
      if (x <= r.x0 - width / 2 - GRID.along || x >= r.x1 + width / 2 + GRID.along) continue;
      const [low, high] = [r.z0 - depth / 2 - CLEAR, r.z1 + depth / 2 + CLEAR];
      for (let row = 0; row < ROWS; row++) if (row * GRID.across > low && row * GRID.across < high) costs[row] += BLOCKED;
    }
  };
  let costs = new Float64Array(ROWS);
  if (!free) costs.fill(Infinity)[Math.round(horse.z / GRID.across)] = 0;
  add(costs, xs[0]);
  const came: Uint8Array[] = [];
  for (let i = 1; i < xs.length; i++) {
    const next = new Float64Array(ROWS);
    const from = new Uint8Array(ROWS);
    for (let row = 0; row < ROWS; row++) {
      let [best, least] = [row, costs[row]];
      for (let to = Math.max(0, row - GRID.aside); to <= Math.min(ROWS - 1, row + GRID.aside); to++) {
        const cost = costs[to] + Math.abs(to - row);
        if (cost < least) [best, least] = [to, cost];
      }
      from[row] = best;
      next[row] = least;
    }
    add(next, xs[i]);
    costs = next;
    came.push(from);
  }
  let row = costs.indexOf(Math.min(...costs));
  const rows = [row];
  for (const from of came.toReversed()) rows.push((row = from[row]));
  rows.reverse();
  const places = xs.map((x, i) => ({ x, z: rows[i] * GRID.across }));
  // Only where it turns.
  return places.filter((p, i) => i === 0 || i === places.length - 1 || Math.abs((p.z - places[i - 1].z) * (places[i + 1].x - p.x) - (places[i + 1].z - p.z) * (p.x - places[i - 1].x)) > 0.01);
}
