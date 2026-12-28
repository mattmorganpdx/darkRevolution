// Ground that harms, by `PatchDef.look`. Drawn from what the sim says of it now (`sizeNow`), so that the picture and the
// harm never disagree. `ground` lies under everybody; `flames` stand among them, each at its own depth.
import { patches } from '../../data/patches';
import type { PatchShape } from '../../data/types';
import { ROAD, VIEW } from '../../data/tuning';
import { livesNow, sizeNow } from '../../sim';
import type { Patch } from '../../sim/types';
import { ring } from '../fx/shapes';
import { draggedBough, limb } from '../giants/harrowroot/limbs';
import { sweepingTail } from '../giants/skarn/tail';
import { drawFlame, glow } from '../light';
import { drawLine, fillPolygon } from '../pixels';
import type { RoadFrame } from '../types';
import { NEAR_Y, project } from '../view';
import type { Standing } from '.';
import { pyre, shields, volley } from './spells';

interface Seen {
  frame: RoadFrame;
  p: Patch;
  size: PatchShape;
  live: boolean;
  /** Of its warning, or of its life: 0 to 1. */
  t: number;
  /** Its middle, on the picture. */
  x: number;
  y: number;
}
export interface PatchLook {
  ground(seen: Seen): void;
  flames?(seen: Seen): Standing[];
}
export const radiusOf = (size: PatchShape) => (size.is === 'strip' ? size.width / 2 : size.radius);

/** Small fires all over a round place. */
const flames: PatchLook = {
  ground({ frame: { ctx }, size, live, t, x, y }) {
    const r = radiusOf(size);
    const left = live ? Math.min(1, (1 - t) * 5) : 0.4;
    glow(ctx, x, y, r * 1.5, '#e8783c', 0.7 * left, 0.8);
    ring(ctx, x, y, r - 1, r - 1, '#8c3a26', 2);
  },
  flames({ frame, p, size, live, t }) {
    if (!live) return [];
    const r = radiusOf(size) * 0.62;
    const left = Math.min(1, (1 - t) * 4, t * 12 + 0.3);
    return [0, 1, 2, 3, 4].map((i) => {
      const [dx, dz] = i ? [Math.cos(i * 1.57 + 0.6) * r, Math.sin(i * 1.57 + 0.6) * r] : [0, 0];
      return { z: p.z + dz, draw: () => flameAt(frame, p.x + dx, p.z + dz, (9 + ((i * 5) % 7)) * left, i * 11, 'ember') };
    });
  },
};

/** A circle that glows on the road and closes in on itself. Then fire comes down on it from above the picture. */
const pillar: PatchLook = {
  ground({ frame: { ctx, options, time }, size, live, t, x, y }) {
    const r = radiusOf(size);
    if (live) return glow(ctx, x, y, r * 2, '#4fa0ff', 0.9 * (1 - t * 0.6), 0.8);
    glow(ctx, x, y, r * 1.2, '#4fa0ff', 0.25 + 0.5 * t, 0.9);
    const lit = options.lessFlashing || t < 0.6 || Math.floor(time / 4) % 2 === 0;
    ring(ctx, x, y, r, r, lit ? '#a8d8ff' : '#4fa0ff', 2);
    ring(ctx, x, y, r * (1 - t), r * (1 - t), '#4fa0ff');
  },
  flames({ frame: { ctx, camera, time }, p, size, live, t, x, y }) {
    if (!live) return [];
    // Widest as it lands, and gone from the top down.
    const half = radiusOf(size) * (t < 0.2 ? 0.7 + t * 1.5 : 1 - (t - 0.2) * 0.9);
    return [{
      z: p.z,
      draw() {
        const foot = y + Math.round(radiusOf(size) * 0.3);
        for (const [share, colour] of [[1, '#2350b8'], [0.74, '#4fa0ff'], [0.46, '#a8d8ff'], [0.22, '#ffffff']] as const) {
          ctx.fillStyle = colour;
          for (let row = camera.shakeY - 8; row < foot; row += 4) {
            const lick = Math.sin(row / 9 + time * 0.9) * 3 * share;
            const wide = Math.max(1, Math.round(half * share * (row > foot - 10 ? 1 - (row - foot + 10) / 26 : 1)));
            ctx.fillRect(Math.round(x - wide + lick), row, wide * 2, 4);
          }
        }
        glow(ctx, x, foot - 40, 90, '#4fa0ff', 0.5 * (1 - t));
      },
    }];
  },
};

