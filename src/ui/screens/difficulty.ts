import { difficulties } from '../../data/difficulties';
import type { DifficultyDef } from '../../data/types';
import { drawParagraph, drawText } from '../../render/font';
import { drawForged, METALS } from '../../render/forge';
import { PALETTE } from '../../render/palette';
import { drawGetUp, drawSpark } from '../icons';
import { backing, clock, footer, heading, MIDDLE, moved, plate } from '../kit';
import { bestKey } from '../readout';
import { spot } from '../spots';
import type { Screen } from '../types';

const CARD = { width: 196, height: 150, y: 62 };

/** What a difficulty means for whoever picks it, after its own line. */
const foes = (d: DifficultyDef) => (d.enemyWindup > 1 ? 'More foes, but they are slow and wait their turn.' : 'Foes are strong and quick, and come two at a time.');
const sparks = (d: DifficultyDef) => (d.dropsSparks ? 'You drop your Sparks when you fall.' : 'You keep your Sparks.');

export const difficulty = (): Screen => {
  let picked = 0;
  let time = 0;
  return {
    phase: 'difficulty',
    enter(game) {
      picked = Math.max(0, difficulties.all.findIndex((d) => d.id === game.draft.difficulty));
    },
    input(game, menu) {
      picked = moved(game, picked, { ...menu, left: menu.left || menu.up, right: menu.right || menu.down }, difficulties.all.length, 'across');
      if (menu.back) {
        game.emit({ type: 'menuBack' });
        game.go('class');
      } else if (menu.confirm) {
        game.emit({ type: 'menuChosen' });
        game.draft.difficulty = difficulties.all[picked].id;
        game.startStage();
      }
    },
    update() {
      time++;
    },
    draw(game, ctx) {
      backing(game, ctx, time);
      heading(ctx, 'HOW HARD?', 18);
      difficulties.all.forEach((d, i) => {
        const on = i === picked;
        const x = MIDDLE + (i ? 8 : -8 - CARD.width);
        const y = CARD.y - (on ? 4 : 0);
        // The first touch picks it, to be read. The next begins.
        spot(ctx, { x, y, width: CARD.width, height: CARD.height }, { pick: i, confirm: on });
        plate(ctx, x, y, CARD.width, CARD.height, on ? PALETTE.gold : '#3a3541', on ? '#211b26' : '#100d14');
        drawForged(ctx, d.name, x + CARD.width / 2, y + 12, { align: 'center', height: 24, metal: on ? METALS.ember : METALS.dull });
        const colour = on ? PALETTE.bone : PALETTE.ash;
        const wide = CARD.width - 28;
        let at = drawParagraph(ctx, d.about, x + 14, y + 50, wide, { colour }) + 5;
        at = drawParagraph(ctx, foes(d), x + 14, at, wide, { colour }) + 5;
        drawSpark(ctx, x + 14, at);
        drawParagraph(ctx, sparks(d), x + 25, at, wide - 11, { colour });
        for (let up = 0; up < d.getUps; up++) drawGetUp(ctx, x + CARD.width / 2 - d.getUps * 6 + up * 12 + 3, y + CARD.height - 16, on);
        const best = game.save.best[bestKey(game.draft.stage, d.id)];
        if (best) drawText(ctx, `Best time ${clock(best.time)}`, x + CARD.width / 2, CARD.y + CARD.height + 8, { align: 'center', colour: on ? PALETTE.gold : PALETTE.ash, shadow: PALETTE.soot });
      });
      footer(game, ctx, { choose: 'left and right', confirm: 'begin', back: 'back' });
    },
  };
};
