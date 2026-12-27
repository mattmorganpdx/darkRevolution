import { difficulties } from '../../data/difficulties';
import { stages } from '../../data/stages';
import { weapons } from '../../data/weapons';
import { drawText } from '../../render/font';
import { drawForged, measureForged, METALS } from '../../render/forge';
import { PALETTE, PLAYER_COLOURS } from '../../render/palette';
import { drawBand } from '../banner';
import { drawFace, drawWeapon } from '../icons';
import { isTouched } from '../spots';
import { choices, clock, dim, footer, line, MIDDLE, moved, plate } from '../kit';
import type { Game, Screen } from '../types';

const GO_ON = 'GO ON';
const TITLE = 'TITLE';
const AGAIN = difficulties.all.map((d) => `AGAIN AS ${d.name.toUpperCase()}`);
/** On to the next stage; or, where the road is not made any further, this one again. */
const items = (game: Game) => (game.next ? [GO_ON, TITLE] : [...AGAIN, TITLE]);

function onward({ next }: Game): string {
  if (next === 'wheel') return 'The wheel turns. The road begins again, and it is harder.';
  return next ? `Next: ${stages.get(next).name}.` : 'The road goes on. More of it is on its way.';
}
const LISTENS = 40;

export const results = (): Screen => {
  let picked = 0;
  let time = 0;
  return {
    phase: 'results',
    enter(game) {
      picked = game.next ? 0 : Math.max(0, difficulties.all.findIndex((d) => d.id === game.state?.difficulty));
      time = 0;
    },
    input(game, menu) {
      if (time < LISTENS) return;
      const all = items(game);
      picked = moved(game, picked, menu, all.length, 'across');
      if (!menu.confirm) return;
      game.emit({ type: 'menuChosen' });
      if (all[picked] === TITLE) return game.go('title');
      if (all[picked] === GO_ON) game.draftNext();
      else game.draftStage(game.state!.stage.id, difficulties.all[picked].id);
      game.startStage();
    },
    update() {
      time++;
    },
    draw(game, ctx) {
      dim(ctx, 0.72);
      drawBand(ctx, { text: 'THE ROAD IS FREE', metal: METALS.gold }, 16, 1, 28);
      const card = game.results();
      if (!card || !game.state) return;
      line(ctx, `${stages.get(game.state.stage.id).name}, as a ${difficulties.get(game.state.difficulty).name}`, 52, PALETTE.mist);
      const x = 60;
      plate(ctx, x, 66, 360, 118);
      const numbers = [['time', 'TIME', clock(card.time)], ['falls', 'FALLS', String(card.falls)], ['combo', 'BEST COMBO', String(card.combo)], ['sparks', 'SPARKS', String(card.sparks)]] as const;
      numbers.forEach(([key, name, value], i) => {
        const at = x + 45 + i * 90;
        drawText(ctx, name, at, 75, { align: 'center', colour: PALETTE.mist });
        const best = game.records.includes(key);
        drawForged(ctx, value, at, 88, { align: 'center', height: 20, metal: best ? METALS.ember : METALS.bone });
        if (best) drawText(ctx, 'New best!', at, 113, { align: 'center', colour: PALETTE.gold });
      });
      ctx.fillStyle = '#3a3541';
      ctx.fillRect(x + 12, 125, 336, 1);
      const wide = 360 / card.players.length;
      card.players.forEach((who, i) => {
        const left = x + i * wide + (card.players.length === 1 ? 90 : 12);
        drawFace(ctx, who.colour, left, 132);
        drawText(ctx, who.name, left + 26, 134, { colour: PLAYER_COLOURS[who.colour] });
        drawText(ctx, `Combo ${who.combo}   Falls ${who.falls}`, left + 26, 146, { colour: PALETTE.bone });
        if (!who.weapon) return;
        drawWeapon(ctx, who.weapon, left, 157, 'large');
        drawText(ctx, `Liked the ${weapons.get(who.weapon).name} best`, left + 54, 164, { colour: PALETTE.mist });
      });
      line(ctx, onward(game), 194, PALETTE.gold);
      const all = items(game);
      const widths = all.map((item) => measureForged(item, { height: 12 }));
      const gap = isTouched(ctx) ? 50 : 42;
      let at = MIDDLE - (widths.reduce((a, b) => a + b, 0) + gap * (all.length - 1)) / 2;
      all.forEach((item, i) => {
        choices(ctx, [item], i === picked ? 0 : 1, 216, { x: Math.round(at + widths[i] / 2), height: 12, from: i });
        at += widths[i] + gap;
      });
      footer(game, ctx, { choose: 'left and right' });
    },
  };
};
