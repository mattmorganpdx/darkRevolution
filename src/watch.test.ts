import { expect, it } from 'vitest';
import { stages } from './data/stages';
import { makeWorld, type TestWorld } from './sim/test-kit';
import type { InputFrame } from './core/types';
import { createWatch, type Sight } from './watch';

/** What is seen in so many steps. */
function seen(w: TestWorld, steps: number, held: Partial<InputFrame> = {}) {
  const watch = createWatch();
  watch.look(w.state);
  const sights: Array<Sight & { step: number }> = [];
  for (let i = 0; i < steps; i++) {
    w.hold(held, 1);
    sights.push(...watch.look(w.state).map((s) => ({ ...s, step: w.state.step })));
  }
  return { sights, of: <T extends Sight['type']>(type: T) => sights.filter((s): s is Extract<Sight, { type: T }> & { step: number } => s.type === type) };
}

it('sees a weapon come round just before it can hit, once', () => {
  const w = makeWorld();
  w.put('dummy', { ahead: 30 });
  const { of } = seen(w, 30, { light: true });
  expect(of('swing').filter((s) => 'who' in s && s.who === w.elf().id)[0].step).toBeLessThan(w.all('hit').length ? 9 : 0);
  // The next of the chain needs a new press.
  expect(of('swing')).toHaveLength(1);
});

it('sees the hammer strike the road, hit or miss, and nothing of the kind from a sword', () => {
  const w = makeWorld();
  w.elf().weapon = 'twinhead';
  const { of } = seen(w, 80, { heavy: true });
  expect(of('slam')).toHaveLength(1);
  expect(of('slam')[0].at.x).toBeGreaterThan(w.elf().x);
  const other = makeWorld();
  expect(seen(other, 40, { light: true }).of('slam')).toHaveLength(0);
});

it('sees two footfalls for each stride, and none from one who stands', () => {
  const w = makeWorld();
  const steps = seen(w, 60, { moveX: 1 }).of('footfall').length;
  // 1.7 a step for a second, and 22 to a footfall.
  expect(steps).toBeGreaterThanOrEqual(4);
  expect(steps).toBeLessThanOrEqual(5);
  expect(seen(w, 60).of('footfall').length).toBeLessThanOrEqual(1);
});

it('sees somebody knocked off their feet come down', () => {
  const w = makeWorld();
  w.elf().weapon = 'twinhead';
  w.put('blade', { ahead: 30, mind: null, health: 500 });
  const { of } = seen(w, 140, { heavy: true });
  expect(of('landed')).toHaveLength(1);
  expect(of('landed')[0]).toMatchObject({ knocked: true, heavy: false });
});

it('sees a pile stir before it rises, and one that will not rise lie still', () => {
  const w = makeWorld();
  const pile = w.put('blade', { mind: null, ahead: 100, action: { kind: 'pile', step: 100, length: 240, rises: true } });
  const { of } = seen(w, 139);
  expect(of('stirred').length).toBeGreaterThan(5);
  expect(pile.action.kind).toBe('pile');
  const still = makeWorld();
  still.put('blade', { mind: null, ahead: 100, action: { kind: 'pile', step: 100, length: 240, rises: false } });
  expect(seen(still, 139).of('stirred')).toHaveLength(0);
});

it('sees something vast walk far off, in its own time, until it is near', () => {
  const w = makeWorld({ stage: 'scorched-shore' });
  const { tremors } = stages.get('scorched-shore');
  const { first, every, falls, until } = tremors!;
  const { of } = seen(w, first + every + 200);
  expect(of('tremor').map((s) => s.step)).toEqual([0, 1].flatMap((n) => falls.map(({ at }) => first + n * every + at)));
  w.state.stage.scroll = until;
  expect(seen(w, 2 * every).of('tremor')).toHaveLength(0);
});
