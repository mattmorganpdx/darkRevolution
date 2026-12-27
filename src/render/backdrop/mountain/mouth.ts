// Where they came in: the mouth that Skarn left open on the sand, the very same, with the red dawn behind it.
import { VIEW } from '../../../data/tuning';
import { chain } from '../../giants/skarn/common';
import { paintsOfMouth } from '../../giants/skarn/fall';
import { lay } from '../../giants/skarn/paint';
import type { RoadFrame } from '../../types';
import { NEAR_Y } from '../../view';
import { FOOT, THROAT } from './walls';

const [behind, near] = paintsOfMouth;
/** Where the end of the last stage is on this road. The tip of the jaw is 236 before it. */
const EXIT = 268;

function inMouth({ ctx, camera }: RoadFrame, draw: (x: number, y: number) => void): void {
  const edge = THROAT - camera.x + camera.shakeX;
  if (edge <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, edge, VIEW.height);
  ctx.clip();
  draw(EXIT - camera.x + camera.shakeX, NEAR_Y + camera.shakeY);
  ctx.restore();
}

export const drawMouth = (frame: RoadFrame): void =>
  inMouth(frame, (x, y) => {
    const { ctx } = frame;
    for (const [top, high, colour] of [[0, 134, '#3a1418'], [134, FOOT - 134, '#7a2c24'], [FOOT - 6, 6, '#120c10'], [FOOT, VIEW.height - FOOT, '#29242b']] as const) {
      ctx.fillStyle = colour;
      ctx.fillRect(0, top, VIEW.width, high);
    }
    lay(ctx, behind(), x, y);
    chain(ctx, { x: x - 246, y: y - 196 }, { x: x - 262, y: y - 40 }, -6);
    chain(ctx, { x: x - 150, y: y - 150 }, { x: x + 170, y: y - 96 }, 0);
  });

/** Before whoever walks behind them. */
export const drawNearTeeth = (frame: RoadFrame): void => inMouth(frame, (x, y) => lay(frame.ctx, near(), x, y));
