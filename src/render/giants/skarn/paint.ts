// Stone, painted once and a pixel at a time, onto a canvas that is then only moved about. A figure this large would cost
// far too much to put together every frame.
import { rngOf } from '../../../core/rng';
import type { Vec } from '../../pixels';
import type { Ctx } from '../../types';

const word = (hex: string): number => {
  const n = parseInt(hex.slice(1), 16);
  return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};
const words = new Map<string, number>();
const wordOf = (hex: string): number => {
  let is = words.get(hex);
  if (is === undefined) words.set(hex, (is = word(hex)));
  return is;
};

/** The same every time, 0 to 1. */
export function noise(x: number, y: number, seed = 0): number {
  let h = Math.imul((x | 0) ^ 0x9e3779b9, 374761393) + Math.imul((y | 0) + seed * 1013, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}
/** As `noise`, but smooth from place to place, `size` pixels across. */
export function lumps(x: number, y: number, size: number, seed = 0): number {
  const [u, v] = [x / size, y / size];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [s, t] = [u - i, v - j].map((n) => n * n * (3 - 2 * n));
  const mix = (a: number, b: number, k: number) => a + (b - a) * k;
  return mix(mix(noise(i, j, seed), noise(i + 1, j, seed), s), mix(noise(i, j + 1, seed), noise(i + 1, j + 1, seed), s), t);
}
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** From the darkest to the lightest. */
export const STONE = ['#0b0910', '#15121c', '#201c29', '#2d2836', '#3e3746', '#584e5c', '#7d6e78'] as const;
export const HOT = ['#173a94', '#2f74e8', '#6fb8ff', '#d4f0ff'] as const;
export const OUTLINE = '#070509';
/** The dawn on every edge that is turned to it. */
export const RIM = '#b8705e';

/** A picture whose places are given from a point of its own: x to the right, y up. */
export interface Slab {
  /** Null leaves what is there. */
  fill(points: readonly Vec[], colour: (x: number, y: number) => string | null): void;
  dot(x: number, y: number, colour: string): void;
  line(a: Vec, b: Vec, colour: string, thick?: number): void;
  has(x: number, y: number): boolean;
  /** A dark line round all of it, and light on the edges that look right and up. */
  edge(rim?: string | null): void;
}

export interface Art {
  canvas: HTMLCanvasElement;
  /** Its own point, from the top left corner. */
  x: number;
  y: number;
}

const made = new Map<string, Art>();
/** Paints `id` the first time it is asked for. `left`, `right`, `up` and `down` are how far it reaches from its point. */
export function art(id: string, [left, right, up, down]: readonly [number, number, number, number], paint: (slab: Slab) => void): Art {
  const known = made.get(id);
  if (known) return known;
  const [w, h] = [left + right, up + down];
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(w, h);
  const px = new Uint32Array(image.data.buffer);
  const put = (x: number, y: number, colour: string) => {
    const [u, v] = [Math.round(x) + left, up - 1 - Math.round(y)];
    if (u >= 0 && v >= 0 && u < w && v < h) px[v * w + u] = wordOf(colour);
  };
  paint({
    fill(points, colour) {
      const ys = points.map((p) => p[1]);
      for (let y = Math.max(-down, Math.round(Math.min(...ys))); y < Math.min(up, Math.round(Math.max(...ys))); y++) {
        const cuts: number[] = [];
        points.forEach(([x0, y0], i) => {
          const [x1, y1] = points[(i + 1) % points.length];
          if (y0 <= y + 0.5 !== y1 <= y + 0.5) cuts.push(x0 + ((y + 0.5 - y0) / (y1 - y0)) * (x1 - x0));
        });
        cuts.sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = Math.max(-left, Math.round(cuts[i])); x < Math.min(right, Math.round(cuts[i + 1])); x++) {
          const is = colour(x, y);
          if (is) put(x, y, is);
        }
      }
    },
    dot: put,
    line([x0, y0], [x1, y1], colour, thick = 1) {
      const steps = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let i = 0; i <= steps; i++) for (let a = 0; a < thick; a++) for (let b = 0; b < thick; b++) put(x0 + ((x1 - x0) * i) / steps + a - (thick - 1) / 2, y0 + ((y1 - y0) * i) / steps + b - (thick - 1) / 2, colour);
    },
    has: (x, y) => px[(up - 1 - Math.round(y)) * w + Math.round(x) + left] !== 0,
    edge(rim = RIM) {
      const was = px.slice();
      const at = (u: number, v: number) => u >= 0 && v >= 0 && u < w && v < h && was[v * w + u] !== 0;
      for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
        const i = v * w + u;
        if (was[i]) {
          if (rim && ((u + 1 < w && !at(u + 1, v)) || (v > 0 && !at(u, v - 1)))) px[i] = wordOf(rim);
        } else if (at(u - 1, v) || at(u + 1, v) || at(u, v - 1) || at(u, v + 1)) px[i] = wordOf(OUTLINE);
      }
    },
  });
  ctx.putImageData(image, 0, 0);
  const is = { canvas, x: left, y: up };
  made.set(id, is);
  return is;
}

