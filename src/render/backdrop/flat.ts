import { ROAD, VIEW } from '../../data/tuning';
import { stages } from '../../data/stages';
import { PALETTE } from '../palette';
import { NEAR_Y } from '../view';
import type { Backdrop } from './types';

const DUSK = { sky: PALETTE.violet, far: PALETTE.dusk, verge: PALETTE.soot, road: '#2b2530', roadLit: '#352e3a' };

/** A sky, a road, and posts to see it scroll by, in the stage's own colours. For the yard, and for a stage that has no backdrop yet. */
export const flat = (id: string): Backdrop => ({
  id,
  behind({ ctx, camera, state }) {
    const c = stages.get(state.stage.id).colours ?? DUSK;
    const far = NEAR_Y - ROAD.depth;
    const y = camera.shakeY;
    ctx.fillStyle = c.sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = c.far;
    ctx.fillRect(0, far - 60 + y, VIEW.width, 60);
    ctx.fillStyle = c.verge;
    for (let x = -(camera.x % 120) + camera.shakeX; x < VIEW.width; x += 120) ctx.fillRect(x, far - 34 + y, 6, 34);
    ctx.fillRect(0, far - 6 + y, VIEW.width, VIEW.height);
    ctx.fillStyle = c.road;
    ctx.fillRect(0, far + y, VIEW.width, ROAD.depth);
    ctx.fillStyle = c.roadLit;
    for (let x = -(camera.x % 60) + camera.shakeX; x < VIEW.width; x += 60) ctx.fillRect(x, far + 20 + y, 24, 1);
  },
});
