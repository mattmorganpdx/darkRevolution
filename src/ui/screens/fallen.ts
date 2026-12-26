import { difficulties } from '../../data/difficulties';
import { METALS } from '../../render/forge';
import { PALETTE } from '../../render/palette';
import { drawBand } from '../banner';
import { isTouched } from '../spots';
import { choices, clamp01, dim, footer, line, moved } from '../kit';
import { sparksLost } from '../readout';
import type { Game, Screen } from '../types';

const ITEMS = ['GET UP', 'GIVE UP'];
/** Steps before the words are all there, and before a key does anything: somebody is still hitting them. */
const COMES = 50;
const LISTENS = 35;

/** What the fall cost, in words. */
function cost(game: Game): string {
  const { state } = game;
  if (!state) return '';
  const lost = sparksLost(state);
  if (lost) return `You dropped ${lost} Sparks. Go back and get them!`;
  if (!state.sparks) return 'You had no Sparks to lose.';
  return difficulties.get(state.difficulty).dropsSparks ? `You still have ${state.sparks} Sparks.` : `Your ${state.sparks} Sparks are safe.`;
}

export const fallen = (): Screen => {
  let picked = 0;
  let time = 0;
  return {
    phase: 'fallen',
    enter() {
      picked = time = 0;
    },
    input(game, menu) {
      if (time < LISTENS) return;
      picked = moved(game, picked, menu, ITEMS.length);
      if (!menu.confirm) return;
      game.emit({ type: 'menuChosen' });
      if (picked === 0) game.returnToBeacon();
      else game.go('title');
    },
    update() {
      time++;
    },
    draw(game, ctx) {
      const strength = clamp01(time / COMES);
      dim(ctx, 0.66 * strength);
      drawBand(ctx, { text: 'YOU FELL', metal: METALS.blood }, 66, strength, 44);
      if (strength < 1) return;
      line(ctx, cost(game), 134);
      line(ctx, game.state?.stage.beacon ? 'The Beacon still burns. You go back to it.' : 'You go back to the start of the road.', 148, PALETTE.mist);
      choices(ctx, ITEMS, picked, 176, { step: isTouched(ctx) ? 32 : 22 });
      footer(game, ctx, { choose: 'up and down' });
    },
  };
};
