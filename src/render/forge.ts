// The large letters, for the title, headings and banners: heavy strokes with cut ends, as if beaten out on an anvil.
// Each letter is drawn as polygons, so it can be any size, and is then shaded like metal.
import type { Vec } from './pixels';
import type { Ctx } from './types';

/** Letters stand on 14 and are this tall. */
const TALL = 14;
type Shape = readonly Vec[];
interface Letter {
  width: number;
  shapes: readonly Shape[];
}

/** An upright, spurred at its head and its foot. */
const stem = (x: number, from = 0, to = TALL): Shape => [[x - 1, from], [x + 3, from], [x + 3, to - 1], [x + 4, to], [x, to], [x, from + 1]];
/** A shape with a hole: the path goes out to the hole and back the same way. */
const ring = (outer: Shape, inner: Shape): Shape => [...outer, outer[0], ...inner, inner[0]];

const O_OUTER: Shape = [[3, 0], [9, 0], [11, 2], [11, 12], [9, 14], [3, 14], [1, 12], [1, 2]];
const O_INNER: Shape = [[5, 2.5], [4, 3.5], [4, 10.5], [5, 11.5], [7, 11.5], [8, 10.5], [8, 3.5], [7, 2.5]];
const TOP_BOWL: Shape = [[3, 0], [8.5, 0], [10.5, 2], [10.5, 6.5], [8.5, 8.5], [3, 8.5], [3, 6.2], [6.8, 6.2], [7.5, 5.4], [7.5, 3.2], [6.8, 2.4], [3, 2.4]];
const C_SHAPE: Shape = [[3, 0], [10, 0], [10, 4.5], [8.4, 2.6], [5, 2.6], [4, 3.6], [4, 10.4], [5, 11.4], [8.4, 11.4], [10.6, 9.5], [9.6, 14], [3, 14], [1, 12], [1, 2]];

