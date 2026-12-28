// What the enemies are meant to be worth, played out (issue #3). Wide enough to let numbers be tuned, not to let them drift.
import { describe, expect, it } from 'vitest';
import { classes } from '../data/classes';
import { ROAD_OF_STAGES } from '../data/stages';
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
    expect(won).toBeGreaterThan(0.25);
    expect(won).toBeLessThan(0.9);
    const learner = tries('learner', 'squire');
    expect(learner.won).toBeGreaterThan(0.9);
    expect(learner.seconds).toBeGreaterThan(52);
    expect(learner.seconds).toBeLessThan(120);
  });

  it('on Knight mashing never does it, and rolling and ending his cuts with Big does about half the time', { timeout: 60_000 }, () => {
    expect(tries('masher', 'knight').won).toBe(0);
    const { won, seconds } = tries('learner', 'knight');
    expect(won).toBeGreaterThan(0.35);
    expect(won).toBeLessThan(0.8);
    // Who never hits out of a roll nor holds Hit can do it, but not as often.
    const { won: without } = tries('no-dash', 'knight');
    expect(without).toBeGreaterThan(0.08);
    expect(without).toBeLessThan(0.6);
    expect(without).toBeLessThan(won);
    expect(seconds).toBeGreaterThan(80);
    expect(seconds).toBeLessThan(180);
  });
});

describe('Varn, from the Beacon before the ring of stones, on a first try', () => {
  const tries = (bot: string, difficulty: string, { games = 40, gifts = {} }: { games?: number; gifts?: Record<string, string[]> } = {}) => {
    const players = bot.split('+').map(() => ({ name: 'BOT', cls: 'cleric', gifts }));
    const runs = Array.from({ length: games }, (_, i) => runStage({ stage: 'stone-ring', beacon: 'ring', difficulty, seed: i + 1, players }, bot));
    const won = runs.filter((r) => r.end === 'cleared');
    expect(runs.filter((r) => r.end === 'stuck')).toHaveLength(0);
    return { won: won.length / games, seconds: won.reduce((sum, r) => sum + r.steps / 60, 0) / won.length };
  };

  it('on Squire a child wins nearly always, and somebody who only mashes sometimes', { timeout: 120_000 }, () => {
    expect(tries('child', 'squire').won).toBeGreaterThan(0.8);
    const { won } = tries('masher', 'squire');
    expect(won).toBeGreaterThan(0.15);
    expect(won).toBeLessThan(0.9);
  });

  it('on Knight mashing does not do it, and leading him into the stones does about half the time', { timeout: 120_000 }, () => {
    expect(tries('masher', 'knight', { games: 20 }).won).toBeLessThan(0.1);
    const { won, seconds } = tries('learner', 'knight');
    expect(won).toBeGreaterThan(0.3);
    expect(won).toBeLessThan(0.75);
    expect(seconds).toBeGreaterThan(60);
    expect(seconds).toBeLessThan(120);
  });
});

it('Varn never leaves two players waiting', { timeout: 240_000 }, () => {
  for (let seed = 90; seed < 100; seed++) {
    const players = [0, 1].map(() => ({ name: 'BOT', cls: 'cleric' }));
    expect(runStage({ stage: 'stone-ring', beacon: 'ring', difficulty: 'squire', seed, players }, 'learner+child', { most: 60 * 60 * 6 }).end, `seed ${seed}`).not.toBe('stuck');
  }
});

describe('the whole road, for whom it was made (GDD §10)', () => {
  const road = (bot: string, difficulty: string, games: number) =>
    Array.from({ length: games }, (_, i) => runStage({ stage: 'cinder-road', difficulty, seed: i + 1, players: [{ name: 'BOT', cls: 'cleric' }] }, bot, { tries: 5 }));
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

  it('a child on Squire gets to the end, with a few get-ups used', { timeout: 60_000 }, () => {
    const runs = road('child', 'squire', 24);
    expect(runs.filter((r) => r.end === 'cleared').length).toBeGreaterThanOrEqual(22);
    expect(mean(runs.map((r) => r.falls))).toBeLessThan(1);
    expect(mean(runs.map((r) => r.getUps))).toBeGreaterThan(0.5);
    expect(mean(runs.map((r) => r.steps / 60))).toBeGreaterThan(240);
  });

  it('a child who picks Knight gets to the first Beacon, and not to the end', { timeout: 60_000 }, () => {
    const runs = road('child', 'knight', 24);
    expect(runs.filter((r) => r.state.stage.lit.length > 0).length).toBeGreaterThanOrEqual(18);
    expect(runs.filter((r) => r.end === 'cleared').length).toBeLessThan(4);
  });

  it('whoever ends their cuts with Big falls less than whoever does not, and with the dash and the held blow too, less again', { timeout: 120_000 }, () => {
    const falls = (bot: string) => mean(road(bot, 'knight', 40).map((r) => r.falls));
    const [sword, big, all] = [falls('only-cuts'), falls('no-dash'), falls('learner')];
    expect(sword).toBeGreaterThan(big * 1.15);
    expect(big).toBeGreaterThan(all);
  });
});

