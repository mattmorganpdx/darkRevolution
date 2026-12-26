import { describe, expect, it, vi } from 'vitest';
import { BUTTONS } from './types';
import { KEYS, labelFor } from './bindings';
import { createBus } from './bus';
import { readFlags } from './flags';
import { createKeys, frameOf } from './input';
import { createStepper, MOST_STEPS } from './loop';
import { defaultOptions, readOptions } from './options';
import { createPhases } from './phase';
import { rngOf } from './rng';
import { loadSave, newSave, readSave, storeSave } from './save';
import { openStore } from './storage';

describe('keys', () => {
  const held = (half: 'alone' | 'left' | 'right', ...codes: string[]) => frameOf({ keys: half, pad: null }, new Set(codes), []);

  it('gives one player both sets, and two players one each', () => {
    expect(held('alone', 'KeyK').light && held('alone', 'KeyF').light).toBe(true);
    expect(held('alone', 'ArrowLeft').moveX).toBe(-1);
    expect(held('left', 'ArrowLeft', 'KeyK').moveX).toBe(0);
    expect(held('left', 'KeyF').light && held('right', 'KeyK').light).toBe(true);
    expect(held('alone', 'Space').roll).toBe(true);
    expect(held('left', 'Space').roll || held('right', 'Space').roll).toBe(false);
  });

  it('gives a key the same meaning alone as in its half', () => {
    for (const half of ['left', 'right'] as const) {
      for (const [what, codes] of Object.entries(KEYS[half])) expect(KEYS.alone[what as keyof typeof KEYS.alone]).toEqual(expect.arrayContaining([...codes]));
    }
    expect(['Q', 'U']).toEqual([labelFor('swapBack', 'left'), labelFor('swapBack', 'right')]);
  });

  it('never gives a key two meanings', () => {
    const pairs = [KEYS.alone, { left: KEYS.left, right: KEYS.right }];
    for (const table of pairs) {
      const codes = Object.values(table).flatMap((t) => (Array.isArray(t) ? t : Object.values(t).flat()));
      expect(new Set(codes).size).toBe(codes.length);
    }
  });

  it('cancels opposite directions', () => expect(held('alone', 'KeyA', 'ArrowRight').moveX).toBe(0));

  it('reads a gamepad', () => {
    const buttons = Array.from({ length: 16 }, (_, i) => ({ pressed: i === 2 }));
    expect(frameOf({ keys: null, pad: 1 }, new Set(), [{ index: 1, axes: [0.9, -0.9], buttons }])).toMatchObject({ moveX: 1, moveZ: 1, light: true, heavy: false });
  });

  it('keeps a tap that is over before the next step, and tells two taps apart', () => {
    const keys = createKeys();
    keys.press('KeyJ');
    keys.release('KeyJ');
    keys.press('KeyJ');
    const seen = Array.from({ length: 4 }, () => keys.advance().has('KeyJ'));
    expect(seen).toEqual([true, false, true, true]);
    keys.release('KeyJ');
    expect(keys.advance().has('KeyJ')).toBe(false);
  });

  it('names a key for every action either player has', () => {
    expect([labelFor('light', 'alone'), labelFor('light', 'left'), labelFor('roll', 'right'), labelFor('light', null)]).toEqual(['F', 'F', ';', 'X']);
    for (const button of BUTTONS) for (const half of ['alone', 'left', 'right', null] as const) expect(labelFor(button, half)).not.toBe('');
  });
});

describe('loop', () => {
  it('takes 60 steps a second at any frame rate', () => {
    for (const rate of [30, 60, 144]) {
      const stepsFor = createStepper();
      const steps = Array.from({ length: rate }, () => stepsFor(1000 / rate)).reduce((a, b) => a + b);
      expect(Math.abs(steps - 60)).toBeLessThanOrEqual(1);
    }
  });

  it('does not try to make up for a long gap', () => {
    const stepsFor = createStepper();
    expect(stepsFor(60_000)).toBe(MOST_STEPS);
    expect(stepsFor(1000 / 60)).toBe(1);
  });
});

describe('what is kept', () => {
  const memory = () => {
    const kept = new Map<string, string>();
    return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  };

  it('comes back as it was', () => {
    const storage = memory();
    const store = openStore(() => storage);
    const save = { ...newSave(), names: ['BRAMBLE'], sparks: 12, beacon: { stage: 'a', beacon: 'b' }, best: { 'a:squire': { time: 1, falls: 2, combo: 3, sparks: 4 } } };
    storeSave(store, save);
    expect(loadSave(store)).toEqual(save);
  });

  it('is new again if it is nonsense, of another version, or storage is blocked', () => {
    expect(readSave({ names: 3, sparks: 'many', best: { x: 1 } })).toEqual(newSave());
    expect(readOptions({ volume: { master: 7 }, shake: null })).toEqual(defaultOptions());
    const storage = memory();
    storage.setItem('dark-revolution:save', '{"version":99,"data":{"sparks":5}}');
    expect(loadSave(openStore(() => storage))).toEqual(newSave());
    const blocked = openStore(() => {
      throw new Error('blocked');
    });
    expect(() => storeSave(blocked, newSave())).not.toThrow();
    expect(loadSave(blocked)).toEqual(newSave());
  });
});

it('the same seed gives the same luck, and its state is a whole number', () => {
  const [a, b] = [{ rng: 5 }, { rng: 5 }];
  const draw = (holder: { rng: number }) => Array.from({ length: 5 }, rngOf(holder).float);
  expect(draw(a)).toEqual(draw(b));
  expect(Number.isInteger(a.rng)).toBe(true);
});

it('the bus tells those who asked, until they stop', () => {
  const bus = createBus<{ type: 'a'; n: number } | { type: 'b' }>();
  const heard = vi.fn();
  const stop = bus.on('a', (e) => heard(e.n));
  bus.emit({ type: 'a', n: 1 });
  bus.emit({ type: 'b' });
  stop();
  bus.emit({ type: 'a', n: 2 });
  expect(heard.mock.calls).toEqual([[1]]);
});

it('phases go only where there is a way', () => {
  const phases = createPhases('title', () => {});
  expect(() => phases.go('paused')).toThrow();
  phases.go('name');
  expect(phases.current).toBe('name');
});

it('reads the switches in the address', () => {
  expect(readFlags('?stage=yard&seed=7&players=2&start&debug')).toMatchObject({ stage: 'yard', seed: 7, players: 2, start: true, debug: true, scene: null, live: false });
  expect(readFlags('')).toMatchObject({ stage: null, seed: null, players: 1, start: false });
});
