import { ROAD } from '../../../data/tuning';
import type { StageDef } from '../../../data/types';
import { dithered, drawLine } from '../../pixels';
import { NEAR_Y } from '../../view';
import { rim, sheet, type Brush, type Sheet } from '../sheet';
import { C } from './colours';

const FAR = NEAR_Y - ROAD.depth;
const TOP = FAR - 14;

/** Tufts of dead grass. */
function grass({ rect, rng }: Brush, x: number, foot: number, high: number, colour: string): void {
  for (let i = 0; i < 5; i++) {
    const up = 2 + rng.int(high);
    rect(x + i * 2, foot - up, 1, up, colour);
    if (up > 4) rect(x + i * 2 + (i < 2 ? -1 : 1), foot - up, 1, 2, colour);
  }
}

/** The road: ash over beaten earth, two ruts, stones. Lightest at its far side, where the sky reaches it. Quiet, for the fighters to show on. */
export const paintRoad = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 1, y: TOP, height: 270 - TOP, seed: 91 }, (b, width) => {
    const { rect, poly, ctx, rng } = b;
    const at = (y: number) => y - TOP;
    rect(0, 10, width, 270 - TOP, C.verge);
    for (let y = at(FAR) - 1; y < at(NEAR_Y) + 3; y++) {
      const share = (y - at(FAR)) / ROAD.depth;
      for (let x = 0; x < width; x++) {
        const light = 1 - share * 1.7;
        rect(x, y, 1, 1, light > 0 ? (dithered(x, y, light * 0.7) ? C.roadLit : C.road) : dithered(x, y, -light * 1.1) ? C.roadDark : C.road);
      }
    }
    const wander = (x: number, seed: number) => Math.sin(x / 90 + seed) * 2 + Math.sin(x / 37 + seed * 2) * 1.2;
    for (const [rut, seed] of [[at(FAR) + 19, 1], [at(FAR) + 41, 2.6]]) {
      for (let x = 0; x < width; x++) {
        const y = Math.round(rut + wander(x, seed));
        const deep = Math.sin(x / 53 + seed * 5) > -0.75 ? 3 : 1;
        rect(x, y, 1, deep, C.rut);
        if (dithered(x, 0, 0.6)) rect(x, y + deep, 1, 1, C.roadLit);
      }
    }
    // Drifts of ash, and stones.
    for (let i = 0; i < width / 34; i++) {
      const [x, y, long] = [rng.int(width), at(FAR) + 3 + rng.int(ROAD.depth - 4), 8 + rng.int(30)];
      for (let dx = 0; dx < long; dx++) for (let dy = 0; dy < 3; dy++) if (dithered(x + dx, y + dy, 0.55 * Math.sin((dx / long) * Math.PI) * (dy === 1 ? 1 : 0.6))) rect(x + dx, y + dy, 1, 1, C.ash);
    }
    for (let i = 0; i < width / 26; i++) {
      const [x, y, size] = [rng.int(width), at(FAR) + rng.int(ROAD.depth), 1 + rng.int(3)];
      rect(x, y, size + 1, size, C.roadDark);
      rect(x, y - 1, size, 1, C.ash);
    }
    // Both edges are ragged.
    for (let x = 0; x < width; x += 3) {
      rect(x, at(FAR) - 2, 3, 1 + rng.int(4), C.verge);
      rect(x, at(NEAR_Y) + 3 - rng.int(4), 3, 5, C.verge);
    }
    for (let x = 0; x < width; x += 7 + rng.int(22)) grass(b, x, at(FAR) + 1, 7, C.verge);
    rim(b, '#4a3040', 0.5);

    const part = (id: string) => stage.parts.find((p) => p.id === id)!.from;
    for (let x = part('beacon') + 40; x < part('mill') - 60; x += 9) {
      // The square is paved.
      for (let row = 0; row < 7; row++) if (rng.chance(0.8)) rect(x + (row % 2) * 4, at(FAR) + 2 + row * 9, 7, 1, C.roadDark);
    }
    // Burned beams that fell across the verge.
    for (let x = part('houses') + 60; x < part('toll-road'); x += 210 + rng.int(200)) {
      drawLine(ctx, [x, at(FAR) + 1], [x + 34, at(FAR) - 7], C.beam, 4);
      poly([[x + 12, at(FAR) + 2], [x + 20, at(FAR) - 5], [x + 32, at(FAR) + 2]], C.beam);
      rect(x + 5, at(FAR) - 2, 2, 1, C.emberDim);
    }
  });

/** What stands along the far side of the road: fences, the well, and posts with coins nailed to them. */
export const paintRoadside = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 1, y: FAR - 84, height: 90, seed: 13 }, (b) => {
    const { rng } = b;
    const part = (id: string) => stage.parts.find((p) => p.id === id)!.from;
    const foot = 84;
    const [well, square, gate] = [part('well') + 270, part('beacon') + 100, part('gate')];
    for (let x = 20; x < part('toll-road') - 80; ) {
      const long = 40 + rng.int(60);
      const free = Math.abs(x + long / 2 - well) > 110 && (x + long < square || x > square + 330) && !stage.signs.some((s) => Math.abs(s.x - x - long / 2) < 90);
      if (free && rng.chance(0.65)) fence(b, x, foot, long);
      x += long + 60 + rng.int(150);
    }
    wellHead(b, well, foot);
    for (let x = part('toll-road') + 60; x < gate - 40; x += 118) coinPost(b, x + rng.int(20), foot);
    rim(b, C.rim, 0.8);
  });

