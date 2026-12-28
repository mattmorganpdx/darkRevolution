import { classes } from '../../data/classes';
import type { ClassDef } from '../../data/types';
import { drawParagraph, drawText } from '../../render/font';
import { drawForged, METALS } from '../../render/forge';
import { PALETTE, PLAYER_COLOURS } from '../../render/palette';
import type { Ctx } from '../../render/types';
import { drawElf } from '../elf';
import { backing, FOOT, footer, heading, moved, plate } from '../kit';
import { isTouched, spot } from '../spots';
import type { Screen } from '../types';

const CARD = { x: 12, y: 34, width: 111, height: 74, gap: 4 };
const PANEL = { x: 12, y: 114, width: 456, height: 130 };

/** Of a class: its meter's. */
export const colourOf = ({ meter: { colours } }: ClassDef): string => colours?.[1] ?? PALETTE.gold;

/** Each player who is there chooses what their elf is, one after the other. */
export const chooseClass = (): Screen => {
  let player = 0;
  let picked = 0;
  let time = 0;
  const at = (cls: string | undefined) => Math.max(0, classes.all.findIndex((c) => c.id === cls));
  return {
    phase: 'class',
    enter(game) {
      player = 0;
      picked = at(game.draft.players[0]?.cls);
    },
    input(game, menu) {
      const { players } = game.draft;
      picked = moved(game, picked, menu, classes.all.length, 'across');
      if (menu.back) {
        game.emit({ type: 'menuBack' });
        if (player === 0) return game.go('name');
        player--;
        picked = at(players[player]?.cls);
      } else if (menu.confirm) {
        game.emit({ type: 'menuChosen' });
        const who = players[player];
        if (who) who.cls = classes.all[picked].id;
        const next = players[player + 1];
        if (!next) return game.go('difficulty');
        player++;
        picked = at(next.cls);
      }
    },
    update() {
      time++;
    },
    draw(game, ctx) {
      const { players } = game.draft;
      const two = !!players[1];
      backing(game, ctx, time);
      heading(ctx, two ? `${players[player]?.name ?? ''}, CHOOSE A CLASS` : 'CHOOSE A CLASS', 9, { height: 18, metal: player ? METALS.ember : METALS.bone });
      classes.all.forEach((cls, i) => {
        const on = i === picked;
        const x = CARD.x + i * (CARD.width + CARD.gap);
        spot(ctx, { ...CARD, x }, { pick: i });
        plate(ctx, x, CARD.y, CARD.width, CARD.height, on ? colourOf(cls) : '#3a3541', on ? '#2b2330' : '#100d14');
        drawElf(ctx, x + CARD.width / 2 - 2, CARD.y + 55, { colour: player, time: on ? time : 0, scale: 1, cls: cls.id });
        drawForged(ctx, cls.name, x + CARD.width / 2, CARD.y + 60, { align: 'center', height: 10, metal: on ? METALS.gold : METALS.dull });
        // Who has chosen already.
        if (player && players[0]?.cls === cls.id) drawText(ctx, players[0].name, x + CARD.width / 2, CARD.y + 4, { align: 'center', colour: PLAYER_COLOURS[0] });
      });
      drawAbout(ctx, classes.all[picked], player, time);
      footer(game, ctx, { choose: 'left and right', confirm: isTouched(ctx) ? 'go on' : 'choose', back: 'back' });
    },
  };
};

function drawAbout(ctx: Ctx, cls: ClassDef, player: number, time: number): void {
  const { x, y, width } = PANEL;
  const height = isTouched(ctx) ? FOOT.y - 4 - y : PANEL.height;
  const colour = colourOf(cls);
  plate(ctx, x, y, width, height, colour);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 3, y + 3, 100, height - 6);
  ctx.clip();
  drawElf(ctx, x + 50, y + 114, { colour: player, time, cls: cls.id });
  ctx.restore();

  const [left, words] = [x + 108, x + 204];
  let row = y + 8;
  drawText(ctx, cls.about, left, row, { colour: PALETTE.bone });
  row += 15;
  const rows: ReadonlyArray<readonly [label: string, text: string, colour: string]> = [
    [cls.meter.name, cls.fills, colour],
    [`Half: ${cls.spells.lesser.name}`, cls.spells.lesser.about, colour],
    [`Full: ${cls.spells.great.name}`, cls.spells.great.about, colour],
    ['Good', cls.knack.about, '#8fd68a'],
    ['Costs', cls.cost ?? 'Nothing. Good for a first game.', PALETTE.ember],
  ];
  for (const [label, text, shade] of rows) {
    drawText(ctx, label, left, row, { colour: shade });
    row = drawParagraph(ctx, text, words, row, x + width - 8 - words, { colour: PALETTE.bone }) + 5;
  }
}
