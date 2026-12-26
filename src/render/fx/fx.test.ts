import { describe, expect, it } from 'vitest';
import { defaultOptions } from '../../core/options';
import type { Options } from '../../core/types';
import { attacks } from '../../data/attacks';
import { sizeOf, slamOf } from '../../data/blows';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Camera, Ctx, RoadFrame } from '../types';
import { createFx } from '.';
import { flockOf } from './flights';
import { washOf } from './light';
import { bounceOf, MOST_SHAKE, quakeOf, shakeOf } from './shake';

/** Counts what is drawn, and refuses what makes no sense. */
function paper() {
  const drawn = { count: 0 };
  const rect = (...at: number[]) => {
    for (const n of at) if (!Number.isFinite(n)) throw new Error(`Drawn at ${at}`);
    drawn.count++;
  };
  const ctx = { fillStyle: '', globalAlpha: 1, globalCompositeOperation: '', fillRect: rect, save() {}, restore() {}, beginPath() {}, rect() {}, clip() {}, drawImage() {} } as unknown as Ctx;
  return { ctx, drawn };
}

/** Plays a fight with the effects over it. Gives back what became of the camera and the marks. */
function film(w: TestWorld, steps: number, held: Parameters<TestWorld['hold']>[0], options: Partial<Options> = {}) {
  const { ctx, drawn } = paper();
  const layers = createFx();
  const camera: Camera = { x: 0, shakeX: 0, shakeY: 0 };
  let [shake, flashes, aside] = [0, 0, 0];
  for (let i = 0; i < steps; i++) {
    const from = w.events.length;
    w.hold(i < 2 ? held : {}, 1);
    const frame: RoadFrame = { ctx, state: w.state, events: w.events.slice(from), camera, marks: new Map(), time: i, options: { ...defaultOptions(), ...options }, label: () => '' };
    for (const layer of layers) layer.update?.(frame);
    for (const layer of layers) layer.under?.(frame);
    for (const layer of layers) layer.draw(frame);
    shake = Math.max(shake, Math.abs(camera.shakeX), Math.abs(camera.shakeY));
    for (const mark of frame.marks.values()) {
      if (mark.flash) flashes++;
      aside = Math.max(aside, Math.abs(mark.aside));
    }
  }
  return { shake, flashes, aside, drawn: drawn.count, camera };
}
function hammer() {
  const w = makeWorld();
  w.elf().weapon = 'twinhead';
  w.put('blade', { ahead: 30, mind: null });
  return w;
}

describe('the shake', () => {
  it('is hardly there for a cut and large for a hammer', () => {
    expect(shakeOf(2, 1)).toBeLessThan(1);
    expect(shakeOf(13, 1)).toBeGreaterThan(5);
    expect(shakeOf(99, 1)).toBe(MOST_SHAKE.x);
  });

  it('is by the option: full, less, none', () => {
    expect(shakeOf(10, 0.5)).toBe(shakeOf(10, 1) / 2);
    expect(shakeOf(10, 0)).toBe(0);
    expect(quakeOf(1, 0)).toBe(0);
    const [full, less, none] = [1, 0.5, 0].map((shake) => film(hammer(), 90, { heavy: true }, { shake }));
    expect(full.shake).toBeGreaterThan(less.shake);
    expect(less.shake).toBeGreaterThan(0);
    expect(none.shake).toBe(0);
    // It stops.
    expect([Math.abs(full.camera.shakeX), Math.abs(full.camera.shakeY)]).toEqual([0, 0]);
  });
});

it('flashes what was hit for one frame, and not at all with less flashing', () => {
  expect(film(hammer(), 60, { heavy: true }).flashes).toBe(1);
  const calm = film(hammer(), 60, { heavy: true }, { lessFlashing: true });
  expect(calm.flashes).toBe(0);
  // They still shake, and there are still sparks.
  expect(calm.aside).toBe(2);
  expect(calm.drawn).toBeGreaterThan(100);
});

it('lights the screen slowly and dimly with less flashing', () => {
  for (const kind of ['dawn', 'beacon'] as const) {
    const steps = Array.from({ length: 60 }, (_, i) => i);
    expect(Math.max(...steps.map((i) => washOf(kind, i, true)))).toBeLessThanOrEqual(0.1);
    expect(washOf(kind, 1, true)).toBeLessThan(0.02);
  }
});

it('bounces twice, the second time lower, and lies still', () => {
  const highs = Array.from({ length: 30 }, (_, i) => bounceOf(i));
  expect(Math.max(...highs.slice(0, 13))).toBe(6);
  expect(Math.max(...highs.slice(13, 21))).toBe(2);
  expect(highs.slice(21).every((h) => h === 0)).toBe(true);
});

it('sends more Sparks for more, up to a flock', () => {
  expect(flockOf(1)).toBeGreaterThanOrEqual(1);
  expect(flockOf(25)).toBeGreaterThan(flockOf(5));
  expect(flockOf(1000)).toBe(14);
});

describe('how large an attack is', () => {
  it('grows with its harm and its wind-up', () => {
    const sizes = ['knifer.cuts', 'blade.thrust', 'blade.overhead', 'grusk.chop'].map((id) => sizeOf(attacks.get(id)));
    expect(sizes).toEqual(sizes.toSorted((a, b) => a - b));
    expect(sizes[0]).toBeLessThan(0.5);
    expect(sizes[3]).toBeGreaterThan(0.8);
  });

  it('knows what strikes the road', () => {
    expect(slamOf(attacks.get('twinhead.heavy'), 0)!.size).toBeGreaterThan(0.7);
    expect(slamOf(attacks.get('grusk.chop'), 0)).not.toBeNull();
    expect(slamOf(attacks.get('sword.light1'), 0)).toBeNull();
    expect(slamOf(attacks.get('blade.overhead'), 0)).toBeNull();
    // A charge goes along it.
    expect(slamOf({ ...attacks.get('grusk.chop'), moves: [{ from: 40, to: 80, speed: 3 }] }, 0)).toBeNull();
  });
});
