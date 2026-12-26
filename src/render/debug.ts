import { hurtBox, strikeBoxes, type WorldBox } from '../sim';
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
  for (const f of state.fighters) {
    show(hurtBox(f), '#4cff6a');
    for (const { box } of strikeBoxes(f)) show(box, '#ff3b4a');
    const { x, y } = project(camera, f.x, hurtBox(f).y1, f.z);
    drawText(ctx, `${f.id} ${f.action.kind} ${f.action.step}`, x, y - 18, { align: 'center', colour: '#ffffff' });
    drawText(ctx, `${f.health}`, x, y - 9, { align: 'center', colour: '#4cff6a' });
  }
  const { encounter, locked, scroll } = state.stage;
  drawText(ctx, `STEP ${state.step}  X ${Math.round(scroll)}  ${encounter ? `${encounter.id} ${encounter.wave}` : '-'}${locked ? '  LOCKED' : ''}`, 476, 260, { align: 'right', colour: '#ffffff' });
}
