// What flies, by `MissileDef.look`.
import { missiles } from '../../data/missiles';
import type { Missile } from '../../sim/types';
import { ring } from '../fx/shapes';
import { podArt } from '../giants/harrowroot/paint';
import { lay } from '../giants/skarn/paint';
import { glow } from '../light';
import { drawLine, fillPolygon } from '../pixels';
import type { RoadFrame } from '../types';
import { project } from '../view';

type Painter = (frame: RoadFrame, x: number, y: number, m: Missile) => void;

const arrow: Painter = ({ ctx }, x, y, m) => {
  const fast = Math.hypot(m.vx, m.vy) || 1;
  const [ux, uy] = [m.vx / fast, -m.vy / fast];
  const at = (u: number): [number, number] => [x + ux * u, y + uy * u];
  drawLine(ctx, at(-30), at(-14), 'rgba(217, 230, 240, 0.35)');
  drawLine(ctx, at(-11), at(7), '#1c1210', 3);
  drawLine(ctx, at(-11), at(6), '#b98757');
  drawLine(ctx, at(-13), at(-9), '#d9d0bd', 3);
  drawLine(ctx, at(7), at(10), '#e6edf2', 2);
};

const gob: Painter = ({ ctx, time, options }, x, y, m) => {
  glow(ctx, x, y, 26, '#e8783c', 0.6);
  // A tail of what it has let go of.
  for (let i = 5; i > 0; i--) {
    const size = 7 - i;
    ctx.fillStyle = i > 3 ? '#8c3a26' : '#e8783c';
    ctx.fillRect(Math.round(x - m.vx * i * 1.6 - size / 2), Math.round(y + m.vy * i * 1.6 - size / 2 + (options.lessFlashing ? 0 : Math.sin(time / 2 + i))), size, size);
  }
  for (const [half, colour] of [[6, '#a83c24'], [5, '#e8783c'], [3, '#ffd07a'], [1, '#fff8e0']] as const) {
    ctx.fillStyle = colour;
    ctx.fillRect(x - half, y - half + 1, half * 2, half * 2 - 2);
    ctx.fillRect(x - half + 1, y - half, half * 2 - 2, half * 2);
  }
};

/** Varn's: as long as he is, and it dips as it falls. */
const lance: Painter = ({ ctx }, x, y, m) => {
  const fast = Math.hypot(m.vx, m.vy) || 1;
  const [ux, uy] = [m.vx / fast, -m.vy / fast];
  const at = (u: number, v = 0): [number, number] => [x + ux * u - uy * v, y + uy * u + ux * v];
  for (const v of [-3, 3]) drawLine(ctx, at(-58, v), at(-38, v), 'rgba(190, 230, 230, 0.3)');
  drawLine(ctx, at(-44), at(20), '#1c1210', 4);
  drawLine(ctx, at(-44), at(20), '#a0744a', 2);
  for (let u = -38; u < 16; u += 9) drawLine(ctx, at(u), at(u + 2), '#535d6b', 2);
  fillPolygon(ctx, [at(17, -3), at(32), at(17, 3), at(13)], '#1c1210');
  fillPolygon(ctx, [at(18, -2), at(30), at(18, 2), at(15)], '#e6edf2');
  fillPolygon(ctx, [at(8), at(-3, -5), at(-14, -2), at(-6)], '#4fa0a4');
};

/** A Briar's: pale and thick at one end, and it turns about itself as it flies. */
const thorn: Painter = ({ ctx, time }, x, y, m) => {
  const fast = Math.hypot(m.vx, m.vz) || 1;
  const [ux, uy] = [m.vx / fast, -m.vz / fast];
  const at = (u: number, v = 0): [number, number] => [x + ux * u - uy * v, y + uy * u + ux * v];
  drawLine(ctx, at(-20), at(-9), 'rgba(226, 214, 176, 0.35)');
  fillPolygon(ctx, [at(-9, -3), at(10), at(-9, 3)], '#24140f');
  fillPolygon(ctx, [at(-8, -2), at(8), at(-8, 2)], '#d9c8a0');
  drawLine(ctx, at(-7, time % 8 < 4 ? -1 : 1), at(3), '#fff8e0');
  drawLine(ctx, at(-9), at(-7), '#92465c', 3);
};

