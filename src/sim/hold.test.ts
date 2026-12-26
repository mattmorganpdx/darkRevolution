import { expect, it } from 'vitest';
import { attacks } from '../data/attacks';
import { HOLD } from '../data/tuning';
import { holdOf } from './hold';
import { makeWorld } from './test-kit';

const held = (attack: string, fit: 'right' | 'plain' | 'wrong' = 'plain', fells = false) => holdOf(attacks.get(attack), fit, fells);

it('is barely there for a cut, long for the hammer, longest for the right kind and for the blow that fells', () => {
  expect(held('sword.light1')).toBeLessThanOrEqual(2);
  expect(held('twinhead.heavy')).toBeGreaterThanOrEqual(10);
  expect(held('twinhead.heavy', 'right')).toBeGreaterThan(held('twinhead.heavy'));
  expect(held('twinhead.heavy', 'right', true)).toBeGreaterThan(held('twinhead.heavy', 'right'));
  expect(held('sword.light1', 'plain', true)).toBeGreaterThan(held('sword.light4'));
  expect(held('spear.light1', 'wrong')).toBeLessThan(held('spear.light1'));
  for (const attack of attacks.all) expect(holdOf(attack, 'right', true)).toBeLessThanOrEqual(HOLD.most);
});

it('holds the whole game for as many steps as the hit says', () => {
  const w = makeWorld();
  w.elf().weapon = 'twinhead';
  const foe = w.put('blade', { ahead: 30, mind: null, health: 1 });
  w.press({ heavy: true });
  const { hold } = w.until('hit');
  expect(hold).toBe(held('twinhead.heavy', 'right', true));
  expect(w.state.hold).toBe(hold);
  const { x } = foe;
  w.run(hold);
  expect(foe.x).toBe(x);
  w.run(1);
  expect(foe.x).not.toBe(x);
});
