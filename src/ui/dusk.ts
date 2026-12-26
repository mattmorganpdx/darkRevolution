// The picture behind the title and the menus: the burned road at dusk, with the Crown's tower against the last of the sun.
import { VIEW } from '../data/tuning';
import { PALETTE } from '../render/palette';
import { fillPolygon, type Vec } from '../render/pixels';
import type { Ctx } from '../render/types';

const HORIZON = 206;
/** From the top down to the horizon. */
const SKY = ['#0f0a18', '#171023', '#20162f', '#2a1c3d', '#3d2343', '#522944', '#6b2f45', '#8a3b44', '#b0503f', '#d4683c', '#e8843f', '#f2a552'];
/** One colour runs into the next by rows taking turns. */
const TURNS = [0.1, 0.6, 0.35, 0.85];
const SUN = { x: 390, y: 182, r: 38 };
const TOWER = 390;

/** The same every time: the picture has no luck in it. */
const noise = (n: number): number => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

function sky(ctx: Ctx): void {
  for (let y = 0; y < HORIZON; y++) {
    const place = (y / HORIZON) ** 1.25 * (SKY.length - 1);
    const step = Math.floor(place) + (place % 1 > TURNS[y % 4] ? 1 : 0);
    ctx.fillStyle = SKY[Math.min(SKY.length - 1, step)];
    ctx.fillRect(0, y, VIEW.width, 1);
  }
  for (let i = 0; i < 46; i++) {
    ctx.fillStyle = i % 5 ? '#5d4a72' : '#b9a6c9';
    ctx.fillRect(Math.floor(noise(i) * VIEW.width), Math.floor(noise(i + 90) ** 1.6 * 84), 1, 1);
  }
}

function sun(ctx: Ctx): void {
  for (let dy = -SUN.r; dy < HORIZON - SUN.y; dy++) {
    // Bars of haze across it, thicker towards the ground.
    if (dy > 0 && dy % 7 < Math.floor(dy / 9)) continue;
    const half = Math.round(Math.sqrt(SUN.r ** 2 - dy ** 2));
    ctx.fillStyle = dy < -18 ? '#ffe2a0' : dy < 0 ? '#ffcf7d' : '#f7b25a';
    ctx.fillRect(SUN.x - half, SUN.y + dy, half * 2, 1);
  }
}

/** Long low clouds, lit from below. */
const CLOUDS = [[20, 96, 130], [70, 101, 150], [-20, 132, 120], [180, 121, 90], [300, 108, 150], [340, 113, 170], [250, 141, 74], [404, 136, 100], [120, 158, 110]];
function clouds(ctx: Ctx, time: number): void {
  CLOUDS.forEach(([x, y, long], i) => {
    const at = Math.round(x + ((time * (0.01 + 0.004 * (i % 3))) % (VIEW.width + 200)));
    const left = at > VIEW.width ? at - VIEW.width - 200 : at;
    ctx.fillStyle = y > 125 ? '#5a2840' : '#2f1d3c';
    ctx.fillRect(left + 12, y - 2, long - 34, 2);
    ctx.fillRect(left, y, long, 2);
    ctx.fillStyle = y > 125 ? '#c65a3d' : '#74344a';
    ctx.fillRect(left + 8, y + 2, long - 22, 1);
  });
}

function hills(ctx: Ctx, colour: string, base: number, tall: number, seed: number, rim?: string): void {
  for (let x = 0; x < VIEW.width; x += 2) {
    const h = tall * (0.5 + 0.28 * Math.sin(x / 41 + seed) + 0.16 * Math.sin(x / 17 + seed * 3) + 0.06 * Math.sin(x / 6 + seed));
    const y = Math.round(base - h);
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, 2, HORIZON + 30 - y);
    if (rim) {
      ctx.fillStyle = rim;
      ctx.fillRect(x, y, 2, 1);
    }
  }
}

