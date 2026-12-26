import { PALETTE } from '../../render/palette';
import { dim, heading, line } from '../kit';
import type { Screen } from '../types';

export const fallen = (): Screen => ({
  phase: 'fallen',
  input(game, menu) {
    if (menu.confirm) game.returnToBeacon();
    else if (menu.back) game.go('title');
  },
  draw(game, ctx) {
    dim(ctx);
    heading(ctx, 'YOU FELL', 100, 4, PALETTE.blood);
    line(ctx, `${game.label('confirm')} TO GET UP`, 160, PALETTE.bone);
  },
});
