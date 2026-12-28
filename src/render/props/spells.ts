// What the classes' spells lay on the road: a ring of shields, falling arrows, a wall of fire.
import { ROAD } from '../../data/tuning';
import { ring } from '../fx/shapes';
import { glow } from '../light';
import { drawLine, fillPolygon } from '../pixels';
import { project } from '../view';
import type { Standing } from '.';
import { flameAt, radiusOf, type PatchLook } from './patches';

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
        const [tx, ty] = [x - p.dir * 4, y - 15];
        drawLine(ctx, [x, y], [tx, ty], '#12201c', 3);
        drawLine(ctx, [x, y], [tx, ty], '#b98757');
        drawLine(ctx, [tx - 1, ty], [tx + p.dir, ty + 4], '#7fe0c0', 2);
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
      return { z, draw: () => void (tall > 2 && flameAt(frame, p.x + p.dir * (along - 0.5) * size.width, z, tall, i * 13 + k * 7, 'ember')) };
    }));
  },
};
