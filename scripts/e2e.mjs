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

  /** The whole Cinder Road to the results, Grusk and all. A bot looks at the game and holds the keys; the page's clock runs as fast as it can. */
  async stage(open) {
    const { bots } = await loadModule('src/bots/index.ts');
    const { KEYS } = await loadModule('src/core/bindings.ts');
    const game = await open('start&seed=4&difficulty=squire', undefined, { fast: true });
    const { keyboard, clock } = game.page;
    const wants = { left: (i) => i.moveX < 0, right: (i) => i.moveX > 0, up: (i) => i.moveZ > 0, down: (i) => i.moveZ < 0 };
    for (const button of ['light', 'heavy', 'roll', 'swap', 'power', 'flask']) wants[button] = (i) => i[button];
    const held = new Set();
    const met = { gate: false, grusk: false, phase: 1 };
    for (let looks = 0; ; looks++) {
      const { phase, state } = await game.look();
      if (phase === 'results') break;
      assert.ok(looks < 24_000, `never got to the end: ${JSON.stringify(state?.stage)}`);
      if (phase === 'fallen') {
        for (const key of held) await keyboard.up(key);
        held.clear();
        await clock.runFor(1500);
        await keyboard.press('Enter');
        await clock.runFor(50);
        continue;
      }
      const grusk = state.fighters.find((f) => f.def === 'grusk');
      met.gate ||= grusk?.action.kind === 'enter';
      met.grusk ||= grusk?.action.kind === 'dead';
      met.phase = Math.max(met.phase, grusk?.phase ?? 1);
      const input = bots.get('learner').play(state, 0);
      for (const [what, is] of Object.entries(wants)) {
        const key = KEYS.alone[what][0];
        if (!!is(input) === held.has(key)) continue;
        await keyboard[is(input) ? 'down' : 'up'](key);
        if (is(input)) held.add(key);
        else held.delete(key);
      }
      await clock.runFor(34);
    }
    assert.deepEqual(met, { gate: true, grusk: true, phase: 2 });
    const { state } = await game.look();
    assert.deepEqual(state.stage.cleared.at(-1), 'tollgate');
    pass(`plays the whole road to the results, in ${Math.round(state.step / 60)} s of the game's own time`);
    await finish(game);
  },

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
if (only && !runs[only]) throw new Error(`No run "${only}". There are: ${Object.keys(runs).join(', ')}`);
await withGame(async (open) => {
  for (const [name, run] of Object.entries(runs)) {
    if (only && name !== only) continue;
    console.log(name);
    await run(open);
  }
});
