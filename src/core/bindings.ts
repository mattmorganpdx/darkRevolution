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
/**
 * What can be touched on the road (GDD §6.1). Places are from the lower right corner, clear of the notch and the home bar,
 * in the page's own pixels on a small phone. Swap is up and left of Light, where a thumb that straightens goes by itself.
 */
export const TOUCH = {
  /** A window so high has everything at its own size; others by their height, between `least` and `most`. */
  height: 375, least: 0.85, most: 1.25,
  /** On a tablet, higher than `tall`, thumbs are further up: by this share of the rest. */
  tall: 500, lift: 0.12,
  edge: 8,
  buttons: {
    light: { x: 78, y: 78, r: 34 },
    heavy: { x: 32, y: 138, r: 28 },
    swap: { x: 128, y: 128, r: 26 },
    roll: { x: 34, y: 30, r: 26 },
    power: { x: 86, y: 160, r: 24 },
    flask: { x: 36, y: 198, r: 24 },
  },
  /** Where it goes when the second player's combo has its place, which ends at this share of the picture's height. */
  comboEnds: 0.48,
  flaskAside: { x: 150, y: 74, r: 24 },
  /** `between` is where on the picture it goes when the second player's bars are in the corner. */
  pause: { r: 15, between: 0.65 },
  /** `dead` is how far before it counts. Up or down begins when the lean is `across` as steep as it is long, and the other way `along`. */
  stick: { x: 78, y: 78, r: 40, dead: 9, leash: 46, across: 0.5, along: 0.42 },
  /** How far outside a button still is on it, and how far a finger may slip in a tap. */
  slop: 14, tap: 24,
} as const;
export type TouchButton = keyof typeof TOUCH.buttons | 'pause';
/** What is written on each button, and in every prompt that asks for it. No key or gamepad has a name like these. */
export const TOUCH_NAMES: Record<PromptAction, string> = {
  move: 'THUMB STICK', light: 'HIT', heavy: 'BIG', roll: 'ROLL', swap: 'SWAP', swapBack: 'SWAP', power: 'POWER', flask: 'DRINK',
  pause: 'PAUSE', confirm: 'TAP', back: 'BACK', join: 'ANY KEY',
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
export function labelFor(action: PromptAction, half: Half | 'touch' | null): string {
  if (half === 'touch') return TOUCH_NAMES[action];
  if (half === null) return action === 'move' ? 'STICK' : action === 'join' ? 'ANY' : PAD_NAMES[PAD[action][0]];
  switch (action) {
    case 'move': return half === 'right' ? 'ARROWS' : 'WASD';
    case 'pause': case 'back': return 'ESC';
    case 'confirm': case 'join': return 'ENTER';
    default: return KEYS[half][action].slice(0, 1).map(keyName).join('');
  }
}
