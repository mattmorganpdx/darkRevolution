// Shapes with hard edges. The canvas's own paths and lines are smoothed, so anything not upright is to be drawn with these.
import type { Ctx } from './types';

export type Vec = readonly [x: number, y: number];

/** Fills a polygon, whole pixels only. */
export function fillPolygon(ctx: Ctx, points: readonly Vec[], colour: string): void {
  ctx.fillStyle = colour;
  const ys = points.map(([, y]) => y);
  for (let y = Math.round(Math.min(...ys)); y < Math.round(Math.max(...ys)); y++) {
    const middle = y + 0.5;
    const cuts: number[] = [];
    points.forEach(([x0, y0], i) => {
      const [x1, y1] = points[(i + 1) % points.length];
      if (y0 <= middle !== y1 <= middle) cuts.push(x0 + ((middle - y0) / (y1 - y0)) * (x1 - x0));
    });
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const [from, to] = [Math.round(cuts[i]), Math.round(cuts[i + 1])];
      if (to > from) ctx.fillRect(from, y, to - from, 1);
    }
  }
}

/** A line of whole pixels, `thick` across. */
export function drawLine(ctx: Ctx, [x0, y0]: Vec, [x1, y1]: Vec, colour: string, thick = 1): void {
  ctx.fillStyle = colour;
  const steps = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  const half = Math.floor(thick / 2);
  for (let i = 0; i <= steps; i++) ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / steps) - half, Math.round(y0 + ((y1 - y0) * i) / steps) - half, thick, thick);
}

/** The outline of a box, inside its edges. */
export function outline(ctx: Ctx, x: number, y: number, width: number, height: number, colour: string): void {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, width, 1);
  ctx.fillRect(x, y + height - 1, width, 1);
  ctx.fillRect(x, y, 1, height);
  ctx.fillRect(x + width - 1, y, 1, height);
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Whether a pixel is on, for `share` of them on in all: an even pattern of dots, as on an old screen. */
export const dithered = (x: number, y: number, share: number): boolean => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < share;
