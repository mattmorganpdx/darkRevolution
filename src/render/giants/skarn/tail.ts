// His tail: great stones strung on a chain, the last of them a club. Raised behind the edge of the screen as a warning, and
// then all along the road. The sim's patch says where it is; `src/render/props/patches.ts` asks for the picture.
import { patches } from '../../../data/patches';
import { ROAD, VIEW } from '../../../data/tuning';
import { sizeNow } from '../../../sim';
import type { Patch } from '../../../sim/types';
import type { Vec } from '../../pixels';
import type { Ctx, RoadFrame } from '../../types';
import { NEAR_Y, project } from '../../view';
import type { GiantLook, Piece } from '../types';
import { windOf } from './common';
import { art, clamp01, columns, lay, stoneAt, type Art } from './paint';

const RADII = [16, 19, 22, 26, 30, 35, 40];

/** One stone of it, with short pillars standing up along its back. */
function boulder(size: number, club = false): Art {
  const r = RADII[size];
  return art(`boulder ${size} ${club}`, [r + 16, r + 16, r + 18, r + 4], (slab) => {
    const is = columns(40 + size, -r - 12, r + 12, [6, 11], [9, 18]);
    const round = (n: number): Vec[] => Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2;
      const k = n * (1 + 0.09 * Math.sin(i * 2.3 + size));
      return [Math.cos(a) * k, Math.sin(a) * k];
    });
    for (const a of club ? [-0.2, 0.5, 1.1, 1.8, 2.5, 3.2] : [1.15]) {
      const [c, s, long] = [Math.cos(a), Math.sin(a), r + (club ? 14 : 11)];
      slab.fill([[c * r * 0.7 - s * 7, s * r * 0.7 + c * 7], [c * long - s * 3, s * long + c * 3], [c * long + s * 2, s * long - c * 2], [c * r * 0.7 + s * 6, s * r * 0.7 - c * 6]], (x, y) => stoneAt({ column: 3, wide: 9, across: 0.5, below: 9, seam: false }, x, y, 0.75, 6));
    }
    slab.fill(round(r), (x, y) => stoneAt(is.at(x, y), x, y, clamp01(0.45 + x / (r * 2.6) + y / (r * 2.4)), 40 + size));
    slab.edge();
  });
}

export const paintsOfTail = [...RADII.map((_, size) => () => boulder(size)), () => boulder(3, true)];

/** Along a line of places, smoothly. */
function along(points: readonly Vec[], t: number): Vec {
  const s = clamp01(t) * (points.length - 1);
  const i = Math.min(points.length - 2, Math.floor(s));
  const k = s - i;
  const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
  const on = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * k + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * k * k + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * k ** 3);
  return [on(0), on(1)];
}

/** From where it is thickest to its club. */
function stones(points: readonly Vec[], thickest: number): Array<{ at: Vec; size: number; club: boolean }> {
  const COUNT = 22;
  return Array.from({ length: COUNT }, (_, i) => {
    const t = i / (COUNT - 1);
    const club = i === COUNT - 1;
    return { at: along(points, t), size: club ? 3 : Math.max(0, Math.round(thickest * (1 - t) ** 0.8)), club };
  });
}

const put = (ctx: Ctx, { at: [x, y], size, club }: ReturnType<typeof stones>[number]) => lay(ctx, boulder(size, club), Math.round(x), Math.round(y));

/** Held up behind the edge of the screen for as long as the attack winds up, drawn back, and then down out of sight to come along the road. */
export function raisedTail(look: GiantLook): Piece[] {
  const now = windOf(look.fighter);
  if (now?.id !== 'skarn.sweep') return [];
  const coming = now.windup + patches.get('skarn.tail').warns;
  if (now.at >= coming) return [];
  const [rises, falls] = [Math.sin(clamp01(now.at / 26) * Math.PI * 0.5), clamp01((now.at - coming + 12) / 12) ** 2];
  const sway = Math.sin(look.time / 7) * 7;
  const right = VIEW.width + look.camera.shakeX;
  const tip = 250 - 185 * rises + falls * 190;
  const points: Vec[] = [[right + 90, 40], [right + 66, 170], [right + 10, 216 - 50 * rises], [right - 26 + sway * 0.5, tip + 62], [right - 44 + sway + falls * 60, tip]];
  return [{ z: ROAD.depth + 0.6, draw: () => stones(points, 5).forEach((s) => put(look.ctx, s)) }];
}

/** Lying right across the road, and going along it. */
export function sweepingTail(frame: RoadFrame, p: Patch, live: boolean): Piece[] {
  if (!live) return [];
  const { ctx, camera, time } = frame;
  const { x } = project(camera, p.x, 0, 0);
  const size = sizeNow(p);
  const half = size.is === 'strip' ? size.width / 2 : 17;
  const y = camera.shakeY;
  const points: Vec[] = [[x + 330, y - 60], [x + 210, y + 40], [x + 110, y + 128], [x + 34, y + 182], [x + 4, y + 212], [x - 8, y + 240]];
  const pieces: Piece[] = stones(points, 6).map((s) => {
    const z = NEAR_Y - (s.at[1] - camera.shakeY + RADII[s.size] * 0.6);
    return { z: z > ROAD.depth - 6 ? ROAD.depth + 0.8 : z, draw: () => put(ctx, s) };
  });
  // Sand thrown up before it.
  for (let i = 0; i < 7; i++) {
    const z = 4 + i * 9;
    pieces.push({ z, draw() {
      const foot = project(camera, p.x, 0, z).y;
      for (let k = 0; k < 4; k++) {
        const high = 5 + ((i * 7 + k * 5 + time * 3) % 17);
        const wide = 10 - k * 2;
        ctx.fillStyle = k % 2 ? '#8a6f68' : '#c49c8a';
        ctx.fillRect(Math.round(x - half - 4 - k * 7 - ((time + i * 3) % 5)), foot - high * (1 - k * 0.2), wide, 3);
      }
    } });
  }
  return pieces;
}
