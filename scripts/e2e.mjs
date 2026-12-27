// Plays the built game by keyboard in headless Chrome, as a player would. Software rendering only.
// Usage: pnpm e2e [name of a run]
import assert from 'node:assert/strict';
import { withGame } from './lib/game.mjs';
import { loadModule } from './lib/modules.mjs';

const pass = (message) => console.log(`  ok  ${message}`);

/** Looks at the game until something is so. */
async function until(game, what, test, seconds = 30) {
  const end = Date.now() + seconds * 1000;
  for (;;) {
    const seen = await game.look();
    if (test(seen)) return seen;
    if (Date.now() > end) throw new Error(`Never came: ${what}. Phase ${seen.phase}, state ${JSON.stringify(seen.state)}`);
    await game.page.waitForTimeout(30);
  }
}
const inPhase = (game, phase) => until(game, `phase ${phase}`, (g) => g.phase === phase);
const elf = ({ state }, player = 0) => state.fighters.find((f) => f.id === state.players[player].fighter);
const foes = ({ state }) => state.fighters.filter((f) => f.team === 'crown' && f.def !== 'dummy');

const runs = {
  /** The title to the road, a fight, a pause, and a second player. */
  async road(open) {
    const game = await open('seed=1');
    const { keyboard } = game.page;
    assert.equal((await game.look()).phase, 'title');
    await keyboard.press('Enter');
    await inPhase(game, 'name');
    await keyboard.type('Wasd');
    await keyboard.press('Enter');
    await inPhase(game, 'class');
    await keyboard.press('Enter');
    await inPhase(game, 'difficulty');
    await keyboard.press('Enter');
    const began = await inPhase(game, 'stage');
    assert.equal(began.state.players[0].name, 'WASD');
    pass('from the title to the road, with a name');

    const from = elf(began);
    await keyboard.down('KeyD');
    await keyboard.down('ArrowUp');
    await until(game, 'the elf to walk right and away', (g) => elf(g).x > from.x + 20 && elf(g).z > from.z + 10);
    await keyboard.up('ArrowUp');
    pass('walks with either set of keys');
    await until(game, 'an enemy', (g) => foes(g).length > 0 && g.state.stage.locked);
    await keyboard.up('KeyD');
    pass('the screen locks and an enemy comes');

    const hurt = await until(game, 'the elf to be hit', (g) => elf(g).health < elf(g).maxHealth);
    assert.ok(foes(hurt).length > 0);
    pass('the enemy hits back');

    await keyboard.press('Escape');
    const paused = await inPhase(game, 'paused');
    await game.page.waitForTimeout(200);
    assert.equal((await game.look()).state.step, paused.state.step);
    await keyboard.press('Escape');
    await inPhase(game, 'stage');
    pass('pauses, and goes on');

    // Enter is not heard for the first half second.
    await game.page.waitForTimeout(700);
    await keyboard.press('Enter');
    const two = await until(game, 'a second player', (g) => g.state.players[1].joined);
    const [first, second] = [elf(two), elf(two, 1)];
    await keyboard.down('ArrowLeft');
    const apart = await until(game, 'the second player to walk', (g) => elf(g, 1).x < second.x - 10);
    await keyboard.up('ArrowLeft');
    assert.ok(Math.abs(elf(apart).x - first.x) < 60, 'the arrows still move the first player');
    pass('a second player joins on Enter and has the arrows');
    await finish(game);
  },

  /** Two players from the title, the pause and its options, and out again. */
  async pair(open) {
    const game = await open('seed=1');
    const { keyboard } = game.page;
    await keyboard.press('ArrowDown');
    await keyboard.press('Enter');
    await inPhase(game, 'seats');
    await keyboard.press('KeyF');
    await keyboard.press('KeyK');
    await keyboard.press('Enter');
    await inPhase(game, 'name');
    await keyboard.type('Ash');
    await keyboard.press('Enter');
    await keyboard.type('Oak');
    await keyboard.press('Enter');
    await inPhase(game, 'class');
    await keyboard.press('Enter');
    await inPhase(game, 'difficulty');
    await keyboard.press('ArrowRight');
    await keyboard.press('Enter');
    const { state } = await inPhase(game, 'stage');
    assert.deepEqual(state.players.map((p) => p.name), ['ASH', 'OAK']);
    assert.equal(state.difficulty, 'knight');
    pass('two players sit down, name their elves and set out');

    await keyboard.press('Escape');
    await inPhase(game, 'paused');
    await keyboard.press('ArrowDown');
    await keyboard.press('Enter');
    await inPhase(game, 'options');
    await keyboard.press('ArrowLeft');
    await keyboard.press('Escape');
    await inPhase(game, 'paused');
    const kept = await game.page.evaluate(() => JSON.parse(localStorage.getItem('dark-revolution:options')).data.volume.music);
    assert.equal(kept, 0.6);
    for (let i = 0; i < 2; i++) await keyboard.press('ArrowUp');
    for (let i = 0; i < 2; i++) await keyboard.press('Enter');
    await inPhase(game, 'title');
    pass('changes an option from the pause, and gives up');
    await finish(game);
  },

  /** A fight to the end, with both players' own keys. */
  async fight(open) {
    const game = await open('start&seed=2&players=2&difficulty=squire');
    const { keyboard } = game.page;
    await keyboard.down('KeyD');
    await keyboard.down('ArrowRight');
    await until(game, 'an enemy', (g) => foes(g).length > 0);
    await keyboard.up('KeyD');
    await keyboard.up('ArrowRight');
    let harmed = false;
    const end = Date.now() + 60_000;
    for (;;) {
      const seen = await game.look();
      const foe = foes(seen).find((f) => f.action.kind !== 'dead');
      harmed ||= foes(seen).some((f) => f.health < f.maxHealth);
      if (seen.state.stage.cleared.includes('first')) break;
      assert.ok(Date.now() < end, `the first fight never ended: ${JSON.stringify(seen.state.fighters)}`);
      if (seen.phase === 'fallen') await keyboard.press('Enter');
      if (foe) {
        await steer(game, seen, foe, 0, { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', light: 'KeyF' });
        await steer(game, seen, foe, 1, { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', light: 'KeyK' });
      }
    }
    assert.ok(harmed);
    assert.equal((await game.look()).state.stage.locked, false);
    pass('two players win the first fight, and the screen unlocks');
    await finish(game);
  },

  /** A cold Beacon is lit with Light, and Continue goes back to it. */
  async beacon(open) {
    const game = await open('scene=road-4-cold&live');
    await game.page.keyboard.press('KeyF', { delay: 60 });
    const lit = await until(game, 'the Beacon to burn', (g) => g.state.stage.lit.length > 0);
    assert.equal(lit.state.stage.beacon, 'square');
    pass('lights a Beacon');
    const { origin, pathname } = new URL(game.page.url());
    await game.page.goto(`${origin}${pathname}?probe`);
    await inPhase(game, 'title');
    // Continue comes first when there is something to go on from.
    await game.page.keyboard.press('Enter');
    const back = await inPhase(game, 'stage');
    assert.equal(back.state.stage.beacon, 'square');
    assert.ok(Math.abs(elf(back).x - 3640) < 20, 'not at the Beacon');
    pass('comes back to it with Continue');
    await finish(game);
  },

  /** The end of stage one, its gift, the title and on from there; then a stage that is not offered yet, by its address. */
  async journey(open) {
    const { ROAD_OF_STAGES } = await loadModule('src/data/stages/index.ts');
    const game = await open('seed=2', undefined, { fast: true });
    const { page } = game;
    const { clock, keyboard } = page;
    const { origin, pathname } = new URL(page.url());
    const press = async (key) => {
      await keyboard.press(key);
      await clock.runFor(120);
    };
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('dark-revolution:save')));
    const visit = async (query) => {
      await page.goto(`${origin}${pathname}?probe&${query}`);
      await page.waitForFunction(() => 'darkRevolution' in window);
      await clock.runFor(200);
    };
    // As the version before this one left it: a save from the last Beacon.
    await page.evaluate(() => localStorage.setItem('dark-revolution:save', JSON.stringify({
      version: 2,
      data: { names: ['ASH'], cls: 'cleric', difficulty: 'squire', best: {}, run: { stage: 'cinder-road', beacon: 'gate', difficulty: 'squire', sparks: 90, players: [{ name: 'ASH', cls: 'cleric' }], steps: 9000, tallies: [] } },
    })));
    await visit('seed=2');
    await press('Enter');
    assert.equal((await game.look()).state.stage.beacon, 'gate');
    pass('goes on from a save of the version before');

    const end = await drive(game, { many: 1, seed: 2 });
    assert.equal(end.phase, 'gift');
    // A tap does nothing: it is for good.
    await clock.runFor(1500);
    await press('KeyF');
    assert.equal((await game.look()).phase, 'gift');
    await press('KeyD');
    await take(game, ['KeyF']);
    assert.deepEqual((await game.look()).journey.players[0].gifts, { twinhead: ['toll'] });
    pass('Grusk falls, and his gift is given to the Twinhead');
    await clock.runFor(1500);
    assert.equal((await game.look()).phase, 'results');
    const { version, data } = await saved();
    assert.equal(version, 3);
    assert.deepEqual([data.journey.finished, data.run], [['cinder-road'], null]);

    await visit('seed=3');
    const { phase, journey } = await game.look();
    assert.equal(phase, 'title');
    assert.deepEqual(journey.players[0].gifts, { twinhead: ['toll'] });
    // CONTINUE to the next stage, or while there is none, STAGES and the first again.
    await press('Enter');
    if ((await game.look()).phase === 'stages') await press('Enter');
    const on = await game.look();
    assert.equal(on.phase, 'stage');
    assert.deepEqual(on.state.players[0].gifts, { twinhead: ['toll'] });
    pass(`goes on from the title to ${on.state.stage.id}, gift in hand`);

    for (const { id, unfinished } of ROAD_OF_STAGES) {
      if (!unfinished) continue;
      const before = JSON.stringify(await saved());
      await visit(`seed=5&start&stage=${id}&difficulty=squire`);
      const last = await drive(game, { many: 1, seed: 5 });
      assert.ok(['gift', 'ending', 'results'].includes(last.phase));
      assert.equal(last.state.stage.id, id);
      assert.deepEqual(JSON.parse(before).data.journey, (await saved()).data.journey);
      pass(`${id}, by its address, from its start to its end`);
    }
    await finish(game);
  },

  /** The last boss from his Beacon, by keyboard: his reins, the floor, his fall; then the ending, and the results. */
  async king(open) {
    const seed = 3;
    const game = await open(`seed=${seed}&start&stage=throne&difficulty=squire`, undefined, { fast: true });
    const { page } = game;
    const { clock, keyboard } = page;
    const press = async (key) => {
      await keyboard.press(key, { delay: 0 });
      await clock.runFor(120);
    };
    const seen = { cut: new Set(), phase: 1, seated: false };
    const last = await drive(game, {
      many: 1, seed,
      async each(state) {
        const king = state.fighters.find((f) => f.def === 'marrow-king');
        if (!king) return;
        seen.seated ||= king.y > 60 && king.warded;
        seen.phase = Math.max(seen.phase, king.phase);
        if (king.action.kind !== 'enter') for (const p of king.parts) if (!p.there && p.id !== 'old-rein') seen.cut.add(p.id);
      },
    });
    assert.ok(seen.seated);
    assert.equal(seen.cut.size, 3);
    assert.equal(seen.phase, 3);
    pass('three reins are cut, the King comes down, the heart burns, and he falls');
    assert.equal(last.phase, 'ending');
    await clock.runFor(4000);
    await keyboard.down('KeyF');
    await clock.runFor(200);
    await keyboard.up('KeyF');
    await clock.runFor(7000);
    assert.equal((await game.look()).phase, 'ending');
    await page.screenshot({ path: 'shots/whole/ending.png' });
    await press('Enter');
    assert.equal((await game.look()).phase, 'results');
    pass('the last Beacon is lit, and the ending gives way to the results');
    await finish(game);
  },

  'whole-squire': (open) => whole(open, 'squire', 1),
  'whole-knight': (open) => whole(open, 'knight', 1),
  'whole-squire-two': (open) => whole(open, 'squire', 2),
  'whole-knight-two': (open) => whole(open, 'knight', 2),

  /** Every scene there is a picture of comes up and draws something. */
  async scenes(open) {
    const { scenes } = await loadModule('src/testing/scenes/index.ts');
    for (const { id } of scenes.all) {
      const game = await open(`scene=${id}&debug`);
      const colours = await game.page.evaluate(async () => {
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const canvas = document.querySelector('canvas');
        const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
        return new Set(new Uint32Array(data.buffer)).size;
      });
      assert.ok(colours > 2, `${id} is blank`);
      await finish(game);
    }
    pass('every scene draws');
  },

  /** The game goes on where the browser keeps nothing. */
  async blocked(open) {
    const game = await open('');
    await game.page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get: () => { throw new Error('blocked'); } }));
    await game.page.reload();
    await game.page.waitForFunction(() => 'darkRevolution' in window);
    for (const phase of ['name', 'class', 'difficulty', 'stage']) {
      await game.page.keyboard.press('Enter');
      await inPhase(game, phase);
    }
    pass('plays with storage blocked');
    await finish(game);
  },
};

