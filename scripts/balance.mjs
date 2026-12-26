// Bots play a stage in Node.
//   pnpm balance [--bot masher] [--stage cinder-road] [--difficulty squire|knight] [--players 2] [--games 20] [--seed 1] [--tries 5]
//   pnpm balance --foes knifer,knifer,blade [--bot masher] ...   one fight on an empty screen instead of a stage
//   pnpm balance --beacon gate --tries 0 ...   from a Beacon on: this one is the boss alone, at full health and flasks
//   pnpm balance --table [--games 200] [--bot a,b]   every bot, both difficulties, one and two playing, as a table
// `--tries` is how many times they go back to a Beacon before they give up. Without `--difficulty`, both.
import { parseArgs } from 'node:util';
import { loadModule } from './lib/modules.mjs';

const { values } = parseArgs({
  options: {
    bot: { type: 'string' },
    stage: { type: 'string' },
    foes: { type: 'string' },
    difficulty: { type: 'string' },
    players: { type: 'string' },
    games: { type: 'string', default: '20' },
    seed: { type: 'string', default: '1' },
    beacon: { type: 'string' },
    tries: { type: 'string', default: '5' },
    table: { type: 'boolean', default: false },
  },
});
const { runStage, runFights, bots, difficulties, FIRST_STAGE } = await loadModule('src/bots/balance.ts');
const stage = values.stage ?? FIRST_STAGE;
const [games, seed, tries] = [values.games, values.seed, values.tries].map(Number);
const players = Array.from({ length: Number(values.players ?? 1) }, (_, i) => ({ name: `BOT ${i + 1}`, cls: 'cleric' }));
const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);

const wanted = difficulties.all.filter((d) => !values.difficulty || d.id === values.difficulty);

if (values.table) {
  const some = values.bot?.split(',') ?? bots.all.map((b) => b.id);
  for (const { id: difficulty, name, getUps } of wanted) {
    for (const many of values.players ? [players.length] : [1, 2]) {
      console.log(`\n**${name}, ${many === 1 ? 'one player' : 'two players'}** (${games} games, up to ${tries} times back to a Beacon)\n`);
      let headed = false;
      for (const bot of some) {
        const setup = { stage, beacon: values.beacon, difficulty, players: Array.from({ length: many }, (_, i) => ({ name: `BOT ${i + 1}`, cls: 'cleric' })) };
        const runs = Array.from({ length: games }, (_, i) => runStage({ ...setup, seed: seed + i }, bot, { tries }));
        const share = (test) => `${Math.round((100 * runs.filter(test).length) / games)}%`;
        const cleared = runs.filter((r) => r.end === 'cleared');
        const parts = Object.keys(runs[0].parts);
        if (!headed) {
          console.log(`| Bot | Finishes | Without going back | Goes back | ${getUps ? 'Get-ups used | ' : ''}First Beacon | Stuck | Time | ${parts.join(' | ')} |`);
          console.log(`|${'---|'.repeat(8 + (getUps ? 1 : 0) + parts.length - 1)}`);
          headed = true;
        }
        const time = cleared.length ? mean(cleared.map((r) => r.steps / 60)) : null;
        const cells = [bot, share((r) => r.end === 'cleared'), share((r) => r.end === 'cleared' && !r.falls), mean(runs.map((r) => r.falls)).toFixed(1)];
        if (getUps) cells.push(mean(runs.map((r) => r.getUps)).toFixed(1));
        cells.push(share((r) => r.state.stage.lit.length > 0), String(runs.filter((r) => r.end === 'stuck').length), time === null ? '-' : `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`);
        cells.push(...parts.map((p) => mean(runs.map((r) => r.parts[p] / 60)).toFixed(0)));
        console.log(`| ${cells.join(' | ')} |`);
      }
    }
  }
  process.exit();
}
const bot = values.bot ?? 'masher';

if (values.foes) {
  console.log(`${bot} against ${values.foes}, ${games} fights, ${players.length} playing`);
  for (const { id } of wanted) {
    const r = runFights({ foes: values.foes.split(','), difficulty: id, seed, bot, players: players.length }, games);
    console.log(`${id.padEnd(8)} won ${r.won}, lost ${r.lost}, unfinished ${r.unfinished}   hits taken ${r.taken.toFixed(1)}   health left ${Math.round(r.health * 100)}%   seconds ${r.seconds.toFixed(0)}`);
  }
  process.exit();
}

console.log(`${bot} on ${stage}, ${games} games, ${players.length} playing, ${tries} tries after the first`);
for (const { id } of wanted) {
  const runs = Array.from({ length: games }, (_, i) => runStage({ stage, beacon: values.beacon, difficulty: id, seed: seed + i, players }, bot, { tries }));
  const ended = (end) => runs.filter((r) => r.end === end);
  console.log(
    `${id.padEnd(8)} cleared ${ended('cleared').length}, gave up ${ended('fallen').length}, stuck ${ended('stuck').length}` +
      `   falls ${mean(runs.map((r) => r.falls)).toFixed(1)}   get-ups left ${mean(runs.map((r) => r.state.getUps)).toFixed(1)}   boss left ${Math.round(100 * mean(runs.map((r) => Math.max(0, ...r.state.fighters.map((f) => (f.def === 'grusk' ? f.health / f.maxHealth : 0))))))}%   reached ${mean(runs.map((r) => r.reached)).toFixed(0)}` +
      `   seconds to clear ${ended('cleared').length ? mean(ended('cleared').map((r) => r.steps / 60)).toFixed(0) : '-'}`,
  );
  const parts = Object.keys(runs[0].parts).map((part) => `${part} ${mean(runs.map((r) => r.parts[part] / 60)).toFixed(0)}`);
  if (parts.length) console.log(`         first enemy at ${mean(runs.flatMap((r) => (r.met === null ? [] : [r.met / 60]))).toFixed(0)}   seconds in each part: ${parts.join(', ')}`);
}
