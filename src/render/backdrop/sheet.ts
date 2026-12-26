import { rngOf, type Rng } from '../../core/rng';
import { VIEW } from '../../data/tuning';
import { dithered, fillPolygon, type Vec } from '../pixels';
import type { Camera, Ctx } from '../types';

/** A strip of the backdrop painted once and slid along: `speed` 1 goes with the road, 0 stands still. */
export interface Sheet {
  canvas: HTMLCanvasElement;
  /** Its top, on the picture. */
  y: number;
  speed: number;
}

/** Shapes in one colour, whole pixels only. `s` scales everything, for what comes nearer. */
export interface Brush {
  ctx: Ctx;
  rng: Rng;
  rect(x: number, y: number, width: number, height: number, colour: string): void;
  poly(points: readonly Vec[], colour: string): void;
}

export function brushOn(ctx: Ctx, seed: number, s = 1): Brush {
  return {
    ctx,
    rng: rngOf({ rng: seed }),
    rect(x, y, width, height, colour) {
      ctx.fillStyle = colour;
      const [left, top] = [Math.round(x * s), Math.round(y * s)];
      ctx.fillRect(left, top, Math.round((x + width) * s) - left, Math.round((y + height) * s) - top);
    },
    poly: (points, colour) => fillPolygon(ctx, s === 1 ? points : points.map(([x, y]): Vec => [x * s, y * s]), colour),
  };
}

export function canvasOf(width: number, height: number): Ctx {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  return canvas.getContext('2d')!;
}

/** Paints a strip long enough for a road of `length`. y in `paint` is from the top of the strip. */
export function sheet({ length, speed, y, height, seed }: { length: number; speed: number; y: number; height: number; seed: number }, paint: (brush: Brush, width: number) => void): Sheet {
  const width = Math.ceil((length - VIEW.width) * speed) + VIEW.width;
  const ctx = canvasOf(width, height);
  paint(brushOn(ctx, seed), width);
  return { canvas: ctx.canvas, y, speed };
}

export function drawSheet(ctx: Ctx, { canvas, y, speed }: Sheet, camera: Camera): void {
  const from = Math.max(0, Math.min(canvas.width - VIEW.width, Math.round(camera.x * speed)));
  ctx.drawImage(canvas, from, 0, VIEW.width, canvas.height, camera.shakeX, y + camera.shakeY, VIEW.width, canvas.height);
}

/** Where on a strip something is to be painted to stand in the middle of the picture when a place on the road does. */
export const onSheet = (x: number, speed: number): number => x * speed + (VIEW.width / 2) * (1 - speed);

/** Where on the picture something on a strip is now. */
export const fromSheet = (x: number, speed: number, camera: Camera): number => x - Math.round(camera.x * speed) + camera.shakeX;

/** A line of light along every edge that has the sky above it. */
export function rim({ ctx }: Brush, colour: string, chance = 1, seed = 1): void {
  const { width, height } = ctx.canvas;
  const { data } = ctx.getImageData(0, 0, width, height);
  const rng = rngOf({ rng: seed });
  const solid = (x: number, y: number) => data[(y * width + x) * 4 + 3] > 0;
  ctx.fillStyle = colour;
  for (let x = 0; x < width; x++) for (let y = 1; y < height; y++) if (solid(x, y) && !solid(x, y - 1) && (chance === 1 || rng.chance(chance))) ctx.fillRect(x, y, 1, 1);
}

/** Haze gathering towards the foot of a strip, over what is painted there already. */
export function haze({ ctx }: Brush, from: number, to: number, colour: string, most = 0.7): void {
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = colour;
  for (let y = from; y < to; y++) for (let x = 0; x < ctx.canvas.width; x++) if (dithered(x, y, (most * (y - from)) / (to - from))) ctx.fillRect(x, y, 1, 1);
  ctx.globalCompositeOperation = 'source-over';
}
