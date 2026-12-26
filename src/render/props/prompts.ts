import type { Fighter } from '../../sim/types';
import { drawText, measureText } from '../font';
import { PALETTE } from '../palette';
import { drawTouchKey } from '../touch-key';
import type { RoadFrame } from '../types';
import { project } from '../view';

/** Words over the road, with keys among them drawn as keys. */
export function drawPrompt({ ctx }: RoadFrame, parts: ReadonlyArray<string | { key: string }>, x: number, y: number): void {
  const widths = parts.map((part) => (typeof part === 'string' ? measureText(part).width : measureText(part.key).width + 6));
  const width = widths.reduce((a, b) => a + b, 0) + 5 * (parts.length - 1);
  let at = Math.round(x - width / 2);
  ctx.fillStyle = PALETTE.soot;
  ctx.fillRect(at - 5, y - 4, width + 10, 15);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(at - 5, y - 4, width + 10, 1);
  parts.forEach((part, i) => {
    if (typeof part === 'string') drawText(ctx, part, at, y, { colour: PALETTE.gold });
    else if (!drawTouchKey(ctx, part.key, at, y, widths[i])) {
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(at, y - 2, widths[i], 11);
      drawText(ctx, part.key, at + 3, y, { colour: PALETTE.soot });
    }
    at += widths[i] + 5;
  });
}

const DOTS = 20;
const RADIUS = 11;

/** A ring over somebody who has fallen, that fills as their partner raises them. The HUD says what to do. */
export function drawRaising({ ctx, camera, label }: RoadFrame, elf: Fighter, share: number, helper: number): void {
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
}
