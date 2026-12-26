// What several screens draw, and how their menus move.
import type { MenuInput } from '../core/types';
import { VIEW } from '../data/tuning';
import { drawText, measureText, type TextOptions } from '../render/font';
import { drawForged, measureForged, METALS, type ForgeOptions } from '../render/forge';
import { PALETTE } from '../render/palette';
import { outline } from '../render/pixels';
import { drawTouchKey } from '../render/touch-key';
import type { Ctx } from '../render/types';
import { drawDusk } from './dusk';
import { isTouched, spot, type Press } from './spots';
import type { Game } from './types';

export const MIDDLE = VIEW.width / 2;

export function heading(ctx: Ctx, text: string, y: number, options: ForgeOptions = {}): void {
  drawForged(ctx, text, MIDDLE, y, { align: 'center', height: 24, ...options });
}

export function line(ctx: Ctx, text: string, y: number, colour: string = PALETTE.bone): void {
  drawText(ctx, text, MIDDLE, y, { align: 'center', colour, shadow: PALETTE.soot });
}

export function dim(ctx: Ctx, strength = 0.7): void {
  ctx.fillStyle = `rgba(11, 9, 13, ${strength})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

/** Behind a menu: the road, if there is a game on it, or the dusk. */
export function backing(game: Game, ctx: Ctx, time: number): void {
  if (!game.state) drawDusk(ctx, { time });
  dim(ctx, game.state ? 0.78 : 0.5);
}

/** A plate of dark iron with a rivet in each corner. */
export function plate(ctx: Ctx, x: number, y: number, width: number, height: number, edge: string = '#3a3541', fill = '#15111a'): void {
  ctx.fillStyle = PALETTE.soot;
  ctx.fillRect(x - 1, y - 1, width + 2, height + 3);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width, height);
  outline(ctx, x, y, width, height, edge);
  ctx.fillStyle = edge;
  for (const rx of [x + 2, x + width - 4]) for (const ry of [y + 2, y + height - 4]) ctx.fillRect(rx, ry, 2, 2);
}

export const KEY_HEIGHT = 12;
export const keyWidth = (label: string): number => Math.max(11, measureText(label).width + 6);

/** A key as it looks on the keyboard, or a gamepad's button. `y` is its top. Gives back its width. */
export function drawKey(ctx: Ctx, label: string, x: number, y: number, lit = false): number {
  const width = keyWidth(label);
  if (drawTouchKey(ctx, label, x, y + 2, width)) return width;
  ctx.fillStyle = PALETTE.soot;
  ctx.fillRect(x, y - 1, width, KEY_HEIGHT + 2);
  ctx.fillRect(x - 1, y, width + 2, KEY_HEIGHT);
  ctx.fillStyle = lit ? '#9c6d3a' : '#6d6673';
  ctx.fillRect(x, y, width, KEY_HEIGHT);
  ctx.fillStyle = lit ? PALETTE.gold : PALETTE.bone;
  ctx.fillRect(x, y, width, KEY_HEIGHT - 2);
  drawText(ctx, label, x + Math.ceil((width - measureText(label).width) / 2), y + 2, { colour: PALETTE.soot });
  return width;
}

/** Words, with keys among them. */
export type Prompt = ReadonlyArray<string | { key: string }>;
const GAP = 4;
export const promptWidth = (parts: Prompt): number => parts.reduce((sum, p) => sum + (typeof p === 'string' ? measureText(p).width : keyWidth(p.key)) + GAP, -GAP);

/** `y` is the top of the words. */
export function drawPrompt(ctx: Ctx, parts: Prompt, x: number, y: number, { align = 'left', colour = PALETTE.bone, lit = false }: { align?: TextOptions['align']; colour?: string; lit?: boolean } = {}): void {
  const width = promptWidth(parts);
  let at = Math.round(align === 'left' ? x : align === 'center' ? x - width / 2 : x - width);
  for (const part of parts) {
    if (typeof part === 'string') {
      drawText(ctx, part, at, y, { colour, shadow: PALETTE.soot });
      at += measureText(part).width + GAP;
    } else at += drawKey(ctx, part.key, at, y - 2, lit) + GAP;
  }
}

/** A button to touch, with a word on it. `press` is what touching it stands for. */
export function drawButton(ctx: Ctx, text: string, x: number, y: number, width: number, height: number, press: Press, { picked = false, size = 11 } = {}): void {
  const down = spot(ctx, { x, y, width, height }, press);
  plate(ctx, x, y, width, height, picked || down ? PALETTE.gold : PALETTE.ash, down ? '#4a3828' : picked ? '#2b2330' : '#1b1720');
  drawForged(ctx, text, x + width / 2, Math.round(y + (height - size) / 2), { align: 'center', height: size, metal: picked || down ? METALS.ember : METALS.bone });
}

/** Where the foot's buttons are, for screens that have to keep clear of them. */
export const FOOT = { y: 240, height: 27, width: 96 };

/** The line at the foot of every menu that says what the keys do. By touch: a button for back on the left, and one to go on on the right. */
export function footer(game: Game, ctx: Ctx, { choose, change = false, confirm = 'choose', back }: { choose?: 'up and down' | 'left and right'; change?: boolean; confirm?: string | null; back?: string }): void {
  if (isTouched(ctx)) {
    if (back) drawButton(ctx, back.toUpperCase(), 6, FOOT.y, Math.max(FOOT.width, measureForged(back.toUpperCase(), { height: 11 }) + 16), FOOT.height, { back: true });
    // Where there is something to choose among, touching it chooses.
    if (confirm && confirm !== 'choose') drawButton(ctx, confirm.toUpperCase(), VIEW.width - 6 - FOOT.width, FOOT.y, FOOT.width, FOOT.height, { confirm: true }, { picked: true });
    return;
  }
  const arrows = choose === 'left and right' ? '←→' : '↑↓';
  const parts: Array<string | { key: string }> = [];
  if (choose) parts.push({ key: arrows }, 'move ');
  if (change) parts.push({ key: '←→' }, 'change ');
  if (confirm) parts.push({ key: game.label('confirm') }, `${confirm} `);
  if (back) parts.push({ key: game.label('back') }, back);
  drawPrompt(ctx, parts, MIDDLE, 253, { align: 'center', colour: PALETTE.mist });
}

/** A column of choices, one of them picked. By touch each is a plate, and touching it chooses it. `from` is the place of the first in its list. */
export function choices(ctx: Ctx, items: readonly string[], picked: number, y: number, { x = MIDDLE, step = 22, height = 14, from = 0 } = {}): void {
  if (isTouched(ctx)) {
    const wide = Math.max(...items.map((item) => measureForged(item, { height }))) + 44;
    const tall = Math.min(26, items.length > 1 ? step - 3 : 26);
    items.forEach((item, i) => drawButton(ctx, item, Math.round(x - wide / 2), Math.round(y + i * step + (height - tall) / 2), wide, tall, { pick: from + i, confirm: true }, { picked: i === picked, size: height }));
    return;
  }
  items.forEach((item, i) => {
    const on = i === picked;
    const top = y + i * step;
    drawForged(ctx, item, x, top, { align: 'center', height, metal: on ? METALS.ember : METALS.iron });
  });
  if (items[picked] !== undefined) drawPointers(ctx, items[picked], x, y + picked * step, height);
}

/** Two spear points, either side of what is picked. */
export function drawPointers(ctx: Ctx, text: string, x: number, y: number, height: number): void {
  const half = Math.round(measureForged(text, { height }) / 2);
  const middle = Math.round(y + height / 2);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const tall = 1 + 2 * Math.min(i, 3);
      const at = x + side * (half + 9 + i);
      ctx.fillStyle = PALETTE.soot;
      ctx.fillRect(at, middle - (tall >> 1) - 1, 1, tall + 2);
      ctx.fillStyle = i < 5 ? PALETTE.gold : PALETTE.ember;
      ctx.fillRect(at, middle - (tall >> 1), 1, tall);
    }
  }
}
/** Moves a choice, round and round or to the one that was touched, and lets it be heard. */
export function moved(game: Game, picked: number, menu: MenuInput, count: number, along: 'down' | 'across' = 'down'): number {
  if (menu.pick !== null && menu.pick !== picked && menu.pick < count) {
    game.emit({ type: 'menuMoved' });
    return menu.pick;
  }
  const by = along === 'down' ? Number(menu.down) - Number(menu.up) : Number(menu.right) - Number(menu.left);
  if (!by || count < 2) return picked;
  game.emit({ type: 'menuMoved' });
  return (picked + by + count) % count;
}

/** 0 to 1 and no further. */
export const clamp01 = (n: number): number => Math.max(0, Math.min(1, n));
export const clock = (steps: number): string => `${Math.floor(steps / 3600)}:${String(Math.floor(steps / 60) % 60).padStart(2, '0')}`;