/** The road itself thrown up, in a ring that goes out. */
const shock: PatchLook = {
  ground({ frame: { ctx }, size, live, t, x, y }) {
    if (!live) return;
    const r = radiusOf(size);
    const thick = size.is === 'ring' ? size.thick : 6;
    for (const [back, colour, wide] of [[thick, '#5d5763', 2], [thick * 0.55, '#b8a898', 2], [0, '#fff0d8', 3]] as const) if (t < 0.85 || back) ring(ctx, x, y, r - back, r - back, colour, wide);
  },
  flames({ frame, p, size, live }) {
    if (!live) return [];
    const { ctx, camera } = frame;
    const r = radiusOf(size);
    return Array.from({ length: 18 }, (_, i) => (i / 18) * Math.PI * 2 + 0.17).flatMap((a, i) => {
      const [at, z] = [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r];
      if (z < 0 || z > ROAD.depth) return [];
      const up = 5 + ((i * 7) % 6);
      return [{ z, draw() {
        const { x, y } = project(camera, at, 0, z);
        ctx.fillStyle = '#8a7c78';
        ctx.fillRect(x - 3, y - up, 6, up);
        ctx.fillStyle = '#e8dccb';
        ctx.fillRect(x - 2, y - up - 2, 4, 3);
      } }];
    });
  },
};

/** Fire in a row right across the road. Before it is live, the strip it will burn is marked. */
const wall: PatchLook = {
  ground({ frame: { ctx, time }, size, live, t, x, y }) {
    if (size.is !== 'strip') return;
    const [left, top] = [Math.round(x - size.width / 2), Math.round(y - size.depth / 2)];
    ctx.fillStyle = live ? 'rgba(79, 160, 255, 0.35)' : `rgba(79, 160, 255, ${(0.12 + 0.25 * t).toFixed(2)})`;
    ctx.fillRect(left, top, Math.round(size.width), Math.round(size.depth));
    if (live) return;
    ctx.fillStyle = '#a8d8ff';
    for (const edge of [left, left + Math.round(size.width) - 1]) for (let row = (time >> 1) % 8; row < size.depth; row += 8) ctx.fillRect(edge, top + row, 1, 4);
    for (const edge of [top, top + Math.round(size.depth) - 1]) for (let at = (time >> 1) % 8; at < size.width; at += 8) ctx.fillRect(left + at, edge, 4, 1);
  },
  flames({ frame, p, size, live, t }) {
    if (!live || size.is !== 'strip') return [];
    const left = Math.min(1, (1 - t) * 6, t * 14 + 0.3);
    const [from, to] = [Math.max(2, p.z - size.depth / 2), Math.min(ROAD.depth - 2, p.z + size.depth / 2)];
    return Array.from({ length: Math.max(1, Math.round((to - from) / 9)) }, (_, i) => {
      const z = from + i * 9;
      return { z, draw: () => flameAt(frame, p.x + ((i * 5) % 7) - 3, z, ((p.patch === 'crawl' ? 20 : 28) + ((i * 7) % 9)) * left, i * 13, 'blue') };
    });
  },
};

