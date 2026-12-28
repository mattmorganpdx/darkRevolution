// Bots play a stage in Node.
//   pnpm balance [--bot masher] [--stage cinder-road] [--difficulty squire|knight] [--players 2] [--games 20] [--seed 1] [--tries 5]
//   pnpm balance --foes knifer,knifer,blade [--bot masher] ...   one fight on an empty screen instead of a stage
//   pnpm balance --beacon gate --tries 0 ...   from a Beacon on: this one is the boss alone, at full health and flasks
//   pnpm balance --stage thornwood --side hollow --tries 0 ...   only the fight of a place off the road
//   pnpm balance --revolution 2 ...   a later pass through the game
//   pnpm balance --gifts sword:toll,spear:toll ...   weapons that hold gifts from the start
//   pnpm balance --hands spear,twinhead ...   what is in the Hit hand and the Big hand
//   pnpm balance --pairs [--stage a,b] [--bot learner] [--difficulty knight]   every pair on every stage, and against its boss at the first try
//   pnpm balance --class warden ...   what they are: `warden,ranger` is one for each player
//   pnpm balance --classes [--stage a,b] [--bot learner] [--difficulty knight] [--class a,b]   the same table for every class, or for these, with the pair in --hands
//   pnpm balance --road [--gifts sword:toll] ...   the stages in a row; there --gifts says where each gift goes once it is won. --all takes in the unfinished ones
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
    side: { type: 'string' },
    revolution: { type: 'string', default: '1' },
    gifts: { type: 'string', default: '' },
    hands: { type: 'string' },
    class: { type: 'string' },
    classes: { type: 'boolean', default: false },
    pairs: { type: 'boolean', default: false },
    road: { type: 'boolean', default: false },
    all: { type: 'boolean', default: false },
    tries: { type: 'string', default: '5' },
    table: { type: 'boolean', default: false },
  },
});
const { runStage, runRoad, runFights, readGifts, readHands, pairs, classes, bots, difficulties, stages, FIRST_STAGE, ROAD_OF_STAGES } = await loadModule('src/bots/balance.ts');
const stage = values.stage ?? FIRST_STAGE;
const [games, seed, tries] = [values.games, values.seed, values.tries].map(Number);
const revolution = Number(values.revolution);
const gifts = readGifts(values.gifts);
const hands = readHands(values.hands);
const kinds = (values.class?.split(',') ?? ['cleric']).map((id) => classes.get(id).id);
const party = (many, held = gifts) => Array.from({ length: many }, (_, i) => ({ name: `BOT ${i + 1}`, cls: kinds[i % kinds.length], gifts: held, hands }));
const players = party(Number(values.players ?? 1));
const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);

const wanted = difficulties.all.filter((d) => !values.difficulty || d.id === values.difficulty);

