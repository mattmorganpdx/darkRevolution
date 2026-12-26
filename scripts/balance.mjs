// Bots play a stage in Node.
//   pnpm balance [--bot masher] [--stage cinder-road] [--difficulty squire|knight] [--players 2] [--games 20] [--seed 1] [--tries 5]
//   pnpm balance --foes knifer,knifer,blade [--bot masher] ...   one fight on an empty screen instead of a stage
//   pnpm balance --beacon gate --tries 0 ...   from a Beacon on: this one is the boss alone, at full health and flasks
// `--tries` is how many times they go back to a Beacon before they give up. Without `--difficulty`, both.
import { parseArgs } from 'node:util';
import { loadModule } from './lib/modules.mjs';

const { values } = parseArgs({
  options: {
    bot: { type: 'string', default: 'masher' },
    stage: { type: 'string' },
    foes: { type: 'string' },
    difficulty: { type: 'string' },
    players: { type: 'string', default: '1' },
    games: { type: 'string', default: '20' },
    seed: { type: 'string', default: '1' },
    beacon: { type: 'string' },
    tries: { type: 'string', default: '5' },
  },
});
const { runStage, runFights, difficulties, FIRST_STAGE } = await loadModule('src/bots/balance.ts');
const stage = values.stage ?? FIRST_STAGE;
const [games, seed, tries] = [values.games, values.seed, values.tries].map(Number);
const players = Array.from({ length: Number(values.players) }, (_, i) => ({ name: `BOT ${i + 1}`, cls: 'cleric' }));
const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);

const wanted = difficulties.all.filter((d) => !values.difficulty || d.id === values.difficulty);

if (values.foes) {
  console.log(`${values.bot} against ${values.foes}, ${games} fights, ${players.length} playing`);
  for (const { id } of wanted) {
    const r = runFights({ foes: values.foes.split(','), difficulty: id, seed, bot: values.bot, players: players.length }, games);
    console.log(`${id.padEnd(8)} won ${r.won}, lost ${r.lost}, unfinished ${r.unfinished}   hits taken ${r.taken.toFixed(1)}   health left ${Math.round(r.health * 100)}%   seconds ${r.seconds.toFixed(0)}`);
  }
  process.exit();
}

console.log(`${values.bot} on ${stage}, ${games} games, ${players.length} playing, ${tries} tries after the first`);
for (const { id } of wanted) {
  const runs = Array.from({ length: games }, (_, i) => runStage({ stage, beacon: values.beacon, difficulty: id, seed: seed + i, players }, values.bot, { tries }));
  const ended = (end) => runs.filter((r) => r.end === end);
  console.log(
    `${id.padEnd(8)} cleared ${ended('cleared').length}, gave up ${ended('fallen').length}, stuck ${ended('stuck').length}` +
      `   falls ${mean(runs.map((r) => r.falls)).toFixed(1)}   get-ups left ${mean(runs.map((r) => r.state.getUps)).toFixed(1)}   boss left ${Math.round(100 * mean(runs.map((r) => Math.max(0, ...r.state.fighters.map((f) => (f.def === 'grusk' ? f.health / f.maxHealth : 0))))))}%   reached ${mean(runs.map((r) => r.reached)).toFixed(0)}` +
      `   seconds to clear ${ended('cleared').length ? mean(ended('cleared').map((r) => r.steps / 60)).toFixed(0) : '-'}`,
  );
  const parts = Object.keys(runs[0].parts).map((part) => `${part} ${mean(runs.map((r) => r.parts[part] / 60)).toFixed(0)}`);
  if (parts.length) console.log(`         first enemy at ${mean(runs.flatMap((r) => (r.met === null ? [] : [r.met / 60]))).toFixed(0)}   seconds in each part: ${parts.join(', ')}`);
}