/** The wall behind breathes, and the floor in front of it burns blue as far as the near edge. Before that it is marked, and the wall glows. */
const hall: PatchLook = {
  ground: wall.ground,
  flames({ frame, p, size, live, t }) {
    if (size.is !== 'strip') return [];
    const { ctx, camera } = frame;
    const back = ROAD.depth + 0.8;
    const mouths = Math.max(2, Math.round(size.width / 60));
    const high = live ? 74 * Math.min(1, t * 9 + 0.35, (1 - t) * 6) : 4 + 14 * t;
    const jets = Array.from({ length: mouths }, (_, i): Standing => {
      const at = p.x + size.width * ((i + 0.5) / mouths - 0.5);
      return { z: back, draw() {
        const { x, y } = project(camera, at, 0, ROAD.depth);
        glow(ctx, x, y - high * 0.5, live ? 54 : 20 + 26 * t, '#4fa0ff', live ? 0.6 : 0.2 + 0.5 * t);
        flameAt(frame, at, ROAD.depth, high, i * 23, 'blue');
      } };
    });
    if (!live) return jets;
    const left = Math.min(1, (1 - t) * 6, t * 10 + 0.3);
    const across = Math.round(size.width / 26);
    // Every other one stands back a little, so that they are no fence.
    const fires = Array.from({ length: across * 3 }, (_, i): Standing => {
      const [col, row] = [i % across, Math.floor(i / across)];
      const z = 8 + row * 20 + (col % 2) * 9;
      return { z, draw: () => flameAt(frame, p.x + size.width * ((col + 0.5) / across - 0.5), z, (17 + ((i * 7) % 11)) * left, i * 13, 'blue') };
    });
    return [...jets, ...fires];
  },
};

/** Bars in the floor with fire under them. */
const grate: PatchLook = {
  ground({ frame: { ctx, time }, size, live, t, x, y }) {
    if (size.is !== 'strip') return;
    const [left, wide] = [Math.round(x - size.width / 2), Math.round(size.width)];
    const [top, high] = [Math.round(y - ROAD.depth / 2), ROAD.depth];
    const heat = live ? 1 : t;
    ctx.fillStyle = `rgba(232, 96, 44, ${(0.15 + 0.45 * heat).toFixed(2)})`;
    ctx.fillRect(left, top, wide, high);
    if (heat > 0.5) glow(ctx, x, y, size.width * 0.75, '#ff8a3c', (0.4 + 0.1 * Math.sin(time / 9)) * heat, 0.7);
    ctx.fillStyle = '#120a0c';
    for (let at = left; at < left + wide; at += 9) ctx.fillRect(at, top, 4, high);
    for (let row = top; row < top + high; row += 16) ctx.fillRect(left, row, wide, 2);
  },
  flames({ frame, p, size, live, t }) {
    if (!live || size.is !== 'strip') return [];
    const left = Math.min(1, (1 - t) * 400, t * 400 + 0.3);
    const across = Math.round(size.width / 18);
    return Array.from({ length: across * 3 }, (_, i): Standing => {
      const [col, row] = [i % across, Math.floor(i / across)];
      const z = 6 + row * 20 + (col % 2) * 10;
      return { z, draw: () => flameAt(frame, p.x + size.width * ((col + 0.5) / across - 0.5), z, (11 + ((i * 7) % 9)) * left, i * 17, 'ember') };
    });
  },
};

/** The floor is going to drop, and which way: arrows on it that run where everybody will slide. The picture leans with it (`../fx/tilt.ts`). */
const tilt: PatchLook = {
  ground({ frame: { ctx, camera, time }, p, live, t }) {
    const strength = live ? Math.min(1, (1 - t) * 6) * 0.8 : 0.25 + 0.6 * t;
    ctx.globalAlpha = strength;
    ctx.fillStyle = '#ffb040';
    const runs = ((live ? time * 1.6 : time * 0.7) % 60) * p.dir;
    for (const [row, z] of [14, 32, 50].entries()) {
      const { y } = project(camera, 0, 0, z);
      for (let at = -60 + ((row * 30) % 60); at < VIEW.width + 60; at += 60) {
        const tip = Math.round(at + runs);
        for (let i = 0; i < 7; i++) for (const side of [-1, 1]) ctx.fillRect(tip - p.dir * i * 2, y + side * i, 5, 1);
      }
    }
    ctx.globalAlpha = 1;
  },
};

