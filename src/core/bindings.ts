// Which key does what, as data (GDD §6). Keys are `KeyboardEvent.code`, so they are places on the keyboard and not letters.
import type { Button, PromptAction } from './types';

export type Direction = 'left' | 'right' | 'up' | 'down';
export type KeyTable = Record<Direction | Button, readonly string[]>;

/** Alone, or the two halves of a shared keyboard. */
export type Half = 'alone' | 'left' | 'right';

const LEFT: KeyTable = {
  left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'],
  light: ['KeyF'], heavy: ['KeyG'], roll: ['KeyH'], swap: ['KeyR'], swapBack: ['KeyQ'], power: ['KeyT'], flask: ['KeyY'],
};
const RIGHT: KeyTable = {
  left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'],
  light: ['KeyK'], heavy: ['KeyL'], roll: ['Semicolon'], swap: ['KeyI'], swapBack: ['KeyU'], power: ['KeyO'], flask: ['KeyP'],
};
/** Both sets, so that no key changes its meaning when a second player takes the right one. */
const alone = Object.fromEntries((Object.keys(LEFT) as Array<keyof KeyTable>).map((what) => [what, [...LEFT[what], ...RIGHT[what]]])) as unknown as KeyTable;

export const KEYS: Record<Half, KeyTable> = {
  alone: { ...alone, roll: [...alone.roll, 'Space'] },
  left: LEFT,
  right: RIGHT,
};

export const MENU_KEYS = {
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
  confirm: ['Enter'], back: ['Escape'], pause: ['Escape'], join: ['NumpadEnter'],
} as const;

/** Buttons of the standard gamepad, by number. */
export const PAD: Record<Direction | Button | 'pause' | 'confirm' | 'back', readonly number[]> = {
  left: [14], right: [15], up: [12], down: [13],
  light: [2], heavy: [3], roll: [0], swap: [5], swapBack: [4], power: [1], flask: [6, 7],
  pause: [9], confirm: [0], back: [1],
};
/** How far a stick must lean to count. */
export const STICK = 0.4;

const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'BACK', 'START'];
const KEY_NAMES: Record<string, string> = {
  Semicolon: ';', Space: 'SPACE', Enter: 'ENTER', NumpadEnter: 'ENTER', Escape: 'ESC',
  ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓',
};

/** What is printed on a key, on a keyboard laid out like an American one. */
export const keyName = (code: string): string => KEY_NAMES[code] ?? code.replace(/^(Key|Digit)/, '');

/** The key for an action, to put in a prompt. Empty if there is none. `font.ts` can draw every one. */
export function labelFor(action: PromptAction, half: Half | null): string {
  if (half === null) return action === 'move' ? 'STICK' : action === 'join' ? 'ANY' : PAD_NAMES[PAD[action][0]];
  switch (action) {
    case 'move': return half === 'right' ? 'ARROWS' : 'WASD';
    case 'pause': case 'back': return 'ESC';
    case 'confirm': case 'join': return 'ENTER';
    default: return KEYS[half][action].slice(0, 1).map(keyName).join('');
  }
}
