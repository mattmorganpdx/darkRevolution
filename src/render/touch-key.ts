// The controls on the screen as they look in a prompt: a round-ended button in its own colour, with the same word on it.
import { TOUCH_NAMES } from '../core/bindings';
import type { PromptAction } from '../core/types';
import { drawText, GLYPH_HEIGHT, measureText } from './font';
import type { Ctx } from './types';

/** The face of each button, and its shaded foot. */
export const TOUCH_COLOURS: Partial<Record<PromptAction, readonly [face: string, foot: string]>> = {
  light: ['#e6edf2', '#8f9aa8'], heavy: ['#f0935a', '#a8522c'], swap: ['#c3a6e0', '#7a5c9c'], roll: ['#9ed99a', '#4f8a5b'],
  power: ['#f7dc94', '#b98d45'], flask: ['#8fd6e8', '#3f86a4'],
};
const PLAIN = ['#d9d0bd', '#8f8894'] as const;
const names = new Map((Object.entries(TOUCH_NAMES) as Array<[PromptAction, string]>).map(([action, name]) => [name, TOUCH_COLOURS[action === 'swapBack' ? 'swap' : action] ?? PLAIN]));

/** Draws a prompt's key as a button to touch, if that is what its name says it is. `y` is the top of its word. */
export function drawTouchKey(ctx: Ctx, label: string, x: number, y: number, width: number): boolean {
  const colours = names.get(label);
  if (!colours) return false;
  const [face, foot] = colours;
  const high = GLYPH_HEIGHT + 6;
  const pill = (inset: number, colour: string, tall: number) => {
    ctx.fillStyle = colour;
    for (let row = inset; row < tall - inset; row++) {
      const cut = [3, 2, 1][Math.min(row, high - 1 - row)] ?? 0;
      ctx.fillRect(x + Math.max(cut, inset), y - 3 + row, width - 2 * Math.max(cut, inset), 1);
    }
  };
  pill(0, '#1a1013', high);
  pill(1, foot, high);
  pill(1, face, high - 1);
  drawText(ctx, label, x + Math.ceil((width - measureText(label).width) / 2), y, { colour: '#1a1013' });
  return true;
}
