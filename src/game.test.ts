import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameEvent } from './audio/types';
import { createBus } from './core/bus';
import type { Input } from './core/input';
import type { Point } from './core/touch';
import { newSave } from './core/save';
import { openStore } from './core/storage';
import { NO_INPUT, NOTHING_PRESSED, type Device, type InputFrame, type MenuInput } from './core/types';
import { ROAD_OF_STAGES, stages } from './data/stages';
import { createGame, type Parts } from './game';
import type { Ctx } from './render/types';
import { scenes } from './testing/scenes';

function play(kept = new Map<string, string>(), trial: Parts['trial'] = {}) {
  const ctx = { fillStyle: '', fillRect() {}, save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, rect() {}, clip() {} } as unknown as Ctx;
  let next: Partial<MenuInput> = {};
  let held: Partial<InputFrame> = {};
  let held2: Partial<InputFrame> = {};
  /** Those that are down, if it is played by touch. */
  let fingers: Point[] | null = null;
  let seated: readonly [Device, Device | null] = ['left', null];
  const input: Input = {
    frames: () => [{ ...NO_INPUT, ...held }, { ...NO_INPUT, ...held2 }],
    menu: () => ({ ...NOTHING_PRESSED, ...next }),
    forget: () => {},
    seat: (devices) => void (seated = devices),
    get seated() {
      return seated;
    },
    last: 'left',
    label: () => 'X',
    get touching() {
      return fingers !== null;
    },
    get toucher() {
      return fingers && 0;
    },
    pointing: () => fingers ?? [],
  };
  const bus = createBus<GameEvent>();
  const heard: string[] = [];
  bus.onAny((e) => heard.push(e.type));
  const game = createGame({
    ctx, input, bus, trial, seed: () => 1,
    renderer: { draw: () => {}, reset: () => {} },
    audio: { applyOptions: () => {} },
    store: openStore(() => ({ getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, v) })),
  });
  const press = (menu: Partial<MenuInput>) => {
    next = menu;
    game.update();
    next = {};
    game.draw();
  };
  const run = (steps: number, hold: Partial<InputFrame> = {}, second: Partial<InputFrame> = {}) => {
    [held, held2] = [hold, second];
    for (let i = 0; i < steps; i++) {
      game.update();
      game.draw();
    }
    [held, held2] = [{}, {}];
  };
  return { game, press, run, heard, input, kept, ctx, touch: (down: Point[] | null) => void (fingers = down) };
}

it('goes from the title to the road, pauses, and leaves', () => {
  const { game, press, run, heard } = play();
  press({ confirm: true });
  press({ typed: 'moss' });
  press({ confirm: true });
  press({ confirm: true });
  press({ confirm: true });
  expect(game.phase).toBe('stage');
  expect(game.state!.players[0].name).toBe('MOSS');
  expect(game.save.names[0]).toBe('MOSS');
  run(10);
  press({ pause: true });
  const { step } = game.state!;
  run(10);
  expect(game.state!.step).toBe(step);
  press({ up: true });
  press({ confirm: true });
  expect(game.phase).toBe('paused');
  press({ confirm: true });
  expect(game.phase).toBe('title');
  expect(game.state).toBeNull();
  expect(heard).toContain('phaseChanged');
});

it('gets up after a fall, and shows the results at the end of the road', () => {
  const { game, press, run } = play();
  game.startStage();
  game.state!.getUps = 0;
  game.state!.fighters[0].action = { kind: 'dead', step: 0, length: 1 };
  run(3);
  expect(game.phase).toBe('fallen');
  run(60);
  press({ confirm: true });
  expect(game.phase).toBe('stage');
  game.go('paused');
  game.go('title');
  game.draft.stage = 'yard';
  game.startStage();
  run(2000, { moveX: 1 });
  expect(game.phase).toBe('results');
  expect(game.save.best['yard:squire'].time).toBe(game.results()!.time);
  run(60);
  press({ left: true });
  press({ confirm: true });
  expect(game.phase).toBe('title');
});

