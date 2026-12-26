import { hurtBox, hurtBoxes, livesNow, rocksOf, sizeNow, strikeBoxes, type WorldBox } from '../sim';
import { missileBox } from '../sim/missiles';
import { boxOfThing } from '../sim/rocks';
import { ring } from './fx/shapes';
import { drawText } from './font';
import { outline } from './pixels';
import type { RoadFrame } from './types';
import { project, projectBox } from './view';

/** What can be hit in green, what hits in red, and what everybody is doing. The band at the foot of a box is its depth. */
export function drawDebug({ ctx, state, camera }: RoadFrame): void {
  const show = (box: WorldBox, colour: string) => {
    const { x, y, width, height } = projectBox(camera, box);
    outline(ctx, x, y, width, height, colour);
    const far = project(camera, box.x0, 0, box.z1);
    outline(ctx, far.x, far.y, width, Math.max(1, Math.round(box.z1 - box.z0)), colour);
  };
  for (const rock of rocksOf(state)) show(boxOfThing(rock), '#ffd84c');
  for (const m of state.missiles) show(missileBox(m), '#ff3b4a');
  for (const p of state.patches) {
    const { x, y } = project(camera, p.x, 0, p.z);
    const size = sizeNow(p);
    const colour = livesNow(p) ? '#ff3b4a' : '#ff9a4c';
    if (size.is === 'strip') outline(ctx, Math.round(x - size.width / 2), Math.round(y - size.depth / 2), Math.round(size.width), Math.round(size.depth), colour);
    else ring(ctx, x, y, size.radius, size.radius, colour);
    if (size.is === 'ring') ring(ctx, x, y, size.radius - size.thick, size.radius - size.thick, colour);
  }
  for (const f of state.fighters) {
    for (const { box } of hurtBoxes(f)) show(box, f.warded ? '#9aa4ff' : '#4cff6a');
    for (const { box } of strikeBoxes(f)) show(box, '#ff3b4a');
    const { x, y } = project(camera, f.x, hurtBox(f).y1, f.z);
    drawText(ctx, `${f.id} ${f.action.kind} ${f.action.step}`, x, y - 18, { align: 'center', colour: '#ffffff' });
    drawText(ctx, `${f.health}`, x, y - 9, { align: 'center', colour: '#4cff6a' });
  }
  const { encounter, locked, scroll } = state.stage;
  drawText(ctx, `STEP ${state.step}  X ${Math.round(scroll)}  ${encounter ? `${encounter.id} ${encounter.wave}` : '-'}${locked ? '  LOCKED' : ''}`, 476, 260, { align: 'right', colour: '#ffffff' });
}
