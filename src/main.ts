import { createAudio } from './audio/engine';
import type { GameEvent } from './audio/types';
import { createBus } from './core/bus';
import { readFlags } from './core/flags';
import { fillScreen, isHeld } from './core/held';
import { createInput } from './core/input';
import { startLoop } from './core/loop';
import { openStore } from './core/storage';
import { layOutTouch, type ScreenShape } from './core/touch';
import { classes } from './data/classes';
import { readGifts } from './data/gifts';
import { readHands } from './data/weapons';
import { VIEW } from './data/tuning';
import { createGame } from './game';
import { setUpCanvas } from './render/canvas';
import { createRenderer } from './render/renderer';
import { scenes } from './testing/scenes';
import { createControls, shownOf } from './ui/controls';

const flags = readFlags(location.search);
const bus = createBus<GameEvent>();
const audio = createAudio(bus, () => game.options, () => game.state);
const held = isHeld();
/** Whether there is room to be left for the second player's bars. */
let two = false;
const onRoad = () => game.phase === 'stage';
const lostFocus = () => onRoad() && !flags.scene && game.go('paused');
/** Held upright by somebody who plays by touch: they are asked to turn it, and nothing goes on. */
const isUpright = ({ width, height }: ScreenShape) => held && input.touching && height > width;
const input = createInput(window, { inStage: () => onRoad() || isUpright(screens.shape), lostFocus, firstPress: () => audio.start(), across: VIEW.width, byTouch: held });
const screens = setUpCanvas(document.querySelector<HTMLCanvasElement>('#game')!, document.querySelector<HTMLCanvasElement>('#controls')!, {
  held,
  fitted: (shape) => input.touch.place(layOutTouch(shape, two)),
});
const { ctx } = screens;
const game = createGame({
  ctx,
  renderer: createRenderer(ctx, { debug: flags.debug, label: input.label }),
  input,
  audio,
  bus,
  store: openStore(),
  seed: () => flags.seed ?? Math.floor(Math.random() * 2 ** 31),
  trial: { gifts: readGifts(flags.gifts), hands: readHands(flags.hands), revolution: flags.revolution ?? undefined, all: flags.all, practice: flags.all || flags.start || !!flags.stage || !!flags.gifts || !!flags.hands || !!flags.classes.length || flags.revolution !== null },
});

if (flags.stage) game.draft.stage = flags.stage;
if (flags.difficulty) game.draft.difficulty = flags.difficulty;
if (flags.players === 2) game.join('keys');
flags.classes.forEach((cls, player) => game.draft.players[player] && Object.assign(game.draft.players[player], { cls: classes.get(cls).id }));
const scene = flags.scene ? scenes.get(flags.scene) : null;
if (scene) {
  game.show(scene.make());
} else if (flags.start) game.startStage();

if (flags.probe) {
  // A copy, so that nothing outside can change the game.
  Object.assign(window, { darkRevolution: () => ({ phase: game.phase, state: structuredClone(game.state), draft: structuredClone(game.draft), journey: structuredClone(game.journey), controls: structuredClone(input.touch.layout) }) });
}
document.addEventListener('visibilitychange', () => audio.hide(document.hidden));
if (held) fillScreen({ onRoad, lost: lostFocus });
const controls = createControls(screens.over);

const draw = () => {
  game.draw();
  audio.look(game.state, game.phase);
  const upright = isUpright(screens.shape);
  if (upright) lostFocus();
  if (two !== game.hasPlayer(1)) {
    two = game.hasPlayer(1);
    input.touch.place(layOutTouch(screens.shape, two));
  }
  const player = onRoad() ? input.toucher : null;
  controls({ layout: input.touch.layout!, held: input.touch.held, stick: input.touch.stick, shown: player === null ? null : shownOf(game.state, player), upright }, screens.dot);
};
const still = !!flags.scene && !flags.live;
startLoop(still || scene?.paint ? () => {} : game.update, scene?.paint ? () => scene.paint!(ctx, flags.live) : draw);
if (scene?.press) {
  addEventListener('keydown', (e) => {
    if (scene.press!(e.code)) e.preventDefault();
  });
}
