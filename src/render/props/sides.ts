// Places off the road (`SidePlace`): what hangs in them on a stand, and the dark one goes through on the way there and back.
import { stages } from '../../data/stages';
import { VIEW } from '../../data/tuning';
import { isWon, SIDES, sideOf } from '../../sim';
import { lureNow } from '../../watch';
import { glow } from '../light';
import { dithered, drawLine } from '../pixels';
import { createPlate } from '../rig/plate';
import { paintWeapon, weaponArt } from '../rig/weapons';
import type { RoadFrame } from '../types';
import { project } from '../view';
import type { Standing } from '.';

const W = { post: '#3a2c22', lit: '#7d6246', dark: '#1d1510', iron: '#6d7680', stone: '#4a5046', stoneLit: '#7a8270' };
/** Where its grip is, from the middle of the stand. */
const LIES: Record<string, number> = { fangs: -10, reaper: -14, chainstar: -6 };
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
      const art = weaponArt[stand.weapon];
      // The middle of it between the posts. Of two, one lies over the other; and what hangs, hangs.
      const from = LIES[stand.weapon] ?? -14;
      paintWeapon(plate, art, { at: [from, 0], turn: 0, long: 1, wide: stand.weapon === 'chainstar' ? 0 : 1 });
      if (art.pair) paintWeapon(plate, art, { at: [-from, -4], turn: 180, long: 1, wide: -1 });
      plate.print(ctx, x, y - 42);
      if (isWon(state.stage, side)) glow(ctx, x, y - 42, 40, '#f0d596', 0.4 + 0.1 * Math.sin(time / 20));
    },
  }];
}

/** The small light that goes in at a way off the road. Whoever follows it finds the place. */
export function lureOf({ ctx, state, camera, time }: RoadFrame): Standing[] {
  const lure = lureNow(state);
  if (!lure) return [];
  return [{
    z: lure.z,
    draw() {
      const { x, y } = project(camera, lure.x, lure.y, lure.z);
      const floor = project(camera, lure.x, 0, lure.z);
      glow(ctx, floor.x, floor.y, 16, lure.colour, 0.3 * lure.bright, 0.35);
      glow(ctx, x, y, 22, lure.colour, 0.6 * lure.bright);
      if (lure.bright < 0.3) return;
      ctx.fillStyle = lure.colour;
      ctx.fillRect(x - 2, y - 1, 5, 3);
      ctx.fillRect(x - 1, y - 2, 3, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1, y - 1, 3, 3);
      // What it sheds hangs in the air a little behind it.
      ctx.fillStyle = lure.colour;
      for (let i = 1; i < 5; i++) if ((time + i * 5) % 12 < 8) ctx.fillRect(Math.round(x + Math.sin(time / 6 + i * 2) * 4 + i), Math.round(y + 3 + i * 3), 1, 1);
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
