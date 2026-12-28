// What the classes' spells lay on the road: a ring of shields, falling arrows, a wall of fire.
import { ROAD } from '../../data/tuning';
import { ring } from '../fx/shapes';
import { drawFlame, glow } from '../light';
import { drawLine, fillPolygon } from '../pixels';
import { project } from '../view';
import type { Ctx } from '../types';
import type { Standing } from '.';
import { radiusOf, type PatchLook } from './patches';

const STONE = { edge: '#12131a', deep: '#4a5566', face: '#76869a', light: '#b4c4d6', mark: '#dff0ff' };

/** Slabs of stone, each with a mark that shines, standing in a round. They come up out of the road, and go down into it again. */
export const shields: PatchLook = {
  ground({ frame: { ctx, options, time }, size, t, x, y }) {
    const r = radiusOf(size);
    const left = Math.min(1, (1 - t) * 8);
    glow(ctx, x, y, r, '#6f8fb4', (options.lessFlashing ? 0.34 : 0.34 + 0.05 * Math.sin(time / 9)) * left, 1);
    ring(ctx, x, y, r, r, '#46608a', 2);
    ring(ctx, x, y, r - 5, r - 5, '#a9c4dc');
  },
  flames({ frame: { ctx, camera }, p, size, t }) {
    const r = radiusOf(size);
    const up = Math.min(1, t * 26 + 0.15, (1 - t) * 14);
    const many = 26;
    return Array.from({ length: many }, (_, i): Standing => {
      const a = ((i + 0.5) / many) * Math.PI * 2;
      const [at, z] = [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r];
      return { z, draw() {
        if (z < 1 || z > ROAD.depth) return;
        const { x, y } = project(camera, at, 0, z);
        const high = Math.round((23 + ((i * 5) % 4)) * up);
        // Turned to the outside, so the ones at the ends are seen edge on.
        const half = Math.round(3 + 4 * Math.abs(Math.sin(a)));
        const top = y - high;
        const shape = (grow: number): Array<[number, number]> => [[x - half - grow, y + grow], [x - half - grow, top + 5], [x - half + 2, top - grow], [x + half - 2, top - grow], [x + half + grow, top + 5], [x + half + grow, y + grow]];
        fillPolygon(ctx, shape(1), STONE.edge);
        fillPolygon(ctx, shape(0), STONE.face);
        ctx.fillStyle = STONE.light;
        ctx.fillRect(x - half + 2, top, half * 2 - 4, 1);
        ctx.fillRect(x - half, top + 5, 1, Math.max(0, high - 6));
        ctx.fillStyle = STONE.deep;
        ctx.fillRect(x + half - 2, top + 5, 2, Math.max(0, high - 6));
        if (high < 14) return;
        ctx.fillStyle = STONE.mark;
        ctx.fillRect(x - 1, top + 6, 2, 9);
        ctx.fillRect(x - Math.min(3, half - 1), top + 9, Math.min(6, half * 2 - 2), 2);
      } };
    });
  },
};

/** Small pictures that are painted once, for what there are dozens of at a time. `x`, `y` is where its foot is on it. */
const pictures = new Map<string, HTMLCanvasElement>();
function stampAt(ctx: Ctx, id: string, { width, height, x, y }: { width: number; height: number; x: number; y: number }, at: { x: number; y: number }, paint: (on: Ctx) => void): void {
  let picture = pictures.get(id);
  if (!picture) {
    picture = document.createElement('canvas');
    [picture.width, picture.height] = [width, height];
    paint(picture.getContext('2d')!);
    pictures.set(id, picture);
  }
  ctx.drawImage(picture, Math.round(at.x) - x, Math.round(at.y) - y);
}

const ARROW = { width: 17, height: 24, x: 8, y: 20 };
/** An arrow that stands in the road, leaning back the way it came. */
const standing = (ctx: Ctx, x: number, y: number, dir: number): void =>
  stampAt(ctx, `arrow ${dir}`, ARROW, { x, y }, (on) => {
    const [tx, ty] = [ARROW.x - dir * 4, ARROW.y - 15];
    drawLine(on, [ARROW.x, ARROW.y], [tx, ty], '#12201c', 3);
    drawLine(on, [ARROW.x, ARROW.y], [tx, ty], '#b98757');
    drawLine(on, [tx - 1, ty], [tx + dir, ty + 4], '#7fe0c0', 2);
  });

