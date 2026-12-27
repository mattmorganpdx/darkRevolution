// A leg like a tower: pillars of black stone on a foot with four claws. Small trees grow on its ledges, which says how large
// it is. Where his fire is in it, it shows between the stones, and more of it the more the foot is hurt.
import type { Vec } from '../../pixels';
import { art, clamp01, columns, HOT, noise, stoneAt, type Art, type Slab } from './paint';

const LEG: readonly Vec[] = [[-40, 26], [-37, 60], [-42, 92], [-52, 126], [-55, 162], [-47, 196], [-52, 236], [-60, 306], [66, 306], [58, 238], [52, 200], [60, 160], [57, 124], [46, 90], [41, 58], [45, 26]];
const FOOT: readonly Vec[] = [[-50, 2], [-54, 14], [-48, 28], [-40, 38], [-24, 45], [26, 46], [42, 38], [51, 24], [52, 8], [48, 2]];
/** From the back to the front: the middle of each toe, its half width and its height. */
const TOES = [[31, 13, 22], [8, 14, 24], [-17, 14, 25], [-40, 13, 23]] as const;
const LEVELS = 4;

const CLAW = ['#05060c', '#10131f', '#262d42', '#5b6b8e', '#c4d6ee'] as const;

/** Whether the seam here is one that shows fire when the foot is hurt so much, and how bright it is, 0 to 1. */
function fireAt(is: ReturnType<ReturnType<typeof columns>['at']>, y: number, level: number, seed: number): number {
  const { column, below, seam } = is;
  if (!seam && below !== 0) return 0;
  const high = 52 + level * 20;
  const part = Math.floor(y / 9);
  if (noise(column, seam ? part : part + 90, seed + 3) > 0.5 + level * 0.15 - (y / high) * 0.35) return 0;
  return clamp01(1.15 - y / high);
}

function claw(slab: Slab, x: number, wide: number): void {
  // Out of the front of the toe, down and forward.
  const shape: Vec[] = [[x + wide * 0.5, 16], [x - wide * 0.2, 19], [x - wide * 1.05, 13], [x - wide * 1.7, 0], [x - wide * 0.5, 3], [x + wide * 0.4, 5]];
  slab.fill(shape, (px, py) => {
    const t = (px - (x - wide * 1.7)) / (wide * 2.2);
    const up = py / 18;
    const tone = up > 0.82 - t * 0.25 ? 3 : up > 0.6 - t * 0.2 ? 2 : t > 0.7 ? 0 : 1;
    return CLAW[tone];
  });
  slab.line([x - wide * 1.35, 7], [x - wide * 0.9, 12], CLAW[3]);
  slab.line([x - wide * 0.9, 12], [x - wide * 0.3, 16.5], CLAW[4]);
}

function tree(slab: Slab, x: number, y: number, tall: number): void {
  const [dark, mid, light] = ['#07090a', '#2c3a34', '#8a7a62'];
  slab.line([x, y], [x, y + tall], dark);
  for (let i = 2; i < tall; i += 2) {
    const half = Math.round((tall - i) * 0.32);
    for (let dx = -half; dx <= half; dx++) slab.dot(x + dx, y + i - (Math.abs(dx) > half - 1 ? 1 : 0), dx > 0 ? light : dx < 0 ? mid : dark);
  }
}

/** `level` is null for a foot that is only stone. */
export function legArt(which: 'near-foot' | 'far-foot', level: number | null): Art {
  const seed = which === 'near-foot' ? 11 : 29;
  return art(`leg ${which} ${level}`, [74, 74, 306, 4], (slab) => {
    const up = columns(seed, -62, 68, [9, 15], [26, 64]);
    const low = columns(seed + 1, -58, 56, [8, 12], [11, 22]);
    // Light comes from the right and a little from behind.
    const round = (x: number, half: number) => clamp01(0.5 + (x / half) * 0.62 - Math.max(0, x / half - 0.82) * 1.6);
    const far = which === 'far-foot' ? 0.78 : 1;
    const hot = (is: ReturnType<typeof up.at>, x: number, y: number): string | null => {
      const fire = level === null ? 0 : fireAt(is, y, level, seed);
      return fire <= 0 ? null : HOT[Math.min(3, Math.floor(fire * 3.2 + noise(x, y, 5) * 0.9))];
    };
    slab.fill(LEG, (x, y) => {
      const is = up.at(x + Math.round(Math.sin(y / 34) * 2), y);
      const half = 46 + Math.sin((y - 60) / 34) * 6;
      return hot(is, x, y) ?? stoneAt(is, x, y, round(x, half) * far * (0.72 + 0.28 * clamp01(y / 80)), seed);
    });
    // The iron on his ankle, and the ring that the chain goes up from.
    slab.fill([[-43, 62], [-43, 75], [47, 74], [47, 61]], (x, y) => {
      const v = y - 61 - Math.round((1 - (x / 46) ** 2) * -3);
      return v < 2 || v > 13 ? '#08070b' : v > 10 ? '#4d4a58' : x % 15 === 0 && v > 4 && v < 8 ? '#8b8798' : v > 6 ? '#26232e' : '#16141b';
    });
    slab.fill(FOOT, (x, y) => {
      const is = low.at(x, y);
      return hot(is, x, y) ?? stoneAt(is, x, y, round(x, 54) * far * (0.45 + 0.55 * clamp01(y / 34)), seed + 1);
    });
    for (const [x, half, high] of TOES) {
      const toe: Vec[] = [[x - half, 1], [x - half - 1, high * 0.5], [x - half * 0.5, high * 0.92], [x + half * 0.4, high], [x + half, high * 0.6], [x + half, 1]];
      slab.fill(toe, (px, py) => {
        const t = (px - x) / half;
        const v = py / high;
        const crack = level !== null && Math.abs(px - (x + half - 1 + Math.sin(py / 3))) < 1 && py < 8 + level * 5;
        if (crack) return HOT[py < 5 ? 2 : 1];
        if (t > 0.86) return '#08070c';
        return stoneAt({ column: x, wide: half, across: 0.5, below: v > 0.86 ? 0 : 9, seam: false }, px, py, clamp01(0.3 + v * 0.55 + t * 0.22) * far, seed + 2);
      });
      claw(slab, x - half * 0.35, half * 0.72);
    }
    for (const [x, y, tall] of which === 'near-foot' ? [[-49, 163, 9], [-44, 166, 13], [47, 162, 8], [30, 205, 10], [-38, 246, 11], [22, 128, 7]] : [[-46, 166, 11], [50, 163, 10], [43, 166, 7], [-20, 214, 9], [36, 250, 12]]) tree(slab, x, y, tall);
    slab.edge();
  });
}

/** How hurt a foot looks, from what is left of it, 0 to 1. */
export const levelOf = (left: number): number => Math.min(LEVELS - 1, Math.floor((1 - left) * LEVELS));
