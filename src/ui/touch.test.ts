import { describe, expect, it } from 'vitest';
import { TOUCH } from '../core/bindings';
import { createInput } from '../core/input';
import { createTouch, layOutTouch, type Point, type ScreenShape } from '../core/touch';
import { VIEW } from '../data/tuning';
import type { Ctx } from '../render/types';
import { fitHeld } from '../render/view';
import { clearSpots, pressAt, spot } from './spots';

const shapeOf = (width: number, height: number, density: number, inset: Partial<ScreenShape['safe']> = {}): ScreenShape => {
  const safe = { left: 0, top: 0, right: 0, bottom: 0, ...inset };
  return { width, height, safe, picture: fitHeld(width, height, density, safe) };
};
const NOTCH = { left: 47, right: 47, bottom: 21 };
const SCREENS: Record<string, ScreenShape> = {
  small: shapeOf(667, 375, 2),
  'small, under bars': shapeOf(667, 331, 2),
  android: shapeOf(640, 360, 2),
  pixel: shapeOf(915, 412, 2.625, { left: 40 }),
  notch: shapeOf(844, 390, 3, NOTCH),
  'notch, under bars': shapeOf(844, 340, 3, NOTCH),
  large: shapeOf(932, 430, 3, { left: 59, right: 59, bottom: 21 }),
  tablet: shapeOf(1024, 768, 2),
  'wide tablet': shapeOf(1180, 820, 2, { bottom: 20 }),
};

/** What the HUD draws, as x, y, x, y on the picture (`hud.ts`). */
const BARS = [[0, 0, 160, 76], [6, 76, 100, 127], [180, 0, 300, 36]];
const GO = [380, 62, 474, 101];
const BOSS = [89, 240, 391, 267];
const SECOND = [[338, 0, 480, 76], [390, 76, 476, 127]];

describe('the controls', () => {
  it.each(Object.entries(SCREENS))('are inside the screen, apart, and never over the HUD: %s', (_, shape) => {
    for (const two of [false, true]) {
      const { buttons, rest, size } = layOutTouch(shape, two);
      const rounds = [...Object.values(buttons), { ...rest, r: TOUCH.stick.r * size }];
      const { picture, safe, width, height } = shape;
      const scale = picture.width / VIEW.width;
      rounds.forEach((a, i) => {
        expect(a.x - a.r).toBeGreaterThanOrEqual(safe.left);
        expect(a.x + a.r).toBeLessThanOrEqual(width - safe.right);
        expect(a.y - a.r).toBeGreaterThanOrEqual(safe.top);
        expect(a.y + a.r).toBeLessThanOrEqual(height - safe.bottom);
        for (const b of rounds.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r - 1);
        for (const box of [...BARS, BOSS, GO, ...(two ? SECOND : [])]) {
          const [x0, y0, x1, y1] = box.map((n, at) => n * scale + (at % 2 ? picture.top : picture.left));
          const away = Math.hypot(Math.max(x0 - a.x, 0, a.x - x1), Math.max(y0 - a.y, 0, a.y - y1));
          expect(away, `${i} over ${box}`).toBeGreaterThan(a.r - 2);
        }
      });
      // The least that a thumb finds.
      for (const [name, { r }] of Object.entries(buttons)) if (name !== 'pause') expect(r).toBeGreaterThanOrEqual(20);
    }
  });

  it('leave the picture inside the notch, and as large as whole steps nearly allow', () => {
    for (const { picture, safe, width, height } of Object.values(SCREENS)) {
      expect(picture.left).toBeGreaterThanOrEqual(safe.left);
      expect(picture.left + picture.width).toBeLessThanOrEqual(width - safe.right);
      expect(picture.top + picture.height).toBeLessThanOrEqual(height - safe.bottom);
      const room = Math.min((width - safe.left - safe.right) / 16, (height - safe.top - safe.bottom) / 9);
      expect(picture.width / 16 / room).toBeGreaterThan(0.87);
    }
    expect(SCREENS.notch.picture.height * 3).toBe(4 * VIEW.height);
  });
});

function hands() {
  const said: string[] = [];
  const touch = createTouch({ press: (what) => said.push(`+${what}`), release: (what) => said.push(`-${what}`) });
  const layout = layOutTouch(SCREENS.small);
  touch.place(layout);
  return { touch, layout, said, near: (at: Point, dx: number, dy: number) => ({ x: at.x + dx, y: at.y + dy }) };
}