/** Bones that shoot up out of the floor and go down again, in a ring that runs outwards. */
const bones: PatchLook = {
  ground: (seen) => shock.ground(seen),
  flames({ frame, p, size, live, t }) {
    if (!live) return [];
    const { ctx, camera } = frame;
    const r = radiusOf(size) - 4;
    const many = Math.min(40, 14 + Math.round(r / 5));
    return Array.from({ length: many }, (_, i) => (i / many) * Math.PI * 2 + 0.1).flatMap((a, i): Standing[] => {
      const [at, z] = [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r];
      if (z < 0 || z > ROAD.depth) return [];
      return [{ z, draw() {
        const { x, y } = project(camera, at, 0, z);
        const up = Math.round((16 + ((i * 7) % 12)) * Math.min(1, (1 - t) * 5));
        const leans = Math.round(Math.cos(a) * 5);
        fillPolygon(ctx, [[x - 5, y + 1], [x + leans, y - up - 2], [x + 5, y + 1]], '#0d0b11');
        fillPolygon(ctx, [[x - 3, y], [x + leans, y - up], [x + 3, y]], '#b9ad9c');
        fillPolygon(ctx, [[x, y], [x + leans, y - up], [x + 3, y]], '#6f665f');
      } }];
    });
  },
};

/** Three flames abreast that run along the road, the tail of them dying behind. */
const blaze: PatchLook = {
  ground({ frame: { ctx }, live, t, x, y }) {
    if (live) glow(ctx, x, y, 34, '#4fa0ff', 0.6 * (1 - t * 0.6), 0.6);
  },
  flames({ frame, p, live, t }) {
    if (!live) return [];
    const left = Math.min(1, (1 - t) * 4, t * 16 + 0.5);
    return [-9, 0, 9].flatMap((dz, i) => {
      const z = p.z + dz;
      return z < 0 || z > ROAD.depth ? [] : [{ z, draw() {
        for (const [back, high] of [[22, 7], [12, 12], [0, 20]] as const) flameAt(frame, p.x - p.dir * (back + (i % 2) * 4), z, high * left, i * 17 + back, 'blue');
      } }];
    });
  },
};

/** Fire that his mouth pours down from above the picture, and that walks along the beach. */
const breath: PatchLook = {
  ground: (seen) => wall.ground(seen),
  flames(seen) {
    const { frame: { ctx, camera, time }, p, live, t, x, y } = seen;
    const way = (patches.get(p.patch).moves ?? 0) * p.dir > 0 ? -1 : 1;
    const strength = live ? Math.min(1, (1 - t) * 5) : 0.25 * t;
    const pour: Standing = { z: ROAD.depth + 0.5, draw() {
      const top = camera.shakeY - 6;
      for (const [share, colour] of [[1, '#2350b8'], [0.66, '#4fa0ff'], [0.34, '#d4f0ff']] as const) {
        ctx.fillStyle = colour;
        for (let row = top; row < y; row += 4) {
          const down = (row - top) / Math.max(1, y - top);
          // Wide and in tatters where it leaves him, drawn together where it lands.
          const tatters = 0.78 + 0.22 * Math.sin((row >> 2) * 0.8 - time * 0.7);
          const wide = (12 - 4 * down) * share * strength * tatters;
          if ((!live && ((row >> 2) * 7 + time * 2) % 11 < 6) || wide < 0.5) continue;
          ctx.fillRect(Math.round(x + way * 96 * (1 - down) ** 1.3 + Math.sin(row / 11 - time * 0.6) * 3 - wide), row, Math.max(1, Math.round(wide * 2)), 4);
        }
      }
      glow(ctx, x, y - 6, 46, '#4fa0ff', 0.45 * strength);
    } };
    return [pour, ...(wall.flames?.(seen) ?? [])];
  },
};

/** Drawn with him (`src/render/giants/skarn/tail.ts`). Until it comes, dust runs along the edge it will come from. */
const tail: PatchLook = {
  ground({ frame: { ctx, camera, time }, size, live, t, x, y }) {
    if (size.is !== 'strip') return;
    if (live) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      return ctx.fillRect(Math.round(x - size.width / 2) - 4, Math.round(y - size.depth / 2), size.width + 14, size.depth);
    }
    for (let i = 0; i < 6; i++) {
      const left = VIEW.width - 12 - ((time * 2 + i * 9) % 26);
      ctx.fillStyle = `rgba(232, 200, 180, ${(0.2 + 0.6 * t).toFixed(2)})`;
      ctx.fillRect(left + camera.shakeX, Math.round(NEAR_Y - ROAD.depth + 6 + i * 11), 10, 2);
    }
  },
  flames: ({ frame, p, live }) => sweepingTail(frame, p, live),
};

