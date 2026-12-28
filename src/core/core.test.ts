import { describe, expect, it, vi } from 'vitest';
import { BUTTONS } from './types';
import { KEYS, labelFor } from './bindings';
import { createBus } from './bus';
import { readFlags } from './flags';
import { createInput, createKeys, frameOf, seatsOf } from './input';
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
    expect(['G', 'L']).toEqual([labelFor('heavy', 'left'), labelFor('heavy', 'right')]);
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

describe('who plays with what', () => {
  function desk(inStage = false) {
    const target = new EventTarget();
    const pads: Array<{ index: number; axes: number[]; buttons: Array<{ pressed: boolean }> }> = [];
    Object.assign(target, { navigator: { getGamepads: () => pads } });
    const input = createInput(target as unknown as Window, { inStage: () => inStage, lostFocus: () => {}, firstPress: () => {} });
    const tap = (code: string, key = code) => target.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { code, key, repeat: false }));
    const plug = (index: number, ...held: number[]) => (pads[index] = { index, axes: [0, 0], buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: held.includes(i) })) });
    return { input, tap, plug };
  }

  it('gives the whole keyboard to whoever has it alone', () => {
    expect(seatsOf(['left', null])).toEqual([{ keys: 'alone', pad: null, touch: true }, { keys: null, pad: null }]);
    expect(seatsOf(['left', 'right'])).toEqual([{ keys: 'left', pad: null }, { keys: 'right', pad: null }]);
    expect(seatsOf([{ pad: 0 }, 'right'])).toEqual([{ keys: null, pad: 0 }, { keys: 'alone', pad: null }]);
    expect(seatsOf(['left', { pad: 0 }])).toEqual([{ keys: 'alone', pad: null }, { keys: null, pad: 0 }]);
  });

  it('says which half of the keyboard or which gamepad was pressed', () => {
    const { input, tap, plug } = desk();
    tap(KEYS.right.light[0]);
    expect(input.menu().device).toBe('right');
    tap(KEYS.left.left[0]);
    expect(input.menu()).toMatchObject({ device: 'left', left: true });
    plug(1, 0);
    expect(input.menu()).toMatchObject({ device: { pad: 1 }, confirm: true, join: null });
    expect(input.menu().device).toBeNull();
  });

  it('lets Enter, or a gamepad nobody has, ask to join on the road', () => {
    const { input, tap, plug } = desk(true);
    tap('Enter');
    expect(input.menu().join).toBe('keys');
    plug(0, 9);
    expect(input.menu()).toMatchObject({ join: { pad: 0 }, pause: false });
    input.seat(['left', { pad: 0 }]);
    plug(0);
    input.menu();
    plug(0, 9);
    expect(input.menu()).toMatchObject({ join: null, pause: true });
  });

  it('names the keys the reader is using', () => {
    const { input, tap, plug } = desk();
    expect(input.label('light', 0)).toBe(labelFor('light', 'left'));
    tap(KEYS.right.light[0]);
    // One hand on WASD and the other on the right-hand keys.
    expect([input.label('light', 0), input.label('move', 0)]).toEqual([labelFor('light', 'right'), labelFor('move', 'left')]);
    plug(0, 2);
    input.menu();
    expect(input.label('light', 0)).toBe(labelFor('light', null));
    input.seat(['left', 'right']);
    expect([input.label('light', 0), input.label('light', 1)]).toEqual([labelFor('light', 'left'), labelFor('light', 'right')]);
  });

  it('keeps presses that came together in order', () => {
    const { input, tap } = desk();
    for (const code of [KEYS.left.light[0], KEYS.right.light[0], 'Enter']) tap(code);
    expect([input.menu().device, input.menu().device, input.menu().confirm, input.menu().confirm]).toEqual(['left', 'right', true, false]);
  });

  it('types letters only where they are asked for', () => {
    const { input, tap } = desk();
    tap('KeyW', 'w');
    expect(input.menu(true)).toMatchObject({ typed: 'w', up: false });
    tap('KeyW', 'w');
    expect(input.menu()).toMatchObject({ typed: '', up: true });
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
    const save = { ...newSave(), names: ['BRAMBLE'], run: { stage: 'a', beacon: 'b', difficulty: 'knight', sparks: 12, brought: -5, players: [{ name: 'BRAMBLE', cls: 'cleric' }], steps: 9, tallies: [{ falls: 1, combo: 7, hits: { sword: 3 } }] }, best: { 'a:squire': { time: 1, falls: 2, combo: 3, sparks: 4 } }, found: ['fangs'], journey: { revolution: 2, difficulty: 'knight', sparks: 310, finished: ['a'], together: false, players: [{ name: 'BRAMBLE', cls: 'cleric', hands: { hit: 'spear', big: 'sword' }, tempers: { spear: 2 }, gifts: { sword: ['toll'] }, given: ['toll'], owed: [] }] } };
    storeSave(store, save);
    expect(loadSave(store)).toEqual(save);
  });

  it('comes over from the first version', () => {
    const storage = memory();
    const old = { names: ['ASH', ''], cls: 'cleric', difficulty: 'knight', beacon: { stage: 'a', beacon: 'b' }, sparks: 40, best: { 'a:knight': { time: 1, falls: 2, combo: 3, sparks: 4 } } };
    storage.setItem('dark-revolution:save', JSON.stringify({ version: 1, data: old }));
    expect(loadSave(openStore(() => storage))).toEqual({
      names: ['ASH', ''], cls: 'cleric', difficulty: 'knight', best: old.best,
      journey: { revolution: 1, difficulty: 'knight', sparks: 0, finished: [], together: false, players: [{ name: 'ASH', cls: 'cleric', hands: null, tempers: {}, gifts: {}, given: [], owed: [] }] }, found: [],
      run: { stage: 'a', beacon: 'b', difficulty: 'knight', sparks: 40, brought: 0, players: [{ name: 'ASH', cls: 'cleric' }], steps: 0, tallies: [{ falls: 0, combo: 0, hits: {} }] },
    });
    storage.setItem('dark-revolution:save', JSON.stringify({ version: 1, data: { ...old, beacon: null } }));
    expect(loadSave(openStore(() => storage))).toMatchObject({ names: ['ASH', ''], run: null });
  });

  it('comes over from the second version: whoever has finished the one stage there was is owed its gift', () => {
    const from = (data: object) => {
      const storage = memory();
      storage.setItem('dark-revolution:save', JSON.stringify({ version: 2, data }));
      return loadSave(openStore(() => storage));
    };
    const old = { names: ['ASH', 'OAK'], cls: 'cleric', difficulty: 'squire', run: null, best: { 'cinder-road:squire': { time: 1, falls: 2, combo: 3, sparks: 4 } } };
    expect(from(old)).toMatchObject({ best: old.best, journey: { finished: ['cinder-road'], players: [{ name: 'ASH', owed: ['toll'] }] } });
    const run = { stage: 'cinder-road', beacon: 'gate', difficulty: 'knight', sparks: 9, brought: 0, players: [{ name: 'ASH', cls: 'cleric' }, { name: 'OAK', cls: 'cleric' }], steps: 5, tallies: [] };
    expect(from({ ...old, best: {}, run })).toMatchObject({ run: { beacon: 'gate' }, journey: { finished: [], together: true, players: [{ name: 'ASH', owed: [] }, { name: 'OAK', owed: [] }] } });
    expect(from({ ...old, best: {} }).journey).toBeNull();
  });

  it('is new again if it is nonsense, of another version, or storage is blocked', () => {
    expect(readSave({ names: 3, run: { stage: 'a' }, best: { x: 1 } })).toEqual(newSave());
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
