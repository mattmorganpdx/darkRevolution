import { createAudio } from './audio/engine';
import type { GameEvent } from './audio/types';
import { createBus } from './core/bus';
import { readFlags } from './core/flags';
import { createInput } from './core/input';
import { startLoop } from './core/loop';
import { openStore } from './core/storage';
import { readGifts } from './data/gifts';
import { createGame } from './game';
import { setUpCanvas } from './render/canvas';
import { createRenderer } from './render/renderer';
import { scenes } from './testing/scenes';

const flags = readFlags(location.search);
const ctx = setUpCanvas(document.querySelector<HTMLCanvasElement>('#game')!);
const bus = createBus<GameEvent>();
const audio = createAudio(bus, () => game.options, () => game.state);
const input = createInput(window, {
  inStage: () => game.phase === 'stage',
  lostFocus: () => game.phase === 'stage' && !flags.scene && game.go('paused'),
  firstPress: () => audio.start(),
});
const game = createGame({
  ctx,
  renderer: createRenderer(ctx, { debug: flags.debug, label: input.label }),
  input,
  audio,
  bus,
  store: openStore(),
  seed: () => flags.seed ?? Math.floor(Math.random() * 2 ** 31),
  trial: { gifts: readGifts(flags.gifts), revolution: flags.revolution ?? undefined, all: flags.all, practice: flags.all || flags.start || !!flags.stage || !!flags.gifts || flags.revolution !== null },
});

if (flags.stage) game.draft.stage = flags.stage;
if (flags.difficulty) game.draft.difficulty = flags.difficulty;
if (flags.players === 2) game.join('keys');
const scene = flags.scene ? scenes.get(flags.scene) : null;
if (scene) {
  game.show(scene.make());
} else if (flags.start) game.startStage();

if (flags.probe) {
  // A copy, so that nothing outside can change the game.
  Object.assign(window, { darkRevolution: () => ({ phase: game.phase, state: structuredClone(game.state), draft: structuredClone(game.draft), journey: structuredClone(game.journey) }) });
}
document.addEventListener('visibilitychange', () => audio.hide(document.hidden));
const draw = () => {
  game.draw();
  audio.look(game.state, game.phase);
};
const still = !!flags.scene && !flags.live;
startLoop(still || scene?.paint ? () => {} : game.update, scene?.paint ? () => scene.paint!(ctx, flags.live) : draw);
if (scene?.press) {
  addEventListener('keydown', (e) => {
    if (scene.press!(e.code)) e.preventDefault();
  });
}
