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
const SUN = { x: 352, y: 178, r: 33 };
const TOWER = 352;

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
  fillPolygon(ctx, at([[-9, 112], [9, 112], [12, 160], [20, 210], [-20, 210], [-12, 160]]), dark);
  fillPolygon(ctx, at([[-15, 104], [15, 104], [10, 116], [-10, 116]]), dark);
  for (const [x, top, lean] of [[-14, 82, -5], [-7, 90, -2], [0, 74, 0], [7, 90, 2], [14, 82, 5]]) fillPolygon(ctx, at([[x - 3, 106], [x + 3, 106], [x + lean + 0.8, top], [x + lean - 0.4, top]]), dark);
  for (const [x, y] of [[-26, 176], [24, 182]]) fillPolygon(ctx, at([[x - 4, 210], [x + 4, 210], [x + 3, y], [x, y - 12], [x - 3, y]]), dark);
  ctx.fillStyle = Math.sin(time / 40) > -0.6 ? PALETTE.deadlight : '#6fa98a';
  ctx.fillRect(TOWER - 1, 121, 2, 5);
  ctx.fillRect(TOWER - 6, 144, 1, 3);
  ctx.fillRect(TOWER + 5, 158, 1, 3);
}

/** Burned houses: gables with their rafters bare. */
function village(ctx: Ctx, time: number): void {
  const dark = '#120c17';
  for (const [x, wide, tall, seed] of [[150, 34, 22, 1], [196, 26, 15, 2], [234, 38, 20, 3], [412, 40, 24, 4], [456, 30, 17, 5]]) {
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
  const wind = Math.sin(time / 34) * 2;
  const dark = '#0e0a12';
  const cloak = '#18231c';
  ctx.fillStyle = dark;
  const metal = '#5d6470';
  lit(ctx, [
    // The spear, planted.
    { points: [[27, 0], [29, 0], [29, -106], [27, -106]], colour: '#2b1c18' },
    { points: [[28, -126], [32, -114], [30, -104], [26, -104], [24, -114]], colour: metal },
    // Legs and boots.
    { points: [[-11, 0], [-2, 0], [-2, -26], [-11, -28]], colour: dark },
    { points: [[3, 0], [13, 0], [11, -28], [2, -26]], colour: dark },
    // The arm to the spear.
    { points: [[8, -62], [16, -60], [30, -50], [29, -44], [22, -45], [8, -52]], colour: dark },
    // The sword at the hip, out behind the cloak.
    { points: [[-12, -40], [-9, -36], [-34, -9], [-37, -8], [-36, -12]], colour: metal },
    // The cloak, moving a little.
    { points: [[-13, -66], [13, -66], [17, -44], [18 + wind, -16], [10 + wind, -20], [4 + wind, -13], [-4 + wind, -19], [-11 + wind, -12], [-19 + wind, -17], [-17, -44]], colour: cloak },
    // The Twinhead across the back: haft, axe, hammer.
    { points: [[-24, -26], [-22, -24], [19, -83], [16, -85]], colour: '#2b1c18' },
    { points: [[10, -80], [15, -75], [11, -70], [6, -75]], colour: metal },
    { points: [[13, -80], [6, -88], [-6, -91], [-7, -84], [-2, -76], [7, -72]], colour: metal },
    { points: [[19, -76], [27, -70], [22, -62], [13, -69]], colour: metal },
    // Ears, then the hood over them.
    { points: [[-6, -76], [-22, -84], [-8, -70]], colour: '#8a5a45' },
    { points: [[6, -76], [22, -84], [8, -70]], colour: '#a8745a' },
    { points: [[-12, -62], [-10, -78], [-5, -87], [1, -90], [6, -86], [10, -78], [12, -62], [0, -56]], colour: cloak },
  ], x, y, PALETTE.ember);
}

function ground(ctx: Ctx): void {
  // The road, winding to the tower.
  hills(ctx, '#120c17', 224, 9, 9);
  fillPolygon(ctx, [[347, 214], [353, 214], [330, 226], [370, 240], [330, 270], [150, 270], [296, 240], [312, 226]], '#2b1a26');
  fillPolygon(ctx, [[349, 214], [351, 214], [324, 226], [352, 240], [286, 270], [240, 270], [322, 240], [317, 226]], '#3a2029');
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
  if (hero) elf(ctx, 66, 221, time);
  embers(ctx, time);
}