/** The Ranger's: longer than a Bowman's, and it leaves a line of light behind it. */
const shot: Painter = ({ ctx }, x, y, m) => {
  const way = m.vx < 0 ? -1 : 1;
  glow(ctx, x, y, 22, '#7fe0c0', 0.6);
  for (const [v, long, colour] of [[-3, 40, 'rgba(127, 224, 192, 0.35)'], [0, 66, 'rgba(220, 255, 240, 0.7)'], [3, 40, 'rgba(127, 224, 192, 0.35)']] as const) drawLine(ctx, [x - way * long, y + v], [x - way * 16, y + v], colour);
  drawLine(ctx, [x - way * 18, y], [x + way * 8, y], '#12201c', 3);
  drawLine(ctx, [x - way * 18, y], [x + way * 8, y], '#e8c08a');
  drawLine(ctx, [x - way * 20, y], [x - way * 14, y], '#7fe0c0', 5);
  fillPolygon(ctx, [[x + way * 5, y - 5], [x + way * 18, y + 0.5], [x + way * 5, y + 6]], '#12201c');
  fillPolygon(ctx, [[x + way * 7, y - 3], [x + way * 16, y + 0.5], [x + way * 7, y + 4]], '#f4fff8');
};

/** Harrowroot's. In the air it turns over slowly. On the road it rocks, more and more, and the light in it comes through. */
const pod: Painter = ({ ctx, time, options }, x, y, m) => {
  if (m.left === undefined) {
    glow(ctx, x, y, 22, '#86e04a', 0.4);
    return lay(ctx, podArt(0), x, y + Math.round(Math.sin(time / 5)));
  }
  const near = Math.max(0, 1 - m.left / missiles.get(m.missile).lies!);
  const rocks = Math.sin(time * (0.16 + 0.5 * near)) * (0.8 + 2.4 * near);
  const beat = 0.5 + 0.5 * Math.sin(time * (0.12 + 0.3 * near));
  glow(ctx, x, y, 30, '#86e04a', 0.3 + 0.3 * near + 0.25 * beat);
  // It says that it is there to be hit.
  if (!options.lessFlashing || beat > 0.5) ring(ctx, x, y + 7, 15 + Math.round(beat * 3), 5 + Math.round(beat), '#c4ff7a');
  lay(ctx, podArt(near > 0.82 ? 2 : near > 0.4 ? 1 : 0), Math.round(x + rocks), y, { lean: (up) => up * rocks * 0.06 });
};

/** On its way home: spinning, and all lit up. */
const podBack: Painter = ({ ctx, time }, x, y, m) => {
  const fast = Math.hypot(m.vx, m.vy) || 1;
  const [ux, uy] = [m.vx / fast, -m.vy / fast];
  for (let i = 9; i > 0; i--) {
    const half = Math.round(8 - i * 0.75);
    ctx.fillStyle = i > 6 ? '#1d4a1c' : i > 3 ? '#3c8a2a' : '#7ad43e';
    ctx.fillRect(Math.round(x - ux * i * 6) - half, Math.round(y - uy * i * 6 + Math.sin(time / 2 + i) * 2) - half, half * 2, half * 2);
  }
  glow(ctx, x, y, 40, '#86e04a', 0.8);
  lay(ctx, podArt(time % 4 < 2 ? 1 : 2), x, y, { flip: time % 8 < 4 });
};

const painters: Record<string, Painter> = { arrow, gob, lance, thorn, pod, 'pod-back': podBack, shot };

/** Its shadow is on the road under it, so that one can see how deep it flies. */
export function drawMissile(frame: RoadFrame, m: Missile): void {
  const { ctx, camera } = frame;
  const { look, size } = missiles.get(m.missile);
  const ground = project(camera, m.x, 0, m.z);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(Math.round(ground.x - size.width / 2), ground.y - 1, size.width, 3);
  const { x, y } = project(camera, m.x, m.y, m.z);
  painters[look]?.(frame, x, y, m);
}
