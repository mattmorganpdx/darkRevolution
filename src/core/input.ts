// Keys and gamepads, turned into an `InputFrame` a player a step, and into presses for the menus.
import { KEYS, labelFor, MENU_KEYS, PAD, STICK, type Half } from './bindings';
import { BUTTONS, type Axis, type InputFrame, type MenuInput, type PromptAction } from './types';

/** What a player plays with. */
export interface Seat {
  keys: Half | null;
  /** Index of a gamepad. */
  pad: number | null;
}

type Pad = Pick<Gamepad, 'index' | 'axes'> & { buttons: ReadonlyArray<{ pressed: boolean }> };

export interface Input {
  /** One frame for each player. Call once a step. */
  frames(): InputFrame[];
  /** What was pressed since the last call. `typing` sends letters to `typed`. */
  menu(typing?: boolean): MenuInput;
  /** Forgets presses nobody has asked for yet. Keys still held stay held. */
  forget(): void;
  /** A second player sits down at the arrows, or at a gamepad. */
  seatSecond(how: 'keys' | { pad: number }): void;
  unseatSecond(): void;
  /** What the key for an action is called, for whoever plays as `player`. */
  label(action: PromptAction, player: number): string;
}

/**
 * Keys as the steps see them. A key changes at most once a step, so a tap that starts and ends between two steps is still
 * a press, and letting go and pressing again is still two.
 */
export function createKeys() {
  const down = new Set<string>();
  const seen = new Set<string>();
  const flips = new Map<string, number>();
  const flip = (code: string) => flips.set(code, Math.min(4, (flips.get(code) ?? 0) + 1));
  return {
    press(code: string) {
      if (!down.has(code)) down.add(code), flip(code);
    },
    release(code: string) {
      if (down.delete(code)) flip(code);
    },
    releaseAll() {
      for (const code of [...down]) this.release(code);
    },
    /** Moves every key on by one change. */
    advance(): ReadonlySet<string> {
      for (const [code, left] of flips) {
        if (left <= 1) {
          flips.delete(code);
          if (down.has(code)) seen.add(code);
          else seen.delete(code);
        } else {
          flips.set(code, left - 1);
          if (!seen.delete(code)) seen.add(code);
        }
      }
      return seen;
    },
    settle() {
      flips.clear();
      seen.clear();
      for (const code of down) seen.add(code);
    },
  };
}

const axis = (less: boolean, more: boolean): Axis => (less === more ? 0 : more ? 1 : -1);

/** What a seat holds, from the keys and gamepads as they are. */
export function frameOf(seat: Seat, keys: ReadonlySet<string>, pads: readonly Pad[]): InputFrame {
  const table = seat.keys && KEYS[seat.keys];
  const pad = seat.pad === null ? undefined : pads.find((p) => p.index === seat.pad);
  const held = (what: keyof typeof KEYS.alone) => !!table?.[what].some((code) => keys.has(code)) || PAD[what].some((b) => pad?.buttons[b]?.pressed);
  const [stickX = 0, stickY = 0] = pad?.axes ?? [];
  const frame = {
    moveX: axis(held('left') || stickX < -STICK, held('right') || stickX > STICK),
    moveZ: axis(held('down') || stickY > STICK, held('up') || stickY < -STICK),
  } as InputFrame;
  for (const button of BUTTONS) frame[button] = held(button);
  return frame;
}

const nothingPressed = (): MenuInput => ({ up: false, down: false, left: false, right: false, confirm: false, back: false, pause: false, join: null, typed: '', erased: 0 });

/**
 * Listens to a window. `inStage` says whether plain Enter asks to join as well as confirming, and `lostFocus` is told
 * when the player has gone elsewhere.
 */
export function createInput(target: Window, { inStage, lostFocus, firstPress }: { inStage: () => boolean; lostFocus: () => void; firstPress: () => void }): Input {
  const keys = createKeys();
  let second: 'keys' | { pad: number } | null = null;
  let pressed: Array<{ code: string; key: string }> = [];
  let padsBefore = new Map<number, Set<number>>();
  const known = new Set([...Object.values(KEYS).flatMap((t) => Object.values(t).flat()), ...Object.values(MENU_KEYS).flat(), 'Backspace']);

  target.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (known.has(e.code)) e.preventDefault();
    if (!e.repeat) keys.press(e.code);
    // Backspace and the menu's arrows repeat while held; a choice does not.
    if (!e.repeat || e.code === 'Backspace' || e.code.startsWith('Arrow')) pressed.push({ code: e.code, key: e.key });
    firstPress();
  });
  target.addEventListener('keyup', (e) => keys.release(e.code));
  target.addEventListener('blur', () => {
    keys.releaseAll();
    lostFocus();
  });

  const pads = (): Pad[] => target.navigator.getGamepads?.().filter((p) => p !== null) ?? [];
  /** The first player has the first gamepad that the second has not. */
  const firstPad = (list: readonly Pad[]) => list.find((p) => !(second && second !== 'keys' && second.pad === p.index))?.index ?? null;
  const seats = (list: readonly Pad[]): Seat[] => {
    const first = firstPad(list);
    if (!second) return [{ keys: 'alone', pad: first }, { keys: null, pad: null }];
    if (second === 'keys') return [{ keys: 'left', pad: first }, { keys: 'right', pad: list.find((p) => p.index !== first)?.index ?? null }];
    return [{ keys: 'alone', pad: first }, { keys: null, pad: second.pad }];
  };

  return {
    frames() {
      const now = keys.advance();
      const list = pads();
      return seats(list).map((seat) => frameOf(seat, now, list));
    },
    menu(typing = false) {
      const out = nothingPressed();
      for (const { code, key } of pressed) {
        if (typing && /^[\p{L}\p{N} '-]$/u.test(key)) {
          out.typed += key;
          continue;
        }
        if (code === 'Backspace') out.erased++;
        for (const what of ['up', 'down', 'left', 'right', 'confirm', 'back', 'pause'] as const) if ((MENU_KEYS[what] as readonly string[]).includes(code)) out[what] = true;
        if ((MENU_KEYS.join as readonly string[]).includes(code) || (inStage() && code === 'Enter')) out.join = 'keys';
      }
      pressed = [];
      const list = pads();
      const before = padsBefore;
      padsBefore = new Map(list.map((p) => [p.index, new Set(p.buttons.flatMap((b, i) => (b.pressed ? [i] : [])))]));
      for (const [index, buttons] of padsBefore) {
        const fresh = [...buttons].filter((b) => !before.get(index)?.has(b));
        if (!fresh.length) continue;
        firstPress();
        if (!second && index !== firstPad(list)) out.join = { pad: index };
        else for (const what of ['up', 'down', 'left', 'right', 'confirm', 'back', 'pause'] as const) if (PAD[what].some((b) => fresh.includes(b))) out[what] = true;
      }
      return out;
    },
    forget() {
      pressed = [];
      keys.settle();
    },
    seatSecond(how) {
      second = how;
    },
    unseatSecond() {
      second = null;
    },
    label(action, player) {
      return labelFor(action, seats(pads())[player]?.keys ?? (player === 0 ? 'alone' : second && second !== 'keys' ? null : 'right'));
    },
  };
}
