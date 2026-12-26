import { expect, it } from 'vitest';
import { difficulties } from '../data/difficulties';
import { bots } from '.';
import { runStage } from './run';

const players = [{ name: 'BOT', cls: 'cleric' }];

it('a bot plays the empty yard to its end', () => {
  expect(runStage({ stage: 'yard', difficulty: 'knight', seed: 1, players }, 'masher')).toMatchObject({ end: 'cleared', falls: 0 });
});

it('every bot gets somewhere on the road, on either difficulty', () => {
  for (const { id: bot } of bots.all) {
    for (const { id: difficulty } of difficulties.all) {
      const run = runStage({ stage: 'cinder-road', difficulty, seed: 1, players }, bot, { most: 60 * 120 });
      expect(run.reached).toBeGreaterThan(0);
      expect(['cleared', 'fallen', 'stuck']).toContain(run.end);
    }
  }
});