const FLAME = { width: 24, height: 36, x: 12, y: 33 };
/** Steps for a flame to lick once from side to side and back (`drawFlame`), and the pictures that makes. */
const LICK = { steps: 12 * Math.PI, pictures: 10 };
function flame(ctx: Ctx, x: number, y: number, tall: number, time: number): void {
  const high = Math.max(3, Math.round(tall / 3) * 3);
  const turn = Math.floor(((time % LICK.steps) / LICK.steps) * LICK.pictures);
  stampAt(ctx, `flame ${high} ${turn}`, FLAME, { x, y }, (on) => drawFlame(on, FLAME.x, FLAME.y, high, (turn / LICK.pictures) * LICK.steps, 'ember'));
}

const FALLS = 9;
const STICKS = 26;

/** Arrows come down all over it, one after another, and stand in the road for a moment. */
export const volley: PatchLook = {
  ground({ frame: { ctx }, p, size, live, t, x, y }) {
    if (size.is !== 'strip') return;
    for (const part of [-0.3, 0, 0.3]) glow(ctx, x + size.width * part, y, 88, '#3fa68c', live ? 0.5 * Math.min(1, (1 - t) * 5) : 0.5 * t, 0.6);
    // Where the next will land.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    for (let i = 0; i < 20; i++) ctx.fillRect(Math.round(x - size.width / 2 + ((i * 97 + p.step * 11) % size.width)), Math.round(y + ((i * 37) % ROAD.depth) - p.z - (ROAD.depth - 2 * p.z) / 2), 5, 2);
  },
  flames({ frame: { ctx, camera }, p, size, live }) {
    if (!live || size.is !== 'strip') return [];
    const now = p.step - p.warns;
    return Array.from({ length: 92 }, (_, i) => i).flatMap((i): Standing[] => {
      const age = now - i * 1.1 + 5;
      if (age < 0 || age > FALLS + STICKS) return [];
      const z = 3 + ((i * 29) % (ROAD.depth - 6));
      const at = p.x + (((i * 89) % size.width) - size.width / 2);
      return [{ z, draw() {
        const { x, y } = project(camera, at, 0, z);
        if (age < FALLS) {
          const up = (FALLS - age) * 26;
          const [hx, hy] = [x - p.dir * up * 0.28, y - up];
          drawLine(ctx, [hx - p.dir * 13, hy - 46], [hx - p.dir * 5, hy - 18], 'rgba(127, 224, 192, 0.6)');
          drawLine(ctx, [hx - p.dir * 5, hy - 18], [hx, hy], '#12201c', 3);
          drawLine(ctx, [hx - p.dir * 5, hy - 18], [hx, hy], '#dcfff0');
          return;
        }
        if (age > FALLS + STICKS - 8 && Math.floor(age) % 4 < 2) return;
        standing(ctx, x, y, p.dir);
      } }];
    });
  },
};

/** Fire along the road, as deep as it burns. */
export const pyre: PatchLook = {
  ground({ frame: { ctx }, size, live, t, x, y }) {
    if (!live || size.is !== 'strip') return;
    const left = Math.min(1, (1 - t) * 6);
    ctx.fillStyle = `rgba(140, 58, 38, ${(0.5 * left).toFixed(2)})`;
    ctx.fillRect(Math.round(x - size.width / 2), Math.round(y - size.depth / 2), size.width, size.depth);
    for (const part of [-0.33, 0, 0.33]) glow(ctx, x + size.width * part, y, 56, '#e8783c', 0.55 * left, 0.6);
  },
  flames({ frame, p, size, live, t }) {
    if (!live || size.is !== 'strip') return [];
    // It runs along the road from him as it is lit.
    const lit = t * 12;
    const many = Math.floor(size.width / 11);
    return [-0.34, 0.3].flatMap((row, k) => Array.from({ length: many }, (_, i): Standing => {
      const along = (i + 0.5 + k * 0.5) / (many + 0.5);
      const z = Math.max(0, Math.min(ROAD.depth, p.z + row * size.depth + ((i * 7) % 5) - 2));
      const tall = (13 + ((i * 11 + k * 5) % 13)) * Math.min(1, Math.max(0, (lit - along) * 5), (1 - t) * 6);
      return { z, draw() {
        if (tall <= 2) return;
        const { x, y } = project(frame.camera, p.x + p.dir * (along - 0.5) * size.width, 0, z);
        flame(frame.ctx, x, y, tall, frame.time + i * 13 + k * 7);
      } };
    }));
  },
};
