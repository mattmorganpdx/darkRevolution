import { drawHud } from '../hud';
import type { Screen } from '../types';

export const stage = (): Screen => ({
  phase: 'stage',
  input(game, menu) {
    if (menu.pause) game.go('paused');
    else if (menu.join && !game.hasPlayer(1)) game.join(menu.join);
  },
  update(game) {
    // The step that ends it leads elsewhere, and so may `input`.
    if (game.phase === 'stage') game.stepSim();
  },
  draw: drawHud,
});
