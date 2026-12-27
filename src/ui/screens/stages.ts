import { difficulties } from '../../data/difficulties';
import { revolutionName } from '../../data/revolutions';
import { drawText } from '../../render/font';
import { drawForged, METALS } from '../../render/forge';
import { PALETTE } from '../../render/palette';
import { backing, clock, drawPointers, footer, heading, line, MIDDLE, moved, plate } from '../kit';
import { bestKey } from '../readout';
import { isTouched, spot } from '../spots';
import type { Screen } from '../types';

const ROW = { y: 76, step: 33, width: 400 };

/** The stages reached in this Revolution, to walk one again or go on with the next. */
export const stageList = (): Screen => {
  let picked = 0;
  let hard = 0;
  let time = 0;
  return {
    phase: 'stages',
    enter(game) {
      const { reached, next, journey } = game;
      picked = Math.max(0, reached.indexOf(next ?? ''));
      hard = Math.max(0, difficulties.all.findIndex((d) => d.id === journey?.difficulty));
    },
    input(game, menu) {
      const { reached } = game;
      picked = moved(game, picked, menu, reached.length);
      hard = moved(game, hard, { ...menu, pick: null }, difficulties.all.length, 'across');
      if (menu.back) {
        game.emit({ type: 'menuBack' });
        return game.go('title');
      }
      if (!menu.confirm || !reached[picked]) return;
      game.emit({ type: 'menuChosen' });
      game.draftStage(reached[picked], difficulties.all[hard].id);
      if (game.draft.players[1]) game.go('seats');
      else game.setOut();
    },
    update() {
      time++;
    },
    draw(game, ctx) {
      backing(game, ctx, time);
      const { reached, offered, journey } = game;
      const revolution = journey?.revolution ?? 1;
      heading(ctx, 'STAGES', 18);
      line(ctx, revolutionName(revolution), 48, revolution > 1 ? PALETTE.ember : PALETTE.mist);
      const x = MIDDLE - ROW.width / 2;
      offered.forEach((stage, i) => {
        const y = ROW.y + i * ROW.step;
        const at = reached.indexOf(stage.id);
        const on = at >= 0 && at === picked;
        if (at >= 0) spot(ctx, { x, y: y - 8, width: ROW.width, height: 28 }, { pick: at, confirm: on });
        plate(ctx, x, y - 8, ROW.width, 28, on ? PALETTE.gold : '#3a3541', on ? '#211b26' : '#100d14');
        drawForged(ctx, String(i + 1), x + 18, y - 1, { align: 'center', height: 14, metal: on ? METALS.ember : METALS.dull });
        if (at < 0) return drawText(ctx, 'Not reached yet', x + 40, y + 3, { colour: PALETTE.ash });
        drawForged(ctx, stage.name, x + 40, y - 1, { height: 13, metal: on ? METALS.gold : METALS.iron });
        const best = game.save.best[bestKey(stage.id, difficulties.all[hard].id, revolution)];
        const done = journey?.finished.includes(stage.id);
        drawText(ctx, best ? `Best ${clock(best.time)}` : done ? 'Free' : 'New!', x + ROW.width - 14, y + 3, { align: 'right', colour: on ? PALETTE.bone : PALETTE.mist });
      });
      const name = `AS A ${difficulties.all[hard].name.toUpperCase()}`;
      // By touch the foot is higher.
      const low = isTouched(ctx) ? 211 : 218;
      for (const way of ['left', 'right'] as const) spot(ctx, { x: way === 'left' ? 130 : MIDDLE, y: low - 7, width: 110, height: 27 }, { [way]: true });
      drawForged(ctx, name, MIDDLE, low, { align: 'center', height: 13, metal: METALS.ember });
      drawPointers(ctx, name, MIDDLE, low, 13);
      footer(game, ctx, { choose: 'up and down', change: true, confirm: 'walk it', back: 'back' });
    },
  };
};
