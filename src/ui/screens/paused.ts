import { isPad, labelOn } from '../../core/input';
import type { Device, PromptAction } from '../../core/types';
import { classes } from '../../data/classes';
import { FIRST_HANDS, weapons } from '../../data/weapons';
import { drawText } from '../../render/font';
import { PALETTE, PLAYER_COLOURS } from '../../render/palette';
import type { Ctx } from '../../render/types';
import { isTouched } from '../spots';
import { choices, dim, drawPrompt, footer, heading, MIDDLE, moved, plate, type Prompt } from '../kit';
import type { Game, Screen } from '../types';

const GO_ON = 'GO ON';
const OPTIONS = 'OPTIONS';
const HANDS = 'CHANGE CONTROLS';
const LEAVES = 'PLAYER 2 LEAVES';
const GIVE_UP = 'GIVE UP';

const items = (game: Game) => [GO_ON, OPTIONS, ...(game.hasPlayer(1) ? [HANDS, LEAVES] : []), GIVE_UP];

export const paused = (): Screen => {
  let picked = 0;
  /** Giving up is asked for twice. */
  let sure = false;
  return {
    phase: 'paused',
    enter(game, from) {
      picked = Math.max(0, from === 'options' ? items(game).indexOf(OPTIONS) : from === 'seats' ? items(game).indexOf(HANDS) : 0);
      sure = false;
    },
    input(game, menu) {
      const all = items(game);
      const before = picked;
      picked = moved(game, picked, menu, all.length);
      if (picked !== before) sure = false;
      if (menu.pause || menu.back) {
        game.emit({ type: 'menuBack' });
        return game.go('stage');
      }
      if (!menu.confirm) return;
      game.emit({ type: 'menuChosen' });
      switch (all[picked]) {
        case OPTIONS:
          return game.go('options');
        case HANDS:
          return game.go('seats');
        case LEAVES:
          game.leave(1);
          return game.go('stage');
        case GIVE_UP:
          if (sure) return game.go('title');
          sure = true;
          return;
        default:
          return game.go('stage');
      }
    },
    draw(game, ctx) {
      dim(ctx, 0.72);
      heading(ctx, 'PAUSED', 66, { height: 22 });
      const all = items(game);
      const step = isTouched(ctx) ? 28 : 21;
      choices(ctx, all.map((item) => (item === GIVE_UP && sure ? 'REALLY GIVE UP?' : item)), picked, 98, { x: 104, step, height: 12 });
      if (sure) drawText(ctx, game.savedRun ? 'Your last Beacon is kept.' : 'No Beacon is lit yet.', 104, 98 + all.length * step, { align: 'center', colour: PALETTE.mist });
      else if (!game.hasPlayer(1) && !isPad(game.seated[0])) {
        // Whatever chooses GO ON is what he plays with from then on.
        drawText(ctx, 'Got a gamepad?', 104, 198, { align: 'center', colour: PALETTE.mist });
        drawText(ctx, 'Choose GO ON with it.', 104, 210, { align: 'center', colour: PALETTE.mist });
      }
      drawControls(game, ctx);
      // By touch there is a button for that already.
      footer(game, ctx, { choose: 'up and down', back: isTouched(ctx) ? undefined : 'go on' });
    },
  };
};

/** Each with the keys for it, pressed one after another. */
const ROWS: ReadonlyArray<readonly [words: string, ...keys: Array<PromptAction | 'hold'>]> = [
  ['Move', 'move'], ['Hit', 'light'], ['Big', 'heavy'], ['Roll', 'roll'], ['Dash blow', 'roll', 'light'], ['Strong blow', 'hold', 'light'], ['', 'power'], ['Drink', 'flask'],
];

/** The keys of whoever is playing. One player on the keyboard has both halves, so both are shown. */
function drawControls(game: Game, ctx: Ctx): void {
  const [first, second] = game.seated;
  const two = game.hasPlayer(1) && second !== null;
  const columns: Array<{ title: string; device: Device; colour: string }> = two
    ? [first, second].map((device, player) => ({ title: game.state?.players[player].name ?? '', device, colour: PLAYER_COLOURS[player] }))
    : first === 'touch'
      ? [{ title: 'On the screen', device: first, colour: PLAYER_COLOURS[0] }]
    : isPad(first)
      ? [{ title: 'Gamepad', device: first, colour: PLAYER_COLOURS[0] }]
      : [{ title: 'Left keys', device: 'left', colour: PLAYER_COLOURS[0] }, { title: 'Right keys', device: 'right', colour: PLAYER_COLOURS[0] }];
  const hands = game.state?.fighters[0]?.hands ?? FIRST_HANDS;
  const x = MIDDLE - 30;
  const [width, column] = [262, 78];
  plate(ctx, x, 96, width, 148);
  columns.forEach(({ title, colour }, i) => drawText(ctx, title, x + 96 + i * column + column / 2, 103, { align: 'center', colour }));
  ROWS.forEach(([words, ...keys], row) => {
    const y = 118 + row * 15;
    const spells = new Set((game.state?.players ?? []).filter((p) => p.joined).map((p) => classes.get(p.cls).spells.great.name));
    const spell = spells.size === 1 ? [...spells][0] : 'Power';
    // With one playing, what is in his hands; two may not hold the same.
    const holds = two ? undefined : { Hit: hands.hit, Big: hands.big }[words];
    drawText(ctx, holds ? `${words}: ${weapons.get(holds).name}` : words || spell, x + 12, y + 2, { colour: words ? PALETTE.bone : PALETTE.gold });
    columns.forEach(({ device }, i) => {
      const parts: Prompt = [
        ...keys.map((key) => (key === 'hold' ? 'hold' : { key: labelOn(device, key) })),
        // Alone on the keyboard, Space rolls too.
        ...(!two && words === 'Roll' && device === 'left' ? [{ key: 'SPACE' }] : []),
      ];
      drawPrompt(ctx, parts, x + 96 + i * column + column / 2, y + 2, { align: 'center' });
    });
  });
}
