// Rocks: things nobody walks through (`ThingDef.solid`). `step.ts` stops everybody at them, and steers every mind round
// them, so no mind has to know of them. Bots ask `goRound` for themselves.
import type { Axis } from '../core/types';
import { fighters } from '../data/fighters';
import { things } from '../data/things';
import { ROAD, VIEW } from '../data/tuning';
import { endOfRoad } from './bounds';
import type { WorldBox } from './boxes';
import type { Fighter, SimState, Thing, World } from './types';

export function boxOfThing({ thing, x, z }: Pick<Thing, 'thing' | 'x' | 'z'>): WorldBox {
  const { width, height, depth } = things.get(thing).size;
  return { x0: x - width / 2, x1: x + width / 2, y0: 0, y1: height, z0: z - depth / 2, z1: z + depth / 2 };
}

export const rocksOf = (state: Readonly<SimState>): Thing[] => state.things.filter((t) => things.get(t.thing).solid);

/** A rock in the way of the middle of a body: as much larger as the body is wide, so that the body is only a point. */
interface Block {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
/** Bodies that only touch do not overlap, whatever is lost in the sums. */
const TOUCH = 0.01;

function blockOf(f: Readonly<Fighter>, rock: Thing): Block {
  const { width, depth } = fighters.get(f.def).size;
  const box = boxOfThing(rock);
  return { x0: box.x0 - width / 2, x1: box.x1 + width / 2, z0: box.z0 - depth / 2, z1: box.z1 + depth / 2 };
}
const within = (b: Block, x: number, z: number): boolean => x > b.x0 + TOUCH && x < b.x1 - TOUCH && z > b.z0 + TOUCH && z < b.z1 - TOUCH;

/** Those who are coming in, or down for good, are not stopped. Nor is one in the air or in the saddle, nor a horse at a trot, which knows its own way round. Nor is a giant, who stands on legs. */
const isStopped = (f: Readonly<Fighter>): boolean => !['enter', 'dead', 'pile', 'ride', 'thrown', 'trot', 'cling'].includes(f.action.kind) && !fighters.get(f.def).bodiless;

/** Pixels a step at which one who is inside a rock, having come in there or been thrown, is let out of it. */
const OUT = 2;

/** Holds a fighter who has just moved from `was` out of every rock. Gives back the rock that stopped it on its way along the road, if one did. */
export function stopAtRocks(state: SimState, f: Fighter, was: { x: number; z: number }): Thing | null {
  if (!isStopped(f)) return null;
  let stopped: Thing | null = null;
  for (const rock of rocksOf(state)) {
    const b = blockOf(f, rock);
    if (!within(b, f.x, f.z)) continue;
    if (within(b, was.x, was.z)) {
      const ways = [{ by: f.x - b.x0, x: -1, z: 0 }, { by: b.x1 - f.x, x: 1, z: 0 }, ...(b.z0 >= 0 ? [{ by: f.z - b.z0, x: 0, z: -1 }] : []), ...(b.z1 <= ROAD.depth ? [{ by: b.z1 - f.z, x: 0, z: 1 }] : [])];
      const way = ways.reduce((a, c) => (c.by < a.by ? c : a));
      f.x += way.x * Math.min(OUT, way.by);
      f.z += way.z * Math.min(OUT, way.by);
      continue;
    }
    if (within(b, f.x, was.z)) {
      f.x = was.x < rock.x ? b.x0 : b.x1;
      stopped = rock;
    } else f.z = was.z < rock.z ? b.z0 : b.z1;
  }
  return stopped;
}

/** As good as beside it. */
const NEAR = 3;
/** From this near, in pixels along the road and across it, a rock is walked round. */
const SEES = { x: 40, z: 16 };

/**
 * The way to walk so as to get past any rock: the way that was wanted, unless one is in it. `goal` is where it leads, if
 * that is known: a rock beyond it is in nobody's way.
 */
export function goRound({ state, stage }: Pick<World, 'state' | 'stage'>, f: Readonly<Fighter>, want: { moveX: Axis; moveZ: Axis }, goal?: Readonly<{ x: number; z: number }> | null): { moveX: Axis; moveZ: Axis } {
  let { moveX, moveZ } = want;
  if (!moveX && !moveZ) return want;
  for (const rock of rocksOf(state)) {
    const b = blockOf(f, rock);
    // Whoever backs away from their goal, to have room to strike, does not go round for it: they stand where the rock lets them.
    if (goal && moveX && Math.sign(goal.x - f.x) === -moveX && f.z > b.z0 - NEAR && f.z < b.z1 + NEAR && (moveX > 0 ? f.x <= b.x0 + TOUCH && f.x > b.x0 - NEAR : f.x >= b.x1 - TOUCH && f.x < b.x1 + NEAR)) moveX = 0;
    // Along the road.
    if (moveX) {
      const gap = moveX > 0 ? b.x0 - f.x : f.x - b.x1;
      const passed = moveX > 0 ? f.x >= b.x1 : f.x <= b.x0;
      const before = goal ? Math.abs(goal.x - f.x) : Infinity;
      if (!passed && gap < SEES.x && Math.max(0, gap) < before) {
        const level = f.z > b.z0 + TOUCH && f.z < b.z1 - TOUCH;
        if (level) {
          const side = sideOf(f.z, rock.z, goal?.z, b.z0 >= 0, b.z1 <= ROAD.depth);
          moveZ = side;
          if (gap < 1.5) moveX = 0;
        } else if (moveZ && (moveZ > 0 ? f.z <= b.z0 + TOUCH && f.z > b.z0 - NEAR : f.z >= b.z1 - TOUCH && f.z < b.z1 + NEAR)) moveZ = 0;
      }
    }
    // Across it.
    if (moveZ) {
      const gap = moveZ > 0 ? b.z0 - f.z : f.z - b.z1;
      const passed = moveZ > 0 ? f.z >= b.z1 : f.z <= b.z0;
      const before = goal ? Math.abs(goal.z - f.z) : Infinity;
      if (!passed && gap < SEES.z && Math.max(0, gap) < before) {
        const level = f.x > b.x0 + TOUCH && f.x < b.x1 - TOUCH;
        if (level) {
          const side = sideOf(f.x, rock.x, goal?.x, b.x0 > state.stage.scroll + ROAD.margin, b.x1 < Math.min(state.stage.scroll + VIEW.width, endOfRoad({ state, stage })) - ROAD.margin);
          moveX = side;
          if (gap < 1.5) moveZ = 0;
        } else if (moveX && (moveX > 0 ? f.x <= b.x0 + TOUCH && f.x > b.x0 - NEAR : f.x >= b.x1 - TOUCH && f.x < b.x1 + NEAR)) moveX = 0;
      }
    }
  }
  return { moveX, moveZ };
}

/** Which way round: the side its goal is on, or else the one it is nearer to, if there is room there. */
function sideOf(me: number, rock: number, goal: number | undefined, low: boolean, high: boolean): 1 | -1 {
  if (!low) return 1;
  if (!high) return -1;
  const by = goal !== undefined && Math.abs(goal - rock) > 14 ? goal : me;
  return by < rock ? -1 : 1;
}