function fence({ rect, ctx, rng }: Brush, x: number, foot: number, long: number): void {
  for (let at = 0; at <= long; at += 13) rect(x + at, foot - 14 - rng.int(9), 3, 24, C.beam);
  drawLine(ctx, [x - 3, foot - 13], [x + long * 0.6, foot - 11], C.beam, 2);
  drawLine(ctx, [x + long * 0.3, foot - 6], [x + long + 4, foot - 8], C.beam, 2);
}

function wellHead({ rect, poly, ctx }: Brush, x: number, foot: number): void {
  // A round wall of stones, two posts, a little roof, a rope with nothing on it.
  rect(x - 27, foot - 72, 5, 60, C.beam);
  rect(x + 22, foot - 72, 5, 60, C.beam);
  poly([[x - 40, foot - 62], [x - 8, foot - 82], [x + 10, foot - 82], [x + 40, foot - 62]], C.roof);
  for (let row = 0; row < 3; row++) for (let at = -30 + row * 9; at < 30 - row * 8; at += 9) rect(x + at, foot - 66 - row * 5, 6, 1, '#31243a');
  rect(x - 24, foot - 52, 48, 4, C.beam);
  rect(x + 27, foot - 54, 7, 2, C.beam);
  rect(x + 33, foot - 54, 2, 9, C.beam);
  rect(x - 3, foot - 53, 8, 6, C.wood);
  drawLine(ctx, [x + 1, foot - 47], [x + 1, foot - 24], '#6b5a50');
  rect(x - 32, foot - 24, 64, 28, C.stoneDark);
  for (let row = 0; row < 3; row++) for (let at = -32 + (row % 2) * 5; at < 30; at += 11) {
    rect(x + at, foot - 20 + row * 8, 9, 6, C.stone);
    rect(x + at, foot - 20 + row * 8, 9, 1, '#5c525f');
  }
  rect(x - 35, foot - 27, 70, 6, C.stone);
  rect(x - 35, foot - 27, 70, 1, C.stoneLit);
}

/** Coins nailed up as a warning: a board full of them on a leaning post, and more on strings below. The only bright thing on this stretch. */
function coinPost({ rect, poly, ctx, rng }: Brush, x: number, foot: number): void {
  const high = 48 + rng.int(12);
  const lean = rng.int(5) - 2;
  const top = foot - high;
  poly([[x - 4, foot + 4], [x - 3 + lean, top], [x + 4 + lean, top], [x + 4, foot + 4]], C.beam);
  const [left, middle] = [x + lean - 15, x + lean];
  rect(left, top - 6, 31, 21, C.beam);
  rect(left + 1, top - 5, 29, 9, C.woodDark);
  rect(left + 1, top + 5, 29, 9, C.woodDark);
  for (let row = 0; row < 2; row++) for (let i = 0; i < 4; i++) {
    if (rng.chance(0.15)) continue;
    const [cx, cy] = [left + 3 + i * 7, top - 3 + row * 10];
    rect(cx + 1, cy, 3, 5, C.coin);
    rect(cx, cy + 1, 5, 3, C.coin);
    rect(cx + 1, cy + 1, 1, 2, C.gold);
    rect(cx + 2, cy + 2, 1, 1, C.woodDark);
  }
  for (const [dx, long] of [[-11, 12], [-6, 7], [8, 16], [13, 9]]) {
    drawLine(ctx, [middle + dx, top + 15], [middle + dx, top + 15 + long], C.iron);
    for (let y = 2; y < long; y += 4) rect(middle + dx - 1, top + 15 + y, 3, 2, y % 8 === 2 ? C.coin : '#8f6a2c');
  }
}

/** Nearer than the fighters, and going by faster: grass, broken posts, low enough to hide no more than feet. */
export const paintFront = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 1.4, y: 234, height: 36, seed: 8 }, (b, width) => {
    const { rect, poly, ctx, rng } = b;
    for (let x = 0; x < width; x += 3) rect(x, 32 + rng.int(3), 3, 6, C.front);
    for (let x = 30; x < width; x += 90 + rng.int(200)) {
      const what = rng.int(4);
      if (what === 0) for (let i = 0; i < 5; i++) grass(b, x + i * 8, 36, 14, C.front);
      else if (what === 1) {
        poly([[x, 36], [x + 2, 15], [x + 6, 11], [x + 8, 36]], C.front);
        poly([[x + 34, 36], [x + 35, 21], [x + 39, 18], [x + 42, 36]], C.front);
        drawLine(ctx, [x - 8, 24], [x + 46, 29], C.front, 3);
      } else if (what === 2) poly([[x, 36], [x + 6, 27], [x + 20, 24], [x + 32, 29], [x + 40, 36]], C.front);
      else for (let i = 0; i < 3; i++) grass(b, x + i * 9, 36, 10, C.front);
    }
    rim(b, '#2a1c28', 0.6);
  });
