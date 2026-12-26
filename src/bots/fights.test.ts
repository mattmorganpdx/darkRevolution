// What the enemies are meant to be worth, played out (issue #3). Wide enough to let numbers be tuned, not to let them drift.
import { describe, expect, it } from 'vitest';
import { runFights } from './fights';
import { runStage } from './run';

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

describe('Grusk and his guard, from the Beacon before the gate, on a first try', () => {
  const tries = (bot: string, difficulty: string, games = 40) => {
    const runs = Array.from({ length: games }, (_, i) => runStage({ stage: 'cinder-road', beacon: 'gate', difficulty, seed: i + 1, players: [{ name: 'BOT', cls: 'cleric' }] }, bot));
    const won = runs.filter((r) => r.end === 'cleared');
    return { won: won.length / games, seconds: won.reduce((sum, r) => sum + r.steps / 60, 0) / won.length };
  };

  it('on Squire somebody who only mashes wins sometimes, and somebody who has learned the game always', () => {
    const { won } = tries('masher', 'squire');
    expect(won).toBeGreaterThan(0.1);
    expect(won).toBeLessThan(0.7);
    const learner = tries('learner', 'squire');
    expect(learner.won).toBeGreaterThan(0.9);
    expect(learner.seconds).toBeGreaterThan(52);
    expect(learner.seconds).toBeLessThan(120);
  });

  it('on Knight mashing never does it, and rolling and swapping does about half the time', () => {
    expect(tries('masher', 'knight').won).toBe(0);
    const { won, seconds } = tries('learner', 'knight');
    expect(won).toBeGreaterThan(0.25);
    expect(won).toBeLessThan(0.75);
    expect(seconds).toBeGreaterThan(80);
    expect(seconds).toBeLessThan(180);
  });
});