/** Out of a grate in the floor: it smokes and glows under the bars, then stands up as high as the elf. */
const vent: PatchLook = {
  ground({ frame: { ctx, options, time }, size, live, t, x, y }) {
    const r = radiusOf(size);
    glow(ctx, x, y, r * (live ? 2 : 1.3), '#4fa0ff', live ? 0.9 : 0.2 + 0.6 * t, 0.9);
    if (live) return;
    const lit = options.lessFlashing || t < 0.6 || Math.floor(time / 4) % 2 === 0;
    ring(ctx, x, y, r, r, lit ? '#a8d8ff' : '#4fa0ff', 2);
  },
  flames({ frame, p, size, live, t }) {
    const r = radiusOf(size);
    // Little tongues between the bars are the warning.
    const high = live ? 46 * Math.min(1, t * 6 + 0.4, (1 - t) * 4) : 3 + 8 * t;
    return [[0, 0, 1], [-0.62, 0.1, 0.72], [0.62, 0.1, 0.72], [-0.3, -0.6, 0.8], [0.34, -0.6, 0.76], [0, 0.66, 0.7]].map(([dx, dz, by], i) => {
      const z = p.z + dz * r;
      return { z, draw: () => flameAt(frame, p.x + dx * r, z, high * by, i * 9, 'blue') };
    });
  },
};

/** From a mouth in the wall down over the road, right to the near edge. */
const mouth: PatchLook = {
  ground: wall.ground,
  flames({ frame, p, size, live, t }) {
    if (!live || size.is !== 'strip') return [];
    // It rolls out from the wall, and dies back to it.
    const reach = Math.min(1, t * 7 + 0.3);
    const left = Math.min(1, (1 - t) * 5);
    return Array.from({ length: 9 }, (_, row) => row / 8).filter((out) => out <= reach).flatMap((out, row) => {
      const z = ROAD.depth * (1 - out);
      return [-0.36, -0.12, 0.12, 0.36].map((dx, i) => ({
        z: z + 0.01 * i,
        draw() {
          const { ctx, camera, time } = frame;
          const from = project(camera, p.x + dx * size.width, 0, z);
          // High where it leaves the wall, and lower as it spreads.
          const high = (44 - 18 * out + ((row * 5 + i * 7) % 9)) * left;
          drawFlame(ctx, from.x + Math.round(((row % 2) - 0.5) * 7), from.y - Math.round(16 * (1 - out)), Math.max(4, high), time * 1.6 + row * 11 + i * 5, 'blue');
          if (i === 1 && row % 3 === 0) glow(ctx, from.x, from.y - 20, 70, '#4fa0ff', 0.4 * left);
        },
      }));
    });
  },
};

