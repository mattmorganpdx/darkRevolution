import type { Fighter } from '../../sim/types';
import { drawText, measureText } from '../font';
import { PALETTE } from '../palette';
import type { RoadFrame } from '../types';
import { project } from '../view';

export function drawPrompt({ ctx }: RoadFrame, text: string, x: number, y: number): void {
  const { width } = measureText(text);
  ctx.fillStyle = PALETTE.soot;
  ctx.fillRect(Math.round(x - width / 2) - 5, y - 4, width + 10, 15);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(Math.round(x - width / 2) - 5, y - 4, width + 10, 1);
  drawText(ctx, text, x, y, { align: 'center', colour: PALETTE.gold });
}

const DOTS = 20;
const RADIUS = 11;

/** A ring over somebody who has fallen, that fills as their partner raises them. */
export function drawRaising(frame: RoadFrame, elf: Fighter, share: number, helper: number): void {
  const { ctx, camera, label } = frame;
  const { x, y } = project(camera, elf.x, 0, elf.z);
  const middle = y - 34;
  for (let i = 0; i < DOTS; i++) {
    const turn = (i / DOTS) * Math.PI * 2 - Math.PI / 2;
    const [dx, dy] = [Math.round(x + Math.cos(turn) * RADIUS), Math.round(middle + Math.sin(turn) * RADIUS)];
    ctx.fillStyle = PALETTE.soot;
    ctx.fillRect(dx - 2, dy - 2, 4, 4);
  }
  for (let i = 0; i < DOTS; i++) {
    const turn = (i / DOTS) * Math.PI * 2 - Math.PI / 2;
    ctx.fillStyle = i < share * DOTS ? PALETTE.gold : PALETTE.ash;
    ctx.fillRect(Math.round(x + Math.cos(turn) * RADIUS) - 1, Math.round(middle + Math.sin(turn) * RADIUS) - 1, 2, 2);
  }
  drawText(ctx, label('power', helper), x, middle - 3, { align: 'center', colour: PALETTE.gold, shadow: PALETTE.soot });
  drawPrompt(frame, 'HOLD TO RAISE', x, middle - RADIUS - 15);
}
