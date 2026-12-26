// Fingers on a screen, turned into the same presses keys are. Knows nothing of the page: `input.ts` tells it what the fingers
// do, and `src/ui/controls.ts` draws what is held. All places are in the page's own pixels, which are about as large on every
// phone, unless they say they are on the picture.
import { TOUCH, type TouchButton } from './bindings';

export interface Point {
  x: number;
  y: number;
}
export interface Box extends Point {
  width: number;
  height: number;
}
export interface Edges {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The window, what of it a notch or a home bar takes away, and where in it the picture is. */
export interface ScreenShape {
  width: number;
  height: number;
  safe: Edges;
  picture: { left: number; top: number; width: number; height: number };
}

export interface TouchLayout {
  shape: ScreenShape;
  /** How much larger than on a small phone everything is. */
  size: number;
  /** Where the stick waits for a thumb. It comes to wherever the thumb lands. */
  rest: Point;
  buttons: Record<TouchButton, Point & { r: number }>;
}

/** Where everything goes. With `two`, the second player's bars and combo have the places of the pause button and the flask. */
export function layOutTouch(shape: ScreenShape, two = false): TouchLayout {
  const { width, height, safe, picture } = shape;
  const size = Math.max(TOUCH.least, Math.min(TOUCH.most, height / TOUCH.height));
  const lift = Math.max(0, height - TOUCH.tall) * TOUCH.lift;
  const edge = (inset: number) => Math.max(inset, TOUCH.edge);
  const [left, right, bottom] = [edge(safe.left), width - edge(safe.right), height - edge(safe.bottom) - lift];
  const { r } = TOUCH.pause;
  /** Room beside the picture, where nothing of the game is. */
  const beside = width - safe.right - (picture.left + picture.width) >= 2 * r;
  /** The second player's combo hangs as far down the picture as this, at its right side. */
  const combo = picture.top + picture.height * TOUCH.comboEnds;
  const { flask } = TOUCH.buttons;
  const aside = two && bottom - (flask.y + flask.r) * size < combo && right - (flask.x + flask.r) * size < picture.left + picture.width;
  const buttons = Object.fromEntries(
    Object.entries({ ...TOUCH.buttons, ...(aside ? { flask: TOUCH.flaskAside } : {}) }).map(([name, { x, y, r }]) => [name, { x: right - x * size, y: bottom - y * size, r: r * size }]),
  ) as Record<Exclude<TouchButton, 'pause'>, Point & { r: number }>;
  const corner = { x: width - safe.right - r - (beside ? 2 : 6), y: Math.max(safe.top, picture.top) + r + 4 };
  const pause = two && !beside ? { x: picture.left + picture.width * TOUCH.pause.between, y: corner.y } : corner;
  return { shape, size, rest: { x: left + TOUCH.stick.x * size, y: bottom - TOUCH.stick.y * size }, buttons: { ...buttons, pause: { ...pause, r } } };
}

interface Finger {
  at: Point;
  from: Point;
  does: 'stick' | 'button' | 'tap' | 'nothing';
  button: TouchButton | null;
  /** The middle of the stick. It follows a thumb that goes far, so that turning round is always near. */
  middle: Point;
}

const far = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** `press` and `release` are told of each button and direction as it goes down and up. */
export function createTouch({ press, release }: { press: (what: string) => void; release: (what: string) => void }) {
  const fingers = new Map<number, Finger>();
  let layout: TouchLayout | null = null;
  let held = new Set<string>();

  /** The button a finger is on: the nearest, a little outside its edge too. One it is on already it keeps until it is well on another. */
  const buttonAt = (point: Point, now: TouchButton | null, begins = false): TouchButton | null => {
    let [best, least]: [TouchButton | null, number] = [now, now ? 0 : TOUCH.slop];
    for (const [name, place] of Object.entries(layout!.buttons) as Array<[TouchButton, Point & { r: number }]>) {
      const out = far(point, place) - place.r;
      if (name !== now && (begins || name !== 'pause') && out < least) [best, least] = [name, out];
    }
    return best;
  };
  const leaning = ({ at, middle }: Finger): string[] => {
    const [dx, dy] = [at.x - middle.x, at.y - middle.y];
    if (Math.hypot(dx, dy) < TOUCH.stick.dead * layout!.size) return [];
    const { across, along } = TOUCH.stick;
    return [
      ...(Math.abs(dx) > along * Math.abs(dy) ? [dx > 0 ? 'right' : 'left'] : []),
      ...(Math.abs(dy) > across * Math.abs(dx) ? [dy > 0 ? 'down' : 'up'] : []),
    ];
  };
  const tell = () => {
    const now = new Set<string>();
    for (const finger of fingers.values()) {
      if (finger.does === 'stick') for (const way of leaning(finger)) now.add(way);
      if (finger.does === 'button' && finger.button) now.add(finger.button);
    }
    for (const what of held) if (!now.has(what)) release(what);
    for (const what of now) if (!held.has(what)) press(what);
    held = now;
  };
  const onPicture = ({ x, y }: Point, across: number): Point => {
    const { picture } = layout!.shape;
    return { x: ((x - picture.left) / picture.width) * across, y: ((y - picture.top) / picture.width) * across };
  };

  return {
    place(next: TouchLayout) {
      layout = next;
    },
    get layout() {
      return layout;
    },
    /** `road` says whether the controls are there to be touched, or a menu. */
    start(id: number, at: Point, road: boolean) {
      if (!layout) return;
      const finger: Finger = { at, from: at, does: 'tap', button: null, middle: at };
      if (road) {
        finger.button = buttonAt(at, null, true);
        const free = ![...fingers.values()].some((f) => f.does === 'stick');
        finger.does = finger.button ? 'button' : at.x < layout.shape.width / 2 ? (free ? 'stick' : 'nothing') : 'button';
      }
      fingers.set(id, finger);
      tell();
    },
    move(id: number, at: Point) {
      const finger = fingers.get(id);
      if (!finger || !layout) return;
      finger.at = at;
      if (finger.does === 'button') finger.button = buttonAt(at, finger.button);
      if (finger.does === 'stick') {
        const [away, leash] = [far(at, finger.middle), TOUCH.stick.leash * layout.size];
        if (away > leash) {
          const pull = 1 - leash / away;
          finger.middle = { x: finger.middle.x + (at.x - finger.middle.x) * pull, y: finger.middle.y + (at.y - finger.middle.y) * pull };
        }
      }
      tell();
    },
    /** Gives back where it was lifted, if that was a tap on a menu. */
    end(id: number): Point | null {
      const finger = fingers.get(id);
      fingers.delete(id);
      tell();
      return finger?.does === 'tap' && far(finger.at, finger.from) < TOUCH.tap ? finger.at : null;
    },
    cancel(id: number) {
      fingers.delete(id);
      tell();
    },
    /** Fingers that are down mean nothing until they have been lifted. */
    forget() {
      for (const finger of fingers.values()) finger.does = 'nothing';
      tell();
    },
    onPicture,
    /** Fingers on a menu, on a picture so many wide. */
    pointing: (across: number): Point[] => (layout ? [...fingers.values()].flatMap((f) => (f.does === 'tap' ? [onPicture(f.at, across)] : [])) : []),
    get held(): ReadonlySet<string> {
      return held;
    },
    get stick(): { middle: Point; at: Point } | null {
      return [...fingers.values()].find((f) => f.does === 'stick') ?? null;
    },
  };
}
export type Touch = ReturnType<typeof createTouch>;
