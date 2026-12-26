import { PLAYERS } from '../../data/tuning';
import { drawForged, measureForged, METALS } from '../../render/forge';
import { drawText } from '../../render/font';
import { PALETTE, PLAYER_COLOURS } from '../../render/palette';
import { drawElf } from '../elf';
import type { Ctx } from '../../render/types';
import { backing, drawPrompt, footer, heading, line, MIDDLE, plate } from '../kit';
import { enterName } from '../name-entry';
import { isTouched, spot } from '../spots';
import type { Screen } from '../types';

/** What can be touched to spell a name: three rows of nine. The last takes a letter away. */
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '←'];
const CELL = { x: 26, y: 96, wide: 48, high: 46, row: 9 };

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
      if (isTouched(ctx)) {
        const kept = game.draft.players[who]?.name ?? '';
        drawLetters(ctx, { typed, kept, who, time });
        footer(game, ctx, { confirm: typed ? 'done' : 'keep it', back: 'back' });
        return;
      }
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

/** By touch: the elf and the name above, and under them every letter there is. */
function drawLetters(ctx: Ctx, { typed, kept, who, time }: { typed: string; kept: string; who: number; time: number }): void {
  drawElf(ctx, 64, 77, { colour: who, time, scale: 1 });
  drawForged(ctx, 'NAME YOUR ELF', 262, 10, { align: 'center', height: 20, metal: who ? METALS.ember : METALS.bone });
  plate(ctx, 112, 42, 300, 34, PLAYER_COLOURS[who]);
  drawForged(ctx, typed || kept, 262, 49, { align: 'center', height: 20, metal: typed ? METALS.gold : METALS.dull });
  line(ctx, typed ? `${PLAYERS.nameLength - typed.length} letters left.` : `Touch the letters, or keep ${kept}.`, 82, PALETTE.mist);
  LETTERS.forEach((letter, i) => {
    const x = CELL.x + (i % CELL.row) * CELL.wide;
    const y = CELL.y + Math.floor(i / CELL.row) * CELL.high;
    const erases = letter === '←';
    const down = spot(ctx, { x, y, width: CELL.wide - 4, height: CELL.high - 4 }, erases ? { erased: 1 } : { typed: letter });
    plate(ctx, x, y, CELL.wide - 4, CELL.high - 4, down ? PALETTE.gold : PALETTE.ash, down ? '#4a3828' : '#1b1720');
    if (erases) drawText(ctx, letter, x + CELL.wide / 2 - 2, y + 14, { align: 'center', scale: 2, colour: PALETTE.ember });
    else drawForged(ctx, letter, x + CELL.wide / 2 - 2, y + 12, { align: 'center', height: 18, metal: down ? METALS.ember : METALS.bone });
  });
}