/** The road cracks, and pale points push up through it; then it is a tangle to the knee, for as long as it lasts. */
const thorns: PatchLook = {
  ground({ frame: { ctx, options, time }, size, live, t, x, y }) {
    const r = radiusOf(size);
    ctx.fillStyle = 'rgba(20, 10, 14, 0.55)';
    if (live) for (let dy = -r; dy <= r; dy += 2) {
      const half = Math.round(Math.sqrt(r * r - dy * dy) * 0.96);
      ctx.fillRect(Math.round(x) - half, Math.round(y + dy), half * 2, 2);
    }
    const lit = options.lessFlashing || t < 0.6 || Math.floor(time / 4) % 2 === 0;
    if (!live) ring(ctx, x, y, r, r, lit ? '#f0a8a8' : '#92465c', 2);
    else ring(ctx, x, y, r, r, '#6b2f45', 1);
    if (live) return;
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + 0.3;
      const out = r * Math.min(1, t * 1.4 + 0.2);
      drawLine(ctx, [x + Math.cos(a) * 3, y + Math.sin(a) * 3], [x + Math.cos(a + 0.25) * out * 0.5, y + Math.sin(a + 0.25) * out * 0.5], '#120b0e', 2);
      drawLine(ctx, [x + Math.cos(a + 0.25) * out * 0.5, y + Math.sin(a + 0.25) * out * 0.5], [x + Math.cos(a) * out, y + Math.sin(a) * out], '#120b0e');
    }
  },
  flames({ frame: { ctx, camera }, p, size, live, t }) {
    const r = radiusOf(size);
    const up = live ? Math.min(1, t * 24 + 0.3, (1 - t) * 14) : 0.24 * t;
    return Array.from({ length: 11 }, (_, i): Standing => {
      const [a, out] = [i * 2.4, r * Math.sqrt((i + 0.4) / 11.5) * 0.92];
      const z = p.z + Math.sin(a) * out;
      return { z, draw() {
        if (z < -4 || z > ROAD.depth + 4) return;
        const { x, y } = project(camera, p.x + Math.cos(a) * out, 0, z);
        const high = (9 + ((i * 5) % 6)) * up;
        const side = i % 2 ? 1 : -1;
        if (live) {
          drawLine(ctx, [x - side * 7, y], [x - side * 2, y - high * 0.8], '#160b10', 4);
          drawLine(ctx, [x - side * 2, y - high * 0.8], [x + side * 6, y], '#160b10', 4);
          drawLine(ctx, [x - side * 7, y], [x - side * 2, y - high * 0.8], '#92465c', 2);
          drawLine(ctx, [x - side * 2, y - high * 0.8], [x + side * 6, y], '#6b2f45', 2);
        }
        fillPolygon(ctx, [[x - 2, y - high * 0.4], [x + side * 2, y - high - 4], [x + 2, y - high * 0.4]], '#e4d4b0');
      } };
    });
  },
};

const CRACKS = Array.from({ length: 7 }, (_, i) => ({ turn: i * 0.9 + (i % 2) * 0.35, long: 0.75 + ((i * 7) % 5) / 14 }));
/** The road cracks from the middle out, with light in the cracks. Then a root as thick as a man breaks out of it. */
const root: PatchLook = {
  ground({ frame: { ctx, options, time }, size, live, t, x, y }) {
    const r = radiusOf(size);
    const grown = live ? 1 : Math.min(1, t * 1.25);
    const lit = options.lessFlashing || t < 0.6 || Math.floor(time / 4) % 2 === 0;
    if (!live) {
      glow(ctx, x, y, r * 1.3, '#86e04a', 0.12 + 0.4 * t, 0.8);
      ring(ctx, x, y, r, r, lit ? '#c4ff7a' : '#5a9a34', 2);
    }
    for (const { turn, long } of CRACKS) {
      const at = (s: number, bend: number): [number, number] => [x + Math.cos(turn + bend) * r * s * long, y + Math.sin(turn + bend) * r * s * long * 0.8];
      const [a, b, c] = [at(0.06, 0), at(0.5 * grown, 0.22), at(grown, -0.1)];
      drawLine(ctx, a, b, '#060705', 4);
      drawLine(ctx, b, c, '#060705', 3);
      if (!live) drawLine(ctx, a, b, lit ? '#c4ff7a' : '#5a9a34');
      if (!live && t > 0.4) drawLine(ctx, b, c, '#5a9a34');
    }
    if (live) for (const { turn } of CRACKS) {
      ctx.fillStyle = '#4a3c32';
      ctx.fillRect(Math.round(x + Math.cos(turn) * r * 0.8) - 3, Math.round(y + Math.sin(turn) * r * 0.6) - 2, 7, 4);
    }
  },
  flames({ frame: { ctx }, p, live, t, x, y }) {
    if (!live) return [];
    // Up at once, and slowly down again.
    const high = 70 * Math.min(1, t * 9 + 0.45, (1 - t) * 2.6);
    return [{ z: p.z, draw() {
      limb(ctx, [x - 11, y + 2], [x - 16, y - high * 0.6], [x + 5, y - high], [10, 4]);
      limb(ctx, [x + 12, y + 3], [x + 18, y - high * 0.3], [x + 9, y - high * 0.58], [7, 4]);
    } }];
  },
};