it('lets a second player in on the road and out again', () => {
  const { game, press, input, run } = play();
  game.startStage();
  // The Enter that began it, pressed twice, brings nobody.
  press({ join: 'keys' });
  expect(game.state!.players[1].joined).toBe(false);
  run(40);
  press({ join: 'keys' });
  expect(game.state!.players[1].joined).toBe(true);
  expect(input.seated).toEqual(['left', 'right']);
  press({ pause: true });
  for (let i = 0; i < 3; i++) press({ down: true });
  press({ confirm: true });
  expect(game.phase).toBe('stage');
  expect(game.state!.players[1].joined).toBe(false);
  expect(input.seated).toEqual(['left', null]);
});

it('seats two players from the title, and each names their own elf', () => {
  const { game, press, input } = play();
  press({ down: true });
  press({ confirm: true });
  expect(game.phase).toBe('seats');
  press({ device: 'right' });
  // The same hands cannot sit twice, and nothing goes on until both have sat.
  press({ device: 'right' });
  press({ confirm: true });
  expect(game.phase).toBe('seats');
  press({ device: { pad: 0 }, confirm: true });
  expect(game.phase).toBe('seats');
  press({ confirm: true });
  expect(input.seated).toEqual(['right', { pad: 0 }]);
  press({ typed: 'ash' });
  press({ confirm: true });
  press({ typed: 'oak' });
  press({ confirm: true });
  expect(game.phase).toBe('class');
  // One after the other, and back again to think better of it.
  press({ right: true });
  press({ confirm: true });
  press({ left: true });
  press({ back: true });
  press({ right: true });
  press({ confirm: true });
  press({ left: true });
  press({ confirm: true });
  expect(game.phase).toBe('difficulty');
  press({ confirm: true });
  expect(game.state!.players.map((p) => p.joined && [p.name, p.cls])).toEqual([['ASH', 'ranger'], ['OAK', 'cinderhand']]);
});

it('keeps the first player on the gamepad when a second joins on the keys, and lets them change', () => {
  const { game, press, input, run } = play();
  game.startStage();
  run(40);
  game.seat([{ pad: 0 }, null]);
  press({ join: 'keys' });
  expect(input.seated).toEqual([{ pad: 0 }, 'right']);
  press({ pause: true });
  press({ down: true });
  press({ down: true });
  press({ confirm: true });
  expect(game.phase).toBe('seats');
  const { step } = game.state!;
  press({ device: 'left' });
  press({ device: 'right' });
  press({ confirm: true });
  expect(game.phase).toBe('paused');
  expect(input.seated).toEqual(['left', 'right']);
  expect(game.state!.step).toBe(step);
});

const run = (beacon: string) => ({ stage: 'lit-road', beacon, difficulty: 'knight', sparks: 70, brought: 0, players: [{ name: 'ASH', cls: 'cleric' }], steps: 600, tallies: [{ falls: 2, combo: 9, hits: { spear: 50 } }] });

describe('Continue', () => {
  // A stage of its own, so that the road can change without this.
  const lit = { ...stages.get('yard'), id: 'lit-road', beacons: [{ id: 'one', x: 900, z: 30 }] };
  beforeEach(() => {
    const { get, has } = stages;
    vi.spyOn(stages, 'get').mockImplementation((id) => (id === lit.id ? lit : get(id)));
    vi.spyOn(stages, 'has').mockImplementation((id) => id === lit.id || has(id));
  });
  afterEach(() => vi.restoreAllMocks());

  it('goes on from the last Beacon, with what was done before it', () => {
    const { game, press, run: walk } = play(new Map([['dark-revolution:save', JSON.stringify({ version: 2, data: { ...newSave(), run: run('one') } })]]));
    press({ confirm: true });
    expect(game.phase).toBe('stage');
    expect(game.state).toMatchObject({ difficulty: 'knight', sparks: 70, stage: { id: 'lit-road', beacon: 'one' } });
    walk(20);
    expect(game.results()).toMatchObject({ time: 620, falls: 2, combo: 9, players: [{ name: 'ASH', weapon: 'spear' }] });
  });

  it('is not there without a save, or when the road has lost that Beacon', () => {
    expect(play().game.savedRun).toBeNull();
    const { game } = play();
    game.save.run = run('gone');
    expect(game.savedRun).toBeNull();
  });
});

