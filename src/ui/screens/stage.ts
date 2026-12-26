import type { Screen } from '../types';

/** Steps before anybody can join: Enter has just been pressed to get here, and by some more than once. */
const LISTENS = 30;

/** The road itself. `src/game.ts` draws the HUD over it. */
export const stage = (): Screen => {
  let time = 0;
  return {
    phase: 'stage',
    enter() {
      time = 0;
    },
    input(game, menu) {
      if (menu.pause) game.go('paused');
      else if (menu.join && time >= LISTENS && !game.hasPlayer(1)) game.join(menu.join);
    },
    update(game) {
      time++;
      // The step that ends it leads elsewhere, and so may `input`.
      if (game.phase === 'stage') game.stepSim();
    },
    draw() {},
  };
};
