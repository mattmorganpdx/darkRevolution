import { ROAD, VIEW } from '../../data/tuning';
import { PALETTE } from '../palette';
import { NEAR_Y } from '../view';
import type { Backdrop } from './types';

/** PLACEHOLDER: a sky, a road, and posts to see it scroll by. The Cinder Road (M1) paints the real one. */
export const flat = (id: string): Backdrop => ({
  id,
  behind({ ctx, camera }) {
    const far = NEAR_Y - ROAD.depth;
    const y = camera.shakeY;
    ctx.fillStyle = PALETTE.violet;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.dusk;
    ctx.fillRect(0, far - 60 + y, VIEW.width, 60);
    ctx.fillStyle = PALETTE.soot;
    for (let x = -(camera.x % 120) + camera.shakeX; x < VIEW.width; x += 120) ctx.fillRect(x, far - 34 + y, 6, 34);
    ctx.fillRect(0, far - 6 + y, VIEW.width, VIEW.height);
    ctx.fillStyle = '#2b2530';
    ctx.fillRect(0, far + y, VIEW.width, ROAD.depth);
    ctx.fillStyle = '#352e3a';
    for (let x = -(camera.x % 60) + camera.shakeX; x < VIEW.width; x += 60) ctx.fillRect(x, far + 20 + y, 24, 1);
  },
});
