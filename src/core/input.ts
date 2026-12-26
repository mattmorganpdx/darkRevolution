// Keys and gamepads, turned into an `InputFrame` a player a step, and into presses for the menus.
import { KEYS, labelFor, MENU_KEYS, PAD, STICK, type Half } from './bindings';
import { BUTTONS, NOTHING_PRESSED, type Axis, type Device, type InputFrame, type MenuInput, type PromptAction } from './types';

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
  /** What was pressed next on the keys, and on the gamepads since the last call. Call once a step. `typing` sends letters to `typed`. */
  menu(typing?: boolean): MenuInput;
  /** Forgets presses nobody has asked for yet. Keys still held stay held. */
  forget(): void;
  /** Says who plays with what, by player. With nobody second, the first has the whole keyboard as well. */
  seat(devices: readonly [Device, Device | null]): void;
  readonly seated: readonly [Device, Device | null];
  /** What was used last. */
  readonly last: Device;
  /** What the key for an action is called, for whoever plays as `player`. */
  label(action: PromptAction, player: number): string;
}

export const isPad = (device: Device | null): device is { pad: number } => typeof device === 'object' && device !== null;
export const sameDevice = (a: Device | null, b: Device | null): boolean => (isPad(a) && isPad(b) ? a.pad === b.pad : a === b);
/** What the key for an action is called on one device. */
export const labelOn = (device: Device, action: PromptAction): string => labelFor(action, isPad(device) ? null : device);

/** What each player's frame is read from. Whoever has the keyboard to themselves has both halves of it. */
export function seatsOf([first, second]: readonly [Device, Device | null]): [Seat, Seat] {
  const seat = (mine: Device, other: Device | null): Seat => (isPad(mine) ? { keys: null, pad: mine.pad } : { keys: other === null || isPad(other) ? 'alone' : mine, pad: null });
  // Alone with a gamepad, the keys still work: there is nobody else they could be for.
  if (second === null) return [{ keys: 'alone', pad: isPad(first) ? first.pad : null }, { keys: null, pad: null }];
  return [seat(first, second), seat(second, first)];
}

const DIRECTIONS = ['left', 'right', 'up', 'down'] as const;
/** Which half of the keyboard a key is on, and whether it moves or acts. */
function placeOf(code: string): { half: 'left' | 'right'; moves: boolean } | null {
  for (const half of ['left', 'right'] as const) {
    if (DIRECTIONS.some((d) => KEYS[half][d].includes(code))) return { half, moves: true };
    if (BUTTONS.some((b) => KEYS[half][b].includes(code))) return { half, moves: false };
  }
  return null;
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

const MOVES = ['up', 'down', 'left', 'right', 'confirm', 'back', 'pause'] as const;

/** Buttons held on a gamepad, with a stick that leans counted as its arrow. */
const buttonsOf = (pad: Pad): Set<number> => {
  const { moveX, moveZ } = frameOf({ keys: null, pad: pad.index }, new Set(), [pad]);
  const held = new Set(pad.buttons.flatMap((b, i) => (b.pressed ? [i] : [])));
  if (moveX) held.add(PAD[moveX < 0 ? 'left' : 'right'][0]);
  if (moveZ) held.add(PAD[moveZ < 0 ? 'down' : 'up'][0]);
  return held;
};

/**
 * Listens to a window. `inStage` says whether the game is on the road, where Enter and a free gamepad ask to join.
 * `lostFocus` is told when the player has gone elsewhere, or their gamepad has.
 */
export function createInput(target: Window, { inStage, lostFocus, firstPress }: { inStage: () => boolean; lostFocus: () => void; firstPress: () => void }): Input {
  const keys = createKeys();
  let seated: readonly [Device, Device | null] = ['left', null];
  let last: Device = 'left';
  /** Halves last used to move and to act. Alone, a player may move with one and act with the other. */
  const hands: { move: 'left' | 'right'; act: 'left' | 'right' } = { move: 'left', act: 'left' };
  let pressed: Array<{ code: string; key: string }> = [];
  let padsBefore = new Map<number, Set<number>>();
  const known = new Set([...Object.values(KEYS).flatMap((t) => Object.values(t).flat()), ...Object.values(MENU_KEYS).flat(), 'Backspace']);

  target.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (known.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      keys.press(e.code);
      const place = placeOf(e.code);
      if (place) hands[place.moves ? 'move' : 'act'] = place.half;
      last = place?.half ?? (isPad(last) ? 'left' : last);
    }
    // Backspace and the menu's arrows repeat while held; a choice does not.
    if (!e.repeat || e.code === 'Backspace' || e.code.startsWith('Arrow')) pressed.push({ code: e.code, key: e.key });
    firstPress();
  });
  target.addEventListener('keyup', (e) => keys.release(e.code));
  target.addEventListener('blur', () => {
    keys.releaseAll();
    lostFocus();
  });
  target.addEventListener('gamepaddisconnected', (e) => {
    if (seated.some((d) => sameDevice(d, { pad: e.gamepad.index }))) lostFocus();
  });

  const pads = (): Pad[] => target.navigator.getGamepads?.().filter((p) => p !== null) ?? [];

  return {
    frames() {
      const now = keys.advance();
      const list = pads();
      return seatsOf(seated).map((seat) => frameOf(seat, now, list));
    },
    menu(typing = false) {
      const out: MenuInput = { ...NOTHING_PRESSED };
      // One key a call, so that presses that came together are still one after the other.
      const next = pressed.shift();
      if (next && typing && /^[\p{L}\p{N} '-]$/u.test(next.key)) out.typed = next.key;
      else if (next) {
        const { code } = next;
        if (code === 'Backspace') out.erased++;
        out.device = placeOf(code)?.half ?? out.device;
        for (const what of MOVES) if ((MENU_KEYS[what] as readonly string[]).includes(code)) out[what] = true;
        // The number pad's Enter is Enter.
        if (code === 'NumpadEnter') out.confirm = true;
        if (inStage() && (code === 'Enter' || code === 'NumpadEnter')) out.join = 'keys';
      }
      const before = padsBefore;
      const list = pads();
      padsBefore = new Map(list.map((p) => [p.index, buttonsOf(p)]));
      for (const [pad, buttons] of padsBefore) {
        const fresh = [...buttons].filter((b) => !before.get(pad)?.has(b));
        if (!fresh.length) continue;
        firstPress();
        last = out.device = { pad };
        if (inStage() && !seated.some((d) => sameDevice(d, { pad }))) {
          // A stick that only leans may be a worn one.
          if (fresh.some((b) => list.find((p) => p.index === pad)?.buttons[b]?.pressed)) out.join = { pad };
        } else for (const what of MOVES) if (PAD[what].some((b) => fresh.includes(b))) out[what] = true;
      }
      return out;
    },
    forget() {
      pressed = [];
      keys.settle();
    },
    seat(devices) {
      seated = devices;
    },
    get seated() {
      return seated;
    },
    get last() {
      return last;
    },
    label(action, player) {
      const device = seated[1] === null && player === 0 ? last : (seated[player] ?? 'right');
      if (isPad(device) || seatsOf(seated)[player]?.keys !== 'alone') return labelOn(device, action);
      return labelFor(action, action === 'move' ? hands.move : hands.act);
    },
  };
}