/** Holds a key of each player until each has given a gift. */
async function take({ page }, keys) {
  await page.clock.runFor(1500);
  for (const key of keys) await page.keyboard.down(key);
  await page.clock.runFor(1000);
  for (const key of keys) await page.keyboard.up(key);
}

/** Plays the road with a bot at the keys until it leads somewhere else. Gets up after a fall. `each` is told of every look. */
async function drive(game, { many, seed, bot = 'learner', each = async () => {}, fell = async () => {} }) {
  const { bots } = await loadModule('src/bots/index.ts');
  const { KEYS } = await loadModule('src/core/bindings.ts');
  const { keyboard, clock } = game.page;
  const { play } = bots.get(bot);
  const wants = { left: (i) => i.moveX < 0, right: (i) => i.moveX > 0, up: (i) => i.moveZ > 0, down: (i) => i.moveZ < 0 };
  for (const button of ['light', 'heavy', 'roll', 'swap', 'power', 'flask']) wants[button] = (i) => i[button];
  const tables = many === 2 ? [KEYS.left, KEYS.right] : [KEYS.alone];
  const held = new Set();
  const letGo = async () => {
    for (const key of held) await keyboard.up(key);
    held.clear();
  };
  for (let looks = 0; ; looks++) {
    const seen = await game.look();
    const { phase, state } = seen;
    assert.ok(looks < 60_000, `never got to the end: ${JSON.stringify(state?.stage)}`);
    if (phase === 'fallen') {
      await letGo();
      await clock.runFor(1500);
      await fell();
      await keyboard.press('Enter');
      await clock.runFor(120);
      continue;
    }
    if (phase !== 'stage') {
      await letGo();
      return seen;
    }
    await each(state);
    for (const [player, table] of tables.entries()) {
      const input = play(state, player, seed);
      for (const [what, is] of Object.entries(wants)) {
        const key = table[what][0];
        if (!!is(input) === held.has(key)) continue;
        await keyboard[is(input) ? 'down' : 'up'](key);
        if (is(input)) held.add(key);
        else held.delete(key);
      }
    }
    await clock.runFor(34);
  }
}