const LETTERS: Record<string, Letter> = {
  A: { width: 12, shapes: [[[3, 0], [8, 0], [12, 14], [8, 14], [5.8, 4], [3.6, 14], [0, 14], [4.2, 1.4]], [[2.6, 8.2], [9, 8.2], [9.4, 10.6], [2.2, 10.6]]] },
  B: { width: 11, shapes: [stem(1), [[3, 0], [8, 0], [10, 1.8], [10, 5], [8.6, 6.8], [11, 9], [11, 12], [9, 14], [3, 14], [3, 11.6], [7.2, 11.6], [8, 10.8], [8, 9], [7.2, 8.1], [3, 8.1], [3, 5.8], [6.4, 5.8], [7, 5], [7, 3.2], [6.4, 2.4], [3, 2.4]]] },
  C: { width: 11, shapes: [C_SHAPE] },
  D: { width: 12, shapes: [stem(1), [[3, 0], [8.5, 0], [11.5, 3], [11.5, 11], [8.5, 14], [3, 14], [3, 11.4], [7.2, 11.4], [8.4, 10], [8.4, 4], [7.2, 2.6], [3, 2.6]]] },
  E: { width: 10, shapes: [stem(1), [[3, 0], [10, 0], [9.4, 4.4], [8, 2.6], [3, 2.6]], [[3, 5.7], [8.6, 5.2], [7.8, 8.2], [3, 8.2]], [[3, 11.4], [8, 11.4], [10, 9.4], [10, 14], [3, 14]]] },
  F: { width: 10, shapes: [stem(1), [[3, 0], [10.4, 0], [9.6, 4.6], [8, 2.6], [3, 2.6]], [[3, 6], [8.6, 5.5], [7.8, 8.5], [3, 8.5]]] },
  G: { width: 11.5, shapes: [[[3, 0], [10, 0], [10, 4.5], [8.4, 2.6], [5, 2.6], [4, 3.6], [4, 10.4], [5, 11.4], [8, 11.4], [8, 9.2], [6.2, 9.2], [6.2, 7], [11, 7], [11, 13], [10, 14], [3, 14], [1, 12], [1, 2]]] },
  H: { width: 12, shapes: [stem(1), stem(8), [[4, 5.8], [8, 5.8], [8, 8.4], [4, 8.4]]] },
  I: { width: 5, shapes: [stem(1)] },
  J: { width: 8, shapes: [[[3, 0], [7, 0], [7, 11.4], [4.6, 14], [1, 14], [0, 9.8], [1.8, 11.2], [3.4, 11.2], [4, 10.4], [4, 1]]] },
  K: { width: 12, shapes: [stem(1), [[4, 6.4], [8, 0], [12, 0], [7.4, 6.6], [12.4, 14], [8, 14], [4, 8.6]]] },
  L: { width: 9.5, shapes: [stem(1), [[3, 11.4], [7.6, 11.4], [9.8, 8.8], [9.6, 14], [3, 14]]] },
  M: { width: 15, shapes: [stem(1), stem(11), [[2, 0], [5, 0], [7.5, 5.6], [10, 0], [13, 0], [8.6, 11], [6.4, 11]]] },
  N: { width: 12.5, shapes: [stem(1), stem(8.5), [[1, 0], [4.6, 0], [11, 14], [7.6, 14]]] },
  O: { width: 12, shapes: [ring(O_OUTER, O_INNER)] },
  P: { width: 11, shapes: [stem(1), TOP_BOWL] },
  Q: { width: 12, shapes: [ring(O_OUTER, O_INNER), [[5.6, 9], [8.6, 9], [12.6, 15.6], [9, 15.6]]] },
  R: { width: 12, shapes: [stem(1), TOP_BOWL, [[4.6, 8], [8.2, 8], [12.4, 14], [8.4, 14]]] },
  S: { width: 11, shapes: [[[3, 0], [10, 0], [9.6, 4.4], [8, 2.6], [4.8, 2.6], [4, 3.4], [4, 4.7], [9.4, 6.6], [10.8, 8.2], [10.8, 12], [8.8, 14], [1, 14], [0.6, 9.6], [2.6, 11.4], [7, 11.4], [7.8, 10.6], [7.8, 9.4], [2.4, 7.4], [1, 5.8], [1, 2]]] },
  T: { width: 12, shapes: [stem(4.5, 1), [[0, 0], [12, 0], [11.6, 4.6], [9.6, 2.6], [2.4, 2.6], [0.4, 4.6]]] },
  U: { width: 12, shapes: [[[0, 0], [4, 0], [4, 10.4], [5, 11.4], [7, 11.4], [8, 10.4], [8, 1], [7, 0], [11, 0], [11, 12], [9, 14], [3, 14], [1, 12], [1, 1]]] },
  V: { width: 11.5, shapes: [[[-0.4, 0], [4, 0], [6, 9], [8, 0], [12, 0], [7.4, 14], [4.8, 14]]] },
  W: { width: 16, shapes: [[[-0.4, 0], [3.8, 0], [5.4, 8.4], [7, 2], [9.4, 2], [11, 8.4], [12.6, 0], [16.4, 0], [12.6, 14], [10, 14], [8.2, 7.4], [6.4, 14], [3.8, 14]]] },
  X: { width: 12, shapes: [[[-0.4, 0], [4, 0], [12.4, 14], [8, 14]], [[8.2, 0], [12, 0], [3.8, 14], [-0.2, 14]]] },
  Y: { width: 11.5, shapes: [[[-0.4, 0], [3.8, 0], [6, 4.8], [8.2, 0], [12, 0], [7.6, 8], [7.6, 13], [8.6, 14], [4.4, 14], [4.4, 8]]] },
  Z: { width: 11, shapes: [[[0.6, 0], [10.8, 0], [10.8, 2.4], [4.6, 11.4], [9, 11.4], [11, 9.2], [10.6, 14], [0, 14], [0, 11.8], [6.4, 2.6], [2.4, 2.6], [0.4, 4.6]]] },
  0: { width: 11, shapes: [ring([[3, 0], [8, 0], [10, 2], [10, 12], [8, 14], [3, 14], [1, 12], [1, 2]], [[4.8, 2.5], [4, 3.5], [4, 10.5], [4.8, 11.5], [6.2, 11.5], [7, 10.5], [7, 3.5], [6.2, 2.5]])] },
  1: { width: 7, shapes: [[[0, 3], [3, 0], [5.4, 0], [5.4, 13], [6.6, 14], [1.4, 14], [2.4, 13], [2.4, 4], [0.6, 4.8]]] },
  2: { width: 11, shapes: [[[2.6, 0], [8.4, 0], [10.2, 1.8], [10.2, 5.4], [5.2, 11.4], [8.4, 11.4], [10.6, 9.4], [10.2, 14], [0.6, 14], [0.6, 11.8], [7.2, 4.8], [7.2, 3.2], [6.6, 2.5], [4.4, 2.5], [2.8, 4.8], [0.8, 4.4], [0.8, 1.8]]] },
  3: { width: 11, shapes: [[[1, 0], [8.4, 0], [10, 1.8], [10, 5], [8.6, 6.8], [10.4, 8.6], [10.4, 12], [8.4, 14], [0.8, 14], [0.4, 9.8], [2.4, 11.5], [6.6, 11.5], [7.4, 10.7], [7.4, 8.8], [6.6, 8], [3.4, 8], [3.4, 5.7], [6.4, 5.7], [7, 5], [7, 3.2], [6.4, 2.5], [2.6, 2.5], [0.8, 4.4]]] },
  4: { width: 11, shapes: [[[4.6, 0], [7.8, 0], [3.6, 8], [6, 8], [6, 5], [9, 4], [9, 8], [10.8, 8], [10.4, 10.4], [9, 10.4], [9, 13], [10, 14], [6, 14], [6, 10.4], [0.4, 10.4], [0.4, 8]]] },
  5: { width: 11, shapes: [[[1.2, 0], [10, 0], [9.4, 3.4], [8.4, 2.6], [4, 2.6], [4, 5], [8.4, 5], [10.4, 7], [10.4, 12], [8.4, 14], [0.8, 14], [0.4, 9.8], [2.4, 11.5], [6.6, 11.5], [7.4, 10.7], [7.4, 8.2], [6.6, 7.4], [1.2, 7.4]]] },
  6: { width: 11, shapes: [ring([[4, 0], [9.4, 0], [9, 3], [5.4, 3], [4, 4.6], [4, 5.4], [8.4, 5.4], [10.4, 7.4], [10.4, 12], [8.4, 14], [3, 14], [1, 12], [1, 3]], [[4, 7.8], [4, 10.8], [4.8, 11.6], [6.6, 11.6], [7.4, 10.8], [7.4, 8.6], [6.6, 7.8]])] },
  7: { width: 10.5, shapes: [[[0.4, 0], [10.4, 0], [10.4, 2.6], [5.8, 14], [2.2, 14], [6.8, 2.7], [2.4, 2.7], [0.4, 4.8]]] },
  8: { width: 11, shapes: [ring(ring([[3, 0], [8.2, 0], [10, 1.8], [10, 5], [8.8, 6.7], [10.4, 8.6], [10.4, 12], [8.4, 14], [2.8, 14], [0.8, 12], [0.8, 8.6], [2.4, 6.7], [1.2, 5], [1.2, 1.8]], [[4.8, 2.4], [4.2, 3], [4.2, 4.8], [4.8, 5.5], [6.4, 5.5], [7, 4.8], [7, 3], [6.4, 2.4]]), [[4.6, 8], [3.8, 8.8], [3.8, 10.8], [4.6, 11.6], [6.6, 11.6], [7.4, 10.8], [7.4, 8.8], [6.6, 8]])] },
  9: { width: 11, shapes: [ring([[3, 0], [8.4, 0], [10.4, 2], [10.4, 11], [7.4, 14], [2, 14], [2.4, 11], [6, 11], [7.4, 9.4], [7.4, 8.6], [3, 8.6], [1, 6.6], [1, 2]], [[4.8, 2.4], [4, 3.2], [4, 5.4], [4.8, 6.2], [7.4, 6.2], [7.4, 3.2], [6.6, 2.4]])] },
  ' ': { width: 5, shapes: [] },
  '.': { width: 4, shapes: [[[0.4, 12.4], [2, 10.8], [3.6, 12.4], [2, 14]]] },
  ',': { width: 4, shapes: [[[0.4, 12], [2, 10.4], [3.6, 12], [1.4, 16], [0.6, 16]]] },
  '!': { width: 5, shapes: [[[0.4, 0], [4.6, 0], [3.4, 9], [1.6, 9]], [[0.6, 12.2], [2.5, 10.4], [4.4, 12.2], [2.5, 14]]] },
  '?': { width: 10, shapes: [[[2.4, 0], [7.8, 0], [9.6, 1.8], [9.6, 5], [6.4, 7.4], [6.2, 9.4], [3.6, 9.4], [3.6, 6.4], [6.6, 4.4], [6.6, 3], [6, 2.5], [4, 2.5], [2.4, 4.8], [0.4, 4.2], [0.4, 1.8]], [[3, 12.2], [4.9, 10.4], [6.8, 12.2], [4.9, 14]]] },
  "'": { width: 4, shapes: [[[0.4, 0], [3.6, 0], [1.8, 5]]] },
  ':': { width: 4, shapes: [[[0.4, 5], [2, 3.4], [3.6, 5], [2, 6.6]], [[0.4, 11.4], [2, 9.8], [3.6, 11.4], [2, 13]]] },
  '-': { width: 7, shapes: [[[0.6, 6], [6.6, 5.6], [6.2, 8.4], [0.2, 8.8]]] },
};