/** The Marrow Crown's tower: a black needle with a crown of bone. */
function tower(ctx: Ctx, time: number): void {
  const at = (points: Vec[]): Vec[] => points.map(([x, y]) => [TOWER + x, y]);
  const dark = '#160d1c';
  fillPolygon(ctx, at([[-8, 150], [8, 150], [10, 176], [17, 212], [-17, 212], [-10, 176]]), dark);
  fillPolygon(ctx, at([[-15, 141], [15, 141], [9, 154], [-9, 154]]), dark);
  for (const [x, top, lean] of [[-13, 120, -6], [-6, 129, -2], [0, 114, 0], [6, 129, 2], [13, 120, 6]]) fillPolygon(ctx, at([[x - 3, 143], [x + 3, 143], [x + lean + 0.8, top], [x + lean - 0.4, top]]), dark);
  for (const [x, y] of [[-28, 186], [26, 190]]) fillPolygon(ctx, at([[x - 4, 210], [x + 4, 210], [x + 3, y], [x, y - 12], [x - 3, y]]), dark);
  ctx.fillStyle = Math.sin(time / 40) > -0.6 ? PALETTE.deadlight : '#6fa98a';
  ctx.fillRect(TOWER - 1, 158, 2, 5);
  ctx.fillRect(TOWER - 5, 176, 1, 3);
  ctx.fillRect(TOWER + 5, 188, 1, 3);
}

/** Burned houses: gables with their rafters bare. */
function village(ctx: Ctx, time: number): void {
  const dark = '#120c17';
  for (const [x, wide, tall, seed] of [[150, 34, 22, 1], [196, 26, 15, 2], [234, 38, 20, 3], [430, 34, 21, 4], [468, 30, 17, 5]]) {
    const foot = 220;
    const top = foot - tall;
    ctx.fillStyle = dark;
    ctx.fillRect(x, top, wide, tall);
    // One side of the roof stands and the other is rafters.
    fillPolygon(ctx, [[x - 3, top + 1], [x + wide * 0.5, top - wide * 0.45], [x + wide * 0.5, top + 1]], dark);
    for (let i = 1; i < 5; i++) {
      const rx = Math.round(x + wide * (0.5 + i * 0.11));
      const ry = Math.round(top - wide * 0.45 * (1 - i * 0.22)) + (noise(seed * 7 + i) > 0.5 ? 3 : 0);
      ctx.fillStyle = dark;
      ctx.fillRect(rx, ry, 1, top - ry);
    }
    ctx.fillRect(x + wide - 7, top - wide * 0.4, 4, 14);
    ctx.fillStyle = Math.sin(time / 23 + seed * 2) > 0 ? PALETTE.ember : '#b0503f';
    ctx.fillRect(x + 6, top + 6, 3, 4);
    if (seed % 2) ctx.fillRect(x + wide - 11, top + 7, 3, 3);
  }
}

/** Polygons lit from the right: a warm copy a pixel over, and the dark one on it. */
function lit(ctx: Ctx, shapes: ReadonlyArray<{ points: readonly Vec[]; colour: string }>, x: number, y: number, rim: string): void {
  const moved = (points: readonly Vec[], dx: number, dy = 0): Vec[] => points.map(([px, py]) => [x + px + dx, y + py + dy]);
  for (const { points, colour } of shapes) {
    fillPolygon(ctx, moved(points, 1.4, -0.4), rim);
    fillPolygon(ctx, moved(points, 0), colour);
  }
}

