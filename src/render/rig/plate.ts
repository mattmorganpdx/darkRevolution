// A small picture that one figure is put together on, a pixel at a time, before it goes onto the canvas. Doing it here
// is what lets the light work: an edge can only be lit once it is known what is beside it.
import type { Vec } from '../pixels';
import type { Ctx } from '../types';

/** A colour in the light. `ink` is an index into the table of all of them. */
export type Ink = number;

interface InkDef {
  base: string;
  /** Edges towards the light, where something further back is behind them. */
  light: string;
  /** Edges away from the light. */
  dark: string;
  /** Edges towards the light with nothing behind them. */
  rim: string;
  /** Gets a dark line round it, to stand out from the backdrop. */
  lined: boolean;
  /** See-through: light passes it, and it is no part of the figure's outline. */
  air: boolean;
  /** Is seen in the dark. */
  glows: boolean;
}

const inks: InkDef[] = [];
/** The same as `air` and `lined` in `inks`, where they are looked up for every pixel. */
const MOST = 256;
const solid = new Uint8Array(MOST);
const lined = new Uint8Array(MOST);

const glowing = new Set<string>();

function add(def: InkDef): Ink {
  if (def.glows) glowing.add(def.base);
  const id = inks.push(def) - 1;
  if (id >= MOST) throw new Error(`More than ${MOST} inks: a plate keeps them in a byte`);
  solid[id] = def.air ? 0 : 1;
  lined[id] = def.lined ? 1 : 0;
  return id;
}

/** An ink with its shades. Shades left out are the plain colour. */
export const ink = (base: string, { light = base, dark = base, rim = light, lined: line = true, glows = false }: Partial<Omit<InkDef, 'base' | 'air'>> = {}): Ink => add({ base, light, dark, rim, lined: line, air: false, glows });

/** Something see-through that the light passes. */
export const airInk = (colour: string): Ink => add({ base: colour, light: colour, dark: colour, rim: colour, lined: false, air: true, glows: false });
// Nothing at all is the first.
airInk('');

/** The same colour, `by` as bright. */
export function shade(hex: string, by: number): string {
  const n = parseInt(hex.slice(1), 16);
  const part = (shift: number) => Math.min(255, Math.max(0, Math.round(((n >> shift) & 255) * by)));
  return `#${((part(16) << 16) | (part(8) << 8) | part(0)).toString(16).padStart(6, '0')}`;
}

const WIDTH = 420;
const HEIGHT = 380;
/** Where the figure's feet are on it. */
const FEET = { x: 210, y: 300 };
const OUTLINE = '#08060a';

export interface Finish {
  /** One colour for everything that is not air: a flash, or a shadow figure. */
  flat?: string;
  /** How dark it is where it stands, 0 to 1. What glows is as bright as ever. */
  dark?: number;
  /** Takes away this much of it, 0 to 1, in grains. */
  gone?: number;
}

export interface Plate {
  /** Wipes it. `scale` is pixels to a unit of the figure. */
  begin(facing: -1 | 1, scale?: number): void;
  /** Moves every point of what comes next. Null to stop. */
  bend(how: ((v: Vec) => Vec) | null): void;
  /** Nothing below this height is drawn. */
  floor(y: number | null): void;
  polygon(points: readonly Vec[], ink: Ink): void;
  /** A rounded limb, `ra` and `rb` thick at its ends. */
  limb(a: Vec, b: Vec, ra: number, rb: number, ink: Ink): void;
  disc(at: Vec, r: number, ink: Ink): void;
  line(a: Vec, b: Vec, ink: Ink, thick?: number): void;
  /** What `draw` draws belongs to the shape under it: it only recolours it, and has no edges of its own. */
  inlay(draw: () => void): void;
  /** Counts what `draw` draws as one shape, with no edges inside it. */
  together(draw: () => void): void;
  /** Puts it on the canvas with the feet at a place. `zoom` is whole. */
  print(ctx: Ctx, x: number, y: number, finish?: Finish, zoom?: number): void;
  /** The same, onto a canvas of its own: into `was` if that is large enough. Null where there is no page. */
  keep(was: Picture | null, finish?: Finish): Picture | null;
  /** Whether anything solid is there, in pixels from the feet, y up. For tests. */
  solidAt(x: number, y: number): boolean;
}