it('changes the options, and keeps them apart from the save', () => {
  const { game, press, kept } = play();
  press({ up: true });
  press({ confirm: true });
  expect(game.phase).toBe('options');
  press({ left: true });
  expect(game.options.volume.music).toBeCloseTo(0.6);
  press({ down: true });
  press({ down: true });
  press({ right: true });
  expect(game.options.shake).toBe(0.5);
  press({ back: true });
  expect(game.phase).toBe('title');
  expect([...kept.keys()]).toEqual(['dark-revolution:options']);
});

describe('stage after stage', () => {
  const saved = (kept: Map<string, string>) => JSON.parse(kept.get('dark-revolution:save')!).data;
  /** As if the boss had just fallen and lain there long enough. */
  const win = (game: ReturnType<typeof play>['game']) => {
    const { stage, fighters } = game.state!;
    stage.cleared = stages.get(stage.id).encounters.map((e) => e.id);
    Object.assign(stage, { encounter: null, locked: false, quiet: 1e6, scroll: stages.get(stage.id).length - 480 });
    for (const f of fighters) if (f.team === 'elves') f.x = stages.get(stage.id).length - 20;
  };

  it('Sparks go on to the next stage, and what is spent at a rack is spent wherever one goes on from', () => {
    const made = play();
    const { game, run, press, heard, kept } = made;
    game.startStage();
    game.state!.sparks = 1300;
    win(game);
    run(1);
    expect(game.results()!.sparks).toBe(1300);
    expect(saved(kept).journey.sparks).toBe(1300);
    game.give(0, 'sword');
    game.draftNext();
    game.setOut();
    expect(game.state!).toMatchObject({ sparks: 1300, stage: { id: 'barrow-moor' } });
    expect(game.results()!.sparks).toBe(0);
    // At the rack where it begins: the flask's button, once, and then there is too little.
    run(1, { power: true });
    run(20);
    expect(game.phase).toBe('rack');
    run(2, { flask: true });
    run(2);
    expect(game.tempersOf(0)).toEqual({ sword: 1 });
    expect(game.state!).toMatchObject({ sparks: 300, players: [{ tempers: { sword: 1 } }, {}] });
    run(2, { flask: true });
    run(2);
    expect(game.state!.sparks).toBe(300);
    expect(heard.filter((e) => e === 'weaponTempered')).toHaveLength(1);
    expect(heard).toContain('sparksWanted');
    expect(saved(kept).journey).toMatchObject({ sparks: 300, players: [{ tempers: { sword: 1 } }] });
    // What this stage gives is counted by itself.
    game.state!.sparks += 40;
    expect(game.results()!.sparks).toBe(40);
    // To the title, and the same stage again: the Sparks are gone, and the sword is as it was made.
    press({ back: true });
    game.go('paused');
    game.go('title');
    game.draftStage('barrow-moor');
    game.setOut();
    expect(game.state!).toMatchObject({ sparks: 300, players: [{ tempers: { sword: 1 } }, {}] });
  });

  it('ends in a gift, given by holding Light and not by mashing, and it is saved', () => {
    const { game, run, press, heard, kept } = play();
    game.startStage();
    win(game);
    run(1);
    expect(game.phase).toBe('gift');
    // Still mashing from the fight.
    for (let i = 0; i < 20; i++) run(6, { light: true }), run(4);
    expect(game.phase).toBe('gift');
    expect(game.owed(0)).toMatchObject({ gift: { id: 'toll' }, weapons: ['sword', 'twinhead', 'spear'] });
    run(2, { moveX: 1 });
    run(2);
    run(60, { light: true });
    expect(heard).toContain('giftGiven');
    expect(game.giftsOf(0)).toEqual({ twinhead: ['toll'] });
    run(100);
    expect(game.phase).toBe('results');
    expect(saved(kept).journey).toMatchObject({ finished: ['cinder-road'], players: [{ gifts: { twinhead: ['toll'] }, given: ['toll'], owed: [] }] });
    // On to the next, with the gift in hand.
    press({ confirm: true });
    run(60);
    press({ confirm: true });
    expect(game.phase).toBe('stage');
    expect(game.state!).toMatchObject({ stage: { id: 'barrow-moor' }, players: [{ gifts: { twinhead: ['toll'] } }, {}] });
    // The same boss again, and no second gift from him.
    game.go('paused');
    game.go('title');
    game.go('stages');
    game.draftStage('cinder-road');
    game.setOut();
    win(game);
    run(1);
    expect(game.phase).toBe('results');
  });

  it('two players give theirs with their own keys', () => {
    const { game, run } = play();
    game.draftNew(2);
    game.startStage();
    win(game);
    run(60);
    run(2, {}, { moveX: -1 });
    run(2);
    run(60, { light: true });
    expect([game.giftsOf(0), game.giftsOf(1)]).toEqual([{ sword: ['toll'] }, {}]);
    run(200);
    expect(game.phase).toBe('gift');
    run(60, {}, { light: true });
    expect(game.giftsOf(1)).toEqual({ spear: ['toll'] });
    run(100);
    expect(game.phase).toBe('results');
  });

  it('a gift that was not given is given first of all by Continue', () => {
    const first = play();
    first.game.startStage();
    win(first.game);
    first.run(1);
    const { game, press, run } = play(first.kept);
    expect(game.canContinue).toBe(true);
    press({ confirm: true });
    expect(game.phase).toBe('gift');
    run(60);
    press({ confirm: true });
    run(100);
    expect(game.giftsOf(0)).toEqual({ sword: ['toll'] });
    // Nowhere further to go yet, or on to the next.
    expect(game.phase).toBe(game.next ? 'stage' : 'stages');
  });

  it('goes through every stage, turns the wheel, and begins again harder with the gifts kept', () => {
    const { game, run, press, heard, kept } = play(undefined, { all: true, practice: true });
    game.startStage();
    for (const { id } of ROAD_OF_STAGES) {
      expect(game.state!.stage.id).toBe(id);
      win(game);
      run(2);
      for (let i = 0; i < 4 && game.phase === 'gift'; i++) run(60), press({ confirm: true }), run(100);
      expect(game.phase).toBe(id === 'inside-the-mountain' ? 'ending' : 'results');
      if (game.phase === 'ending') run(80), press({ confirm: true }), run(340), press({ confirm: true });
      expect(game.phase).toBe('results');
      run(60);
      press({ confirm: true });
    }
    expect(game.phase).toBe('stage');
    expect(game.state).toMatchObject({ revolution: 2, stage: { id: 'cinder-road' }, players: [{ gifts: { sword: expect.arrayContaining(['toll']) } }, {}] });
    expect(heard).toContain('wheelTurned');
    // Nothing of a trial is kept.
    expect(saved(kept).journey).toBeNull();
  });

  it('ends on the shore, where the last Beacon is lit with Light, not by mashing, or by itself', () => {
    const begin = () => {
      const made = play();
      made.game.draft.stage = 'throne';
      made.game.startStage();
      win(made.game);
      made.run(1);
      expect(made.game.phase).toBe('ending');
      return made;
    };
    const lit = begin();
    // Still held from the fight.
    lit.run(200, { light: true });
    expect(lit.heard).not.toContain('lastBeaconLit');
    lit.run(2);
    lit.run(2, { light: true });
    expect(lit.heard).toContain('lastBeaconLit');
    lit.run(400);
    lit.run(2, { light: true });
    expect(lit.game.phase).toBe('results');

    const left = begin();
    left.run(60 * 30);
    expect(left.heard).toContain('lastBeaconLit');
    expect(left.game.phase).toBe('results');
  });

  it('offers no unfinished stage, and an unfinished one leaves nothing behind', () => {
    const { game, run, kept } = play();
    game.draft.stage = 'stone-ring';
    game.startStage();
    win(game);
    run(1);
    expect(saved(kept).journey).toBeNull();
    for (const id of game.reached) expect(stages.get(id).unfinished ?? false).toBe(false);
  });

  it('asks before a new game takes the place of a journey', () => {
    const first = play();
    first.game.startStage();
    win(first.game);
    first.run(1);
    const { game, press } = play(first.kept);
    // Below CONTINUE and STAGES.
    press({ down: true });
    press({ down: true });
    press({ confirm: true });
    press({ confirm: true });
    expect(game.phase).toBe('title');
    press({ confirm: true });
    press({ down: true });
    press({ confirm: true });
    expect(game.phase).toBe('name');
    // And it is there until the new one sets out.
    expect(game.journey!.finished).toEqual(['cinder-road']);
  });
});

