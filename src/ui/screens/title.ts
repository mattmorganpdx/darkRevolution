import { revolutionName } from '../../data/revolutions';
import { hasCome } from '../../journey';
import { drawForged, METALS } from '../../render/forge';
import { PALETTE } from '../../render/palette';
import { drawDusk } from '../dusk';
import { isTouched } from '../spots';
import { choices, dim, drawPrompt, footer, line, MIDDLE, moved, plate } from '../kit';
import { drawLogo } from '../logo';
import type { Game, Screen } from '../types';

const items = (game: Game) => [...(game.canContinue ? ['CONTINUE'] : []), ...(game.journey?.finished.length ? ['STAGES'] : []), '1 PLAYER', '2 PLAYERS', 'OPTIONS'];
const SURE = ['NO, GO BACK', 'YES, START AGAIN'];

export const title = (): Screen => {
  let picked = 0;
  let time = 0;
  /** A new game takes the place of the one there is, so whoever has come far is asked. How many are to play it. */
  let asks: { players: 1 | 2; picked: number } | null = null;
  const begin = (game: Game, players: 1 | 2) => {
    game.draftNew(players);
    game.go(players === 2 ? 'seats' : 'name');
  };
  return {
    phase: 'title',
    enter(game, from) {
      picked = Math.max(0, from === 'options' ? items(game).indexOf('OPTIONS') : from === 'stages' ? items(game).indexOf('STAGES') : 0);
      asks = null;
    },
    input(game, menu) {
      if (asks) {
        asks.picked = moved(game, asks.picked, menu, SURE.length);
        if (menu.confirm && asks.picked === 1) {
          game.emit({ type: 'menuChosen' });
          return begin(game, asks.players);
        }
        if (menu.confirm || menu.back) {
          game.emit({ type: 'menuBack' });
          asks = null;
        }
        return;
      }
      const all = items(game);
      picked = moved(game, picked, menu, all.length);
      if (!menu.confirm) return;
      game.emit({ type: 'menuChosen' });
      switch (all[picked]) {
        case 'CONTINUE':
          game.draftSaved();
          return game.draft.players[1] ? game.go('seats') : game.setOut();
        case 'STAGES':
          return game.go('stages');
        case 'OPTIONS':
          return game.go('options');
        default: {
          const players = all[picked] === '2 PLAYERS' ? 2 : 1;
          if (hasCome(game.journey)) asks = { players, picked: 0 };
          else begin(game, players);
        }
      }
    },
    update() {
      time++;
    },
    draw(game, ctx) {
      drawDusk(ctx, { time, hero: true });
      drawLogo(ctx, MIDDLE, 14, game.options.lessFlashing ? 0.5 : 0.5 + 0.5 * Math.sin(time / 38));
      const { revolution = 1 } = game.journey ?? {};
      if (revolution > 1) drawForged(ctx, revolutionName(revolution).toUpperCase(), MIDDLE, 115, { align: 'center', height: 10, metal: METALS.ember });
      const all = items(game);
      const many = all.length > 4 || revolution > 1;
      const touch = isTouched(ctx);
      if (touch) {
        // Five at the most have to fit between the name and the foot.
        const from = revolution > 1 ? 133 : 124;
        const step = Math.min(29, Math.floor((262 - from) / all.length));
        if (!asks) choices(ctx, all, picked, from + 4, { step, height: 13 });
        if (all.length < 5 && !asks) line(ctx, 'A friend can join with a gamepad or a keyboard.', 258);
      } else choices(ctx, all, picked, many ? 132 : all.length > 3 ? 126 : 136, { step: many ? 18 : 21, height: many ? 13 : 14 });
      if (!touch) drawPrompt(ctx, ['A friend can join on the road with', { key: game.label('join', 1) }], MIDDLE, 232, { align: 'center', colour: PALETTE.bone });
      if (asks) {
        dim(ctx, 0.6);
        plate(ctx, 90, 82, 300, 124, PALETTE.ember);
        drawForged(ctx, 'START AGAIN?', MIDDLE, 94, { align: 'center', height: 18, metal: METALS.ember });
        line(ctx, 'A new game begins at the first stage.', 122);
        line(ctx, 'The gifts on your weapons will be gone.', 135);
        choices(ctx, SURE, asks.picked, touch ? 152 : 156, { step: touch ? 27 : 21, height: 13 });
      }
      footer(game, ctx, { choose: 'up and down', ...(asks ? { back: 'back' } : {}) });
    },
  };
};
