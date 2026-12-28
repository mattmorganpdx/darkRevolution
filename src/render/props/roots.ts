// What the gift Root does to somebody: roots come up round their feet, draw tight, and let go again.
import { fighters } from '../../data/fighters';
import { gifts } from '../../data/gifts';
import { drawLine } from '../pixels';
import type { Ctx, RoadFrame } from '../types';
import { project } from '../view';
import type { Fighter } from '../../sim/types';
import type { Standing } from '.';

const GREEN = gifts.get('root').colour;
/** Steps they take to come up, and to go down again. */
const COMES = 7;
const GOES = 12;
const OUTLINE = '#120f0c';

/** One, from the road at `x`, up and over towards `to`. `grown` is 0 to 1. */
export function drawRoot(ctx: Ctx, x: number, y: number, to: number, high: number, grown: number): void {
  const many = 9;
  let last: [number, number] = [x, y];
  for (const [colour, thick] of [[OUTLINE, 5], ['#5f4a30', 3], [GREEN, 1]] as const) {
    last = [x, y];
    for (let i = 1; i <= Math.round(many * grown); i++) {
      const t = i / many;
      const at: [number, number] = [x + (to - x) * t * t + Math.sin(t * 5) * 2, y - Math.sin(t * Math.PI * 0.62) * high];
      drawLine(ctx, last, at, colour, t > 0.75 ? Math.max(1, thick - 2) : thick);
      last = at;
    }
  }
}

/** Steps since they came up: somebody small staggers for just as long. For the rest it does not show. */
const sinceOf = ({ action, rooted = 0 }: Fighter): number => (action.kind === 'stagger' && action.length - action.step <= rooted + 1 ? action.step + 1 : COMES);

/** In front of whoever is held, and one behind. */
export const rootsHolding = ({ ctx, state, camera }: RoadFrame): Standing[] => {
  return state.fighters.flatMap((f) => {
    const { size, bodiless } = fighters.get(f.def);
    if (!f.rooted || bodiless) return [];
    const grown = Math.min(1, sinceOf(f) / COMES, f.rooted / GOES);
    const { x, y } = project(camera, f.x, 0, f.z);
    const half = size.width / 2 + 5;
    const high = Math.min(34, 10 + size.height * 0.36);
    return [
      { z: f.z + 0.5, draw: () => drawRoot(ctx, x + half * 0.4, y - 3, x - half * 0.5, high * 1.1, grown) },
      { z: f.z - 0.5, draw() {
        drawRoot(ctx, x - half, y + 1, x + half * 0.7, high, grown);
        drawRoot(ctx, x + half, y + 2, x - half * 0.6, high * 0.7, grown);
        // The road is broken where they came up.
        ctx.fillStyle = OUTLINE;
        for (const dx of [-half, half]) ctx.fillRect(Math.round(x + dx) - 4, y + 1, 9, 2);
      } },
    ];
  });
};