it.each(scenes.all.map((s) => [s.id, s] as const))('the scene %s can be shown', (_, scene) => {
  const { game } = play();
  const moment = scene.make();
  game.show(moment);
  game.draw();
  expect(game.phase).toBe(moment.phase);
});

describe('the rack', () => {
  const begun = (kept?: Map<string, string>) => {
    const made = play(kept);
    made.game.startStage();
    made.run(5);
    return made;
  };
  const hands = ({ game }: ReturnType<typeof play>, player = 0) => game.state!.fighters.find((f) => f.id === game.state!.players[player].fighter)!.hands;

  it('opens with Power where a stage begins, and Hit and Big fill the hands; it is kept for the next game', () => {
    const made = begun();
    const { game, run, press, kept, heard } = made;
    const { step } = game.state!;
    run(1, { power: true });
    expect(game.phase).toBe('rack');
    run(20, { power: true });
    expect(game.phase).toBe('rack');
    expect(game.state!.step).toBe(step);
    // To the left of the first is the last, which nobody has found yet: nothing comes of it.
    run(1, { moveX: -1 });
    run(1);
    run(3, { light: true });
    run(1);
    expect(heard).not.toContain('handChanged');
    // Three to the right of that is the spear.
    for (let i = 0; i < 3; i++) run(1, { moveX: 1 }), run(1);
    run(3, { light: true });
    expect(hands(made)).toEqual({ hit: 'spear', big: 'twinhead' });
    run(1);
    // What the other hand holds changes over.
    run(3, { heavy: true });
    expect(hands(made)).toEqual({ hit: 'twinhead', big: 'spear' });
    expect(heard.filter((e) => e === 'handChanged')).toHaveLength(2);
    press({ confirm: true });
    expect(game.phase).toBe('stage');
    const again = play(kept);
    again.game.draftStage('cinder-road');
    again.game.startStage();
    expect(hands(again)).toEqual({ hit: 'twinhead', big: 'spear' });
  });

  it('does not open for somebody who mashes Power, nor shut and open again', () => {
    const { game, run } = begun();
    const at = game.state!.fighters[0];
    const { x } = at;
    // From before the rack, past it, and beyond.
    at.x = x - 60;
    run(1, { power: true });
    for (let i = 0; i < 40; i++) {
      at.x = x - 60 + i * 5;
      run(4), run(4, { power: true });
      expect(game.phase).toBe('stage');
    }
    at.x = x;
    run(60);
    run(1, { power: true });
    expect(game.phase).toBe('rack');
    run(20);
    for (let i = 0; i < 20; i++) run(6, { power: true }), run(6);
    expect(game.phase).toBe('stage');
  });

  it('changes the class where a stage begins, and it is kept', () => {
    const made = begun();
    const { game, run, press, kept } = made;
    run(1, { power: true });
    run(20);
    run(1, { moveZ: -1 });
    expect(game.state!.players[0].cls).toBe('warden');
    press({ confirm: true });
    const again = play(kept);
    again.game.draftStage('cinder-road');
    again.game.startStage();
    expect(again.game.state!.players[0].cls).toBe('warden');
    expect(again.game.state!.fighters[0].maxHealth).toBeGreaterThan(100);
  });

  it('waits for two, and each has their own', () => {
    const made = play();
    made.game.join('keys');
    made.game.startStage();
    const { game, run } = made;
    run(5);
    run(1, {}, { power: true });
    run(20);
    run(1, { moveX: 1 }, { moveX: 1 });
    run(1);
    run(1, {}, { moveX: 1 });
    run(1, {}, { light: true });
    run(1);
    run(1, {}, { roll: true });
    expect(game.phase).toBe('rack');
    run(1, { roll: true });
    expect(game.phase).toBe('stage');
    expect([hands(made), hands(made, 1)]).toEqual([{ hit: 'sword', big: 'twinhead' }, { hit: 'spear', big: 'twinhead' }]);
  });

  it('is worked by a finger', () => {
    const made = begun();
    const { game, run, press, touch } = made;
    touch([]);
    run(1, { power: true });
    run(20);
    press({ tap: { x: 356, y: 168 } });
    touch([{ x: 120, y: 232 }]);
    run(3);
    touch([]);
    run(1);
    expect(hands(made)).toEqual({ hit: 'spear', big: 'twinhead' });
    press({ tap: { x: 420, y: 24 } });
    expect(game.phase).toBe('stage');
  });

  it('has a save from before there was one', () => {
    const { hands: _, tempers: __, ...old } = { name: 'ASH', cls: 'cleric', hands: null, tempers: {}, gifts: { sword: ['toll'] }, given: ['toll'], owed: [] };
    const { found: ___, ...before } = newSave();
    const kept = new Map([['dark-revolution:save', JSON.stringify({ version: 3, data: { ...before, journey: { revolution: 1, difficulty: 'knight', finished: ['cinder-road', 'barrow-moor'], players: [old], together: false } } })]]);
    const made = play(kept);
    expect(made.game.next).toBe('thornwood');
    made.game.draftSaved();
    made.game.setOut();
    expect(hands(made)).toEqual({ hit: 'sword', big: 'twinhead' });
    expect(made.game.giftsOf(0)).toEqual({ sword: ['toll'] });
  });
});

