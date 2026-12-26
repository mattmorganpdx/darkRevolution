import { drawHud } from '../hud';
import { choices, dim, heading, line, moved } from '../kit';
import type { Screen } from '../types';

export const paused = (): Screen => {
  let picked = 0;
  const items = (two: boolean) => ['GO ON', ...(two ? ['PLAYER 2 LEAVES'] : []), 'LEAVE THE ROAD'];
  return {
    phase: 'paused',
    enter() {
      picked = 0;
    },
    input(game, menu) {
      const all = items(game.hasPlayer(1));
      picked = moved(picked, menu, all.length);
      if (menu.pause) return game.go('stage');
      if (!menu.confirm) return;
      if (all[picked] === 'LEAVE THE ROAD') return game.go('title');
      if (all[picked] === 'PLAYER 2 LEAVES') game.leave(1);
      game.go('stage');
    },
    draw(game, ctx) {
      drawHud(game, ctx);
      dim(ctx);
      heading(ctx, 'PAUSED', 60);
      choices(ctx, items(game.hasPlayer(1)), picked, 110);
      game.state?.players.forEach((slot, player) => {
        if (slot.joined) line(ctx, `${slot.name}: MOVE ${game.label('move', player)}  LIGHT ${game.label('light', player)}`, 190 + player * 14);
      });
    },
  };
};