/** Whether every letter has a large form. What has none is drawn as a gap. */
export const canForge = (text: string): boolean => [...text.toUpperCase()].every((letter) => letter in LETTERS);
const plain = (text: string) => [...text.normalize('NFD').replace(/\p{M}/gu, '').replace(/’/g, "'").toUpperCase()].map((letter) => LETTERS[letter] ?? LETTERS[' ']);

/** How a piece of metal is coloured. */
export interface Metal {
  /** The face, from the top down. */
  face: readonly string[];
  /** Edges turned to the light, and away from it. */
  lit: string;
  deep: string;
  /** Around it. */
  edge: string;
}

export interface ForgeOptions {
  /** Of the capitals, in pixels. 14 or more looks best. */
  height?: number;
  align?: 'left' | 'center' | 'right';
  metal?: Metal;
  /** Between letters, in fourteenths of the height. */
  spacing?: number;
}

/** Runs of pixels, by colour. */
export type Runs = Map<string, Array<[x: number, y: number, length: number]>>;

/** Room around the letters for the edge and for what hangs below the line. */
const ROOM = 4;

function widthOf(text: string, height: number, spacing: number): number {
  const letters = plain(text);
  return Math.round((letters.reduce((sum, l) => sum + l.width + spacing, 0) - (letters.length ? spacing : 0)) * (height / TALL));
}

