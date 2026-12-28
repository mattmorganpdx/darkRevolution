// Plays the built game by keyboard in headless Chrome, as a player would. Software rendering only.
// Usage: pnpm e2e [name of a run]
import assert from 'node:assert/strict';
import { fingersOn, PHONES, withGame } from './lib/game.mjs';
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
    await until(game, 'the second to choose', (g) => g.phase === 'class');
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

  /** Varn, on Squire: he shows how it is done, is led into a stone, and leaves his gift; and his horse goes free. */
  async varn(open) {
    const seed = 3;
    const game = await open(`start&stage=stone-ring&difficulty=squire&seed=${seed}`, undefined, { fast: true });
    const met = { rode: false, shown: false, lines: 0, set: false, thrown: 0, free: false };
    let was = null;
    const last = await drive(game, {
      many: 1, seed,
      async each(state) {
        const rider = state.fighters.find((f) => f.def === 'varn');
        const horse = state.fighters.find((f) => f.def === 'varn-horse');
        met.rode ||= !!rider && rider.rides === horse?.id;
        met.shown ||= !!rider?.memory.shows;
        met.set ||= !!horse?.action.way?.set && horse.action.way.into !== null && !rider?.memory.shows;
        if (rider?.action.kind === 'thrown' && was !== 'thrown') met.thrown++;
        was = rider?.action.kind;
        met.free ||= horse?.memory.free >= 3;
      },
    });
    assert.ok(met.rode && met.shown && met.set && met.free, JSON.stringify(met));
    assert.ok(met.thrown >= 2, `thrown ${met.thrown} times`);
    pass(`Varn is thrown ${met.thrown} times and falls, and his horse goes free, in ${Math.round(last.state.step / 60)} s`);
    assert.equal(last.phase, 'results');
    await finish(game);
    // The ring is no part of the road, so what he leaves is given here.
    const after = await open('scene=gift-charge&live', undefined, { fast: true });
    await take(after, ['KeyF']);
    assert.deepEqual((await after.look()).journey.players[0].gifts, { sword: ['toll', 'charge'] });
    pass('his gift is given to a weapon');
    await finish(after);
  },

  /** Harrowroot, on Squire, by one and by two: pods are hit back, he sags, he walks, and he sleeps. */
  async oak(open) {
    for (const many of [1, 2]) {
      const game = await open(`seed=3&start&stage=old-oak&difficulty=squire&players=${many}`, undefined, { fast: true });
      const seen = { enter: false, sent: 0, sags: 0, lifts: 0, phase: 1, dead: false };
      const last = await drive(game, {
        many, seed: 3,
        async each(state) {
          const f = state.fighters.find((e) => e.def === 'harrowroot');
          if (!f) return;
          seen.enter ||= f.action.kind === 'enter';
          for (const what of ['sent', 'sags', 'lifts']) seen[what] = Math.max(seen[what], f.memory[what] ?? 0);
          seen.phase = Math.max(seen.phase, f.phase);
          seen.dead ||= f.action.kind === 'dead';
        },
      });
      assert.ok(seen.enter && seen.sent >= 3 && seen.sags > 0 && seen.lifts > 0 && seen.phase === 2 && seen.dead, JSON.stringify(seen));
      assert.equal(last.phase, 'results');
      pass(`${many} playing: ${seen.sent} pods go back, Harrowroot sags ${seen.sags} times, walks, and sleeps, after ${Math.round(last.state.step / 60)} s`);
      await finish(game);
    }
    // The arena is no part of the road, so what he leaves is given here.
    const after = await open('scene=gift-root-sword&live', undefined, { fast: true });
    await take(after, ['KeyF']);
    assert.deepEqual((await after.look()).journey.players[0].gifts, { sword: ['root'] });
    pass('Root is given to a weapon');
    await finish(after);
  },

  /** Skarn, from the Beacon before him: worked by the feet, his gift given beside him, and the walk into his mouth with it in hand. */
  async skarn(open) {
    for (const [difficulty, many] of [['squire', 1], ['squire', 2]]) {
      const game = await open(`seed=3&start&stage=mountain-arena&difficulty=${difficulty}&players=${many}`, undefined, { fast: true });
      const seen = { enter: false, stoop: 0, phase: 1, dead: false };
      const each = async (state) => {
        const f = state.fighters.find((e) => e.def === 'skarn');
        if (!f) return;
        seen.enter ||= f.action.kind === 'enter';
        seen.stoop += f.action.kind === 'stoop' ? 1 : 0;
        seen.phase = Math.max(seen.phase, f.phase);
        seen.dead ||= f.action.kind === 'dead';
      };
      const over = await drive(game, { many, seed: 3, each });
      assert.equal(over.phase, 'gift');
      assert.equal(over.state.outcome, 'playing');
      // However many strike at his head at once, he gets up and roars before he can fall (`BOSS.holds`).
      assert.ok(seen.enter && seen.stoop > 0 && seen.dead && seen.phase === 2, JSON.stringify(seen));
      await take(game, ['KeyF', 'KeyK'].slice(0, many));
      await game.page.clock.runFor(2000);
      const back = await game.look();
      assert.equal(back.phase, 'stage');
      for (const player of back.state.players.slice(0, many)) assert.deepEqual(player.gifts, { sword: ['skyfire'] });
      const end = await drive(game, { many, seed: 3 });
      assert.equal(end.phase, 'results');
      assert.equal(end.state.outcome, 'cleared');
      pass(`${difficulty}, ${many} playing: Skarn falls, gives Skyfire, and they walk into his mouth, after ${Math.round(end.state.step / 60)} s`);
      await finish(game);
    }
  },

  /** The Scorched Shore by two on Squire: from its first step, through the gift beside Skarn, into his mouth. A picture of each part and fight. */
  async shore(open) {
    const { stages } = await loadModule('src/data/stages/index.ts');
    const { parts, encounters, exit } = stages.get('scorched-shore');
    const game = await open('seed=6&start&stage=scorched-shore&difficulty=squire&players=2', undefined, { fast: true });
    const taken = new Set();
    const picture = async (name) => {
      if (taken.has(name)) return;
      taken.add(name);
      await game.page.screenshot({ path: `shots/whole/shore/${String(taken.size).padStart(2, '0')}-${name}.png` });
    };
    const met = new Set();
    const each = async (state) => {
      for (const f of state.fighters) met.add(f.def);
      for (const p of state.patches) met.add(p.patch);
      const { x } = elf({ state });
      await picture(`part-${parts.findLast((p) => p.from <= x).id}`);
      const now = state.stage.encounter;
      if (now && now.step > 150) await picture(`fight-${now.id}`);
      if (state.patches.some((p) => p.patch === 'skyfire' && p.step > p.warns)) await picture('skyfire');
      const skarn = state.fighters.find((f) => f.def === 'skarn');
      if (skarn) await picture(`skarn-${skarn.action.kind}`);
      if (x > exit.x - 60) await picture('mouth');
    };
    const over = await drive(game, { many: 2, seed: 6, each });
    assert.equal(over.phase, 'gift');
    await picture('gift');
    await take(game, ['KeyF', 'KeyK']);
    await game.page.clock.runFor(2000);
    const last = await drive(game, { many: 2, seed: 6, each });
    assert.equal(last.state.outcome, 'cleared');
    assert.deepEqual(last.state.stage.cleared, encounters.map((e) => e.id));
    for (const player of last.state.players) assert.deepEqual(player.gifts, { sword: ['skyfire'] });
    for (const one of ['emberling', 'emberling-brute', 'embers', 'skyfire', 'skarn']) assert.ok(met.has(one), `never met: ${one}`);
    pass(`the Scorched Shore by two, into Skarn's mouth with his gift in hand, in ${Math.round(last.state.step / 60)} s of the game's own time`);
    await finish(game);
  },

  'whole-squire': (open) => whole(open, 'squire', 1),
  'whole-knight': (open) => whole(open, 'knight', 1),
  'whole-squire-two': (open) => whole(open, 'squire', 2),
  'whole-knight-two': (open) => whole(open, 'knight', 2),
  /** Two players of two classes that are not the first. */
  'whole-classes': (open) => whole(open, 'squire', 2, ['warden', 'cinderhand']),

  /** The Barrow Moor with two at the keys on Knight: each of its parts, both who are new on it, and out at the other end. */
  async moor(open) {
    const { stages } = await loadModule('src/data/stages/index.ts');
    const { parts, encounters, beacons } = stages.get('barrow-moor');
    const game = await open('seed=6&start&stage=barrow-moor&difficulty=knight&players=2', undefined, { fast: true });
    const met = new Set();
    const walked = new Set();
    const last = await drive(game, {
      many: 2, seed: 6,
      async each(state) {
        for (const f of state.fighters) met.add(f.def);
        const part = parts.findLast((p) => p.from <= elf({ state }).x).id;
        if (!walked.has(part)) await game.page.screenshot({ path: `shots/whole/moor-${walked.size + 1}-${part}.png` });
        walked.add(part);
      },
    });
    assert.ok(['gift', 'results'].includes(last.phase));
    assert.deepEqual([...walked], parts.map((p) => p.id));
    assert.deepEqual(last.state.stage.cleared, encounters.map((e) => e.id));
    assert.deepEqual(last.state.stage.lit, beacons.map((b) => b.id));
    for (const def of ['bowman', 'pikeman', 'varn']) assert.ok(met.has(def), `never met a ${def}`);
    pass(`the Barrow Moor, two playing on Knight, in ${Math.round(last.state.step / 60)} s of the game's own time`);
    await finish(game);
  },

  /** The Thornwood with two at the keys on Knight: each of its parts, all three who are new in it, and out at the other end. */
  async thornwood(open) {
    const { stages } = await loadModule('src/data/stages/index.ts');
    const { parts, encounters, beacons } = stages.get('thornwood');
    const game = await open('seed=6&start&stage=thornwood&difficulty=knight&players=2', undefined, { fast: true });
    const met = new Set();
    const walked = new Set();
    const last = await drive(game, {
      many: 2, seed: 6,
      async each(state) {
        for (const f of state.fighters) met.add(f.def).add(f.action.kind);
        const part = parts.findLast((p) => p.from <= elf({ state }).x).id;
        if (!walked.has(part)) await game.page.screenshot({ path: `shots/whole/wood-${walked.size + 1}-${part}.png` });
        walked.add(part);
      },
    });
    assert.ok(['gift', 'results'].includes(last.phase));
    assert.deepEqual([...walked], parts.map((p) => p.id));
    assert.deepEqual(last.state.stage.cleared, encounters.map((e) => e.id));
    assert.deepEqual(last.state.stage.lit, beacons.map((b) => b.id));
    for (const who of ['twigling', 'briar', 'stumpback', 'harrowroot']) assert.ok(met.has(who), `never met a ${who}`);
    pass(`the Thornwood, two playing on Knight, in ${Math.round(last.state.step / 60)} s of the game's own time`);
    await finish(game);
  },

  /** Off its road, by the keys: into the hollow, out again before its fight, and in again to begin it. */
  async hollow(open) {
    const game = await open('scene=wood-4-way&live');
    const { keyboard } = game.page;
    const aside = ({ state }) => state.stage.side;
    const { stage } = (await game.look()).state;
    await keyboard.down('KeyW');
    const there = await until(game, 'the hollow', aside);
    await keyboard.up('KeyW');
    assert.equal(there.state.stage.encounter, null);
    await keyboard.down('KeyA');
    const back = await until(game, 'the road again', (g) => !aside(g));
    await keyboard.up('KeyA');
    assert.ok(Math.abs(back.state.stage.scroll - stage.scroll) < 30);
    pass('into the hollow and out of it again, with nobody fought');
    await keyboard.down('KeyW');
    await until(game, 'the hollow', aside);
    await keyboard.up('KeyW');
    await keyboard.down('KeyD');
    await until(game, 'its fight', (g) => g.state.stage.encounter?.id === 'hollow');
    await keyboard.up('KeyD');
    pass('and its fight begins for whoever goes further in');
    await finish(game);
  },

  /** The other two places off the road, by the keys: in, and up to what stands there once it is won. */
  async sides(open) {
    for (const [id, weapon] of [['open-barrow', 'fangs'], ['chain-forge', 'chainstar']]) {
      const way = await open(`scene=side-${id}-going&live`);
      await way.page.keyboard.down('KeyW');
      await until(way, id, ({ state }) => state.stage.side?.id === id);
      await way.page.keyboard.up('KeyW');
      await finish(way);
      const won = await open(`scene=side-${id}-won&live`);
      await won.page.keyboard.down('KeyD');
      await until(won, `the ${weapon}`, ({ state }) => state.stage.standsReached?.includes(id));
      await won.page.keyboard.up('KeyD');
      await won.page.waitForTimeout(700);
      await won.page.screenshot({ path: `shots/whole/found-${weapon}.png` });
      await finish(won);
      pass(`into ${id}, and up to the ${weapon}`);
    }
  },

  /** Inside the Mountain with two at the keys, from the jaw to the heart: what is bound goes back to the wall, and both chains are cut. */
  async 'whole-mountain'(open) {
    const { stages } = await loadModule('src/data/stages/index.ts');
    const stage = 'inside-the-mountain';
    const { parts, encounters, things } = stages.get(stage);
    const game = await open(`seed=6&start&players=2&difficulty=squire&stage=${stage}`, undefined, { fast: true });
    const met = { bound: 0, hauled: 0, breath: false };
    const taken = new Set();
    let falls = 0;
    const picture = async (name) => {
      if (taken.has(name)) return;
      taken.add(name);
      await game.page.screenshot({ path: `shots/whole/mountain/${String(taken.size).padStart(2, '0')}-${name}.png` });
    };
    let cut = [];
    const last = await drive(game, {
      many: 2, seed: 6,
      fell: async () => void falls++,
      async each(state) {
        const those = state.fighters.filter((f) => f.def === 'marrowbound');
        met.bound = Math.max(met.bound, ...those.map((f) => f.id), 0);
        if (those.some((f) => f.action.kind === 'dead')) met.hauled++;
        met.breath ||= state.patches.some((p) => p.patch === 'breath');
        await picture(`part-${parts.findLast((p) => p.from <= elf({ state }).x).id}`);
        const now = state.stage.encounter;
        if (now && now.step > 150) await picture(`fight-${now.id}`);
        cut = things.filter((t) => t.id && !state.things.some((s) => s.place === t.id));
      },
    });
    assert.ok(met.bound && met.hauled && met.breath, JSON.stringify(met));
    assert.deepEqual(cut.map((t) => t.id), things.filter((t) => t.id).map((t) => t.id));
    assert.deepEqual(last.state.stage.cleared, encounters.map((e) => e.id));
    pass(`${stage}, two playing: from the jaw to the heart in ${Math.round(last.state.step / 60)} s of the game's own time, back to a Beacon ${falls} times`);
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

  /** On a phone, with nothing but fingers: every menu on the way, the first fight, a finisher, a long thrust, the pause, and upright. */
  async touch(open) {
    const game = await open('seed=1', undefined, { fast: true, phone: 'notch' });
    const { page } = game;
    const { clock } = page;
    const fingers = await fingersOn(page);
    const tap = (x, y) => touchPicture(game, fingers, x, y);
    const on = async (phase) => assert.equal((await game.look()).phase, phase);
    await clock.runFor(200);
    await tap(240, 192);
    await on('options');
    const music = () => page.evaluate(() => JSON.parse(localStorage.getItem('dark-revolution:options'))?.data.volume.music);
    await tap(250, 88);
    assert.equal(await music(), 0.6);
    await tap(50, 253);
    await on('title');
    pass('changes an option with a finger');
    await tap(240, 135);
    await on('name');
    // M, O, a slip, S, S.
    for (const at of [[194, 164], [290, 164], [50, 118], [434, 210], [50, 210], [50, 210]]) await tap(...at);
    await tap(430, 253);
    await on('class');
    await tap(430, 253);
    await on('difficulty');
    await tap(350, 120);
    await on('difficulty');
    await tap(130, 120);
    await tap(430, 253);
    await on('stage');
    const began = await game.look();
    assert.deepEqual([began.state.players[0].name, began.state.difficulty], ['MOSS', 'squire']);
    pass('from the title to the road, and spells a name');

    const { buttons } = began.controls;
    const hands = touchHands(fingers, began.controls);
    const fought = await drive(game, { many: 1, seed: 1, hands, until: (state) => state.stage.cleared.includes('first') });
    assert.equal(fought.phase, 'stage');
    pass('wins the first fight with a stick and buttons');

    // Hit, and in the same movement Big: once the cut has begun to land.
    await clock.runFor(1000);
    let finishers = 0;
    for (let i = 0; i < 3 && !finishers; i++) {
      await fingers.down(5, buttons.light);
      await clock.runFor(100);
      await fingers.move(5, buttons.heavy);
      for (let step = 0; step < 12; step++) {
        await clock.runFor(17);
        const { action, weapon } = elf(await game.look());
        if (action.kind === 'attack' && action.by === 'finisher' && weapon === 'twinhead') finishers++;
      }
      await fingers.up(5);
      await clock.runFor(1500);
    }
    assert.ok(finishers, 'no finisher');
    pass('slides from Hit to Big for a finisher');

    await fingers.down(5, buttons.light);
    await clock.runFor(900);
    assert.equal(elf(await game.look()).action.kind, 'aim');
    await fingers.up(5);
    await clock.runFor(60);
    assert.equal(elf(await game.look()).action.attack, 'sword.spin');
    await clock.runFor(1000);
    pass('holds Hit for a held blow');

    await fingers.down(6, buttons.pause);
    await fingers.up(6);
    await clock.runFor(100);
    await on('paused');
    await tap(104, 104);
    await on('stage');
    const held = PHONES.notch;
    await page.setViewportSize({ width: held.height, height: held.width });
    await clock.runFor(600);
    await on('paused');
    await tap(104, 104);
    await on('paused');
    await page.setViewportSize({ width: held.width, height: held.height });
    await clock.runFor(600);
    await tap(104, 104);
    await on('stage');
    pass('pauses by its button and when it is held upright, and goes on');
    await finish(game);
  },

  /** The rack where a stage begins, by keyboard, by two, and by touch: other weapons in both hands, kept, and still there after a reload. */
  async rack(open) {
    const game = await open('seed=1', undefined, { fast: true });
    const { page } = game;
    const { keyboard, clock } = page;
    const press = async (key) => {
      await keyboard.press(key, { delay: 0 });
      await clock.runFor(120);
    };
    const handsOf = async (g, player = 0) => elf(await g.look(), player).hands;
    for (let i = 0; i < 4; i++) await press('Enter');
    await clock.runFor(500);
    assert.equal((await game.look()).phase, 'stage');
    assert.deepEqual(await handsOf(game), { hit: 'sword', big: 'twinhead' });
    await press('KeyT');
    await clock.runFor(400);
    assert.equal((await game.look()).phase, 'rack');
    // To the spear, and it goes in the Hit hand; then the sword in the Big hand.
    for (const key of ['ArrowRight', 'KeyD', 'KeyF', 'ArrowLeft', 'KeyA', 'KeyG']) await press(key);
    await page.screenshot({ path: 'shots/whole/rack.png' });
    // Down is the next class.
    await press('ArrowDown');
    await press('ArrowDown');
    await page.screenshot({ path: 'shots/whole/rack-class.png' });
    assert.equal((await game.look()).state.players[0].cls, 'ranger');
    await press('Enter');
    assert.equal((await game.look()).phase, 'stage');
    assert.deepEqual(await handsOf(game), { hit: 'spear', big: 'sword' });
    await press('KeyF');
    assert.equal(elf(await game.look()).action.attack, 'spear.jab1');
    const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('dark-revolution:save')).data.journey.players[0].hands);
    assert.deepEqual(kept, { hit: 'spear', big: 'sword' });
    pass('changes both hands at the rack, by keyboard, and it is saved');
    await finish(game);

    const two = await open('seed=1&start&players=2', undefined, { fast: true });
    const press2 = async (key) => {
      await two.page.keyboard.press(key, { delay: 0 });
      await two.page.clock.runFor(120);
    };
    await two.page.clock.runFor(500);
    await press2('KeyO');
    await two.page.clock.runFor(400);
    assert.equal((await two.look()).phase, 'rack');
    for (const key of ['ArrowRight', 'KeyK', 'Semicolon']) await press2(key);
    assert.equal((await two.look()).phase, 'rack');
    await press2('KeyH');
    assert.equal((await two.look()).phase, 'stage');
    assert.deepEqual([await handsOf(two), await handsOf(two, 1)], [{ hit: 'sword', big: 'twinhead' }, { hit: 'twinhead', big: 'sword' }]);
    pass('two at the rack, each with their own keys and in their own time');
    await finish(two);

    const phone = await open('seed=1&start', undefined, { fast: true, phone: 'notch' });
    const fingers = await fingersOn(phone.page);
    await phone.page.clock.runFor(500);
    // The first touch is what makes it a game played by touch.
    await touchPicture(phone, fingers, 200, 60);
    await rackByTouch(phone, fingers, 2, ['light']);
    assert.deepEqual(await handsOf(phone), { hit: 'spear', big: 'twinhead' });
    pass('and by touch');
    await finish(phone);
  },

  /** Only when asked for: all the stages one after another, from the title to the wheel, with a pair and a class that are not the first; and for two, each with a class of his own. */
  'saga-keys': (open) => saga(open, { pair: ['spear', 'sword'], kinds: ['ranger'] }),
  'saga-touch': (open) => saga(open, { pair: ['twinhead', 'sword'], kinds: ['warden'], phone: 'small' }),
  'saga-two': (open) => saga(open, { pair: ['spear', 'sword'], kinds: ['cinderhand', 'warden'] }),

  /** What comes after a boss, by touch: his gift, held, and the ending of the game. */
  async 'touch-end'(open) {
    const phone = { fast: true, phone: 'small' };
    const gift = await open('scene=gift&live', undefined, phone);
    let fingers = await fingersOn(gift.page);
    await gift.page.clock.runFor(1200);
    await touchPicture(gift, fingers, 240, 200);
    await touchPicture(gift, fingers, 240, 235);
    assert.deepEqual((await gift.look()).journey.players[0].gifts, {});
    await touchPicture(gift, fingers, 240, 235, 1200);
    assert.deepEqual((await gift.look()).journey.players[0].gifts, { twinhead: ['toll'] });
    await gift.page.clock.runFor(2500);
    assert.equal((await gift.look()).phase, 'results');
    pass('gives a gift by holding a finger down, and not by a tap');
    await finish(gift);

    const end = await open('scene=ending-1&live', undefined, phone);
    fingers = await fingersOn(end.page);
    await end.page.clock.runFor(3500);
    await touchPicture(end, fingers, 240, 50);
    // Not heard until the words have been.
    await touchPicture(end, fingers, 430, 253);
    assert.equal((await end.look()).phase, 'ending');
    await end.page.clock.runFor(6000);
    await touchPicture(end, fingers, 430, 253);
    assert.equal((await end.look()).phase, 'results');
    pass('lights the last Beacon, and goes on from the ending');
    await finish(end);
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

/** Opens the rack with POWER, picks a weapon by its place in it, and puts it in the hands of these buttons. */
async function rackByTouch(game, fingers, place, buttons) {
  const { clock } = game.page;
  const { controls } = await game.look();
  await fingers.down(6, controls.buttons.power);
  await clock.runFor(60);
  await fingers.up(6);
  await clock.runFor(400);
  assert.equal((await game.look()).phase, 'rack');
  await touchPicture(game, fingers, 120 + place * 118, 168);
  for (const button of buttons) await touchPicture(game, fingers, button === 'light' ? 124 : 240, 232);
  await game.page.screenshot({ path: 'shots/whole/rack-touch.png' });
  await touchPicture(game, fingers, 420, 24);
  assert.equal((await game.look()).phase, 'stage');
}

async function saga(open, { pair, phone, kinds }) {
  const { ROAD_OF_STAGES } = await loadModule('src/data/stages/index.ts');
  const { classes } = await loadModule('src/data/classes/index.ts');
  const many = kinds.length;
  const name = phone ? 'touch' : many === 2 ? 'two' : 'keys';
  const game = await open('seed=7', undefined, { fast: true, phone });
  const { page } = game;
  const { keyboard, clock } = page;
  const fingers = phone && (await fingersOn(page));
  const tap = (x, y, long) => touchPicture(game, fingers, x, y, long);
  const press = async (key) => {
    await keyboard.press(key, { delay: 0 });
    await clock.runFor(120);
  };
  const phaseNow = async () => (await game.look()).phase;
  const rightOfFirst = (cls) => classes.all.findIndex((c) => c.id === cls);
  await clock.runFor(200);
  // 1 PLAYER, a name, the class, Squire.
  if (phone) {
    await tap(240, 135);
    await tap(194, 164);
    await tap(430, 253);
    assert.equal(await phaseNow(), 'class');
    await tap(67 + 115 * rightOfFirst(kinds[0]), 70);
    for (let i = 0; i < 2; i++) await tap(430, 253);
  } else {
    if (many === 2) {
      for (const key of ['ArrowDown', 'Enter', 'KeyF', 'KeyK', 'Enter', 'Enter']) await press(key);
    } else await press('Enter');
    await press('Enter');
    for (const cls of kinds) {
      assert.equal(await phaseNow(), 'class');
      for (let i = 0; i < rightOfFirst(cls); i++) await press('ArrowRight');
      await press('Enter');
    }
    await press('Enter');
  }
  await clock.runFor(500);
  assert.equal(await phaseNow(), 'stage');
  assert.deepEqual((await game.look()).state.players.filter((p) => p.joined).map((p) => p.cls), kinds);
  const { controls } = await game.look();
  if (phone) await rackByTouch(game, fingers, 1, ['light']);
  else {
    await press('KeyT');
    await clock.runFor(400);
    for (const key of ['KeyD', 'KeyD', 'KeyF', 'KeyA', 'KeyA', 'KeyG', ...(many === 2 ? ['KeyH', 'Semicolon'] : ['Enter'])]) await press(key);
  }
  const hands = phone && touchHands(fingers, controls);
  for (const { id } of ROAD_OF_STAGES.filter((s) => !s.unfinished)) {
    const began = await game.look();
    assert.deepEqual([began.phase, began.state.stage.id], ['stage', id]);
    assert.deepEqual(elf(began).hands, { hit: pair[0], big: pair[1] });
    let falls = 0;
    let last;
    // A gift beside a road that goes on is given on the way.
    for (;;) {
      last = await drive(game, { many, seed: 7, hands, fell: async () => void falls++, getUp: phone ? () => tap(240, 183) : undefined });
      if (last.phase !== 'gift') break;
      await clock.runFor(1500);
      if (phone) await tap(240, 235, 1200);
      else await take(game, ['KeyF', 'KeyK'].slice(0, many));
      await clock.runFor(2500);
      if ((await phaseNow()) !== 'stage') break;
    }
    if ((await phaseNow()) === 'ending') {
      await clock.runFor(4000);
      if (phone) await tap(240, 50);
      else await press('KeyF');
      await clock.runFor(7000);
      if (phone) await tap(430, 253);
      else await press('Enter');
    }
    await clock.runFor(1200);
    assert.equal(await phaseNow(), 'results');
    const { state } = await game.look();
    await page.screenshot({ path: `shots/whole/saga-${name}-${id}.png` });
    pass(`${pair.join(' and ')}, ${kinds.join(' and ')}, by ${phone ? 'touch' : 'keyboard'}: ${id} in ${Math.round(state.step / 60)} s of the game's own time, back to a Beacon ${falls} times, hits ${JSON.stringify(state.players.filter((p) => p.joined).map((p) => p.tally.hits))}`);
    if (phone) await tap(200, 222);
    else await press('Enter');
    await clock.runFor(300);
  }
  const { journey } = await game.look();
  assert.equal(journey.revolution, 2);
  pass('and the wheel turns');
  await finish(game);
}

/** Holds a key of each player until each has given a gift. */
async function take({ page }, keys) {
  await page.clock.runFor(1500);
  for (const key of keys) await page.keyboard.down(key);
  await page.clock.runFor(1000);
  for (const key of keys) await page.keyboard.up(key);
}

/** Touches a place on the picture for so many milliseconds. */
async function touchPicture(game, fingers, x, y, long = 60) {
  const { picture } = (await game.look()).controls.shape;
  const scale = picture.width / 480;
  await fingers.down(1, { x: picture.left + x * scale, y: picture.top + y * scale });
  await game.page.clock.runFor(long);
  await fingers.up(1);
  await game.page.clock.runFor(120);
}

/** A thumb on the stick, and a finger for each button. */
function touchHands(fingers, { rest, buttons, size }) {
  const ways = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  const leans = new Set();
  const lean = async () => {
    const at = { x: rest.x, y: rest.y };
    for (const way of leans) [at.x, at.y] = [at.x + ways[way][0] * 30 * size, at.y + ways[way][1] * 30 * size];
    await fingers.move(0, at);
  };
  const set = async (what, down) => {
    const button = Object.keys(buttons).indexOf(what);
    if (button >= 0) return down ? fingers.down(10 + button, buttons[what]) : fingers.up(10 + button);
    if (down && !leans.size) await fingers.down(0, rest);
    if (down) leans.add(what);
    else leans.delete(what);
    if (leans.size) await lean();
    else await fingers.up(0);
  };
  return { down: (what) => set(what, true), up: (what) => set(what, false) };
}

/**
 * Plays the road with a bot at the keys until it leads somewhere else, or `until` says that it has seen enough. Gets up after
 * a fall. `each` is told of every look. `hands` hold buttons and directions by name, if it is not played by keyboard.
 */
async function drive(game, { many, seed, hands, until: enough = () => false, bot = 'learner', each = async () => {}, fell = async () => {}, getUp = () => game.page.keyboard.press('Enter') }) {
  const { bots } = await loadModule('src/bots/index.ts');
  const { KEYS } = await loadModule('src/core/bindings.ts');
  const { keyboard, clock } = game.page;
  const { play } = bots.get(bot);
  const wants = { left: (i) => i.moveX < 0, right: (i) => i.moveX > 0, up: (i) => i.moveZ > 0, down: (i) => i.moveZ < 0 };
  for (const button of ['light', 'heavy', 'roll', 'power', 'flask']) wants[button] = (i) => i[button];
  const tables = many === 2 ? [KEYS.left, KEYS.right] : [KEYS.alone];
  const held = new Set();
  const { down, up } = hands ?? { down: (key) => keyboard.down(key), up: (key) => keyboard.up(key) };
  const letGo = async () => {
    for (const key of held) await up(key);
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
      await getUp();
      await clock.runFor(120);
      continue;
    }
    if (phase !== 'stage' || enough(state)) {
      await letGo();
      return seen;
    }
    await each(state);
    for (const [player, table] of tables.entries()) {
      const input = play(state, player, seed);
      for (const [what, is] of Object.entries(wants)) {
        const key = hands ? what : table[what][0];
        if (!!is(input) === held.has(key)) continue;
        await (is(input) ? down : up)(key);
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
async function whole(open, difficulty, many, kinds = ['cleric', 'cleric'].slice(0, many)) {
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
    await page.screenshot({ path: `shots/whole/${difficulty}-${many}${kinds.some((k) => k !== 'cleric') ? '-classes' : ''}/${String(taken.size).padStart(2, '0')}-${name}.png` });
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
  const { classes } = await loadModule('src/data/classes/index.ts');
  await on('class');
  let at = 0;
  for (const cls of kinds) {
    for (const to = classes.all.findIndex((c) => c.id === cls); at < to; at++) await press('ArrowRight');
    await picture(`class-${cls}`);
    await press('Enter');
    // The next begins at the first.
    at = 0;
  }
  await on('difficulty');
  if (difficulty === 'knight') await press('ArrowRight');
  await picture('difficulty-picked');
  await press('Enter');
  const began = await game.look();
  assert.equal(began.phase, 'stage');
  assert.equal(began.state.difficulty, difficulty);
  assert.deepEqual(began.state.players.filter((p) => p.joined).map((p) => [p.name, p.cls]), ['ASH', 'OAK'].slice(0, many).map((name, i) => [name, kinds[i]]));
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
  assert.ok(again.state.step < 60 && !again.state.stage.cleared.length, 'did not begin the next stage');
  assert.equal(again.state.stage.id, 'barrow-moor');
  assert.equal(again.state.difficulty, difficulty);
  pass('and goes on to the Barrow Moor without a reload');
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
const isWanted = (name) => (!only && !name.startsWith('saga')) || name === only || (only === 'stage' && name.startsWith('whole'));
if (only && !Object.keys(runs).some(isWanted)) throw new Error(`No run "${only}". There are: ${Object.keys(runs).join(', ')}`);
await withGame(async (open) => {
  const wanted = Object.entries(runs).filter(([name]) => isWanted(name));
  // These go by a clock of their own, so they can go on side by side.
  const long = wanted.filter(([name]) => name.startsWith('whole') || name.startsWith('saga') || ['journey', 'king', 'varn', 'skarn', 'moor', 'thornwood', 'shore'].includes(name));
  for (const [name, run] of wanted.filter((each) => !long.includes(each))) {
    console.log(name);
    await run(open);
  }
  if (long.length) console.log('the whole game, and the way through it');
  await Promise.all(long.map(([, run]) => run(open)));
});
