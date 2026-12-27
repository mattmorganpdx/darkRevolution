// A black chain across the road, from the wall to an iron eye at the near edge, in pieces, so that people stand among them.
import { things } from '../../data/things';
import { ROAD, VIEW } from '../../data/tuning';
import type { Thing } from '../../sim/types';
import { hangChain } from '../links';
import type { RoadFrame } from '../types';
import { project } from '../view';
import type { Standing } from '.';

const PIECES = 8;
/** How high it is at the wall and at the near edge, and how low between them. */
const UP = { wall: 34, near: 5, sags: 5 };

/** What it holds open runs along it, as light: from the near edge to the wall. */
const RUNS = 90;

export function chainAcross({ ctx, camera, time }: RoadFrame, thing: Thing): Standing[] {
  const foot = project(camera, thing.x, 0, 0);
  if (foot.x < -40 || foot.x > VIEW.width + 40) return [];
  const hurt = (thing.health ?? 0) < (things.get(thing.thing).health ?? 0);
  const at = (t: number): readonly [number, number] => {
    const up = UP.near + (UP.wall - UP.near) * t ** 2 - UP.sags * Math.sin(t * Math.PI);
    const { x, y } = project(camera, thing.x, Math.max(2, up), t * ROAD.depth);
    // Once it is hit it shakes.
    return [x + (hurt ? Math.round(Math.sin(time * 0.9 + t * 9) * 1.4) : 0), y];
  };
  const pieces = Array.from({ length: PIECES }, (_, i): Standing => {
    const [from, to] = [i / PIECES, (i + 1) / PIECES];
    return {
      z: ROAD.depth * from,
      draw() {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        const under = project(camera, thing.x, 0, from * ROAD.depth);
        ctx.fillRect(under.x - 2, under.y - ROAD.depth / PIECES, 6, ROAD.depth / PIECES);
        hangChain(ctx, at(from), at(to), 0, 2);
        const t = ((time + 30) % RUNS) / RUNS;
        if (t < from || t >= to) return;
        const [x, y] = at(t);
        ctx.fillStyle = '#4fa0ff';
        ctx.fillRect(x - 3, y - 3, 7, 7);
        ctx.fillStyle = '#e4f6ff';
        ctx.fillRect(x - 1, y - 2, 3, 5);
      },
    };
  });
  return [...pieces, {
    z: -1,
    draw() {
      // The eye it is made fast to.
      ctx.fillStyle = '#0a080d';
      ctx.fillRect(foot.x - 7, foot.y - 5, 15, 8);
      ctx.fillStyle = '#3d3947';
      ctx.fillRect(foot.x - 6, foot.y - 4, 13, 5);
      ctx.fillStyle = '#8a869c';
      ctx.fillRect(foot.x - 6, foot.y - 4, 13, 1);
    },
  }];
}
