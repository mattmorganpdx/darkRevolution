// Places off the road (`SidePlace`): what hangs in them on a stand, and the dark one goes through on the way there and back.
import { stages } from '../../data/stages';
import { VIEW } from '../../data/tuning';
import { isWon, SIDES, sideOf } from '../../sim';
import { glow } from '../light';
import { dithered, drawLine } from '../pixels';
import { createPlate } from '../rig/plate';
import { paintWeapon, weaponArt } from '../rig/weapons';
import type { RoadFrame } from '../types';
import { project } from '../view';
import type { Standing } from '.';

const W = { post: '#3a2c22', lit: '#7d6246', dark: '#1d1510', iron: '#6d7680', stone: '#4a5046', stoneLit: '#7a8270' };
let plate: ReturnType<typeof createPlate> | null = null;

/** A block of stone with two forked posts on it, made to hold something long. Empty until a weapon is named (`SidePlace.stand.weapon`). */
export function standsOf(frame: RoadFrame): Standing[] {
  const { ctx, state, camera, time } = frame;
  const side = sideOf(state.stage, stages.get(state.stage.id));
  if (!side) return [];
  const { stand } = side;
  const taken = !!state.stage.standsReached?.includes(side.id);
  return [{
    z: stand.z,
    draw() {
      const { x, y } = project(camera, side.at + stand.x, 0, stand.z);
      const rect = (dx: number, up: number, w: number, h: number, colour: string) => {
        ctx.fillStyle = colour;
        ctx.fillRect(x + dx, y - up, w, h);
      };
      rect(-32, 3, 64, 5, 'rgba(0, 0, 0, 0.45)');
      rect(-29, 9, 58, 9, W.dark);
      rect(-28, 9, 56, 8, W.stone);
      rect(-28, 9, 56, 1, W.stoneLit);
      for (const dx of [-20, 18]) {
        rect(dx - 1, 41, 5, 33, W.dark);
        rect(dx, 41, 3, 33, W.post);
        rect(dx, 41, 1, 33, W.lit);
        for (const way of [-1, 1]) drawLine(ctx, [x + dx + 1, y - 38], [x + dx + 1 + way * 4, y - 46], W.post, 2);
        rect(dx - 1, 34, 5, 2, W.iron);
      }
      if (!stand.weapon || taken || !weaponArt[stand.weapon]) return;
      plate ??= createPlate();
      plate.begin(1, 1);
      paintWeapon(plate, weaponArt[stand.weapon], { at: [-30, 0], turn: 0, long: 1, wide: 1 });
      plate.print(ctx, x, y - 42);
      if (isWon(state.stage, side)) glow(ctx, x, y - 42, 40, '#f0d596', 0.4 + 0.1 * Math.sin(time / 20));
    },
  }];
}

/** Steps in which it grows light again. */
const DAWNS = 36;
/** It grows dark as somebody walks on into a way, and light again on the other side. In dots, from the edges in. */
export function drawPassing({ ctx, state }: RoadFrame): void {
  const { leaving = 0, side } = state.stage;
  const dark = Math.max(leaving / SIDES.walks, side ? 1 - side.step / DAWNS : 0);
  if (dark <= 0.02) return;
  ctx.fillStyle = '#050805';
  if (dark >= 0.97) return ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let y = 0; y < VIEW.height; y += 6) for (let x = 0; x < VIEW.width; x += 6) if (dithered(x / 6, y / 6, dark)) ctx.fillRect(x, y, 6, 6);
}
