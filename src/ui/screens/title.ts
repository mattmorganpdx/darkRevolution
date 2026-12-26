import { PALETTE } from '../../render/palette';
import { heading, line } from '../kit';
import type { Screen } from '../types';

// PLACEHOLDER, as are all the screens here: each works, and none is dressed. Screens and HUD (M1) makes them.
export const title = (): Screen => ({
  phase: 'title',
  input(game, menu) {
    if (menu.join) game.join(menu.join);
    if (menu.confirm) game.go('name');
  },
  draw(game, ctx) {
    heading(ctx, 'DARK REVOLUTION', 80, 4, PALETTE.ember);
    line(ctx, `${game.label('confirm')} TO BEGIN`, 160, PALETTE.bone);
    line(ctx, game.hasPlayer(1) ? 'TWO PLAYERS' : 'PLAYER 2: ENTER ON THE NUMBER PAD, OR JOIN ON THE ROAD', 184);
  },
});
