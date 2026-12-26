import { expect, it, vi } from 'vitest';
import type { GameEvent } from './audio/types';
import { createBus } from './core/bus';
import type { Input } from './core/input';
import { openStore } from './core/storage';
import { NO_INPUT, type InputFrame, type MenuInput } from './core/types';
import { createGame } from './game';
import type { Ctx } from './render/types';
import { scenes } from './testing/scenes';

const NOTHING: MenuInput = { up: false, down: false, left: false, right: false, confirm: false, back: false, pause: false, join: null, typed: '', erased: 0 };

function play() {
  const ctx = { fillStyle: '', fillRect: () => {} } as unknown as Ctx;
  let next: Partial<MenuInput> = {};
  let held: Partial<InputFrame> = {};
  const kept = new Map<string, string>();
  const input: Input = {
    frames: () => [{ ...NO_INPUT, ...held }, { ...NO_INPUT }],
    menu: () => ({ ...NOTHING, ...next }),
    forget: () => {},
    seatSecond: vi.fn(),
    unseatSecond: vi.fn(),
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
  return { game, press, run, heard, input };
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
  press({ down: true });
  press({ confirm: true });
  expect(game.phase).toBe('title');
  expect(game.state).toBeNull();
  expect(heard).toContain('phaseChanged');
});

it('gets up after a fall, and shows the results at the end of the road', () => {
  const { game, press, run } = play();
  game.startStage();
  game.state!.players[0].fallen = false;
  game.state!.fighters[0].action = { kind: 'dead', step: 0, length: 1 };
  run(3);
  expect(game.phase).toBe('fallen');
  press({ confirm: true });
  expect(game.phase).toBe('stage');
  game.go('paused');
  game.go('title');
  game.draft.stage = 'yard';
  game.startStage();
  run(2000, { moveX: 1 });
  expect(game.phase).toBe('results');
  press({ confirm: true });
  expect(game.phase).toBe('title');
});

it('lets a second player in on the road and out again', () => {
  const { game, press, input } = play();
  game.startStage();
  press({ join: 'keys' });
  expect(game.state!.players[1].joined).toBe(true);
  expect(input.seatSecond).toHaveBeenCalledWith('keys');
  press({ pause: true });
  press({ down: true });
  press({ confirm: true });
  expect(game.phase).toBe('stage');
  expect(game.state!.players[1].joined).toBe(false);
});

it.each(scenes.all.map((s) => [s.id, s] as const))('the scene %s can be shown', (_, scene) => {
  const { game } = play();
  const { phase, state = null, events } = scene.make();
  game.show(phase, state, events);
  game.draw();
  expect(game.phase).toBe(phase);
});