describe('fingers', () => {
  it('have a stick wherever the thumb lands, that comes after it', () => {
    const { touch, near } = hands();
    const at = { x: 200, y: 200 };
    touch.start(1, at, true);
    expect(touch.held.size).toBe(0);
    touch.move(1, near(at, 30, 4));
    expect([...touch.held]).toEqual(['right']);
    touch.move(1, near(at, 25, -25));
    expect([...touch.held].sort()).toEqual(['right', 'up']);
    touch.move(1, near(at, 3, 30));
    expect([...touch.held]).toEqual(['down']);
    // Far to the right, and a little back: that is to the left already.
    touch.move(1, near(at, 140, 0));
    touch.move(1, near(at, 60, 0));
    expect([...touch.held]).toEqual(['left']);
    touch.end(1);
    expect(touch.held.size).toBe(0);
  });

  it('slide from Hit to Big', () => {
    const { touch, layout: { buttons }, said } = hands();
    touch.start(1, buttons.light, true);
    touch.move(1, buttons.heavy);
    touch.end(1);
    expect(said).toEqual(['+light', '-light', '+heavy', '-heavy']);
  });

  it('press what they land beside, and pause only by landing on it', () => {
    const { touch, layout: { buttons }, near } = hands();
    touch.start(1, near(buttons.roll, 0, -buttons.roll.r - 5), true);
    expect(touch.held.has('roll')).toBe(true);
    touch.move(1, buttons.pause);
    expect(touch.held.has('pause')).toBe(false);
    touch.start(2, buttons.pause, true);
    expect(touch.held.has('pause')).toBe(true);
  });

  it('tap a menu, but not after a slide, nor if they were down before it came', () => {
    const { touch } = hands();
    const at = { x: 300, y: 100 };
    touch.start(1, at, false);
    expect(touch.held.size).toBe(0);
    expect(touch.end(1)).toEqual(at);
    touch.start(1, at, false);
    touch.move(1, { x: 400, y: 100 });
    expect(touch.end(1)).toBeNull();
    touch.start(1, at, true);
    touch.forget();
    expect(touch.held.size).toBe(0);
    expect(touch.end(1)).toBeNull();
  });
});

describe('touch as something to play with', () => {
  function phone() {
    let road = true;
    const target = Object.assign(new EventTarget(), { navigator: {} });
    const input = createInput(target as unknown as Window, { inStage: () => road, lostFocus: () => {}, firstPress: () => {}, across: VIEW.width, byTouch: true });
    const layout = layOutTouch(SCREENS.notch);
    input.touch.place(layout);
    const send = (type: string, identifier: number, { x, y }: Point) =>
      target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { changedTouches: [{ identifier, clientX: x, clientY: y }] }));
    return { input, layout, send, leave: () => (road = false), key: (code: string) => target.dispatchEvent(Object.assign(new Event('keydown'), { code, key: code, repeat: false })) };
  }

  it('gives the frames that keys give, even for a tap between two steps', () => {
    const { input, layout: { buttons, rest }, send } = phone();
    send('touchstart', 1, rest);
    send('touchmove', 1, { x: rest.x + 30, y: rest.y });
    send('touchstart', 2, buttons.light);
    send('touchend', 2, buttons.light);
    expect(input.frames()[0]).toMatchObject({ moveX: 1, moveZ: 0, light: true });
    expect(input.frames()[0]).toMatchObject({ moveX: 1, light: false });
  });

  it('names its buttons until a key is pressed, and pauses', () => {
    const { input, layout: { buttons }, send, key } = phone();
    expect([input.label('light', 0), input.toucher, input.touching]).toEqual(['HIT', 0, true]);
    send('touchstart', 1, buttons.pause);
    expect(input.menu()).toMatchObject({ pause: true, device: 'touch' });
    key('KeyF');
    expect([input.label('light', 0), input.toucher]).toEqual(['F', null]);
  });

  it('leaves the whole keyboard to a second player', () => {
    const { input, key } = phone();
    input.seat(['touch', 'right']);
    key('KeyF');
    const [first, second] = input.frames();
    expect([first.light, second.light, input.toucher]).toEqual([false, true, 0]);
    expect([input.label('light', 0), input.label('light', 1)]).toEqual(['HIT', 'F']);
  });

  it('says where on the picture a menu was tapped', () => {
    const { input, layout: { shape: { picture } }, send, leave } = phone();
    leave();
    const middle = { x: picture.left + picture.width / 2, y: picture.top + picture.height / 2 };
    send('touchstart', 1, middle);
    send('touchend', 1, middle);
    const { tap } = input.menu();
    expect([Math.round(tap!.x), Math.round(tap!.y)]).toEqual([240, 135]);
  });
});

it('finds the nearest thing to touch, the last drawn first, and nothing where nobody plays by touch', () => {
  const ctx = {} as Ctx;
  clearSpots(ctx, true, [{ x: 15, y: 15 }]);
  expect(spot(ctx, { x: 10, y: 10, width: 20, height: 10 }, { pick: 0 })).toBe(true);
  expect(spot(ctx, { x: 10, y: 24, width: 20, height: 10 }, { pick: 1 })).toBe(false);
  spot(ctx, { x: 10, y: 10, width: 5, height: 5 }, { back: true });
  expect(pressAt(ctx, { x: 25, y: 21 })).toEqual({ pick: 0 });
  expect(pressAt(ctx, { x: 25, y: 23 })).toEqual({ pick: 1 });
  expect(pressAt(ctx, { x: 12, y: 12 })).toEqual({ back: true });
  expect(pressAt(ctx, { x: 100, y: 100 })).toBeNull();
  clearSpots(ctx, false, []);
  spot(ctx, { x: 0, y: 0, width: 20, height: 10 }, { pick: 0 });
  expect(pressAt(ctx, { x: 5, y: 5 })).toBeNull();
});