describe('a save from the game of four stages (GDD §11.5)', () => {
  const OLD = ['cinder-road', 'barrow-moor', 'scorched-shore', 'inside-the-mountain'];
  const GIFTS = ['toll', 'charge', 'skyfire', 'crown'];
  /** As that game wrote it: no hands, no tempers, no purse, nothing found. */
  const from = (done: number, { stage, beacon, revolution = 1 }: { stage?: string; beacon?: string; revolution?: number } = {}) => {
    const { found: _, ...base } = newSave();
    const gifts = { sword: GIFTS.slice(0, done) };
    return play(new Map([['dark-revolution:save', JSON.stringify({ version: 3, data: {
      ...base, names: ['ASH'],
      run: stage ? { stage, beacon, difficulty: 'squire', sparks: 340, players: [{ name: 'ASH', cls: 'cleric' }], steps: 900, tallies: [{ falls: 1, combo: 9, hits: { sword: 40 } }] } : null,
      journey: { revolution, difficulty: 'squire', finished: OLD.slice(0, done), players: [{ name: 'ASH', cls: 'cleric', gifts, given: GIFTS.slice(0, done), owed: [] }], together: false },
    } })]]));
  };
  /** Fells everything there is, and goes on as far as the next stage. */
  const finishes = ({ game, press, run }: ReturnType<typeof play>) => {
    const { id } = stages.get(game.state!.stage.id);
    game.state!.outcome = 'cleared';
    // The game hears of it as it does from the sim.
    game.show({ phase: 'stage', state: game.state!, travels: { ...structuredClone(game.journey!), finished: [...new Set([...game.journey!.finished, id])] } });
    game.go('results');
    run(60);
    press({ confirm: true });
  };

  it.each([0, 1, 2, 3, 4])('with %i of them finished goes on where there is still something to do, and the Thornwood is on the list', (done) => {
    const { game } = from(done);
    const next = [OLD[0], OLD[1], 'thornwood', 'thornwood', 'thornwood'][done];
    expect(game.next).toBe(next);
    expect(game.canContinue).toBe(done > 0);
    if (done) {
      game.draftSaved();
      game.setOut();
      expect(game.state!.stage.id).toBe(next);
    }
    expect(game.reached.includes('thornwood')).toBe(done >= 2);
    if (done > 2) expect(game.reached).toContain(OLD[done - 1]);
    expect(Object.values(game.journey!.players[0].gifts).flat()).toHaveLength(done);
  });

  it.each(OLD.flatMap((stage, done) => stages.get(stage).beacons.map((b) => [stage, b.id, done] as const)))('from a Beacon of %s (%s) goes on there, with its Sparks, and then to the Thornwood before the wheel', (stage, beacon, done) => {
    const made = from(done, { stage, beacon });
    made.game.draftSaved();
    made.game.setOut();
    const { state } = made.game;
    expect(state!.stage).toMatchObject({ id: stage, beacon });
    expect(state!.sparks).toBe(340);
    finishes(made);
    const then = [OLD[1], 'thornwood', 'thornwood', 'thornwood'][done];
    expect(made.game.state!.stage.id).toBe(then);
    if (done === 3) {
      finishes(made);
      expect(made.game.journey!.revolution).toBe(2);
      expect(made.game.state!.stage.id).toBe(OLD[0]);
    }
  });

  it('in the Second Revolution walks the Thornwood in its place', () => {
    const { game } = from(2, { revolution: 2 });
    expect(game.next).toBe('thornwood');
    expect(game.journey!.revolution).toBe(2);
  });
});