if (values.table) {
  const some = values.bot?.split(',') ?? bots.all.map((b) => b.id);
  for (const { id: difficulty, name, getUps } of wanted) {
    for (const many of values.players ? [players.length] : [1, 2]) {
      console.log(`\n**${name}, ${many === 1 ? 'one player' : 'two players'}** (${games} games, up to ${tries} times back to a Beacon)\n`);
      let headed = false;
      for (const bot of some) {
        const setup = { stage, beacon: values.beacon, difficulty, revolution, players: party(many) };
        const runs = Array.from({ length: games }, (_, i) => runStage({ ...setup, seed: seed + i }, bot, { tries, side: values.side }));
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
const bot = values.bot ?? (values.pairs || values.classes ? 'learner' : 'masher');

if (values.pairs || values.classes) {
  const rows = values.classes
    ? (values.class ? kinds : classes.all.map((c) => c.id)).map((cls) => ({ name: cls, is: { cls } }))
    : pairs().map((pair) => ({ name: `${pair.hit}, ${pair.big}`, is: { hands: pair } }));
  const some = values.stage?.split(',') ?? ROAD_OF_STAGES.map((s) => s.id);
  for (const { id: difficulty, name } of wanted) {
    console.log(`\n**${bot} on ${name}** (${games} games a cell: finishes the stage in up to ${tries} times back to a Beacon, times back, stuck; and the boss alone at the first try, seconds)\n`);
    console.log(`| ${values.classes ? 'Class' : 'Hit, Big'} | ${some.map((s) => `${s} | its boss`).join(' | ')} |\n|${'---|'.repeat(1 + 2 * some.length)}`);
    for (const row of rows) {
      const cells = some.flatMap((id) => {
        const setup = { stage: id, difficulty, revolution, players: players.map((p) => ({ ...p, ...row.is })) };
        const play = (more, many) => Array.from({ length: games }, (_, i) => runStage({ ...setup, ...more, seed: seed + i }, bot, { tries: many }));
        const won = (runs) => runs.filter((r) => r.end === 'cleared');
        const [road, last] = [play({}, tries), play({ beacon: stages.get(id).beacons.at(-1).id }, 0)];
        const stuck = [...road, ...last].filter((r) => r.end === 'stuck').length;
        return [`${Math.round((100 * won(road).length) / games)}%, ${mean(road.map((r) => r.falls)).toFixed(1)}${stuck ? `, STUCK ${stuck}` : ''}`, `${Math.round((100 * won(last).length) / games)}%, ${won(last).length ? mean(won(last).map((r) => r.steps / 60)).toFixed(0) : '-'}`];
      });
      console.log(`| ${row.name} | ${cells.join(' | ')} |`);
    }
  }
  process.exit();
}

if (values.foes) {
  console.log(`${bot} against ${values.foes}, ${games} fights, ${players.length} playing`);
  for (const { id } of wanted) {
    const r = runFights({ foes: values.foes.split(','), difficulty: id, seed, bot, players: players.length, gifts, hands, cls: kinds[0], revolution }, games);
    console.log(`${id.padEnd(8)} won ${r.won}, lost ${r.lost}, unfinished ${r.unfinished}   hits taken ${r.taken.toFixed(1)}   health left ${Math.round(r.health * 100)}%   seconds ${r.seconds.toFixed(0)}`);
  }
  process.exit();
}

if (values.road) {
  const rule = Object.fromEntries(values.gifts.split(',').filter(Boolean).map((pair) => pair.split(':').reverse()));
  console.log(`${bot} on the whole road, ${games} games, ${players.length} playing, Revolution ${revolution}`);
  for (const { id } of wanted) {
    const walks = Array.from({ length: games }, (_, i) => runRoad({ difficulty: id, revolution, seed: seed + i, players: party(players.length, {}) }, bot, { tries, rule, all: values.all }));
    for (const at of [...new Set(walks.flat().map((w) => w.stage))]) {
      const here = walks.flat().filter((w) => w.stage === at);
      const cleared = here.filter((w) => w.run.end === 'cleared');
      console.log(`${id.padEnd(8)} ${at.padEnd(22)} reached ${here.length}, cleared ${cleared.length}, stuck ${here.filter((w) => w.run.end === 'stuck').length}   falls ${mean(here.map((w) => w.run.falls)).toFixed(1)}   seconds ${mean(cleared.map((w) => w.run.steps / 60)).toFixed(0)}   gifts ${JSON.stringify(here[0].gifts)}`);
    }
  }
  process.exit();
}

const bosses = stages.get(stage).encounters.flatMap((e) => e.boss ?? []);
console.log(`${bot} on ${stage}, ${games} games, ${players.length} playing, ${tries} tries after the first`);
for (const { id } of wanted) {
  const runs = Array.from({ length: games }, (_, i) => runStage({ stage, beacon: values.beacon, difficulty: id, revolution, seed: seed + i, players }, bot, { tries, side: values.side }));
  const ended = (end) => runs.filter((r) => r.end === end);
  console.log(
    `${id.padEnd(8)} cleared ${ended('cleared').length}, gave up ${ended('fallen').length}, stuck ${ended('stuck').length}` +
      `   falls ${mean(runs.map((r) => r.falls)).toFixed(1)}   get-ups left ${mean(runs.map((r) => r.state.getUps)).toFixed(1)}   boss left ${Math.round(100 * mean(runs.map((r) => Math.max(0, ...r.state.fighters.map((f) => (bosses.includes(f.def) ? f.health / f.maxHealth : 0))))))}%   reached ${mean(runs.map((r) => r.reached)).toFixed(0)}` +
      `   seconds to clear ${ended('cleared').length ? mean(ended('cleared').map((r) => r.steps / 60)).toFixed(0) : '-'}`,
  );
  const parts = Object.keys(runs[0].parts).map((part) => `${part} ${mean(runs.map((r) => r.parts[part] / 60)).toFixed(0)}`);
  if (parts.length) console.log(`         first enemy at ${mean(runs.flatMap((r) => (r.met === null ? [] : [r.met / 60]))).toFixed(0)}   seconds in each part: ${parts.join(', ')}`);
}