export const measureForged = (text: string, { height = 14, spacing = 1.4 }: ForgeOptions = {}): number => widthOf(text, height, spacing);

/** Fills in where the shapes are. */
export class Mask {
  readonly cells: Uint8Array;
  constructor(readonly width: number, readonly height: number) {
    this.cells = new Uint8Array(width * height);
  }
  at(x: number, y: number): number {
    return x < 0 || y < 0 || x >= this.width || y >= this.height ? 0 : this.cells[y * this.width + x];
  }
  fill(shape: Shape, scale: number, dx: number, dy: number): void {
    for (let y = 0; y < this.height; y++) {
      const middle = (y + 0.5 - dy) / scale;
      const cuts: number[] = [];
      shape.forEach(([x0, y0], i) => {
        const [x1, y1] = shape[(i + 1) % shape.length];
        if (y0 <= middle !== y1 <= middle) cuts.push(x0 + ((middle - y0) / (y1 - y0)) * (x1 - x0));
      });
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const [from, to] = [Math.round(cuts[i] * scale + dx), Math.round(cuts[i + 1] * scale + dx)];
        for (let x = Math.max(0, from); x < Math.min(this.width, to); x++) this.cells[y * this.width + x] = 1;
      }
    }
  }
  /** How far each cell is from the filled ones, up to `most`: 0 on them, `most + 1` beyond. */
  distances(most: number): Uint8Array {
    const far = this.cells.map((c) => (c ? 0 : most + 1));
    const { width, height } = this;
    for (let d = 1; d <= most; d++) {
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = y * width + x;
          if (far[i] <= d) continue;
          if ((x > 0 && far[i - 1] === d - 1) || (x < width - 1 && far[i + 1] === d - 1) || (y > 0 && far[i - width] === d - 1) || (y < height - 1 && far[i + width] === d - 1)) far[i] = d;
        }
      }
    }
    return far;
  }
}

/** Puts a line of letters in a mask, their top left corner at `dx`, `dy`. */
export function strike(mask: Mask, text: string, height: number, spacing: number, dx: number, dy: number): void {
  const scale = height / TALL;
  let at = dx;
  for (const { width, shapes } of plain(text)) {
    for (const shape of shapes) mask.fill(shape, scale, at, dy);
    at += (width + spacing) * scale;
  }
}