/** A figure as it was painted once, to be put on the canvas as often as it is wanted. */
export interface Picture extends Stamp {
  /** Its left top corner, from the feet. */
  x: number;
  y: number;
  wide: number;
  high: number;
}
/** Puts it on the canvas with the feet at a place. */
export const show = (ctx: Ctx, { on, x: left, y: top, wide, high }: Picture, x: number, y: number): void => {
  if (wide) ctx.drawImage(on.canvas, 0, 0, wide, high, x + left, y + top, wide, high);
};

const words = new Map<string, number>([['', 0]]);
/** A colour, `#rrggbb` or `rgba(r, g, b, a)`, as a pixel of an `ImageData`. */
function wordOf(colour: string): number {
  const known = words.get(colour);
  if (known !== undefined) return known;
  const [r, g, b, a = 1] = colour[0] === '#' ? [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)) : colour.slice(5, -1).split(',').map(Number);
  const word = ((Math.round(a * 255) << 24) | (b << 16) | (g << 8) | r) >>> 0;
  words.set(colour, word);
  return word;
}

/** Small canvases to put pixels on, by size, a few of each in turn: one that has just been drawn from is slow to change. */
interface Stamp {
  on: CanvasRenderingContext2D;
  image: ImageData;
  words: Uint32Array;
}
const stamps = new Map<string, { all: Stamp[]; next: number }>();
const IN_TURN = 12;
const GRAIN = 128;

function newStamp(w: number, h: number): Stamp {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  const on = canvas.getContext('2d', { willReadFrequently: true })!;
  const image = on.createImageData(w, h);
  return { on, image, words: new Uint32Array(image.data.buffer) };
}
const grained = (n: number) => Math.ceil(n / GRAIN) * GRAIN;

/** Changes the pixels of a small canvas, from its left top corner on. */
function fill({ on, image, words: to }: Stamp, pixels: Uint32Array, wide: number, high: number): void {
  for (let v = 0; v < high; v++) to.set(pixels.subarray(v * wide, (v + 1) * wide), v * image.width);
  on.putImageData(image, 0, 0, 0, 0, wide, high);
}

function stampOf(wide: number, high: number): Stamp {
  const [w, h] = [grained(wide), grained(high)];
  const key = `${w},${h}`;
  let of = stamps.get(key);
  if (!of) stamps.set(key, (of = { all: [], next: 0 }));
  const i = of.next;
  of.next = (i + 1) % IN_TURN;
  return (of.all[i] ??= newStamp(w, h));
}

/** Puts pixels on the picture all at once: thousands of small boxes cost several times as much. Where there is no page, as in tests, it is a box for each run of one colour. */
function stamp(ctx: Ctx, pixels: Uint32Array, wide: number, high: number, x: number, y: number, zoom: number): void {
  if (typeof document === 'undefined') {
    for (let v = 0; v < high; v++) {
      for (let u = 0, from = 0; u < wide; from = u) {
        const is = pixels[v * wide + u];
        while (u < wide && pixels[v * wide + u] === is) u++;
        if (!is) continue;
        ctx.fillStyle = `rgba(${is & 255}, ${(is >> 8) & 255}, ${(is >> 16) & 255}, ${(is >>> 24) / 255})`;
        ctx.fillRect(x + from * zoom, y + v * zoom, (u - from) * zoom, zoom);
      }
    }
    return;
  }
  const on = stampOf(wide, high);
  fill(on, pixels, wide, high);
  ctx.drawImage(on.on.canvas, 0, 0, wide, high, x, y, wide * zoom, high * zoom);
}

