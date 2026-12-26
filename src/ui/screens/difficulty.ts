import { difficulties } from '../../data/difficulties';
import { choices, heading, line, moved } from '../kit';
import type { Screen } from '../types';

export const difficulty = (): Screen => {
  let picked = 0;
  return {
    phase: 'difficulty',
    enter(game) {
      picked = Math.max(0, difficulties.all.findIndex((d) => d.id === game.draft.difficulty));
    },
    input(game, menu) {
      picked = moved(picked, menu, difficulties.all.length);
      if (menu.back) game.go('class');
      else if (menu.confirm) {
        game.draft.difficulty = difficulties.all[picked].id;
        game.startStage();
      }
    },
    draw(_, ctx) {
      heading(ctx, 'HOW HARD?', 60);
      choices(ctx, difficulties.all.map((d) => d.name), picked, 116);
      line(ctx, difficulties.all[picked].about, 176);
    },
  };
};
