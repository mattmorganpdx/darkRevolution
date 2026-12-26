import type { Options } from '../../core/types';
import { drawText } from '../../render/font';
import { drawForged, METALS } from '../../render/forge';
import { PALETTE } from '../../render/palette';
import { backing, clamp01, footer, heading, moved, plate } from '../kit';
import { isTouched, spot } from '../spots';
import type { Screen } from '../types';

interface Row {
  name: string;
  /** What it is set to: 0 to 1 for a bar, or a word. */
  shown(options: Readonly<Options>): number | string;
  turn(options: Readonly<Options>, by: 1 | -1): Options;
}

const volume = (name: string, which: 'music' | 'effects'): Row => ({
  name,
  shown: (o) => o.volume[which],
  turn: (o, by) => ({ ...o, volume: { ...o.volume, [which]: clamp01(Math.round(o.volume[which] * 10 + by) / 10) } }),
});
/** A choice among words, round and round. */
const among = <T>(name: string, all: ReadonlyArray<readonly [string, T]>, get: (o: Readonly<Options>) => T, set: (value: T) => Partial<Options>): Row => {
  const at = (o: Readonly<Options>) => Math.max(0, all.findIndex(([, value]) => value === get(o)));
  return { name, shown: (o) => all[at(o)][0], turn: (o, by) => ({ ...o, ...set(all[(at(o) + by + all.length) % all.length][1]) }) };
};

export const OPTION_ROWS: readonly Row[] = [
  volume('MUSIC', 'music'),
  volume('SOUNDS', 'effects'),
  among('SCREEN SHAKE', [['Full', 1], ['Less', 0.5], ['None', 0]], (o) => o.shake, (shake) => ({ shake })),
  among('FLASHING', [['Full', false], ['Less', true]], (o) => o.lessFlashing, (lessFlashing) => ({ lessFlashing })),
];

export const options = (): Screen => {
  let picked = 0;
  let time = 0;
  return {
    phase: 'options',
    enter() {
      picked = 0;
    },
    input(game, menu) {
      picked = moved(game, picked, menu, OPTION_ROWS.length);
      const by = Number(menu.right) - Number(menu.left);
      if (by) {
        game.setOptions(OPTION_ROWS[picked].turn(game.options, by > 0 ? 1 : -1));
        game.emit({ type: 'menuMoved' });
      }
      if (!menu.back && !menu.confirm) return;
      game.emit({ type: 'menuBack' });
      game.go(game.state ? 'paused' : 'title');
    },
    update() {
      time++;
    },
    draw(game, ctx) {
      backing(game, ctx, time);
      heading(ctx, 'OPTIONS', 24);
      plate(ctx, 80, 66, 320, 150);
      OPTION_ROWS.forEach((row, i) => {
        const on = i === picked;
        const y = 82 + i * 32;
        if (on) {
          ctx.fillStyle = '#2b2330';
          ctx.fillRect(84, y - 8, 312, 30);
        }
        drawForged(ctx, row.name, 98, y, { metal: on ? METALS.ember : METALS.iron });
        const shown = row.shown(game.options);
        const colour = on ? PALETTE.gold : PALETTE.mist;
        if (typeof shown === 'number') {
          for (let n = 0; n < 10; n++) {
            const tall = 4 + n;
            ctx.fillStyle = n < Math.round(shown * 10) ? colour : '#3a3541';
            ctx.fillRect(262 + n * 9, y + 14 - tall, 6, tall);
          }
        } else drawText(ctx, shown, 306, y, { align: 'center', scale: 2, colour });
        for (const [x, arrow, press] of [[249, '<', { left: true }], [364, '>', { right: true }]] as const) {
          const down = spot(ctx, { x: x < 300 ? 200 : 306, y: y - 9, width: 100, height: 32 }, { pick: i, ...press });
          if (on || isTouched(ctx)) drawText(ctx, arrow, x, y, { scale: 2, colour: down ? PALETTE.gold : PALETTE.ember });
        }
      });
      footer(game, ctx, { choose: 'up and down', change: true, confirm: null, back: 'done' });
    },
  };
};
