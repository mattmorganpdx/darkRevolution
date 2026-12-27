// For whoever plays by touch: the lower right corner is under a thumb. An enemy there who is about to strike is pointed at
// from beside it, at his own depth on the road. On keys nothing of this is drawn.
import { TOUCH_NAMES } from '../../core/bindings';
import { fighters } from '../../data/fighters';
import type { Fighter, SimState } from '../../sim/types';
import { strikeNow } from '../rig/motion';
import type { Camera, RoadFrame } from '../types';
import { project } from '../view';

/** From here on, to the right, a thumb and its buttons may be over whoever stands on the road. */
export const UNDER_THUMB = 352;

/** Enemies under it who wind up a blow. A giant is larger than any thumb. */
export const hiddenBlows = (state: Readonly<SimState>, camera: Camera): Fighter[] =>
  state.fighters.filter((f) => f.team === 'crown' && !fighters.get(f.def).bodiless && project(camera, f.x, 0, f.z).x > UNDER_THUMB && strikeNow(f)?.winding);

export function drawHiddenBlows(frame: RoadFrame): void {
  const { ctx, state, camera, time, options, label } = frame;
  if (!state.players.some((p, i) => p.joined && label('light', i) === TOUCH_NAMES.light)) return;
  for (const f of hiddenBlows(state, camera)) {
    const { step, windup } = f.action as Extract<Fighter['action'], { kind: 'attack' }>;
    const last = windup - step <= 14;
    const x = UNDER_THUMB - 14 + (options.lessFlashing ? 0 : Math.round(Math.sin(time / 4) * 1.5));
    const { y } = project(camera, f.x, 0, f.z);
    // A point towards him, white when it is time to roll.
    for (const [grow, colour] of [[2, '#1a1013'], [0, last ? '#fff6e0' : '#ff9a4a']] as const) {
      ctx.fillStyle = colour;
      for (let i = -grow; i < 6 + grow; i++) {
        const half = Math.max(0, 6 + grow - Math.max(0, i));
        ctx.fillRect(x + i, y - 18 - half, 1, 2 * half);
      }
    }
  }
}
