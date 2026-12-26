import { VIEW } from '../data/tuning';
import { drawText } from '../render/font';
import { PALETTE, PLAYER_COLOURS } from '../render/palette';
import type { Ctx } from '../render/types';
import { elfOf } from '../sim';
import type { Game } from './types';

const WIDE = 120;

/** PLACEHOLDER: a name and a health bar for each player. Screens and HUD (M1) draws the rest of GDD §8. */
export function drawHud(game: Game, ctx: Ctx): void {
  const { state } = game;
  if (!state) return;
  state.players.forEach((slot, player) => {
    const right = player === 1;
    const x = right ? VIEW.width - 8 - WIDE : 8;
    if (!slot.joined) {
      drawText(ctx, `PLAYER ${player + 1}: ${game.label('join', player)}`, VIEW.width - 8, 8, { align: 'right', colour: PALETTE.ash });
      return;
    }
    const elf = elfOf(state, player);
    if (!elf) return;
    drawText(ctx, slot.name, right ? VIEW.width - 8 : 8, 6, { align: right ? 'right' : 'left', colour: PALETTE.bone, shadow: PALETTE.soot });
    ctx.fillStyle = PALETTE.soot;
    ctx.fillRect(x - 1, 15, WIDE + 2, 8);
    ctx.fillStyle = PLAYER_COLOURS[slot.colour];
    ctx.fillRect(x, 16, Math.ceil((WIDE * elf.health) / elf.maxHealth), 6);
  });
}
