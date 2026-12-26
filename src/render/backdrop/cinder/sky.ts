import { VIEW } from '../../../data/tuning';
import { dithered } from '../../pixels';
import { brushOn, canvasOf, haze, rim, sheet, type Brush, type Sheet } from '../sheet';
import { C } from './colours';

/** Where the land meets the sky. */
export const HORIZON = 132;

/** Violet above, down to a band of orange, in dots. */
export function paintSky(): Sheet {
  const ctx = canvasOf(VIEW.width, HORIZON + 20);
  const { rect, rng } = brushOn(ctx, 11);
  const { height } = ctx.canvas;
  for (let y = 0; y < height; y++) {
    // The colours crowd together towards the horizon.
    const at = Math.min(C.sky.length - 1.001, (Math.min(1, y / (HORIZON - 6)) ** 1.35) * (C.sky.length - 1));
    const step = Math.floor(at);
    rect(0, y, VIEW.width, 1, C.sky[step]);
    for (let x = 0; x < VIEW.width; x++) if (dithered(x, y, at - step)) rect(x, y, 1, 1, C.sky[step + 1]);
  }
  for (let i = 0; i < 46; i++) rect(rng.int(VIEW.width), rng.int(46), 1, 1, rng.chance(0.3) ? '#b9a9c9' : '#5d4a75');
  // The sun, half gone, in bars.
  const [sx, sy, r] = [318, HORIZON - 16, 21];
  for (let y = -r; y <= r; y++) {
    if (y > 2 && y % 5 === 0) continue;
    const half = Math.round(Math.sqrt(r * r - y * y));
    rect(sx - half, sy + y, half * 2, 1, y < -6 ? '#ffd98c' : C.sun);
  }
  return { canvas: ctx.canvas, y: 0, speed: 0 };
}

/** Long torn clouds, lit from below. */
export const paintClouds = (length: number): Sheet =>
  sheet({ length, speed: 0.02, y: 20, height: 90, seed: 5 }, ({ rect, rng }, width) => {
    for (let i = 0; i < 22; i++) {
      const [x, y, long] = [rng.int(width), 6 + rng.int(70), 40 + rng.int(110)];
      const rows = 2 + rng.int(4);
      for (let row = 0; row < rows; row++) {
        const [inset, end] = [rng.int(long / 3), rng.int(long / 3)];
        rect(x + inset, y + row, long - inset - end, 1, row === rows - 1 ? (y > 34 ? C.cloudLit : '#5f2a4c') : C.cloud);
      }
    }
  });

/** A line of hills. `rough` is how quickly it goes up and down. */
function ridge({ rect, rng }: Brush, width: number, height: number, base: number, high: number, rough: number, colour: string): void {
  const waves = Array.from({ length: 5 }, (_, i) => ({ size: high / (i + 1), turn: (rough * (i + 1) * (0.7 + rng.float() * 0.6)) / 100, from: rng.float() * 7 }));
  for (let x = 0; x < width; x++) {
    const y = Math.round(base - waves.reduce((sum, w) => sum + w.size * (0.5 + 0.5 * Math.sin(x * w.turn + w.from)), 0) / 2);
    rect(x, y, 1, height - y, colour);
  }
}

/** The far hills, and on them the tower of the Marrow Crown. */
export const paintFarHills = (length: number): Sheet =>
  sheet({ length, speed: 0.035, y: 26, height: 116, seed: 21 }, (b, width) => {
    ridge(b, width, 116, 104, 26, 2.4, C.hillFar);
    haze(b, 70, 116, C.sky[6], 0.55);
    crownTower(b, 398, 92);
    rim(b, C.sky[7], 0.7);
  });

/** Leaning, too tall, with a crown of broken bones on it and one cold light. */
function crownTower({ rect, poly }: Brush, x: number, foot: number): void {
  poly([[x - 13, foot + 8], [x - 8, foot - 24], [x - 6, foot - 60], [x + 6, foot - 60], [x + 9, foot - 24], [x + 16, foot + 8]], C.tower);
  poly([[x - 24, foot + 8], [x - 21, foot - 18], [x - 17, foot - 26], [x - 13, foot - 18], [x - 11, foot + 8]], C.tower);
  poly([[x + 14, foot + 8], [x + 16, foot - 30], [x + 19, foot - 40], [x + 22, foot - 30], [x + 25, foot + 8]], C.tower);
  rect(x + 8, foot - 30, 9, 3, C.tower);
  rect(x - 9, foot - 62, 18, 4, C.tower);
  for (const [at, up, lean] of [[-9, 12, -4], [-4, 17, -1], [1, 15, 1], [6, 19, 4]]) poly([[x + at, foot - 61], [x + at + lean, foot - 61 - up], [x + at + 4, foot - 61]], C.tower);
  rect(x - 1, foot - 52, 2, 5, '#b9f2cf');
  rect(x - 1, foot - 28, 1, 3, '#7fae95');
  rect(x + 18, foot - 26, 1, 2, '#7fae95');
}

export const paintNearHills = (length: number): Sheet =>
  sheet({ length, speed: 0.1, y: 84, height: 62, seed: 34 }, (b, width) => {
    ridge(b, width, 62, 46, 24, 3.2, C.hillNear);
    // Burned woods along the top.
    for (let i = 0; i < width / 5; i++) {
      const [x, up] = [b.rng.int(width), 3 + b.rng.int(8)];
      if (Math.sin(x / 37) > 0) b.rect(x, 40 - up - 6 * Math.sin(x / 50), 1, up + 12, C.hillNear);
    }
    haze(b, 24, 62, '#6e3048', 0.5);
    rim(b, C.rimFar, 0.55);
  });