describe('the Marrow King, from the Beacon before his heart, on a first try', () => {
  const won = (bot: string, difficulty: string, games = 40) =>
    Array.from({ length: games }, (_, i) => runStage({ stage: 'inside-the-mountain', beacon: 'heart', difficulty, seed: i + 1, players: [{ name: 'BOT', cls: 'cleric' }] }, bot)).filter((r) => r.end === 'cleared').length / games;

  it('is hard for somebody who has learned the game, and harder without his dash and his held blow', { timeout: 240_000 }, () => {
    const learner = won('learner', 'knight');
    expect(learner).toBeGreaterThan(0.3);
    expect(learner).toBeLessThan(0.75);
    expect(won('no-dash', 'knight')).toBeLessThan(learner);
    expect(won('masher', 'knight', 20)).toBe(0);
  });
});

describe('the Thornwood, up to where the Old Oak will stand', () => {
  const walk = (bot: string, difficulty: string, games: number) =>
    Array.from({ length: games }, (_, i) => runStage({ stage: 'thornwood', difficulty, seed: i + 1, players: [{ name: 'BOT', cls: 'cleric' }] }, bot, { tries: 5 }));
  const cleared = (runs: ReturnType<typeof walk>) => runs.filter((r) => r.end === 'cleared').length / runs.length;

  it('is finished on Squire by a child, and by somebody who only presses Hit', { timeout: 240_000 }, () => {
    for (const bot of ['child', 'masher']) {
      const runs = walk(bot, 'squire', 16);
      expect(cleared(runs), bot).toBeGreaterThan(0.9);
      expect(runs.reduce((sum, r) => sum + r.falls, 0) / runs.length, bot).toBeLessThan(2);
    }
  });

  it('is finished on Knight by somebody who has learned the game, and not by mashing', { timeout: 240_000 }, () => {
    expect(cleared(walk('learner', 'knight', 16))).toBeGreaterThan(0.8);
    expect(cleared(walk('masher', 'knight', 8))).toBe(0);
  });
});

describe('a child who only presses Hit', () => {
  it.each(classes.all.slice(1).map((c) => c.id))('finishes the first stage and the last as a %s too', { timeout: 240_000 }, (cls) => {
    for (const stage of ['cinder-road', 'inside-the-mountain']) {
      const runs = Array.from({ length: 5 }, (_, i) => runStage({ stage, difficulty: 'squire', seed: i + 1, players: [{ name: 'BOT', cls }] }, 'masher', { tries: 6 }));
      expect(runs.filter((r) => r.end === 'cleared').length, stage).toBeGreaterThanOrEqual(4);
    }
  });

  it.each(ROAD_OF_STAGES.map((s) => s.id))('finishes %s on Squire, going back to a Beacon now and then', { timeout: 240_000 }, (stage) => {
    const runs = Array.from({ length: 16 }, (_, i) => runStage({ stage, difficulty: 'squire', seed: i + 1, players: [{ name: 'BOT', cls: 'cleric' }] }, 'masher', { tries: 5 }));
    expect(runs.filter((r) => r.end === 'cleared').length).toBeGreaterThanOrEqual(13);
    expect(runs.reduce((sum, r) => sum + r.falls, 0) / runs.length).toBeLessThan(3);
  });
});

describe('the fights off the road, at the first try (GDD §11.2)', () => {
  const places = ROAD_OF_STAGES.flatMap((s) => (s.sides ?? []).map((side) => [side.id, s.id] as const));
  const won = (stage: string, side: string, bot: string, difficulty: string, games: number) =>
    Array.from({ length: games }, (_, i) => runStage({ stage, difficulty, seed: i + 1, players: [{ name: 'BOT', cls: 'cleric' }] }, bot, { side })).filter((r) => r.end === 'cleared').length / games;

  it.each(places)('%s is even for somebody who has learned the game on Knight, and won by a child on Squire', { timeout: 120_000 }, (side, stage) => {
    const learner = won(stage, side, 'learner', 'knight', 40);
    expect(learner).toBeGreaterThan(0.25);
    expect(learner).toBeLessThan(0.75);
    expect(won(stage, side, 'child', 'squire', 16)).toBeGreaterThan(0.8);
  });
});

describe('no pair and no class is a trap on Knight, nor the only answer (GDD §11.5)', () => {
  // The cells that were worst before they were tuned.
  it.each([
    ['barrow-moor', 'ring', 'reaper', 'sword', 'cleric'],
    ['barrow-moor', 'ring', 'reaper', 'fangs', 'cleric'],
    ['inside-the-mountain', 'heart', 'fangs', 'sword', 'cleric'],
    ['thornwood', 'oak', 'chainstar', 'reaper', 'cleric'],
    ['thornwood', 'oak', 'sword', 'twinhead', 'ranger'],
  ])('%s, from %s, with %s and %s, as a %s', { timeout: 240_000 }, (stage, beacon, hit, big, cls) => {
    const runs = Array.from({ length: 40 }, (_, i) => runStage({ stage, beacon, difficulty: 'knight', seed: i + 1, players: [{ name: 'BOT', cls, hands: { hit, big } }] }, 'learner'));
    const won = runs.filter((r) => r.end === 'cleared').length / runs.length;
    expect(won).toBeGreaterThan(0.25);
    expect(won).toBeLessThan(0.85);
  });
});