/**
 * The whole game by keyboard, from the title to the results and round again: every menu, the Cinder Road, Grusk and all.
 * A bot looks at the game and holds the keys of each player; the page's clock runs as fast as it can. A picture of every
 * screen goes into `shots/whole/`.
 */
async function whole(open, difficulty, many) {
  const { stages } = await loadModule('src/data/stages/index.ts');
  const { parts, encounters } = stages.get('cinder-road');
  const seed = 4;
  const game = await open(`seed=${seed}`, undefined, { fast: true });
  const { page } = game;
  const { keyboard, clock } = page;
  const taken = new Set();
  /** Once for each name. */
  const picture = async (name) => {
    if (taken.has(name)) return;
    taken.add(name);
    await page.screenshot({ path: `shots/whole/${difficulty}-${many}/${String(taken.size).padStart(2, '0')}-${name}.png` });
  };
  const press = async (key) => {
    await keyboard.press(key);
    await clock.runFor(120);
  };
  const on = async (phase) => {
    await clock.runFor(200);
    assert.equal((await game.look()).phase, phase);
    await picture(phase);
  };

  await on('title');
  if (many === 2) {
    await press('ArrowDown');
    await press('Enter');
    await on('seats');
    await press('KeyF');
    await press('KeyK');
    await picture('seats-ready');
    await press('Enter');
  } else await press('Enter');
  for (const name of ['Ash', 'Oak'].slice(0, many)) {
    await on('name');
    await keyboard.type(name);
    await clock.runFor(200);
    await picture(`name-${name}`);
    await press('Enter');
  }
  await on('class');
  await press('Enter');
  await on('difficulty');
  if (difficulty === 'knight') await press('ArrowRight');
  await picture('difficulty-picked');
  await press('Enter');
  const began = await game.look();
  assert.equal(began.phase, 'stage');
  assert.equal(began.state.difficulty, difficulty);
  assert.deepEqual(began.state.players.filter((p) => p.joined).map((p) => p.name), ['ASH', 'OAK'].slice(0, many));
  await press('Escape');
  await on('paused');
  await press('ArrowDown');
  await press('Enter');
  await on('options');
  await press('Escape');
  await press('Escape');
  await on('stage');

  const met = { gate: false, grusk: false, phase: 1 };
  let falls = 0;
  const last = await drive(game, {
    many, seed,
    async fell() {
      falls++;
      await picture('fallen');
    },
    async each(state) {
      const grusk = state.fighters.find((f) => f.def === 'grusk');
      met.gate ||= grusk?.action.kind === 'enter';
      met.grusk ||= grusk?.action.kind === 'dead';
      met.phase = Math.max(met.phase, grusk?.phase ?? 1);
      // Each part, and each fight once it is well under way.
      await picture(`part-${parts.findLast((p) => p.from <= elf({ state }).x).id}`);
      const now = state.stage.encounter;
      if (now && now.step > 150) await picture(`fight-${now.id}`);
      if (grusk) await picture(`grusk-${grusk.action.kind}-${grusk.phase}`);
    },
  });
  assert.deepEqual(met, { gate: true, grusk: true, phase: 2 });
  const { state } = last;
  assert.deepEqual(state.stage.cleared, encounters.map((e) => e.id));
  pass(`${difficulty}, ${many} playing: from the title to the results in ${Math.round(state.step / 60)} s of the game's own time, back to a Beacon ${falls} times`);
  await on('gift');
  await take(game, ['KeyF', 'KeyK'].slice(0, many));
  await picture('gift-given');
  assert.deepEqual((await game.look()).journey.players.map((p) => p.gifts), Array.from({ length: many }, () => ({ sword: ['toll'] })));
  pass('each gives his gift to a weapon, with his own keys');
  await clock.runFor(2500);
  assert.equal((await game.look()).phase, 'results');
  await picture('results');
  await press('Enter');
  const again = await game.look();
  assert.equal(again.phase, 'stage');
  assert.ok(again.state.step < 60 && !again.state.stage.cleared.length, 'did not begin again');
  assert.equal(again.state.difficulty, difficulty);
  pass('and begins again without a reload');
  await finish(game);
}

