import { PLAYERS } from '../../data/tuning';
import { PALETTE } from '../../render/palette';
import { heading, line } from '../kit';
import type { Screen } from '../types';

export const name = (): Screen => {
  let player = 0;
  let typed = '';
  return {
    phase: 'name',
    typing: true,
    enter() {
      player = 0;
      typed = '';
    },
    input(game, menu) {
      typed = typed.slice(0, Math.max(0, typed.length - menu.erased));
      typed = (typed + menu.typed).toUpperCase().slice(0, PLAYERS.nameLength);
      if (menu.join) game.join(menu.join);
      if (menu.back) return game.go('title');
      if (!menu.confirm) return;
      const who = game.draft.players[player];
      if (who && typed.trim()) who.name = typed.trim();
      typed = '';
      player++;
      if (!game.draft.players[player]) game.go('class');
    },
    draw(game, ctx) {
      heading(ctx, game.draft.players[1] ? `NAME ELF ${player + 1}` : 'NAME YOUR ELF', 70);
      heading(ctx, typed ? `${typed}_` : (game.draft.players[player]?.name ?? ''), 124, 2, typed ? PALETTE.gold : PALETTE.ash);
      line(ctx, `TYPE A NAME, THEN ${game.label('confirm')}`, 180);
    },
  };
};
