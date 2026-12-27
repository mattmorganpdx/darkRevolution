// Where a horse is about to run: hoof-marks along the road, that go round every stone the rider sees and end on the one he
// does not. Pale while the line still follows somebody, hot once it stays where it is: then it is time to step off it.
import { ROAD, VIEW } from '../../data/tuning';
import { attackOf } from '../../sim';
import type { Way } from '../../sim/types';
import { zAt } from '../../sim/ways';
import { ring } from '../fx/shapes';
import { glow } from '../light';
import { fillPolygon } from '../pixels';
import type { RoadFrame } from '../types';
import { NEAR_Y, project } from '../view';

const APART = 26;
/** Half as wide as what comes along it. */
const HALF = 10;
const LINES = {
  follows: { band: 'rgba(150, 214, 220, 0.13)', edge: '#5a8a92', mark: '#a4d8d8' },
  set: { band: 'rgba(255, 122, 60, 0.26)', edge: '#e8783c', mark: '#ffe2a0' },
};

export function drawWays(frame: RoadFrame): void {
  const { ctx, state, camera } = frame;
  for (const f of state.fighters) {
    if (f.action.kind !== 'attack' || !f.action.way) continue;
    const { def, at } = attackOf(f)!;
    const { way } = f.action;
    // Once it runs, what is behind it is gone.
    if (at >= def.spans[0].to) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, NEAR_Y - ROAD.depth - 6 + camera.shakeY, VIEW.width, ROAD.depth + 18);
    ctx.clip();
    drawWay(frame, way, f.x, f.facing, at / def.windup);
    ctx.restore();
  }
}

function drawWay({ ctx, state, camera, time, options }: RoadFrame, { line, into, set }: Way, from: number, dir: 1 | -1, t: number): void {
  const colours = set ? LINES.set : LINES.follows;
  const rock = state.things.find((each) => each.id === into);
  const { scroll } = state.stage;
  const end = rock ? rock.x - dir * 12 : line.at(-1)!.x;
  const [low, high] = [Math.max(scroll, Math.min(from, end)), Math.min(scroll + VIEW.width, Math.max(from, end))];
  // It grows out from where he is.
  const reach = Math.min(1, t * 5) * (high - low);
  const [x0, x1] = dir > 0 ? [low, low + reach] : [high - reach, high];
  const y = (x: number) => project(camera, x, 0, zAt(line, x)).y;
  for (let x = Math.round(x0); x < x1; x += 4) {
    const [px, py] = [x - camera.x + camera.shakeX, y(x)];
    ctx.fillStyle = colours.band;
    ctx.fillRect(px, py - HALF, 4, HALF * 2);
    if (!set && Math.floor((x - time * dir) / 8) % 2) continue;
    ctx.fillStyle = colours.edge;
    ctx.fillRect(px, py - HALF, 4, 1);
    ctx.fillRect(px, py + HALF - 1, 4, 1);
  }
  // Marks that run the way he will.
  const runs = (time * (set ? 3.2 : 1.6)) % APART;
  for (let x = Math.floor(x0 / APART) * APART - APART; x < x1 + APART; x += APART) {
    const at = x + dir * runs;
    if (at < x0 + 4 || at > x1 - 4) continue;
    const [px, py] = [at - camera.x + camera.shakeX, y(at)];
    const v = (a: number, b: number): [number, number] => [px + dir * a, py + b];
    fillPolygon(ctx, [v(-6, -6), v(-1, -6), v(6, 0), v(-1, 6), v(-6, 6), v(1, 0)], colours.mark);
  }
  if (!rock || reach < high - low) return;
  // The stone he does not see.
  const foot = project(camera, rock.x, 0, rock.z);
  const beat = options.lessFlashing ? 0.5 : (time % 24) / 24;
  glow(ctx, foot.x, foot.y, 34, set ? '#e8783c' : '#8fe0d8', 0.7, 0.6);
  ring(ctx, foot.x, foot.y, 17 + 7 * beat, 9 + 4 * beat, colours.mark, 2);
}
