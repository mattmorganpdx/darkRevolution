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
const HEIGHT = 320;
/** Where the figure's feet are on it. */
const FEET = { x: 210, y: 240 };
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
  /** Whether anything solid is there, in pixels from the feet, y up. For tests. */
  solidAt(x: number, y: number): boolean;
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

  const xs = new Float64Array(32);
  const ys = new Float64Array(32);
  const cuts: number[] = [];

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
    print(ctx, x, y, { flat, dark = 0, gone = 0 } = {}, zoom = 1) {
      if (right <= left) return;
      const runs = new Map<string, number[]>();
      const at = (i: number) => solid[colour[i]];
      const line = (i: number) => lined[colour[i]];
      for (let v = Math.max(1, top - 1); v < Math.min(HEIGHT - 1, bottom + 1); v++) {
        let from = 0;
        let now = '';
        const end = Math.min(WIDTH - 1, right + 1);
        for (let u = Math.max(1, left - 1); u <= end; u++) {
          let is = '';
          if (u < end) {
            const i = v * WIDTH + u;
            const it = inks[colour[i]];
            if (it.air) {
              is = it.base;
              if (v < lowest && (line(i - 1) || line(i + 1) || line(i - WIDTH) || line(i + WIDTH))) is = OUTLINE;
            } else if (flat) is = flat;
            else if (!at(i - WIDTH) || !at(i + 1)) is = it.rim;
            else if (owner[i - WIDTH] < owner[i] || owner[i + 1] < owner[i]) is = it.light;
            else if (!at(i - 1) || !at(i + WIDTH) || owner[i - 1] < owner[i] || owner[i + WIDTH] < owner[i]) is = it.dark;
            else is = it.base;
            if (gone && is && grain(u, v) < gone) is = '';
          }
          if (is === now) continue;
          if (now) {
            const list = runs.get(now) ?? [];
            if (!list.length) runs.set(now, list);
            list.push(from, v, u - from);
          }
          [now, from] = [is, u];
        }
      }
      for (const [fill, list] of runs) {
        ctx.fillStyle = dark && fill[0] === '#' && !glowing.has(fill) ? shade(fill, 1 - dark) : fill;
        for (let i = 0; i < list.length; i += 3) ctx.fillRect(x + (list[i] - FEET.x) * zoom, y + (list[i + 1] - FEET.y) * zoom, list[i + 2] * zoom, zoom);
      }
    },
    solidAt: (x, y) => !!solid[colour[(FEET.y - 1 - y) * WIDTH + FEET.x + x]],
  };
  return plate;
}

/** The same grain in the same place every frame, 0 to 1. */
const grain = (x: number, y: number) => (((x * 73 + y * 151) ^ (x * y * 7)) & 63) / 64;