const flats = new Map<string, HTMLCanvasElement>();
/** The same picture all in one colour, for a hit. */
function flatOf({ canvas }: Art, id: string, colour: string): HTMLCanvasElement {
  const known = flats.get(id);
  if (known) return known;
  const flat = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height });
  const ctx = flat.getContext('2d')!;
  ctx.drawImage(canvas, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, flat.width, flat.height);
  flats.set(id, flat);
  return flat;
}

export interface Laid {
  flip?: boolean;
  /** How far to the side it leans at so many pixels up. */
  lean?: (up: number) => number;
  /** All in this colour. `id` is the one it was painted under. */
  flat?: { id: string; colour: string } | null;
}
const SLICE = 5;

/** Puts a picture down with its point at a place. */
export function lay(ctx: Ctx, is: Art, x: number, y: number, { flip = false, lean, flat }: Laid = {}): void {
  const from = flat ? flatOf(is, flat.id, flat.colour) : is.canvas;
  const { width, height } = from;
  const left = (dx: number) => (flip ? x + is.x + dx - width : x - is.x + dx);
  const put = (dx: number, top: number, high: number) => {
    if (!flip) return ctx.drawImage(from, 0, top, width, high, left(dx), y - is.y + top, width, high);
    ctx.save();
    ctx.translate(left(dx) + width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(from, 0, top, width, high, 0, y - is.y + top, width, high);
    ctx.restore();
  };
  if (!lean) return put(0, 0, height);
  for (let top = 0; top < height; top += SLICE) {
    if (y - is.y + top > 270 || y - is.y + top + SLICE < 0) continue;
    put(Math.round(lean(is.y - top)), top, Math.min(SLICE, height - top));
  }
}

/** Upright pillars of stone, side by side, broken off at different heights: what he is made of. */
export interface Columns {
  /** Which pillar a place is in, how far through it from 0 to 1, and how far below the last break. */
  at(x: number, y: number): { column: number; across: number; wide: number; below: number; seam: boolean };
}
export function columns(seed: number, from: number, to: number, [narrow, broad]: readonly [number, number], [short, long]: readonly [number, number]): Columns {
  const rng = rngOf({ rng: seed });
  const starts: number[] = [];
  for (let x = from; x < to; x += narrow + rng.float() * (broad - narrow)) starts.push(Math.round(x));
  const breaks = starts.map(() => {
    const all: number[] = [];
    for (let y = -20 - rng.float() * long; y < 420; y += short + rng.float() * (long - short)) all.push(Math.round(y));
    return all;
  });
  return {
    at(x, y) {
      let column = 0;
      while (column + 1 < starts.length && starts[column + 1] <= x) column++;
      const wide = (starts[column + 1] ?? to) - starts[column];
      const top = breaks[column].find((b) => b > y) ?? 999;
      return { column, wide, across: (x - starts[column]) / wide, below: top - 1 - Math.round(y), seam: Math.round(x) === starts[column] };
    },
  };
}

/** The shade of a pillar at a place. `round` is how light the whole of what it is part of is there, 0 to 1. */
export function stoneAt(is: ReturnType<Columns['at']>, x: number, y: number, round: number, seed: number): string {
  const { column, across, below, seam } = is;
  let tone = 0.5 + round * 4.1 + (noise(column, 7, seed) - 0.5) * 1.1;
  // Each has a dark side and a light one, and a ledge where it is broken off.
  tone += across > 0.72 ? 0.9 : across < 0.3 ? -0.7 : 0;
  tone += (lumps(x, y, 7, seed) - 0.5) * 1.3 + (noise(x, y, seed) - 0.5) * 0.55;
  if (below === 0) tone += 1.5;
  else if (below === 1) tone += 0.6;
  else if (below > 12 && seam) tone -= 1.6;
  else if (seam) tone -= 1.1;
  return STONE[Math.min(STONE.length - 1, Math.max(0, Math.round(tone)))];
}