/** The half of the road that the bough will be dragged along lies in its shadow first, and leaves blow over it the way it will go. */
const bough: PatchLook = {
  ground({ frame: { ctx, camera, time }, p, size, live, t, x, y }) {
    if (size.is !== 'strip') return;
    const [top, high] = [Math.round(NEAR_Y - ROAD.depth + camera.shakeY), ROAD.depth];
    if (live) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      return ctx.fillRect(Math.round(x - size.width / 2) - 6, Math.round(y - size.depth / 2), size.width + 12, size.depth);
    }
    const { moves = 0, lives } = patches.get(p.patch);
    const to = x + p.dir * moves * lives;
    const [left, right] = [Math.max(0, Math.min(x, to) - size.width / 2), Math.min(VIEW.width, Math.max(x, to) + size.width / 2)];
    ctx.fillStyle = `rgba(6, 14, 6, ${(0.2 + 0.35 * t).toFixed(2)})`;
    ctx.fillRect(left, top, right - left, high);
    // Its edge, where one is safe.
    const edge = Math.round(to + (p.dir * size.width) / 2);
    ctx.fillStyle = '#c4ff7a';
    for (let row = (time >> 1) % 8; row < high; row += 8) ctx.fillRect(edge, top + row, 2, 4);
    ctx.globalAlpha = 0.35 + 0.5 * t;
    for (let i = 0; i < 15; i++) {
      const along = (((i * 37 + time * (1.4 + 2 * t) * p.dir) % (right - left)) + (right - left)) % (right - left);
      const tip = Math.round(left + along);
      const row = top + 5 + ((i * 23) % (high - 8));
      ctx.fillStyle = i % 3 ? '#7ab04a' : '#c4ff7a';
      for (let k = 0; k < 4; k++) for (const side of [-1, 1]) ctx.fillRect(tip - p.dir * k * 2, row + side * k, 3, 1);
    }
    ctx.globalAlpha = 1;
  },
  flames: ({ frame, p, live }) => draggedBough(frame, p, live),
};

const looks: Record<string, PatchLook> = { thorns, flames, pillar, shock, wall, hall, grate, tilt, bones, blaze, breath, tail, vent, mouth, root, bough, shields, volley, pyre };

function flameAt({ ctx, camera, time }: RoadFrame, at: number, z: number, high: number, turn: number, kind: 'ember' | 'blue'): void {
  const { x, y } = project(camera, at, 0, z);
  if (x < -20 || x > VIEW.width + 20) return;
  drawFlame(ctx, x, y, Math.max(3, high), time + turn, kind);
}

function see(frame: RoadFrame, p: Patch): { look: PatchLook; seen: Seen } | null {
  const { look, lives } = patches.get(p.patch);
  const live = livesNow(p);
  const { x, y } = project(frame.camera, p.x, 0, p.z);
  if (!looks[look] || (!live && p.step >= p.warns)) return null;
  return { look: looks[look], seen: { frame, p, size: sizeNow(p), live, t: live ? (p.step - p.warns) / Math.max(1, lives) : p.step / Math.max(1, p.warns), x, y } };
}

/** All that lies on the road, under everybody, and nowhere but on the road. */
export function drawGround(frame: RoadFrame): void {
  const { ctx, state, camera } = frame;
  if (!state.patches.length) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, NEAR_Y - ROAD.depth - 6 + camera.shakeY, VIEW.width, ROAD.depth + 18);
  ctx.clip();
  for (const p of state.patches) {
    const each = see(frame, p);
    each?.look.ground(each.seen);
  }
  ctx.restore();
}

export function flamesOf(frame: RoadFrame, p: Patch): Standing[] {
  const each = see(frame, p);
  return each?.look.flames?.(each.seen) ?? [];
}
