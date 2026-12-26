import { fighters } from '../data/fighters';
import { playerOf } from '../sim';
import type { Fighter } from '../sim/types';
import { drawFigure } from './rig/figure';
import { rigs } from './rig';
import type { RoadFrame } from './types';
import { project } from './view';

export function drawShadow({ ctx, camera }: RoadFrame, f: Fighter): void {
  const { width } = fighters.get(f.def).size;
  const { x, y } = project(camera, f.x, 0, f.z);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x - width / 2 - 2, y - 1, width + 4, 3);
  ctx.fillRect(x - width / 2, y - 2, width, 5);
}

export function drawFighter({ ctx, state, camera, time, options }: RoadFrame, f: Fighter): void {
  const def = fighters.get(f.def);
  const colour = state.players[playerOf(state, f.id)]?.colour ?? null;
  const { x, y } = project(camera, f.x, f.y, f.z);
  drawFigure(ctx, rigs.get(def.rig).look(f, def, { time, colour, lessFlashing: options.lessFlashing }), x, y, f.facing);
}
