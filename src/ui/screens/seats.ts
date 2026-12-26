import { isPad, labelOn, sameDevice } from '../../core/input';
import type { Device } from '../../core/types';
import { drawText } from '../../render/font';
import { drawForged, METALS } from '../../render/forge';
import { PALETTE, PLAYER_COLOURS } from '../../render/palette';
import type { Ctx } from '../../render/types';
import { drawFace } from '../icons';
import { backing, drawKey, drawPrompt, footer, heading, KEY_HEIGHT, keyWidth, line, MIDDLE, plate } from '../kit';
import type { Game, Screen } from '../types';

const CARD = { width: 140, height: 112, y: 78 };
const CARDS = ['left', 'pad', 'right'] as const;
type Card = (typeof CARDS)[number];
const NAMES: Record<Card, string> = { left: 'LEFT KEYS', pad: 'GAMEPAD', right: 'RIGHT KEYS' };
const cardOf = (device: Device): Card => (isPad(device) ? 'pad' : device);

/** With two players: each presses something on what they will play with. */
export const seats = (): Screen => {
  let taken: Device[] = [];
  let time = 0;
  /** Phase it came from: the pause goes back there. */
  let paused = false;
  /** Going on from a Beacon, the second player need not be there today. */
  const mayGoAlone = (game: Game) => !paused && game.draft.beacon !== null && taken.length === 1;
  return {
    phase: 'seats',
    enter(_, from) {
      taken = [];
      paused = from === 'paused';
    },
    input(game, menu) {
      // A gamepad's B is back only once that gamepad has sat down.
      if (menu.back && (!isPad(menu.device) || taken.some((t) => sameDevice(t, menu.device)))) {
        game.emit({ type: 'menuBack' });
        if (taken.length) taken = [];
        else game.go(paused ? 'paused' : 'title');
        return;
      }
      const { device } = menu;
      if (device && taken.length < 2 && !taken.some((t) => sameDevice(t, device))) {
        taken.push(device);
        game.emit({ type: 'menuMoved' });
        return;
      }
      if (!menu.confirm) return;
      if (taken.length < 2 && !mayGoAlone(game)) return;
      game.emit({ type: 'menuChosen' });
      if (taken.length < 2) game.draft.players[1] = null;
      game.seat([taken[0], taken[1] ?? null]);
      if (paused) game.go('paused');
      else if (game.draft.beacon) game.startStage();
      else game.go('name');
    },
    update() {
      time++;
    },
    draw(game, ctx) {
      backing(game, ctx, time);
      heading(ctx, 'WHO PLAYS WITH WHAT?', 18);
      const next = taken.length;
      if (next < 2) {
        const who = (game.state?.players ?? game.draft.players)[next]?.name;
        drawForged(ctx, `PLAYER ${next + 1}: PRESS A BUTTON`, MIDDLE, 52, { align: 'center', height: 14, metal: next ? METALS.ember : METALS.gold });
        if (who && game.draft.beacon) line(ctx, who, 68, PLAYER_COLOURS[next]);
      } else drawForged(ctx, 'READY!', MIDDLE, 52, { align: 'center', height: 16, metal: METALS.gold });
      CARDS.forEach((card, i) => {
        const x = MIDDLE + (i - 1) * (CARD.width + 10) - CARD.width / 2;
        const owners = taken.flatMap((device, player) => (cardOf(device) === card ? [player] : []));
        plate(ctx, x, CARD.y, CARD.width, CARD.height, owners.length ? PLAYER_COLOURS[owners[0]] : '#4a4450', owners.length ? '#211b26' : '#15111a');
        drawText(ctx, NAMES[card], x + CARD.width / 2, CARD.y + 8, { align: 'center', colour: owners.length ? PALETTE.gold : PALETTE.mist });
        if (card === 'pad') drawPad(ctx, x + CARD.width / 2, CARD.y + 46);
        else drawHalf(ctx, card, x + CARD.width / 2, CARD.y + 26);
        owners.forEach((player, at) => {
          const left = x + CARD.width / 2 - 38 * owners.length + at * 76 + 4;
          drawFace(ctx, player, left, CARD.y + 86);
          drawText(ctx, `Player ${player + 1}`, left + 24, CARD.y + 94, { colour: PALETTE.bone });
        });
      });
      if (next === 2) drawPrompt(ctx, ['Press', { key: game.label('confirm') }, 'to go on'], MIDDLE, 212, { align: 'center', colour: PALETTE.gold, lit: true });
      else if (mayGoAlone(game)) drawPrompt(ctx, ['Only one today? Press', { key: game.label('confirm') }], MIDDLE, 212, { align: 'center' });
      else line(ctx, 'Any key on your side will do.', 212, PALETTE.mist);
      footer(game, ctx, { confirm: null, back: next ? 'choose again' : 'back' });
    },
  };
};

/** The keys of one half, as they lie. */
function drawHalf(ctx: Ctx, half: 'left' | 'right', x: number, y: number): void {
  const row = (labels: readonly string[], left: number, top: number, lit = false) => labels.reduce((at, label) => at + drawKey(ctx, label, at, top, lit) + 2, left);
  const step = KEY_HEIGHT + 3;
  const moves = half === 'left' ? ['W', 'A', 'S', 'D'] : ['↑', '←', '↓', '→'];
  const above = (['swap', 'power', 'flask'] as const).map((b) => labelOn(half, b));
  const below = (['light', 'heavy', 'roll'] as const).map((b) => labelOn(half, b));
  const [movesAt, actsAt] = half === 'left' ? [x - 50, x + 8] : [x + 14, x - 50];
  row([moves[0]], movesAt + 13, y);
  row(moves.slice(1), movesAt, y + step);
  row(above, actsAt, y, true);
  row(below, actsAt + 4, y + step, true);
  drawText(ctx, 'move', movesAt + 19, y + step * 2 + 1, { align: 'center', colour: PALETTE.mist });
  drawText(ctx, 'fight', actsAt + 6 + keyWidth('W') * 1.5, y + step * 2 + 1, { align: 'center', colour: PALETTE.mist });
}

function drawPad(ctx: Ctx, x: number, y: number): void {
  const body = '#6d6673';
  const dark = '#262129';
  // Two grips and what joins them, once a pixel up for the light on top.
  for (const [colour, up] of [[PALETTE.mist, 1], [body, 0]] as const) {
    ctx.fillStyle = colour;
    ctx.fillRect(x - 24, y - 15 - up, 48, 20);
    for (const side of [-1, 1]) {
      for (let dy = -15; dy < 22; dy++) {
        const half = dy < 2 ? Math.round(Math.sqrt(17 ** 2 - (dy - 2) ** 2)) : Math.round(17 - (dy - 2) * 0.55);
        const middle = x + side * (24 + Math.max(0, dy - 2) * 0.45);
        ctx.fillRect(Math.round(middle - half), y + dy - up, half * 2, 1);
      }
    }
  }
  ctx.fillStyle = dark;
  ctx.fillRect(x - 26, y - 5, 12, 4);
  ctx.fillRect(x - 22, y - 9, 4, 12);
  ctx.fillRect(x - 5, y - 6, 3, 2);
  ctx.fillRect(x + 2, y - 6, 3, 2);
  for (const [bx, by, colour] of [[20, 2, PALETTE.green], [26, -4, PALETTE.blood], [14, -4, '#3f9fc4'], [20, -10, PALETTE.gold]] as const) {
    ctx.fillStyle = colour;
    ctx.fillRect(x + bx - 2, y + by - 1, 5, 3);
    ctx.fillRect(x + bx - 1, y + by - 2, 3, 5);
  }
}
