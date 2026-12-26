import { PLAYERS } from '../../data/tuning';
import { drawForged, measureForged, METALS } from '../../render/forge';
import { PALETTE, PLAYER_COLOURS } from '../../render/palette';
import { drawElf } from '../elf';
import { backing, drawPrompt, footer, heading, line, MIDDLE, plate } from '../kit';
import { enterName } from '../name-entry';
import type { Screen } from '../types';

/** Each player who is there names their elf, one after the other. */
export const name = (): Screen => {
  let player = 0;
  let typed = '';
  let time = 0;
  return {
    phase: 'name',
    typing: true,
    enter() {
      player = 0;
      typed = '';
    },
    input(game, menu) {
      const now = enterName(typed, menu, PLAYERS.nameLength);
      if (now !== typed) game.emit({ type: 'menuMoved' });
      typed = now;
      const { players } = game.draft;
      if (menu.back) {
        game.emit({ type: 'menuBack' });
        typed = '';
        if (player > 0) player--;
        else game.go(players[1] ? 'seats' : 'title');
        return;
      }
      if (!menu.confirm) return;
      game.emit({ type: 'menuChosen' });
      const who = players[player];
      if (who && typed.trim()) who.name = typed.trim();
      typed = '';
      player++;
      if (!players[player]) game.go('class');
    },
    update() {
      time++;
    },
    draw(game, ctx) {
      const who = Math.min(player, game.draft.players[1] ? 1 : 0);
      const two = !!game.draft.players[1];
      backing(game, ctx, time);
      heading(ctx, two ? `PLAYER ${who + 1}, NAME YOUR ELF` : 'NAME YOUR ELF', two ? 18 : 14, { height: two ? 20 : 24, metal: who ? METALS.ember : METALS.bone });
      drawElf(ctx, MIDDLE, 164, { colour: who, time });
      ctx.fillStyle = PLAYER_COLOURS[who];
      ctx.fillRect(MIDDLE - 34, 165, 68, 2);
      const height = 22;
      plate(ctx, MIDDLE - 130, 174, 260, 36, PLAYER_COLOURS[who]);
      const shown = typed || (game.draft.players[who]?.name ?? '');
      drawForged(ctx, shown, MIDDLE, 181, { align: 'center', height, metal: typed ? METALS.gold : METALS.dull });
      if (game.options.lessFlashing || time % 50 < 32) {
        ctx.fillStyle = PALETTE.gold;
        ctx.fillRect(Math.round(MIDDLE + (typed ? measureForged(typed, { height }) / 2 + 4 : -measureForged(shown, { height }) / 2 - 8)), 181, 3, height);
      }
      if (typed) drawPrompt(ctx, [`${PLAYERS.nameLength - typed.length} letters left.`], MIDDLE, 219, { align: 'center', colour: PALETTE.mist });
      else line(ctx, `Type a name, or keep ${shown}.`, 219);
      footer(game, ctx, { confirm: 'done', back: 'back' });
    },
  };
};