/** Colours a mask, as runs. `top` and `tall` say where the face's colours begin and over how many rows they go. */
export function shade(mask: Mask, metal: Metal, top: number, tall: number): Runs {
  const runs: Runs = new Map();
  const near = mask.distances(1);
  const colourAt = (x: number, y: number): string | null => {
    if (x >= mask.width) return null;
    if (!mask.at(x, y)) return near[y * mask.width + x] === 1 || mask.at(x - 1, y - 1) || mask.at(x - 1, y) ? metal.edge : null;
    if (!mask.at(x, y - 1)) return metal.lit;
    if (!mask.at(x, y + 1)) return metal.deep;
    const place = Math.max(0, Math.min(0.999, (y - top) / tall)) * metal.face.length;
    // Every other pixel goes over early, so that one colour runs into the next.
    const step = Math.min(metal.face.length - 1, Math.floor(place + ((x + y) % 2 ? 0.25 : -0.25)));
    return metal.face[Math.max(0, step)];
  };
  for (let y = 0; y < mask.height; y++) {
    let from = 0;
    let colour = colourAt(0, y);
    for (let x = 1; x <= mask.width; x++) {
      const next = colourAt(x, y);
      if (next === colour) continue;
      if (colour) {
        const list = runs.get(colour) ?? [];
        list.push([from, y, x - from]);
        runs.set(colour, list);
      }
      [from, colour] = [x, next];
    }
  }
  return runs;
}

function drawRuns(ctx: Pick<Ctx, 'fillStyle' | 'fillRect'>, runs: Runs, x: number, y: number): void {
  for (const [colour, list] of runs) {
    ctx.fillStyle = colour;
    for (const [rx, ry, length] of list) ctx.fillRect(x + rx, y + ry, length, 1);
  }
}

/** Something to draw many times. It is kept as a picture where the browser can, which is far quicker than run by run. */
export function stampOf(runs: Runs, width: number, height: number): (ctx: Ctx, x: number, y: number) => void {
  const picture = typeof OffscreenCanvas === 'undefined' ? null : new OffscreenCanvas(width, height);
  const on = picture?.getContext('2d');
  if (!picture || !on) return (ctx, x, y) => drawRuns(ctx, runs, x, y);
  drawRuns(on, runs, 0, 0);
  return (ctx, x, y) => ctx.drawImage(picture, x, y);
}

export const METALS = {
  bone: { face: ['#f4ecd8', '#d9d0bd', '#b3a893', '#8a7f74'], lit: '#fffaf0', deep: '#5d5148', edge: '#0b090d' },
  ember: { face: ['#ffe2a0', '#f7b25a', '#e8783c', '#b8452f'], lit: '#fff3cf', deep: '#6d2430', edge: '#170a10' },
  gold: { face: ['#fff3c8', '#f0d596', '#d2a558', '#9c6d3a'], lit: '#fffbe6', deep: '#5d3d28', edge: '#140d0c' },
  blood: { face: ['#d8564c', '#a8323a', '#7c2030', '#541626'], lit: '#f08a70', deep: '#2f0d18', edge: '#0b0508' },
  iron: { face: ['#a7a1ac', '#8f8894', '#6d6673', '#514b58'], lit: '#c9c4cd', deep: '#332e3a', edge: '#0b090d' },
  dull: { face: ['#6d6673', '#5d5763', '#4a4450', '#3a3541'], lit: '#7d7684', deep: '#262129', edge: '#0b090d' },
} as const satisfies Record<string, Metal>;

const kept = new Map<string, { width: number; draw: ReturnType<typeof stampOf> }>();

/** Draws one line. `y` is the top of the capitals. Everything is made a capital. */
export function drawForged(ctx: Ctx, text: string, x: number, y: number, { height = 14, align = 'left', metal = METALS.bone, spacing = 1.4 }: ForgeOptions = {}): void {
  const key = `${text}|${height}|${spacing}|${metal.face[0]}`;
  let made = kept.get(key);
  if (!made) {
    const width = widthOf(text, height, spacing);
    const mask = new Mask(width + ROOM * 2, height + ROOM * 2);
    strike(mask, text, height, spacing, ROOM, ROOM);
    made = { width, draw: stampOf(shade(mask, metal, ROOM, height), mask.width, mask.height) };
    // Numbers that climb would fill it for ever.
    if (kept.size > 200) kept.clear();
    kept.set(key, made);
  }
  const left = Math.round(align === 'left' ? x : align === 'center' ? x - made.width / 2 : x - made.width);
  made.draw(ctx, left - ROOM, Math.round(y) - ROOM);
}
