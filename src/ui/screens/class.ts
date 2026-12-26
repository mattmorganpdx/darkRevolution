import { classes } from '../../data/classes';
import { PALETTE } from '../../render/palette';
import { heading, line } from '../kit';
import type { Screen } from '../types';

export const chooseClass = (): Screen => ({
  phase: 'class',
  input(game, menu) {
    if (menu.back) game.go('name');
    else if (menu.confirm) {
      for (const who of game.draft.players) if (who) who.cls = classes.all[0].id;
      game.go('difficulty');
    }
  },
  draw(game, ctx) {
    const [cls] = classes.all;
    heading(ctx, 'CLASS', 60);
    heading(ctx, cls.name, 110, 2, PALETTE.gold);
    line(ctx, cls.about, 140);
    line(ctx, 'THREE MORE WILL COME LATER', 164, PALETTE.ash);
    line(ctx, game.label('confirm'), 200, PALETTE.bone);
  },
});
