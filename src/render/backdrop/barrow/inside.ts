import { ROAD, VIEW } from '../../../data/tuning';
import { dithered, drawLine, type Vec } from '../../pixels';
import { NEAR_Y } from '../../view';
import { brushOn, canvasOf, type Brush } from '../sheet';
import { M } from './colours';

const FAR = NEAR_Y - ROAD.depth;

/** One stone of the wall, with moss on some. */
function block({ rect, rng }: Brush, x: number, y: number, wide: number, high: number, near: number): void {
  const [mid, lit] = near > 0.5 ? [M.stone, M.stoneLit] : near > 0.2 ? [M.stoneDark, M.stone] : [M.moundLit, M.stoneDark];
  rect(x, y, wide, high, M.black);
  rect(x + 1, y + 1, wide - 2, high - 2, mid);
  rect(x + 1, y + 1, wide - 3, 1, lit);
  rect(x + 1, y + high - 2, wide - 2, 1, M.moundLit);
  for (let i = 0; i < wide / 9; i++) rect(x + 3 + rng.int(Math.max(1, wide - 8)), y + 3 + rng.int(Math.max(1, high - 5)), 2 + rng.int(3), 1, rng.chance(0.5) ? M.stoneDark : lit);
  if (rng.chance(0.16)) for (let i = 0; i < 5; i++) rect(x + 2 + i * 2, y + high - 2, 1, 2 + rng.int(5), '#3f6a54');
}

/** A shelf in the wall with what was left there: urns, a helm, a folded shield. */
function shelf({ rect }: Brush, x: number, foot: number, what: number): void {
  rect(x - 19, foot - 32, 38, 33, M.black);
  rect(x - 17, foot - 30, 34, 29, M.door);
  rect(x - 21, foot, 42, 4, M.stone);
  rect(x - 21, foot, 42, 1, M.stoneLit);
  if (what === 0) for (const [dx, high] of [[-11, 13], [1, 17]] as const) {
    rect(x + dx, foot - high, 9, high, '#4a4238');
    rect(x + dx, foot - high, 2, high, '#6e604c');
    rect(x + dx + 2, foot - high - 2, 5, 2, '#6e604c');
  } else if (what === 1) {
    rect(x - 7, foot - 13, 14, 13, M.stoneDark);
    rect(x - 5, foot - 16, 10, 3, M.stone);
    rect(x - 7, foot - 13, 2, 12, M.stoneLit);
    rect(x - 4, foot - 8, 9, 2, M.door);
    rect(x, foot - 8, 2, 7, M.door);
  } else for (let y = -10; y <= 10; y++) {
    const half = Math.round(Math.sqrt(100 - y * y));
    rect(x - half, foot - 12 + y, half * 2, 1, Math.abs(y) > 8 ? M.stoneLit : Math.abs(y) < 2 ? '#8a6a3a' : M.stoneDark);
  }
}

/** Inside the open barrow: walls of dry stone that lean in until they meet, and one place where the roof has let the moon in. One screen, whole. */
export function paintInside(stand: { x: number; z: number }): HTMLCanvasElement {
  const ctx = canvasOf(VIEW.width, VIEW.height);
  const b = brushOn(ctx, 57);
  const { rect, rng } = b;
  rect(0, 0, VIEW.width, VIEW.height, M.black);
  const near = (x: number, y: number) => Math.max(0, 1 - Math.hypot((x - stand.x) / 190, (y - 100) / 170));
  // Course upon course. The higher, the further out over the floor, and so the darker.
  for (let y = FAR, row = 0; y > 34; row++) {
    const high = 17 - Math.min(6, row);
    y -= high;
    for (let x = -rng.int(24); x < VIEW.width; ) {
      const wide = 24 + rng.int(26);
      block(b, x, y, wide, high, near(x + wide / 2, y) - row * 0.035);
      x += wide;
    }
  }
  // The capstones, and roots that have come through between them.
  for (let x = -10; x < VIEW.width; x += 70 + rng.int(20)) if (Math.abs(x + 30 - stand.x) > 44) {
    b.poly([[x, 0], [x + 78, 0], [x + 72, 30], [x + 40, 37], [x + 6, 31]], M.stoneDark);
    rect(x + 8, 29, 60, 1, M.stone);
  }
  for (let i = 0; i < 15; i++) {
    let at: Vec = [rng.int(VIEW.width), 26 + rng.int(8)];
    if (Math.abs(at[0] - stand.x) < 26) continue;
    for (let k = 0; k < 4 + rng.int(4); k++) {
      const to: Vec = [at[0] + rng.int(9) - 4, at[1] + 6 + rng.int(7)];
      drawLine(ctx, at, to, M.black, k < 2 ? 2 : 1);
      at = to;
    }
  }
  // Where the roof has fallen in: sky, and a star in it.
  b.poly([[stand.x - 26, 0], [stand.x + 30, 0], [stand.x + 21, 28], [stand.x + 6, 36], [stand.x - 14, 31]], M.sky[4]);
  b.poly([[stand.x - 18, 0], [stand.x + 24, 0], [stand.x + 16, 22], [stand.x + 2, 29], [stand.x - 10, 24]], M.sky[6]);
  rect(stand.x + 8, 9, 2, 2, M.moon);
  for (const [x, what] of [[92, 0], [178, 2], [262, 1], [330, 0]] as const) shelf(b, x, 136, what);
  // The shaft of light, down to the floor.
  for (let y = 24; y < FAR; y++) for (let x = Math.round(stand.x - 24 - y * 0.14); x < stand.x + 26 + y * 0.14; x++) if (dithered(x, y, 0.22)) rect(x, y, 1, 1, M.moonDim);
  // A floor of slabs, worn hollow down the middle.
  for (let y = FAR - 2; y < VIEW.height; y++) {
    const z = y - FAR;
    for (let x = 0; x < VIEW.width; x++) {
      const light = 0.5 * near(x, 110) + 0.5 - z / 90;
      rect(x, y, 1, 1, z > ROAD.depth + 2 ? M.verge : dithered(x, y, light) ? M.roadLit : dithered(x, y, 0.4 + light) ? M.road : M.roadDark);
    }
  }
  for (let z = 6, row = 0; z < ROAD.depth; z += 15, row++) for (let x = (row % 2) * 24 - 10; x < VIEW.width; x += 48) {
    rect(x, FAR + z, 47, 1, M.slab);
    rect(x + 47, FAR + z - 14, 1, 15, M.roadDark);
    rect(x, FAR + z + 1, 47, 1, M.roadDark);
  }
  // Swept against the wall by nobody for a long time.
  for (let x = 40; x < VIEW.width; x += 7 + rng.int(20)) if (Math.abs(x - stand.x) > 40) rect(x, FAR - 3 - rng.int(3), 4 + rng.int(8), 6, rng.chance(0.5) ? M.stoneDark : M.mound);
  // The way out is where the night comes in.
  for (let y = 40; y < FAR + 40; y++) for (let x = 0; x < 30; x++) if (dithered(x, y, 0.6 * (1 - x / 30) * Math.min(1, (y - 40) / 60))) rect(x, y, 1, 1, M.mist);
  return ctx.canvas;
}
