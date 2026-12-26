import { describe, expect, it } from 'vitest';
import { rngOf } from '../../core/rng';
import { difficulties } from '../../data/difficulties';
import { makeWorld } from '../test-kit';
import { minds } from '.';

function freeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

describe.each(minds.all.map((m) => [m.id, m] as const))('the mind %s', (_, { think }) => {
  it('changes nothing itself, near or far', () => {
    for (const ahead of [20, -60, 200]) {
      const w = makeWorld({ players: 2 });
      const me = w.put('knifer', { ahead });
      freeze(w.state);
      expect(() => think({ state: w.state, me, difficulty: difficulties.get('knight'), rng: rngOf({ rng: 1 }) })).not.toThrow();
    }
  });
});

it('the stub walks up and hits', () => {
  const w = makeWorld();
  const foe = w.put('knifer', { ahead: 150, beside: 20 });
  expect(w.until('hit')).toMatchObject({ who: foe.id, whom: w.elf().id });
});
