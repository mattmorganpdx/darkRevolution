// Bots play a stage in Node.
//   pnpm balance [--bot masher] [--stage cinder-road] [--difficulty squire|knight] [--players 2] [--games 20] [--seed 1] [--tries 5]
// `--tries` is how many times they go back to a Beacon before they give up. Without `--difficulty`, both.
import { parseArgs } from 'node:util';
import { loadModule } from './lib/modules.mjs';

const { values } = parseArgs({
  options: {
    bot: { type: 'string', default: 'masher' },
    stage: { type: 'string' },
    difficulty: { type: 'string' },
    players: { type: 'string', default: '1' },
    games: { type: 'string', default: '20' },
    seed: { type: 'string', default: '1' },
    tries: { type: 'string', default: '5' },
  },
});
const { runStage, difficulties, FIRST_STAGE } = await loadModule('src/bots/balance.ts');
const stage = values.stage ?? FIRST_STAGE;
const [games, seed, tries] = [values.games, values.seed, values.tries].map(Number);
const players = Array.from({ length: Number(values.players) }, (_, i) => ({ name: `BOT ${i + 1}`, cls: 'cleric' }));
const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);

console.log(`${values.bot} on ${stage}, ${games} games, ${players.length} playing, ${tries} tries after the first`);
for (const { id } of difficulties.all.filter((d) => !values.difficulty || d.id === values.difficulty)) {
  const runs = Array.from({ length: games }, (_, i) => runStage({ stage, difficulty: id, seed: seed + i, players }, values.bot, { tries }));
  const ended = (end) => runs.filter((r) => r.end === end);
  console.log(
    `${id.padEnd(8)} cleared ${ended('cleared').length}, gave up ${ended('fallen').length}, stuck ${ended('stuck').length}` +
      `   falls ${mean(runs.map((r) => r.falls)).toFixed(1)}   reached ${mean(runs.map((r) => r.reached)).toFixed(0)}` +
      `   seconds to clear ${ended('cleared').length ? mean(ended('cleared').map((r) => r.steps / 60)).toFixed(0) : '-'}`,
  );
}
