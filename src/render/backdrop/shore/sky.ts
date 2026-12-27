// Everything far away: the sky, the sea, the smoke, and what walks behind the smoke.
import { rngOf } from '../../../core/rng';
import { clamp } from '../../rig/pose';
import { VIEW } from '../../../data/tuning';
import { dithered } from '../../pixels';
import { brushOn, canvasOf, sheet, type Sheet } from '../sheet';
import { S } from './colours';

/** Where the sea meets the sky. */
export const HORIZON = 134;

const word = (hex: string, alpha = 255) => ((alpha << 24) | (parseInt(hex.slice(5, 7), 16) << 16) | (parseInt(hex.slice(3, 5), 16) << 8) | parseInt(hex.slice(1, 3), 16)) >>> 0;

/** A canvas filled a pixel at a time, all at once: null leaves one empty. Many times quicker than as many small boxes. */
export function pixelsOf(width: number, height: number, colourAt: (x: number, y: number) => string | null): CanvasRenderingContext2D {
  const ctx = canvasOf(width, height);
  const image = ctx.createImageData(ctx.canvas.width, ctx.canvas.height);
  const words = new Uint32Array(image.data.buffer);
  const known = new Map<string, number>();
  for (let y = 0, i = 0; y < ctx.canvas.height; y++) for (let x = 0; x < ctx.canvas.width; x++, i++) {
    const colour = colourAt(x, y);
    if (!colour) continue;
    let is = known.get(colour);
    if (is === undefined) known.set(colour, (is = word(colour)));
    words[i] = is;
  }
  ctx.putImageData(image, 0, 0);
  return ctx;
}

/** Near black above, down to a hot band. The sun is only just up, small and pale. */
export function paintSky(): Sheet {
  const ctx = pixelsOf(VIEW.width, HORIZON + 8, (x, y) => {
    const at = Math.min(S.sky.length - 1.001, Math.min(1, y / (HORIZON - 4)) ** 1.5 * (S.sky.length - 1));
    const step = Math.floor(at);
    return S.sky[step + (dithered(x, y, at - step) ? 1 : 0)];
  });
  const { rect, rng } = brushOn(ctx, 3);
  for (let i = 0; i < 24; i++) rect(rng.int(VIEW.width), rng.int(30), 1, 1, '#7a4a5a');
  const [sx, sy, r] = [132, HORIZON - 12, 13];
  for (let y = -r; y <= r; y++) {
    if (y > 1 && y % 4 === 0) continue;
    const half = Math.round(Math.sqrt(r * r - y * y));
    rect(sx - half, sy + y, half * 2, 1, S.sun);
  }
  return { canvas: ctx.canvas, y: 0, speed: 0 };
}

/** Long low clouds, lit underneath. */
export const paintClouds = (length: number): Sheet =>
  sheet({ length, speed: 0.015, y: 14, height: 92, seed: 6 }, ({ rect, rng }, width) => {
    for (let i = 0; i < 20; i++) {
      const [x, y, long] = [rng.int(width), 4 + rng.int(76), 70 + rng.int(150)];
      const rows = 2 + rng.int(3);
      for (let row = 0; row < rows; row++) {
        const [inset, end] = [rng.int(long / 3), rng.int(long / 3)];
        rect(x + inset, y + row, long - inset - end, 1, row === rows - 1 && y > 26 ? S.cloudLit : S.cloud);
      }
    }
  });

/** The sea, still as oil. What glitters on it is drawn as it moves (`index.ts`). */
export function paintSea(): Sheet {
  const ctx = pixelsOf(VIEW.width, 40, (x, y) => {
    const share = y / 40;
    return dithered(x, y, 0.55 - share * 4) ? S.sky[6] : dithered(x, y, 1.4 - share * 2) ? S.sea : S.seaDark;
  });
  return { canvas: ctx.canvas, y: HORIZON, speed: 0 };
}