/** The elf from behind, looking down the road at the tower, with all three weapons. */
function elf(ctx: Ctx, x: number, y: number, time: number): void {
  const wind = Math.sin(time / 34) * 2.5;
  const flap = Math.sin(time / 21) * 1.5;
  const dark = '#0e0a12';
  const cloak = '#1d3426';
  const shade = '#14241b';
  const metal = '#8b95a3';
  const wood = '#5b3a28';
  const skin = '#b07a5a';
  lit(ctx, [
    // The spear, planted.
    { points: [[31, 0], [34, 0], [34, -92], [31, -92]], colour: wood },
    { points: [[30, -88], [35, -88], [35, -93], [30, -93]], colour: PALETTE.gold },
    { points: [[32.5, -116], [38, -101], [35.5, -93], [29.5, -93], [27, -101]], colour: metal },
    // Legs and boots.
    { points: [[-13, 0], [-3, 0], [-3, -28], [-11, -30]], colour: dark },
    { points: [[3, 0], [14, 0], [11, -30], [2, -28]], colour: dark },
    // The arm that holds the spear.
    { points: [[9, -66], [17, -62], [35, -52], [34, -45], [27, -46], [9, -54]], colour: shade },
    { points: [[29, -53], [36, -53], [36, -46], [29, -46]], colour: skin },
    // The sword, held low.
    { points: [[-20, -42], [-16, -38], [-44, -7], [-48, -4], [-47, -10]], colour: metal },
    { points: [[-26, -43], [-24, -45], [-14, -35], [-16, -33]], colour: PALETTE.gold },
    { points: [[-12, -64], [-18, -60], [-22, -42], [-16, -38], [-8, -50]], colour: shade },
    // The cloak, blown away from the sun.
    { points: [[-10, -68], [10, -68], [17, -60], [15, -40], [14 + wind * 0.4, -22], [6 + wind * 0.6, -24], [0 + wind, -14], [-8 + wind, -20], [-16 + wind + flap, -10], [-24 + wind + flap * 2, -17], [-17, -42], [-17, -60]], colour: cloak },
    { points: [[-8, -52], [-4, -52], [-8 + wind, -20], [-13 + wind, -14]], colour: shade },
    { points: [[4, -50], [7, -50], [7 + wind * 0.6, -24], [2 + wind, -17]], colour: shade },
    // The Twinhead across the back: the haft, then the hammer, then the axe.
    { points: [[13, -26], [16, -29], [-20, -88], [-23, -86]], colour: wood },
    { points: [[-19, -86], [-12, -91], [-15, -96], [-9, -100], [-2, -89], [-8, -84], [-11, -88], [-16, -82]], colour: metal },
    { points: [[-19, -86], [-25, -90], [-29, -101], [-39, -93], [-44, -81], [-43, -68], [-32, -73], [-22, -79], [-16, -80]], colour: metal },
    // Long ears, then the hood.
    { points: [[-6, -78], [-23, -88], [-20, -80], [-7, -70]], colour: skin },
    { points: [[6, -78], [24, -89], [20, -80], [7, -70]], colour: skin },
    { points: [[-13, -64], [-9, -70], [-9, -80], [-5, -88], [2, -92], [7, -87], [10, -79], [9, -70], [13, -64], [0, -58]], colour: cloak },
    { points: [[-2, -88], [2, -90], [2, -66], [-1, -62]], colour: shade },
  ], x, y, PALETTE.ember);
}

function ground(ctx: Ctx): void {
  // The road, winding to the tower.
  hills(ctx, '#120c17', 224, 9, 9);
  fillPolygon(ctx, [[387, 214], [393, 214], [352, 226], [384, 240], [330, 270], [170, 270], [310, 240], [330, 226]], '#2b1a26');
  fillPolygon(ctx, [[389, 214], [391, 214], [343, 226], [362, 240], [290, 270], [240, 270], [336, 240], [336, 226]], '#3a2029');
  // The rise in front.
  fillPolygon(ctx, [[0, 226], [40, 219], [92, 220], [130, 232], [190, 252], [230, 270], [0, 270]], PALETTE.soot);
  ctx.fillStyle = '#3a2029';
  for (let x = 40; x < 92; x += 3) ctx.fillRect(x, 219 + Math.round(noise(x) * 1), 2, 1);
  for (let i = 0; i < 26; i++) {
    const gx = noise(i + 300) * 180;
    ctx.fillStyle = PALETTE.soot;
    ctx.fillRect(Math.round(gx), Math.round(216 + Math.max(0, gx - 90) * 0.36), 1, 9);
  }
}

/** Sparks rising off the burned village. */
export function embers(ctx: Ctx, time: number, count = 26): void {
  for (let i = 0; i < count; i++) {
    const life = 260 + noise(i) * 240;
    const age = ((time + noise(i + 50) * life) % life) / life;
    const x = noise(i + 20) * VIEW.width + Math.sin(time / 50 + i) * 8 + age * 26;
    const y = 262 - age * (120 + noise(i + 70) * 130);
    ctx.fillStyle = age < 0.35 ? '#ffcf7d' : age < 0.7 ? PALETTE.ember : '#8a3b44';
    const size = i % 6 === 0 && age < 0.6 ? 2 : 1;
    ctx.fillRect(Math.round(x), Math.round(y), size, size);
  }
}

export function drawDusk(ctx: Ctx, { time, hero = false }: { time: number; hero?: boolean }): void {
  sky(ctx);
  sun(ctx);
  clouds(ctx, time);
  hills(ctx, '#4a2340', 206, 30, 2, '#7a3546');
  tower(ctx, time);
  hills(ctx, '#2b1730', 212, 20, 5, '#4a2340');
  village(ctx, time);
  ground(ctx);
  if (hero) elf(ctx, 74, 222, time);
  embers(ctx, time);
}
