// Where something will fly, drawn on the road while it is made ready (`MissileDef.shows`). Only a picture: it follows the
// rules of `src/sim/missiles.ts`, down to the rock that will stop it.
import { missiles } from '../../data/missiles';
import { ROAD, VIEW } from '../../data/tuning';
import { boxOfThing, rocksOf } from '../../sim/rocks';
import type { Fighter } from '../../sim/types';
import { strikeNow } from '../rig/motion';
import type { RoadFrame } from '../types';
import { project } from '../view';

/** Steps before it flies that its way is drawn whole: that is the time to roll. */
const LAST = 14;

export function drawAims(frame: RoadFrame): void {
  for (const f of frame.state.fighters) if (f.action.kind === 'attack') drawAim(frame, f);
}

function drawAim({ ctx, state, camera, time, options }: RoadFrame, f: Fighter): void {
  const now = strikeNow(f);
  const make = now?.def.makes?.find((m) => m.at > now.at && 'missile' in m && !m.aims && missiles.get(m.missile).shows);
  if (!now || !make || !('missile' in make)) return;
  const { size } = missiles.get(make.missile);
  const from = f.x + f.facing * make.x;
  const z = f.z + (make.z ?? 0);
  const side = f.facing > 0 ? camera.x + VIEW.width + ROAD.beyond : camera.x - ROAD.beyond;
  // As far as the first rock in its way.
  const stops = rocksOf(state).flatMap((rock) => {
    const box = boxOfThing(rock);
    const near = f.facing > 0 ? box.x0 : box.x1;
    return box.z0 < z + size.depth / 2 && box.z1 > z - size.depth / 2 && box.y1 > make.y && (near - from) * f.facing > -size.width ? [near] : [];
  });
  const to = stops.reduce((a, b) => ((b - a) * f.facing < 0 ? b : a), side);

  const share = now.at / make.at;
  const last = now.winding && (f.action.kind === 'attack' ? f.action.windup - now.step <= LAST : false);
  const [a, b] = [project(camera, Math.min(from, to), 0, z), project(camera, Math.max(from, to), 0, z)];
  const wide = b.x - a.x;
  if (wide <= 0) return;
  ctx.fillStyle = `rgba(185, 242, 207, ${(0.08 + 0.16 * share).toFixed(2)})`;
  ctx.fillRect(a.x, a.y - 2, wide, 5);
  ctx.fillStyle = last ? '#f4fff8' : '#9fdcb8';
  if (last && (options.lessFlashing || (time >> 1) % 3 > 0)) return ctx.fillRect(a.x, a.y, wide, 1);
  // Dashes that run the way it will go.
  const run = options.lessFlashing ? 0 : ((time >> 1) % 12) * f.facing;
  for (let x = a.x - 12 + run; x < b.x; x += 12) {
    const [left, right] = [Math.max(a.x, x), Math.min(b.x, x + 6)];
    if (right > left) ctx.fillRect(left, a.y, right - left, 1);
  }
}
