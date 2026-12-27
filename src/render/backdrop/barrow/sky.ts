import { VIEW } from '../../../data/tuning';
import { dithered, drawLine, type Vec } from '../../pixels';
import { brushOn, canvasOf, haze, rim, sheet, type Brush, type Sheet } from '../sheet';
import { M } from './colours';

export const HORIZON = 136;
/** The ridge nearest the road is where the rider is seen. */
export const RIDGE = { speed: 0.1, y: 88, height: 70 };

export function paintSky(): Sheet {
  const ctx = canvasOf(VIEW.width, HORIZON + 24);
  const { rect, rng } = brushOn(ctx, 41);
  const { height } = ctx.canvas;
  const [mx, my, r] = [352, 44, 17];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < VIEW.width; x++) {
      // Lighter towards the land, and round the moon.
      const round = Math.max(0, 1 - Math.hypot(x - mx, (y - my) * 1.2) / 130) ** 2;
      const at = Math.min(M.sky.length - 1.001, (Math.min(1, y / HORIZON) ** 1.5 * 0.86 + round * 0.45) * (M.sky.length - 1));
      const step = Math.floor(at);
      rect(x, y, 1, 1, M.sky[step + (dithered(x, y, at - step) ? 1 : 0)]);
    }
  }
  for (let i = 0; i < 70; i++) {
    const [x, y] = [rng.int(VIEW.width), rng.int(84)];
    if (Math.hypot(x - mx, y - my) > 46) rect(x, y, 1, 1, rng.chance(0.25) ? '#d6e4ee' : M.star);
  }
  // A moon a few days short of full.
  for (let y = -r; y <= r; y++) {
    const half = Math.round(Math.sqrt(r * r - y * y));
    const shade = Math.round(half * 0.62);
    rect(mx - half, my + y, half * 2, 1, M.moon);
    rect(mx - half, my + y, half - shade, 1, M.moonDim);
  }
  for (const [dx, dy, w, h] of [[3, -8, 5, 3], [-4, 1, 6, 4], [6, 5, 4, 2], [-1, 9, 3, 2]]) rect(mx + dx, my + dy, w, h, M.moonDim);
  return { canvas: ctx.canvas, y: 0, speed: 0 };
}

/** Long and flat, lit from above. */
export const paintClouds = (length: number): Sheet =>
  sheet({ length, speed: 0.02, y: 24, height: 90, seed: 6 }, ({ rect, rng }, width) => {
    for (let i = 0; i < 15; i++) {
      const [x, y, long] = [rng.int(width), 8 + rng.int(70), 70 + rng.int(150)];
      const rows = 2 + rng.int(3);
      for (let row = 0; row < rows; row++) {
        const [inset, end] = [rng.int(long / 3), rng.int(long / 3)];
        rect(x + inset, y + row, long - inset - end, 1, row === 0 ? M.cloudLit : M.cloud);
      }
    }
  });

function ridge({ rect, rng }: Brush, width: number, height: number, base: number, high: number, rough: number, colour: string): (x: number) => number {
  const waves = Array.from({ length: 4 }, (_, i) => ({ size: high / (i + 1), turn: (rough * (i + 1) * (0.7 + rng.float() * 0.6)) / 100, from: rng.float() * 7 }));
  const top = (x: number) => Math.round(base - waves.reduce((sum, w) => sum + w.size * (0.5 + 0.5 * Math.sin(x * w.turn + w.from)), 0) / 2);
  for (let x = 0; x < width; x++) rect(x, top(x), 1, height - top(x), colour);
  return top;
}

/** The same tower that stands over the Cinder Road, farther off, with its light. */
export const paintFarHills = (length: number): Sheet =>
  sheet({ length, speed: 0.035, y: 60, height: 90, seed: 25 }, (b, width) => {
    const { rect, poly } = b;
    ridge(b, width, 90, 74, 26, 1.7, M.hillFar);
    const [x, foot] = [150, 62];
    poly([[x - 8, foot + 8], [x - 4, foot - 26], [x + 4, foot - 26], [x + 10, foot + 8]], M.tower);
    for (const [at, up, lean] of [[-5, 7, -2], [-1, 10, 0], [3, 8, 3]]) poly([[x + at, foot - 25], [x + at + lean, foot - 25 - up], [x + at + 3, foot - 25]], M.tower);
    rect(x - 1, foot - 20, 1, 3, M.lantern);
    haze(b, 46, 90, M.sky[5], 0.55);
    rim(b, M.rimFar, 0.6);
  });

/** Mounds and small stones along the top of it, against the sky. */
export const paintRidge = (length: number): Sheet =>
  sheet({ length, ...RIDGE, seed: 38 }, (b, width) => {
    const { rect, poly, rng } = b;
    const top = ridge(b, width, RIDGE.height, 44, 18, 2.4, M.hillNear);
    for (let x = 24; x < width; x += 34 + rng.int(60)) {
      const y = top(x);
      if (rng.chance(0.4)) poly([[x - 22, y + 6], [x - 12, y - 5], [x, y - 8], [x + 12, y - 5], [x + 22, y + 6]], M.hillNear);
      else for (let i = 0; i < 1 + rng.int(3); i++) rect(x + i * 7, top(x + i * 7) - 5 - rng.int(5), 3, 14, M.hillNear);
    }
    haze(b, 34, RIDGE.height, M.sky[4], 0.6);
    rim(b, M.rim, 0.7);
  });

/** Somebody on a horse with a lance, all black. His eyes and the horse's are lit. Faces left, down on the road. `s` is how near he is. */
export function paintRider(s: number): HTMLCanvasElement {
  const ctx = canvasOf(64 * s, 58 * s);
  const { rect, poly } = brushOn(ctx, 3, s);
  const c = M.black;
  const line = (a: Vec, b: Vec, thick: number) => drawLine(ctx, [a[0] * s, a[1] * s], [b[0] * s, b[1] * s], c, Math.max(1, Math.round(thick * s)));
  poly([[17, 30], [24, 27], [40, 28], [47, 30], [48, 38], [42, 42], [22, 42], [17, 37]], c);
  // The neck, and a long head bent down.
  poly([[17, 36], [10, 24], [11, 18], [16, 17], [24, 29]], c);
  poly([[12, 17], [15, 20], [7, 30], [3, 30], [3, 27]], c);
  rect(13, 14, 2, 4, c);
  for (const [x, knee] of [[19, -1], [24, 1], [40, -1], [45, 2]]) {
    line([x, 40], [x + knee, 48], 3);
    line([x + knee, 48], [x, 57], 2);
  }
  poly([[46, 30], [53, 36], [54, 48], [50, 52], [50, 40], [45, 36]], c);
  // The rider, and what is left of a cloak.
  poly([[26, 30], [27, 14], [36, 14], [40, 32], [46, 38], [34, 34]], c);
  poly([[27, 14], [27, 7], [30, 4], [34, 5], [36, 9], [35, 14]], c);
  line([21, 27], [21, 2], 1);
  poly([[19, 7], [21.5, 0], [24, 7]], c);
  line([21, 22], [30, 18], 2);
  rim(brushOn(ctx, 4), M.rim, 0.5);
  ctx.fillStyle = M.lanternHot;
  ctx.fillRect(Math.round(28 * s), Math.round(9 * s), 2, 1);
  ctx.fillStyle = M.lantern;
  ctx.fillRect(Math.round(9 * s), Math.round(22 * s), 1, 1);
  return ctx.canvas;
}
