import type { MenuInput } from '../core/types';
import { canDraw } from '../render/font';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * A name after what was pressed. Letters are typed; or, with arrows or a gamepad, up and down change the last letter,
 * right adds one and left takes one away.
 */
export function enterName(name: string, menu: Pick<MenuInput, 'typed' | 'erased' | 'up' | 'down' | 'left' | 'right'>, longest: number): string {
  let now = name.slice(0, Math.max(0, name.length - menu.erased));
  const typed = [...menu.typed.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()].filter(canDraw).join('');
  now = (now + typed).trimStart().slice(0, longest);
  if (menu.left) now = now.slice(0, -1);
  if (menu.right && now.length < longest) now += 'A';
  const turn = Number(menu.up) - Number(menu.down);
  if (turn) {
    if (!now) return turn > 0 ? 'A' : 'Z';
    const at = LETTERS.indexOf(now.at(-1)!);
    now = now.slice(0, -1) + LETTERS[at < 0 ? 0 : (at + turn + LETTERS.length) % LETTERS.length];
  }
  return now;
}