export function createPlate(): Plate {
  const colour = new Uint8Array(WIDTH * HEIGHT);
  const owner = new Uint16Array(WIDTH * HEIGHT);
  let [left, top, right, bottom] = [WIDTH, HEIGHT, 0, 0];
  let [facing, scale, lowest] = [1, 1, HEIGHT];
  let how: ((v: Vec) => Vec) | null = null;
  let part = 0;
  let inlaying = false;
  let joined = false;

  const px = (x: number) => FEET.x + facing * scale * x;
  const py = (y: number) => FEET.y - scale * y;
  const next = () => {
    if (!joined && !inlaying) part++;
  };
  /** From x0 up to x1, whole pixels. */
  const row = (y: number, x0: number, x1: number, c: Ink) => {
    if (y < 1 || y >= lowest) return;
    const [from, to] = [Math.max(1, x0), Math.min(WIDTH - 1, x1)];
    if (to <= from) return;
    const at = y * WIDTH;
    if (inlaying) {
      for (let i = at + from; i < at + to; i++) if (solid[colour[i]]) colour[i] = c;
      return;
    }
    colour.fill(c, at + from, at + to);
    owner.fill(part, at + from, at + to);
    if (from < left) left = from;
    if (to > right) right = to;
    if (y < top) top = y;
    if (y + 1 > bottom) bottom = y + 1;
  };

  const sheet = new Uint32Array(WIDTH * HEIGHT);
  const shades = new Uint32Array(MOST * 4);
  const xs = new Float64Array(32);
  const ys = new Float64Array(32);
  const cuts: number[] = [];

  /** Works out the light, and gives the pixels: a part of `sheet`, good until the next. Null if there is nothing on it. */
  const develop = ({ flat, dark = 0, gone = 0 }: Finish) => {
    if (right <= left) return null;
    const at = (i: number) => solid[colour[i]];
    const line = (i: number) => lined[colour[i]];
    const seen = (hex: string) => wordOf(dark && hex[0] === '#' && !glowing.has(hex) ? shade(hex, 1 - dark) : hex);
    const outline = seen(OUTLINE);
    const whole = flat ? seen(flat) : 0;
    // The shades of each ink as numbers, worked out once for each print it is in.
    shades.fill(0);
    const shadeOf = (c: Ink, which: 0 | 1 | 2 | 3) => (shades[c * 4 + which] ||= seen([inks[c].base, inks[c].light, inks[c].dark, inks[c].rim][which]));
    const [x0, y0, x1, y1] = [Math.max(1, left - 1), Math.max(1, top - 1), Math.min(WIDTH - 1, right + 1), Math.min(HEIGHT - 1, bottom + 1)];
    const [wide, high] = [x1 - x0, y1 - y0];
    const pixels = sheet.subarray(0, wide * high);
    let to = 0;
    for (let v = y0; v < y1; v++) {
      for (let u = x0; u < x1; u++) {
        const i = v * WIDTH + u;
        const c = colour[i];
        let is = 0;
        if (!solid[c]) {
          if (v < lowest && (line(i - 1) || line(i + 1) || line(i - WIDTH) || line(i + WIDTH))) is = outline;
          else if (c) is = shadeOf(c, 0);
        } else if (flat) is = whole;
        else if (!at(i - WIDTH) || !at(i + 1)) is = shadeOf(c, 3);
        else if (owner[i - WIDTH] < owner[i] || owner[i + 1] < owner[i]) is = shadeOf(c, 1);
        else if (!at(i - 1) || !at(i + WIDTH) || owner[i - 1] < owner[i] || owner[i + WIDTH] < owner[i]) is = shadeOf(c, 2);
        else is = shadeOf(c, 0);
        pixels[to++] = gone && is && grain(u, v) < gone ? 0 : is;
      }
    }
    return { pixels, wide, high, x: x0 - FEET.x, y: y0 - FEET.y };
  };

  const plate: Plate = {
    begin(way, size = 1) {
      for (let y = Math.max(0, top); y < bottom; y++) colour.fill(0, y * WIDTH + left, y * WIDTH + right);
      [left, top, right, bottom] = [WIDTH, HEIGHT, 0, 0];
      [facing, scale, lowest] = [way, size, HEIGHT - 1];
      how = null;
      part = 0;
    },
    bend(by) {
      how = by;
    },
    floor(y) {
      lowest = y === null ? HEIGHT - 1 : Math.min(HEIGHT - 1, Math.round(py(y)));
    },
    polygon(points, c) {
      next();
      const n = points.length;
      let [low, high] = [Infinity, -Infinity];
      for (let i = 0; i < n; i++) {
        const [x, y] = how ? how(points[i]) : points[i];
        xs[i] = px(x);
        ys[i] = py(y);
        low = Math.min(low, ys[i]);
        high = Math.max(high, ys[i]);
      }
      for (let y = Math.round(low); y < Math.round(high); y++) {
        const middle = y + 0.5;
        cuts.length = 0;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          if (ys[i] <= middle !== ys[j] <= middle) cuts.push(xs[i] + ((middle - ys[i]) / (ys[j] - ys[i])) * (xs[j] - xs[i]));
        }
        cuts.sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i += 2) row(y, Math.round(cuts[i]), Math.round(cuts[i + 1]), c);
      }
    },
    limb(a, b, ra, rb, c) {
      next();
      const [p, q] = how ? [how(a), how(b)] : [a, b];
      const [ax, ay, bx, by] = [px(p[0]), py(p[1]), px(q[0]), py(q[1])];
      const [r0, r1] = [ra * scale, rb * scale];
      const most = Math.max(r0, r1);
      const [dx, dy] = [bx - ax, by - ay];
      const long = dx * dx + dy * dy || 1;
      const [x0, x1] = [Math.floor(Math.min(ax, bx) - most), Math.ceil(Math.max(ax, bx) + most)];
      for (let y = Math.floor(Math.min(ay, by) - most); y <= Math.ceil(Math.max(ay, by) + most); y++) {
        let [from, to] = [0, -1];
        for (let x = x0; x <= x1; x++) {
          const [qx, qy] = [x + 0.5 - ax, y + 0.5 - ay];
          const t = Math.min(1, Math.max(0, (qx * dx + qy * dy) / long));
          const r = r0 + (r1 - r0) * t;
          const [ex, ey] = [qx - t * dx, qy - t * dy];
          if (ex * ex + ey * ey <= r * r) {
            if (to < 0) from = x;
            to = x + 1;
          } else if (to >= 0) break;
        }
        if (to >= 0) row(y, from, to, c);
      }
    },
    disc(at, r, c) {
      plate.limb(at, at, r, r, c);
    },
    line(a, b, c, thick = 1) {
      next();
      const [p, q] = how ? [how(a), how(b)] : [a, b];
      const [ax, ay, bx, by] = [px(p[0]), py(p[1]), px(q[0]), py(q[1])];
      const wide = Math.max(1, Math.round(thick * scale));
      const steps = Math.max(1, Math.round(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
      for (let i = 0; i <= steps; i++) {
        const x = Math.floor(ax + ((bx - ax) * i) / steps - (wide - 1) / 2);
        const y = Math.floor(ay + ((by - ay) * i) / steps - (wide - 1) / 2);
        for (let k = 0; k < wide; k++) row(y + k, x, x + wide, c);
      }
    },
    inlay(draw) {
      const was = inlaying;
      inlaying = true;
      draw();
      inlaying = was;
    },
    together(draw) {
      next();
      const was = joined;
      joined = true;
      draw();
      joined = was;
    },
    print(ctx, x, y, finish = {}, zoom = 1) {
      const made = develop(finish);
      if (made) stamp(ctx, made.pixels, made.wide, made.high, x + made.x * zoom, y + made.y * zoom, zoom);
    },
    keep(was, finish = {}) {
      if (typeof document === 'undefined') return null;
      const { pixels, wide, high, x, y } = develop(finish) ?? { pixels: sheet, wide: 0, high: 0, x: 0, y: 0 };
      const on = was && was.image.width >= wide && was.image.height >= high ? was : newStamp(grained(Math.max(1, wide)), grained(Math.max(1, high)));
      if (wide) fill(on, pixels, wide, high);
      return Object.assign(on, { x, y, wide, high });
    },
    solidAt: (x, y) => !!solid[colour[(FEET.y - 1 - y) * WIDTH + FEET.x + x]],
  };
  return plate;
}

/** The same grain in the same place every frame, 0 to 1. */
const grain = (x: number, y: number) => (((x * 73 + y * 151) ^ (x * y * 7)) & 63) / 64;
