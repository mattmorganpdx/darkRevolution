// What the enemies are meant to be worth, played out (issue #3). Wide enough to let numbers be tuned, not to let them drift.
import { describe, expect, it } from 'vitest';
import { runFights } from './fights';

const knight = (bot: string, ...foes: string[]) => runFights({ foes, difficulty: 'knight', seed: 1, bot }, 60);
const KNIFERS = ['knifer', 'knifer', 'knifer'];

describe('on Knight', () => {
  it('somebody who only mashes beats one Knifer, and is hit', () => {
    const { won, taken } = knight('masher', 'knifer');
    expect(won).toBeGreaterThanOrEqual(56);
    expect(taken).toBeGreaterThan(1);
    expect(taken).toBeLessThan(4.5);
  });

  it('three Knifers are even for somebody who mashes, and little to somebody who rolls', () => {
    const { won } = knight('masher', ...KNIFERS);
    expect(won).toBeGreaterThan(18);
    expect(won).toBeLessThan(44);
    expect(knight('careful', ...KNIFERS).won).toBeGreaterThanOrEqual(57);
  });

  it('a Blade is slow and costly for the sword, and quick for the hammer', () => {
    const [sword, hammer] = [knight('masher', 'blade'), knight('hammerer', 'blade')];
    expect(sword.seconds).toBeGreaterThan(1.5 * hammer.seconds);
    expect(1 - sword.health).toBeGreaterThan(2 * (1 - hammer.health));
  });
});

it('on Squire somebody who only mashes beats three Knifers', () => {
  expect(runFights({ foes: KNIFERS, difficulty: 'squire', seed: 1, bot: 'masher' }, 60).won).toBeGreaterThanOrEqual(57);
});
