import { stages } from '../data/stages';
import { things } from '../data/things';
import { PALETTE } from './palette';
import type { RoadFrame } from './types';
import { project } from './view';

/** Something that stands on the road, to be drawn in order of depth among the fighters. */
export interface Standing {
  z: number;
  draw(): void;
}

/** PLACEHOLDER: things, pickups, Beacons and the flame of dropped Sparks as plain boxes. The Cinder Road (M1) paints them. */
export function standingProps({ ctx, state, camera }: RoadFrame): Standing[] {
  const box = (x: number, z: number, width: number, height: number, colour: string): Standing => ({
    z,
    draw() {
      const at = project(camera, x, 0, z);
      ctx.fillStyle = colour;
      ctx.fillRect(at.x - width / 2, at.y - height, width, height);
    },
  });
  return [
    ...state.things.map((t) => box(t.x, t.z, things.get(t.thing).size.width, things.get(t.thing).size.height, PALETTE.ash)),
    ...state.pickups.map((p) => box(p.x, p.z, 6, 6, PALETTE.gold)),
    ...stages.get(state.stage.id).beacons.map((b) => box(b.x, b.z, 16, b.small ? 30 : 60, state.stage.lit.includes(b.id) ? PALETTE.ember : PALETTE.ash)),
    ...(state.flame ? [box(state.flame.x, state.flame.z, 6, 12, PALETTE.ember)] : []),
  ];
}
