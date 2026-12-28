// His limbs: chains of knots laid along a bent line. The roots he walks on, and the bough he drags along the road.
import { ROAD } from '../../../data/tuning';
import { sizeNow } from '../../../sim';
import type { Patch } from '../../../sim/types';
import type { Vec } from '../../pixels';
import type { Ctx, RoadFrame } from '../../types';
import { NEAR_Y, project } from '../../view';
import { lay } from '../skarn/paint';
import type { Piece } from '../types';
import { bunchArt, COATS, knotArt, RIMMED } from './paint';

/** A place along a line bent once, at `by`. */
export const bent = (from: Vec, by: Vec, to: Vec, t: number): Vec => {
  const on = (n: 0 | 1) => (1 - t) ** 2 * from[n] + 2 * t * (1 - t) * by[n] + t * t * to[n];
  return [on(0), on(1)];
};

/** From one knot to the next, as a share of how thick the limb is there: as far apart as leaves its edge smooth. */
const APART = 0.5;

/** Room round a limb for its thickest knot. */
const ROOM = 17;
/** A limb is put together of a hundred knots, and then kept: it is bent the same way again in the next frame, or the next time he takes a step. */
const KEPT = 480;
const kept = new Map<string, CanvasRenderingContext2D>();

/** Knots from the thick end to the thin one. Places on the picture; how it is bent goes by steps of so many pixels, so that there are not too many ways. */
export function limb(ctx: Ctx, from: Vec, by: Vec, to: Vec, [thick, thin]: readonly [number, number], steps = 2): void {
  const even = (n: number) => Math.round(n / steps) * steps;
  const [bx, by_, tx, ty] = [even(by[0] - from[0]), even(by[1] - from[1]), even(to[0] - from[0]), even(to[1] - from[1])];
  const [left, top] = [Math.min(0, bx, tx) - ROOM, Math.min(0, by_, ty) - ROOM];
  const id = `${bx} ${by_} ${tx} ${ty} ${thick} ${thin}`;
  let on = kept.get(id);
  if (on) kept.delete(id);
  else {
    const [width, height] = [Math.max(0, bx, tx) + ROOM - left, Math.max(0, by_, ty) + ROOM - top];
    const oldest = kept.size >= KEPT ? kept.keys().next().value! : null;
    on = oldest === null ? document.createElement('canvas').getContext('2d')! : kept.get(oldest)!;
    if (oldest !== null) kept.delete(oldest);
    // This wipes it too.
    Object.assign(on.canvas, { width, height });
    paintLimb(on, [-left, -top], [bx - left, by_ - top], [tx - left, ty - top], thick, thin);
  }
  // The last used goes to the end.
  kept.set(id, on);
  ctx.drawImage(on.canvas, Math.round(from[0]) + left, Math.round(from[1]) + top);
}

function paintLimb(ctx: Ctx, from: Vec, by: Vec, to: Vec, thick: number, thin: number): void {
  const long = Math.hypot(by[0] - from[0], by[1] - from[1]) + Math.hypot(to[0] - by[0], to[1] - by[1]);
  const many = Math.max(2, Math.round(long / Math.max(3, ((thick + thin) / 2) * APART)));
  for (const [coat, share] of COATS) for (let i = 0; i <= many; i++) {
    const t = i / many;
    const [x, y] = bent(from, by, to, t);
    // Not quite even, or it would be a pipe.
    const size = thick + (thin - thick) * t + Math.sin(i * 1.3) * Math.min(0.7, thick * 0.1);
    const r = Math.max(2, Math.min(13, Math.round(size)));
    const aside = coat === 'rim' ? RIMMED : share * r;
    lay(ctx, knotArt(coat, r), Math.round(x - aside), Math.round(y - aside));
  }
}

/** The bough as it hangs: out of his crown, over the top of the picture, to a broom of leaves. `tip` is the middle of the broom. */
export function hangingBough(ctx: Ctx, side: -1 | 1, tip: Vec, time: number): void {
  const top: Vec = [tip[0] - side * 74, -22];
  limb(ctx, top, [tip[0] - side * 4, Math.min(20, tip[1] - 70)], tip, [10, 5]);
  for (let i = 0; i < 7; i++) {
    const turn = (i / 7) * Math.PI * 2 + 0.4;
    lay(ctx, bunchArt(i % 3 ? 1 : 0, i % 2), Math.round(tip[0] + Math.cos(turn) * 19 + Math.sin(time / 6 + i)), Math.round(tip[1] + Math.sin(turn) * 13));
  }
  lay(ctx, bunchArt(2), Math.round(tip[0]), Math.round(tip[1]));
}

/** Lying right across the road and dragged along it: the sim's patch says where (`src/render/props/patches.ts` asks for the picture). */
export function draggedBough({ ctx, camera, time }: RoadFrame, p: Patch, live: boolean): Piece[] {
  if (!live) return [];
  const size = sizeNow(p);
  const wide = size.is === 'strip' ? size.width : 34;
  const { x } = project(camera, p.x, 0, 0);
  // Which side of him it is on: the one it is dragged from.
  const side = -p.dir as -1 | 1;
  const pieces: Piece[] = [{ z: ROAD.depth + 0.4, draw() {
    const far = NEAR_Y - ROAD.depth + camera.shakeY;
    limb(ctx, [x - side * 76, -22], [x + side * 30, 40], [x, far - 6], [11, 8]);
  } }];
  // From the far edge to the near one, thinner as it comes.
  for (let i = 0; i < 8; i++) {
    const z = ROAD.depth - 3 - i * 8.4;
    pieces.push({ z, draw() {
      const foot = NEAR_Y - z + camera.shakeY;
      const dx = Math.round(Math.sin(i * 1.7 + time / 3) * 2 + side * (i % 3) * 3);
      if (i < 6) lay(ctx, knotArt('bark', 8 - i), x + dx, Math.round(foot - 9));
      lay(ctx, bunchArt(i % 3 === 0 ? 2 : 1, i % 2), x + dx - side * 5, Math.round(foot - 12));
      if (i % 2) lay(ctx, bunchArt(0, 1), x + dx + side * 13, Math.round(foot - 6));
      // Dust and leaves that it pushes before it.
      for (let k = 0; k < 3; k++) {
        const high = 3 + ((i * 7 + k * 5 + time * 2) % 13);
        ctx.fillStyle = k % 2 ? '#48693c' : '#8a7f70';
        ctx.fillRect(Math.round(x - side * (wide / 2 + 6 + k * 6 + ((time + i * 3) % 5))), Math.round(foot - high), 4 - k, 2);
      }
    } });
  }
  return pieces;
}