/** A bank of smoke, the same at both ends, so that it can drift for ever: billows on billows, `thick` of it in all. */
export function paintSmoke(seed: number, high: number, thick: number, size: number): HTMLCanvasElement {
  const long = VIEW.width;
  const rng = rngOf({ rng: seed });
  // From the back to the front, and from the top down.
  const billows = Array.from({ length: Math.round(2700 / size) }, () => {
    const up = rng.float() ** 2.6;
    return { x: rng.float() * long, y: high * (0.96 - up * 0.6), r: size * (0.5 + rng.float() * 0.75) * (1.25 - up * 0.75) };
  }).sort((a, b) => a.y - b.y);
  // How far down on the foremost billow each place is, -1 to 1.
  const down = new Float32Array(long * high).fill(NaN);
  for (const { x, y, r } of billows) for (let v = Math.max(0, Math.ceil(y - r)); v < Math.min(high, y + r); v++) {
    const half = Math.sqrt(r * r - (v - y) ** 2);
    for (let u = Math.ceil(x - half); u < x + half; u++) down[v * long + ((u + long) % long)] = (v - y) / r;
  }
  return pixelsOf(long, high, (x, y) => {
    const low = down[y * long + x];
    if (Number.isNaN(low)) return null;
    // Thin at its top, and thin again towards the sea.
    const share = thick * clamp((y / high) * 1.9) * clamp((high - y) / (high * 0.28));
    if (!dithered(x, y, share)) return null;
    // The sun is behind it and low: each billow is lit along its lower edge, and dark on top.
    return low > 0.5 && dithered(x + 1, y, (low - 0.5) * 1.3) ? S.smokeLit : dithered(x + 1, y + 2, 0.45 - low * 0.7) ? S.smokeDark : S.smoke;
  }).canvas;
}

// ---- What walks behind it

/** How far a place is inside a bar from a to b, `ra` and `rb` thick. */
function inside(x: number, y: number, [ax, ay]: readonly [number, number], [bx, by]: readonly [number, number], ra: number, rb: number): number {
  const [dx, dy] = [bx - ax, by - ay];
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
  return ra + (rb - ra) * t - Math.hypot(x - ax - dx * t, y - ay - dy * t);
}

export const VAST = { width: 300, height: HORIZON + 6, levels: 4, strides: 5 };
/** How dark it is, in squares of so many pixels: it has no edge to be sharp at, and it must be ready within a frame. */
const COARSE = 3;
const [ACROSS, DOWN] = [Math.ceil(VAST.width / COARSE), Math.ceil(VAST.height / COARSE)];
const darkness = new Map<string, Float32Array>();
const drawn = new Map<string, HTMLCanvasElement>();

const kept = <T>(all: Map<string, T>, id: string, make: () => T): T => {
  if (!all.has(id)) all.set(id, make());
  return all.get(id)!;
};

/** Two legs, a tail, and a belly that goes up out of the picture. Less of it towards every edge, and towards the ground. */
function darknessOf(stride: number, size: number): Float32Array {
  const s = 1 + size * 0.18;
  const t = stride / (VAST.strides - 1);
  const [pace, lifted] = [(t - 0.5) * 34, Math.sin(t * Math.PI) * 9];
  const dark = new Float32Array(ACROSS * DOWN);
  for (let v = 0; v < DOWN; v++) for (let u = 0; u < ACROSS; u++) {
    const [x, y] = [((u + 0.5) * COARSE - VAST.width / 2) / s, ((v + 0.5) * COARSE - VAST.height) / s];
    const leg = (dx: number, up: number) => Math.max(inside(x, y, [dx * 0.3, -110], [dx + 5, -58], 25, 18), inside(x, y, [dx + 5, -58], [dx - 1, -12 - up], 17, 13), inside(x, y, [dx - 5, -6 - up], [dx + 14, -4 - up], 9, 7));
    const deep = Math.max(inside(x, y, [-34, -138], [44, -150], 46, 42), inside(x, y, [-40, -128], [-128, -46], 25, 9), leg(pace, lifted), leg(-pace, 0));
    dark[v * ACROSS + u] = clamp(deep / 17) * (0.55 + 0.45 * clamp(-y / 90)) * 0.72;
  }
  return dark;
}

/**
 * Only a darkness in the smoke. `level` is how much of it is seen, `stride` how far one leg has come past the other,
 * both in a few whole steps. Painted once each.
 */
export const vastShape = (level: number, stride: number, size: number): HTMLCanvasElement =>
  kept(drawn, `${level},${stride},${size}`, () => {
    const dark = kept(darkness, `${stride},${size}`, () => darknessOf(stride, size));
    return pixelsOf(VAST.width, VAST.height, (x, y) => (dithered(x, y, dark[Math.floor(y / COARSE) * ACROSS + Math.floor(x / COARSE)] * (level / VAST.levels)) ? S.vast : null)).canvas;
  });
