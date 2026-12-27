import { HEART_CHAMBER } from '../../../data/stages/inside-the-mountain';
import { hangChain } from '../../links';
import { drawLine, type Vec } from '../../pixels';
import { brushOn, canvasOf } from '../sheet';
import { C } from './colours';

/** The middle of the heart on the picture, above the King's seat, and half of what is painted round it. */
export const HEART = { x: HEART_CHAMBER.from + HEART_CHAMBER.seat.x, y: 74, half: 190 };
/** So many sizes, for it to swell by. */
export const SIZES = [1, 1.03, 1.06];

const SHAPE: readonly Vec[] = [[-14, -52], [8, -46], [30, -56], [54, -40], [62, -12], [50, 18], [26, 44], [2, 64], [-22, 46], [-48, 22], [-62, -8], [-56, -36], [-34, -52]];
const FACETS: ReadonlyArray<readonly [readonly Vec[], string]> = [
  [[[-56, -36], [-34, -52], [-14, -52], [-20, -20], [-46, -8]], C.ribLit],
  [[[-14, -52], [8, -46], [14, -14], [-20, -20]], C.rib],
  [[[8, -46], [30, -56], [54, -40], [40, -10], [14, -14]], C.rib],
  [[[54, -40], [62, -12], [50, 18], [40, -10]], C.ribDark],
  [[[-62, -8], [-46, -8], [-20, -20], [-14, 14], [-48, 22]], C.rib],
  [[[-20, -20], [14, -14], [40, -10], [22, 20], [-14, 14]], C.wall],
  [[[40, -10], [50, 18], [26, 44], [22, 20]], C.ribDark],
  [[[-48, 22], [-14, 14], [22, 20], [26, 44], [2, 64], [-22, 46]], C.wallDark],
];
const CRACKS: ReadonlyArray<readonly Vec[]> = [
  [[-20, -20], [-34, -4], [-28, 14], [-14, 14], [-6, 34], [2, 52]],
  [[-20, -20], [-14, -38], [-26, -46]],
  [[14, -14], [4, 0], [22, 20], [16, 36]],
  [[14, -14], [24, -32], [18, -46]],
  [[40, -10], [46, -26], [40, -40]],
  [[-46, -8], [-54, 4]],
];

/** The heart, as hard as the rest of the beast, in the great pipes it hangs from. The fire in its cracks is by itself in `cracks`. */
export function paintHeart(size: number): { stone: HTMLCanvasElement; cracks: HTMLCanvasElement } {
  const { half } = HEART;
  const [stone, cracks] = [canvasOf(half * 2, 160), canvasOf(half * 2, 160)];
  const b = brushOn(stone, 5);
  const place = ([x, y]: Vec): Vec => [half + x * size, HEART.y + y * size];
  const pipe = (points: readonly Vec[], thick: number) => {
    for (const [by, colour] of [[2, C.seam], [0, C.rib], [-4, C.ribDark]] as const) {
      for (let i = 1; i < points.length; i++) {
        const shift = by === -4 ? 2 : 0;
        drawLine(stone, [points[i - 1][0] + half + shift, points[i - 1][1] + shift], [points[i][0] + half + shift, points[i][1] + shift], colour, thick + by);
      }
    }
    for (let i = 1; i < points.length; i++) drawLine(stone, [points[i - 1][0] + half - thick / 2 + 2, points[i - 1][1]], [points[i][0] + half - thick / 2 + 2, points[i][1]], C.ribLit);
  };
  pipe([[-24, 40], [-34, 18], [-60, 6], [-110, 0]], 18);
  pipe([[26, 36], [30, 14], [64, 2], [108, 0]], 20);
  pipe([[2, 34], [0, 10], [4, -6]], 22);
  pipe([[-46, 70], [-90, 84], [-130, 120], [-150, 158]], 14);
  pipe([[48, 72], [92, 82], [136, 116], [152, 158]], 14);
  b.poly(SHAPE.map(([x, y]) => place([x * 1.05, y * 1.05])), C.seam);
  for (const [points, colour] of FACETS) b.poly(points.map(place), colour);
  for (const line of CRACKS) for (let i = 1; i < line.length; i++) {
    drawLine(stone, place(line[i - 1]), place(line[i]), C.seam, 3);
    drawLine(cracks, place(line[i - 1]), place(line[i]), C.ember, 3);
    drawLine(cracks, place(line[i - 1]), place(line[i]), C.emberHot);
  }
  // Bound, like all the rest.
  for (const [from, to, sag] of [[[-66, -30], [64, 6], 16], [[-60, 26], [62, -30], 14], [[-190, 26], [-60, -22], 14], [[190, 20], [60, -18], 16]] as const) {
    hangChain(stone, [half + from[0], HEART.y + from[1]], [half + to[0], HEART.y + to[1]], sag, 2);
  }
  return { stone: stone.canvas, cracks: cracks.canvas };
}
