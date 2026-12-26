import { PALETTE } from '../../render/palette';
import { dim, heading, line } from '../kit';
import type { Screen } from '../types';

export const results = (): Screen => ({
  phase: 'results',
  input(game, menu) {
    if (menu.confirm) game.go('title');
  },
  draw(game, ctx) {
    dim(ctx);
    heading(ctx, 'THE ROAD IS FREE', 70, 3, PALETTE.gold);
    const { state } = game;
    if (state) {
      const seconds = Math.floor(state.step / 60);
      line(ctx, `TIME ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`, 120, PALETTE.bone);
      line(ctx, `FALLS ${state.players.reduce((sum, p) => sum + p.tally.falls, 0)}`, 136, PALETTE.bone);
    }
    line(ctx, 'THE ROAD GOES ON.', 170);
    line(ctx, `${game.label('confirm')} TO PLAY AGAIN`, 190);
  },
});
