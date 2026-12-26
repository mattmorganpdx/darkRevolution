import { drawDusk } from '../dusk';
import { choices, footer, moved, MIDDLE, drawPrompt } from '../kit';
import { drawLogo } from '../logo';
import type { Game, Screen } from '../types';
import { PALETTE } from '../../render/palette';

const items = (game: Game) => [...(game.savedRun ? ['CONTINUE'] : []), '1 PLAYER', '2 PLAYERS', 'OPTIONS'];

export const title = (): Screen => {
  let picked = 0;
  let time = 0;
  return {
    phase: 'title',
    enter(game, from) {
      picked = from === 'options' ? items(game).indexOf('OPTIONS') : 0;
    },
    input(game, menu) {
      const all = items(game);
      picked = moved(game, picked, menu, all.length);
      if (!menu.confirm) return;
      game.emit({ type: 'menuChosen' });
      switch (all[picked]) {
        case 'CONTINUE':
          game.draftSaved();
          return game.draft.players[1] ? game.go('seats') : game.startStage();
        case 'OPTIONS':
          return game.go('options');
        case '2 PLAYERS':
          game.draftNew(2);
          return game.go('seats');
        default:
          game.draftNew(1);
          return game.go('name');
      }
    },
    update() {
      time++;
    },
    draw(game, ctx) {
      drawDusk(ctx, { time, hero: true });
      drawLogo(ctx, MIDDLE, 14, game.options.lessFlashing ? 0.5 : 0.5 + 0.5 * Math.sin(time / 38));
      const all = items(game);
      choices(ctx, all, picked, all.length > 3 ? 126 : 136, { step: 21 });
      drawPrompt(ctx, ['A friend can join on the road with', { key: game.label('join', 1) }], MIDDLE, 230, { align: 'center', colour: PALETTE.bone });
      footer(game, ctx, { choose: 'up and down' });
    },
  };
};
