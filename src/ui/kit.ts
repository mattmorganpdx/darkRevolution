// What several screens draw.
import { VIEW } from '../data/tuning';
import { drawText } from '../render/font';
import { PALETTE } from '../render/palette';
import type { Ctx } from '../render/types';

export const MIDDLE = VIEW.width / 2;

export function heading(ctx: Ctx, text: string, y: number, scale = 3, colour: string = PALETTE.bone): void {
  drawText(ctx, text, MIDDLE, y, { align: 'center', scale, colour, shadow: PALETTE.soot });
}

export function line(ctx: Ctx, text: string, y: number, colour: string = PALETTE.mist): void {
  drawText(ctx, text, MIDDLE, y, { align: 'center', colour });
}

/** A column of choices, one of them picked. */
export function choices(ctx: Ctx, items: readonly string[], picked: number, y: number): void {
  items.forEach((item, i) => line(ctx, i === picked ? `> ${item} <` : item, y + i * 16, i === picked ? PALETTE.gold : PALETTE.mist));
}

/** Darkens the road behind a menu. */
export function dim(ctx: Ctx): void {
  ctx.fillStyle = 'rgba(11, 9, 13, 0.7)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

/** Moves a choice up or down, round and round. */
export const moved = (picked: number, menu: { up: boolean; down: boolean }, count: number): number => (picked + (menu.down ? 1 : 0) - (menu.up ? 1 : 0) + count) % count;