it('a weapon on a stand is kept at once, for a new game too, and stands there no more; but not from a practice', () => {
  const wood = stages.get('thornwood');
  const [hollow] = wood.sides!;
  const made = { ...wood, unfinished: false, sides: [{ ...hollow, stand: { ...hollow.stand, weapon: 'spear' } }] };
  const { get } = stages;
  vi.spyOn(stages, 'get').mockImplementation((id) => (id === wood.id ? made : get(id)));
  const reach = ({ game, run, heard }: ReturnType<typeof play>) => {
    game.draft.stage = wood.id;
    game.startStage();
    Object.assign(game.state!.stage, { side: { id: hollow.id, step: 0, scroll: 0 }, scroll: hollow.at, sidesWon: [hollow.id] });
    Object.assign(game.state!.fighters[0], { x: hollow.at + hollow.stand.x, z: hollow.stand.z });
    run(3);
    return heard.filter((e) => e === 'standReached').length;
  };
  for (const practice of [false, true]) {
    const kept = new Map<string, string>();
    expect(reach(play(kept, { practice }))).toBe(1);
    expect(JSON.parse(kept.get('dark-revolution:save')!).data.found).toEqual(practice ? [] : ['spear']);
    expect(reach(play(kept))).toBe(practice ? 1 : 0);
  }
  vi.restoreAllMocks();
});

it('gives a gift to the weapon that is touched, for as long as a finger holds', () => {
  const { game, press, run, touch } = play();
  touch([]);
  game.show(scenes.get('gift').make());
  run(60);
  // The Twinhead, then the button under it.
  press({ tap: { x: 240, y: 200 } });
  touch([{ x: 240, y: 235 }]);
  run(20);
  touch([]);
  run(60);
  expect(game.phase).toBe('gift');
  expect(game.giftsOf(0)).toEqual({});
  touch([{ x: 240, y: 235 }]);
  run(50);
  expect(game.giftsOf(0)).toEqual({ twinhead: ['toll'] });
});
