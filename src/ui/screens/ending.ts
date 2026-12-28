import { stages } from '../../data/stages';
import { VIEW } from '../../data/tuning';
import { canvasOf } from '../../render/backdrop/sheet';
import { drawFlame, glow } from '../../render/light';
import { PALETTE } from '../../render/palette';
import { dithered, drawLine, fillPolygon, type Vec } from '../../render/pixels';
import { drawBeacon } from '../../render/props/beacon';
import type { Ctx } from '../../render/types';
import { drawElf } from '../elf';
import { clamp01, drawButton, drawPrompt, line, MIDDLE } from '../kit';
import { isTouched, spot } from '../spots';
import type { Game, Screen } from '../types';

/** Steps before anything is heard: somebody is still hitting. */
const LISTENS = 60;
/** The words about the beast, and then what to do. */
const SAYS = 70;
const ASKS = 170;
/** Nobody has to press anything: it takes fire by itself in the end. */
const WAITS = 60 * 12;
/** From the moment the Beacon burns: the others along the shore, the words, the wheel, and on. */
const LIT = { others: 40, says: 60, wheel: 230, asks: 330, ends: 60 * 14 };

const SEA = 150;
const SAND = 196;
const BEACON = { id: 'last', x: 130, z: 24 };

/** The end of the game, before the results: the beast lies still on the shore, the last Beacon is lit, and the wheel turns. */
export const ending = (): Screen => {
  let time = 0;
  /** Steps since the Beacon took fire, or null. */
  let burning: number | null = null;
  /** Light has been let go since it began. */
  let ready = false;
  const light = (game: Game) => {
    burning = 0;
    ready = false;
    game.emit({ type: 'lastBeaconLit' });
  };
  return {
    phase: 'ending',
    enter() {
      time = 0;
      burning = null;
      ready = false;
    },
    input(game, menu) {
      const held = game.held().some((frame, player) => game.hasPlayer(player) && frame.light);
      if (time < LISTENS) return;
      const pressed = menu.confirm || (ready && held);
      if (!held) ready = true;
      if (burning === null) {
        if ((pressed && time > SAYS) || time > WAITS) light(game);
      } else if ((pressed && burning > LIT.asks) || burning > LIT.ends) game.go('results');
    },
    update() {
      time++;
      if (burning !== null) burning++;
    },
    draw(game, ctx) {
      // It is painted on canvases of its own, and where there is no page, as in tests, there are none.
      if (typeof document === 'undefined') return;
      const dawn = burning === null ? 0 : clamp01(burning / 160);
      // Somebody whose game is older than one of the stages has still to walk that one.
      const { next } = game;
      const turns = !next || next === 'wheel';
      ctx.drawImage(shore(), 0, 0);
      paintSea(ctx, time);
      // Beacons far along the shore, one after another.
      [[52, 141], [96, 136], [24, 146], [128, 132]].forEach(([x, y], i) => {
        const since = burning === null ? 0 : burning - LIT.others - i * 34;
        if (since <= 0) return;
        glow(ctx, x, y - 2, 12, '#f0d596', 0.7 * clamp01(since / 20));
        drawFlame(ctx, x, y, 5, time + i * 9, 'holy');
      });
      if (burning !== null) {
        if (turns) paintWheel(ctx, BEACON.x, VIEW.height - 12 - BEACON.z - 64, burning);
        glow(ctx, BEACON.x, 170, 200, '#f0d596', 0.45 * dawn);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(240, 190, 120, ${(0.12 * dawn).toFixed(3)})`;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        ctx.restore();
      }
      drawBeacon({ ctx, camera: { x: 0, shakeX: 0, shakeY: 0 }, time }, BEACON, burning !== null);
      [0, 1].filter((player) => game.hasPlayer(player)).forEach((player) =>
        drawElf(ctx, player ? BEACON.x + 46 : BEACON.x - 46, 246 - player * 4, { colour: game.state?.players[player]?.colour ?? player, time, scale: 1, facing: player ? -1 : 1, weapon: 'sword', gifts: game.giftsOf(player), cls: game.state?.players[player]?.cls }));
      // By touch, anywhere will do, and a button says what for.
      spot(ctx, { x: 0, y: 0, width: VIEW.width, height: VIEW.height }, { confirm: true });
      const touch = isTouched(ctx);
      if (burning === null) {
        if (time > SAYS) line(ctx, 'The beast lies still.', 24);
        if (time > ASKS && touch) drawButton(ctx, 'LIGHT THE LAST BEACON', MIDDLE - 115, 38, 230, 27, { confirm: true }, { picked: true });
        else if (time > ASKS) drawPrompt(ctx, [{ key: game.label('light') }, 'LIGHT THE LAST BEACON'], MIDDLE, 42, { align: 'center', colour: PALETTE.gold, lit: Math.floor(time / 20) % 2 === 0 });
      } else {
        if (burning > LIT.says) line(ctx, 'The last Beacon burns. Nobody pays the Crown now.', 24, PALETTE.gold);
        if (burning > LIT.wheel) line(ctx, turns ? 'But the road is a wheel, and the wheel turns.' : `But one road is not free yet: ${stages.get(next).name}.`, 38);
        if (burning > LIT.asks && touch) drawButton(ctx, 'GO ON', VIEW.width - 102, 240, 96, 27, { confirm: true }, { picked: true });
        else if (burning > LIT.asks) drawPrompt(ctx, [{ key: game.label('confirm') }, 'go on'], MIDDLE, 254, { align: 'center', colour: PALETTE.mist });
      }
      // Out of the dark of the mountain.
      const dark = 1 - clamp01(time / 60);
      if (dark > 0) {
        ctx.fillStyle = `rgba(8, 5, 9, ${dark.toFixed(3)})`;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      }
    },
  };
};

const DAWN = ['#1c1530', '#2c1c40', '#46264a', '#6b3350', '#96434c', '#c4603f', '#e8883f', '#f6b45c'];
let painted: HTMLCanvasElement | null = null;

/** All that does not move: the sky before sunrise, the beach, and the beast along it. */
function shore(): HTMLCanvasElement {
  if (painted) return painted;
  const ctx = canvasOf(VIEW.width, VIEW.height);
  for (let y = 0; y < SEA; y++) for (let x = 0; x < VIEW.width; x += 2) {
    const at = (y / SEA) ** 1.3 * (DAWN.length - 1);
    const i = Math.floor(at) + (dithered(x >> 1, y, at % 1) ? 1 : 0);
    ctx.fillStyle = DAWN[Math.min(DAWN.length - 1, i)];
    ctx.fillRect(x, y, 2, 1);
  }
  // Half the sun, on the edge of the sea.
  for (let dy = -20; dy < 0; dy++) {
    const half = Math.round(Math.sqrt(400 - dy * dy));
    ctx.fillStyle = dy < -8 ? '#ffd890' : '#fff0c0';
    ctx.fillRect(70 - half, SEA + dy, half * 2, 1);
  }
  fillPolygon(ctx, [[0, SEA], [0, 146], [30, 145], [58, 140], [92, 135], [122, 131], [150, 136], [176, 146], [200, SEA]], '#2a1c34');
  ctx.fillStyle = '#3d2a4a';
  ctx.fillRect(0, SEA, VIEW.width, SAND - SEA);
  ctx.fillStyle = '#17111c';
  ctx.fillRect(0, SAND, VIEW.width, VIEW.height - SAND);
  for (let i = 0; i < 130; i++) {
    ctx.fillStyle = i % 4 ? '#241a2a' : '#4a3038';
    ctx.fillRect((i * 97) % VIEW.width, SAND + 4 + ((i * 53) % 70), 3 + (i % 5) * 3, 1);
  }
  paintBeast(ctx);
  return (painted = ctx.canvas);
}

/** A mountain that was walking yesterday: on its side along the beach, its jaw open on the sand. The sun is behind it. */
function paintBeast(ctx: Ctx): void {
  const HIDE = '#120d17';
  const RIM = '#d8743e';
  const back: Vec[] = [[250, 176], [276, 158], [304, 128], [340, 96], [384, 74], [430, 68], [482, 78]];
  // Spines down its back, and none of them glows.
  for (let i = 0; i < back.length - 1; i++) for (const t of [0.15, 0.55, 0.9]) {
    const [x, y] = [back[i][0] + (back[i + 1][0] - back[i][0]) * t, back[i][1] + (back[i + 1][1] - back[i][1]) * t];
    const tall = 9 + 16 * Math.sin(((i + t) / (back.length - 1)) * Math.PI);
    fillPolygon(ctx, [[x - 7, y + 5], [x - 5 - tall * 0.2, y - tall], [x + 7, y + 3]], '#1c1522');
    drawLine(ctx, [x - 6, y + 2], [x - 5 - tall * 0.2, y - tall], RIM);
  }
  fillPolygon(ctx, [...back, [482, 226], [300, 224], [262, 210]], HIDE);
  back.slice(1).forEach((to, i) => drawLine(ctx, back[i], to, RIM));
  // The head: a brow, an eye that is shut, and both jaws, wide enough to walk into.
  fillPolygon(ctx, [[214, 184], [252, 180], [300, 184], [330, 206], [300, 226], [214, 222]], '#050306');
  fillPolygon(ctx, [[330, 126], [286, 130], [252, 144], [222, 164], [212, 178], [216, 187], [252, 184], [296, 190], [340, 214], [360, 170]], '#17111d');
  fillPolygon(ctx, [[208, 230], [222, 219], [262, 219], [306, 210], [352, 226], [300, 238], [232, 238]], '#17111d');
  for (const [a, b] of [[[330, 125], [286, 129]], [[286, 129], [252, 143]], [[252, 143], [222, 163]], [[222, 163], [212, 177]], [[208, 229], [222, 218]], [[222, 218], [262, 218]]] as Array<[Vec, Vec]>) drawLine(ctx, a, b, RIM);
  drawLine(ctx, [262, 158], [278, 155], '#8a4650');
  drawLine(ctx, [264, 160], [280, 157], '#3a2230');
  drawLine(ctx, [222, 172], [226, 171], '#8a4650');
  for (const x of [217, 229, 241, 254, 268]) fillPolygon(ctx, [[x, 184], [x + 9, 184], [x + 4, 197]], '#b9ad9c');
  for (const x of [222, 235, 248, 261]) fillPolygon(ctx, [[x, 221], [x + 8, 221], [x + 3, 209]], '#8f8579');
  // A foot as large as a house, on its side.
  fillPolygon(ctx, [[336, 190], [376, 178], [404, 196], [396, 226], [330, 228], [320, 214]], '#1a1420');
  drawLine(ctx, [336, 189], [376, 177], '#5a3040');
  for (const [x, y] of [[322, 214], [334, 222], [348, 225]]) fillPolygon(ctx, [[x, y - 4], [x + 12, y - 2], [x - 6, y + 7]], '#8a7f88');
  // The broken chain that led out of its mouth.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#3b3440' : '#8a8494';
    ctx.fillRect(206 - i * 5, 233 + Math.round(Math.sin(i * 1.1) * 2), 4, 2);
  }
}

function paintSea(ctx: Ctx, time: number): void {
  for (let i = 0; i < 46; i++) {
    const y = SEA + 1 + ((i * 29) % (SAND - SEA - 2));
    const near = (y - SEA) / (SAND - SEA);
    const sway = Math.sin(time / 34 + i * 1.7) * (3 + 6 * near);
    const long = 3 + 12 * near * Math.abs(Math.sin(time / 50 + i));
    const x = ((i * 71) % 220) + sway;
    const under = Math.abs(x - 70) < 18 + 20 * near;
    ctx.fillStyle = under ? '#ffd07a' : i % 3 ? '#4d3450' : '#8a4a50';
    // The beast lies in front of it.
    if (x > 0 && x + long < 208) ctx.fillRect(Math.round(x), y, Math.round(long), 1);
  }
  // The last of a wave runs up the sand.
  const runs = Math.sin(time / 60) * 5;
  ctx.fillStyle = '#c99a86';
  for (let x = 0; x < 210; x += 3) ctx.fillRect(x, Math.round(SAND + 1 + runs + Math.sin(x / 17) * 2), 3, 1);
}

/** A wheel of light round the flame, that begins to turn. */
function paintWheel(ctx: Ctx, x: number, y: number, since: number): void {
  const t = clamp01((since - LIT.wheel) / 90);
  if (t <= 0) return;
  const r = 30 + 36 * t;
  const turn = (since - LIT.wheel) ** 1.25 / 260;
  ctx.save();
  ctx.globalAlpha = 0.75 * t;
  for (const [by, colour] of [[0, '#f0d596'], [4, '#b0793f']] as const) {
    ctx.fillStyle = colour;
    for (let i = 0; i < 260; i++) {
      const a = (i / 260) * Math.PI * 2;
      ctx.fillRect(Math.round(x + Math.cos(a) * (r - by)), Math.round(y + Math.sin(a) * (r - by)), 2, 2);
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = turn + (i / 8) * Math.PI * 2;
    const at = (far: number): Vec => [x + Math.cos(a) * far, y + Math.sin(a) * far];
    drawLine(ctx, at(18), at(r - 4), '#d2a558');
    const [px, py] = at(r + 3);
    ctx.fillStyle = '#fff0c0';
    ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 3, 3);
  }
  ctx.restore();
}
