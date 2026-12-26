import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameEvent } from './audio/types';
import { createBus } from './core/bus';
import type { Input } from './core/input';
import { newSave } from './core/save';
import { openStore } from './core/storage';
import { NO_INPUT, NOTHING_PRESSED, type Device, type InputFrame, type MenuInput } from './core/types';
import { stages } from './data/stages';
import { createGame } from './game';
import type { Ctx } from './render/types';
import { scenes } from './testing/scenes';

function play(kept = new Map<string, string>()) {
  const ctx = { fillStyle: '', fillRect() {}, save() {}, restore() {}, translate() {}, scale() {} } as unknown as Ctx;
  let next: Partial<MenuInput> = {};
  let held: Partial<InputFrame> = {};
  let seated: readonly [Device, Device | null] = ['left', null];
  const input: Input = {
    frames: () => [{ ...NO_INPUT, ...held }, { ...NO_INPUT }],
    menu: () => ({ ...NOTHING_PRESSED, ...next }),
    forget: () => {},
    seat: (devices) => void (seated = devices),
    get seated() {
      return seated;
    },
    last: 'left',
    label: () => 'X',
  };
  const bus = createBus<GameEvent>();
  const heard: string[] = [];
  bus.onAny((e) => heard.push(e.type));
  const game = createGame({
    ctx, input, bus, seed: () => 1,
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
  const run = (steps: number, hold: Partial<InputFrame> = {}) => {
    held = hold;
    for (let i = 0; i < steps; i++) game.update();
    held = {};
  };
  return { game, press, run, heard, input, kept };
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
  press({ confirm: true });
  press({ confirm: true });
  expect(game.state!.players.map((p) => p.joined && p.name)).toEqual(['ASH', 'OAK']);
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

const run = (beacon: string) => ({ stage: 'lit-road', beacon, difficulty: 'knight', sparks: 70, players: [{ name: 'ASH', cls: 'cleric' }], steps: 600, tallies: [{ falls: 2, combo: 9, hits: { spear: 50 } }] });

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

it.each(scenes.all.map((s) => [s.id, s] as const))('the scene %s can be shown', (_, scene) => {
  const { game } = play();
  const moment = scene.make();
  game.show(moment);
  game.draw();
  expect(game.phase).toBe(moment.phase);
});