/** One tap towards an enemy, or at it. */
async function steer({ page }, seen, foe, player, keys) {
  const me = elf(seen, player);
  if (!me || me.action.kind === 'dead') return;
  const [dx, dz] = [foe.x - me.x, foe.z - me.z];
  const key = Math.abs(dz) > 6 ? (dz > 0 ? keys.up : keys.down) : Math.abs(dx) > 36 || Math.sign(dx) !== me.facing ? (dx > 0 ? keys.right : keys.left) : keys.light;
  await page.keyboard.press(key, { delay: 40 });
}

async function finish({ page, errors }) {
  assert.deepEqual(errors, []);
  await page.context().close();
}

const [only] = process.argv.slice(2);
// The whole road, boss and all, all four ways.
const isWanted = (name) => !only || name === only || (only === 'stage' && name.startsWith('whole'));
if (only && !Object.keys(runs).some(isWanted)) throw new Error(`No run "${only}". There are: ${Object.keys(runs).join(', ')}`);
await withGame(async (open) => {
  const wanted = Object.entries(runs).filter(([name]) => isWanted(name));
  // These go by a clock of their own, so they can go on side by side.
  const long = wanted.filter(([name]) => name.startsWith('whole') || name === 'journey' || name === 'king');
  for (const [name, run] of wanted.filter((each) => !long.includes(each))) {
    console.log(name);
    await run(open);
  }
  if (long.length) console.log('the whole game, and the way through it');
  await Promise.all(long.map(([, run]) => run(open)));
});
