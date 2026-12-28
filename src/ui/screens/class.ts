import { classes } from '../../data/classes';
import { drawParagraph, drawText } from '../../render/font';
import { drawForged, METALS } from '../../render/forge';
import { PALETTE } from '../../render/palette';
import type { Ctx } from '../../render/types';
import { drawElf } from '../elf';
import { backing, footer, heading, plate } from '../kit';
import { isTouched } from '../spots';
import type { Screen } from '../types';

/** Places covered with a cloth, for classes to come. */
const TO_COME = 3;

export const chooseClass = (): Screen => {
  let time = 0;
  return {
    phase: 'class',
    input(game, menu) {
      if (menu.back) {
        game.emit({ type: 'menuBack' });
        game.go('name');
      } else if (menu.confirm) {
        game.emit({ type: 'menuChosen' });
        for (const who of game.draft.players) if (who) who.cls = classes.all[0].id;
        game.go('difficulty');
      }
    },
    update() {
      time++;
    },
    draw(game, ctx) {
      const [cls] = classes.all;
      const two = !!game.draft.players[1];
      backing(game, ctx, time);
      heading(ctx, 'CHOOSE A CLASS', 14);
      plate(ctx, 20, 50, 254, isTouched(ctx) ? 184 : 188, PALETTE.gold);
      // The words stand clear of his weapons.
      drawDawn(ctx, two ? 82 : 70, 130, time, game.options.lessFlashing);
      drawElf(ctx, two ? 65 : 70, 178, { colour: 0, time });
      if (two) drawElf(ctx, 97, 178, { colour: 1, time });
      const left = two ? 163 : 137;
      drawForged(ctx, cls.name, left, 60, { height: 20, metal: METALS.gold });
      const wide = 266 - left;
      const y = drawParagraph(ctx, cls.about, left, 86, wide, { colour: PALETTE.bone });
      drawText(ctx, cls.spells.great.name, left, y + 6, { colour: PALETTE.gold });
      drawParagraph(ctx, cls.spells.great.about, left, y + 18, wide, { colour: PALETTE.bone });
      const low = y + (two ? 68 : 62);
      drawText(ctx, cls.spells.lesser.name, left, low, { colour: PALETTE.gold });
      drawParagraph(ctx, cls.spells.lesser.about, left, low + 12, wide, { colour: PALETTE.bone });
      const friend = isTouched(ctx) ? 202 : 206;
      drawText(ctx, 'Good friend', 34, friend, { colour: PALETTE.gold });
      drawParagraph(ctx, cls.knack.about, 34, friend + 12, 226, { colour: PALETTE.bone });
      for (let i = 0; i < TO_COME; i++) drawCovered(ctx, 288 + i * 60, 50, 52, 170, i);
      drawText(ctx, 'More will come.', 374, 229, { align: 'center', colour: PALETTE.bone, shadow: PALETTE.soot });
      footer(game, ctx, { confirm: isTouched(ctx) ? 'go on' : 'choose', back: 'back' });
    },
  };
};

/** Light behind the elf. */
function drawDawn(ctx: Ctx, x: number, y: number, time: number, still: boolean): void {
  const breath = still ? 0 : Math.sin(time / 40) * 2;
  for (const [r, colour] of [[40, '#2b2320'], [32, '#4a3828'], [23, '#7a5a38']] as const) {
    const radius = r + breath;
    ctx.fillStyle = colour;
    for (let dy = -Math.floor(radius); dy <= radius; dy++) {
      const half = Math.round(Math.sqrt(radius ** 2 - dy ** 2));
      ctx.fillRect(x - half, y + dy, half * 2, 1);
    }
  }
}

/** Somebody under a cloth: a shape with folds, and a question mark. */
function drawCovered(ctx: Ctx, x: number, y: number, width: number, height: number, seed: number): void {
  plate(ctx, x, y, width, height, '#3a3541', '#100d14');
  const middle = x + width / 2;
  for (let row = 0; row < 106; row++) {
    const half = Math.round(row < 14 ? 4 + Math.sqrt(row) * 2.2 : row < 26 ? 12 + (row - 14) * 0.5 : 18 + (row - 26) * 0.035);
    const top = y + 52 + row;
    ctx.fillStyle = '#332c3a';
    ctx.fillRect(middle - half, top, half * 2, 1);
    ctx.fillStyle = '#4a4153';
    ctx.fillRect(middle - half, top, 2, 1);
    if (row > 22) {
      ctx.fillStyle = '#231d29';
      for (const fold of [-9, 1, 10]) ctx.fillRect(middle + fold + Math.round(Math.sin(row / 19 + seed + fold) * 2), top, 2, 1);
    }
  }
  drawForged(ctx, '?', middle, y + 16, { align: 'center', height: 24, metal: METALS.dull });
}
