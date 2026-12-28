import { registry } from '../../core/registry';
import { fighters } from '../../data/fighters';
import { partOf } from '../../sim/parts';
import type { Fighter } from '../../sim/types';
import { markOf } from '../fx/marks';
import type { RoadFrame } from '../types';
import { project } from '../view';
import { harrowrootGiant } from './harrowroot';
import { skarnGiant } from './skarn';
import { throne } from './throne';
import type { GiantDef, GiantLook, Piece } from './types';

export const giants = registry<GiantDef>('giant', [skarnGiant, throne, harrowrootGiant]);

/** The pieces of a giant as it is now, for the renderer to put in order of depth among everybody. */
export function piecesOf(giant: GiantDef, { ctx, state, camera, marks, time, options }: RoadFrame, f: Fighter): Piece[] {
  const mark = markOf(marks, f.id);
  const look: GiantLook = {
    ctx, camera, time, stage: state.stage.id, fighter: f, elves: state.fighters.filter((e) => e.team !== f.team && e.action.kind !== 'dead'), def: fighters.get(f.def), lessFlashing: options.lessFlashing,
    flash: (part) => mark.flash && (mark.part ?? null) === part,
    place: (x, y, z) => project(camera, x, y, z),
    at(part, forward = 0, up = 0, across = 0) {
      const from = part === null ? { x: 0, y: 0, z: 0 } : partOf(f, part);
      return project(camera, f.x + f.facing * (from.x + forward) + mark.aside, f.y + from.y + up, f.z + from.z + across);
    },
  };
  mark.tip = giant.glint?.(look) ?? null;
  return giant.pieces(look);
}
