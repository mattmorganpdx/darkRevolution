// His head: a crag with a crown of broken pillars, two horns curled like a ram's, flat teeth like gravestones, and an iron
// ring through the nose with a black chain that goes up out of sight. Painted looking left, with its point on the ground
// under the middle of it.
import type { Vec } from '../../pixels';
import { art, clamp01, columns, HOT, lumps, noise, stoneAt, type Art, type Slab } from './paint';

const HINGE: Vec = [30, 27];
const UPPER: readonly Vec[] = [[-60, 21], [-69, 27], [-73, 37], [-67, 47], [-54, 53], [-42, 55], [-34, 66], [-18, 72], [4, 76], [28, 78], [50, 70], [60, 50], [54, 30], [34, 22], [0, 24], [-30, 22]];
const LOWER: readonly Vec[] = [[-58, 1], [-65, 7], [-62, 16], [-46, 19], [-14, 18], [16, 22], [36, 32], [52, 30], [54, 12], [36, 1]];
const NECK: readonly Vec[] = [[26, 74], [54, 104], [84, 160], [106, 230], [122, 306], [206, 306], [178, 214], [144, 126], [104, 60], [66, 16], [44, 8], [40, 40]];
/** Along the brow and back over the crown: from, how wide, how high, how far it leans back. */
const CROWN = [[-36, 7, 11, 2], [-28, 9, 19, 4], [-18, 8, 27, 7], [-9, 10, 21, 7], [2, 9, 31, 10], [12, 10, 24, 11], [23, 9, 17, 10]] as const;

function horn(slab: Slab, dx: number, dy: number, dim: number): void {
  // From the temple up, back, and round under itself.
  const spine: Vec[] = [[14, 62], [24, 76], [40, 83], [57, 80], [67, 67], [65, 52], [54, 43], [43, 46]];
  const at = (t: number): Vec => {
    const s = t * (spine.length - 1);
    const i = Math.min(spine.length - 2, Math.floor(s));
    const k = s - i;
    return [spine[i][0] + (spine[i + 1][0] - spine[i][0]) * k + dx, spine[i][1] + (spine[i + 1][1] - spine[i][1]) * k + dy];
  };
  const shades = ['#120f12', '#2c2624', '#554a40', '#8a7a64', '#c0ab88'];
  for (let i = 0; i <= 260; i++) {
    const t = i / 260;
    const [x, y] = at(t);
    const [nx, ny] = at(Math.min(1, t + 0.02));
    const long = Math.hypot(nx - x, ny - y) || 1;
    const half = 9.5 * (1 - t) + 2;
    for (let k = -half; k <= half; k += 0.5) {
      const edge = k / half;
      const ridge = i % 13 < 3 ? -1 : 0;
      const tone = Math.round(2.4 + edge * 1.7 * (nx >= x ? 1 : -1) + ridge - dim);
      slab.dot(x - ((ny - y) / long) * k, y + ((nx - x) / long) * k, Math.abs(edge) > 0.93 ? '#0a080b' : shades[Math.max(0, Math.min(4, tone))]);
    }
  }
}

/** `open` is how far, in degrees. */
export function headArt(open: number): Art {
  return art(`head ${open}`, [92, 212, 306, 4], (slab) => {
    const angle = (open * Math.PI) / 180;
    // Up in front, about the hinge of the jaw.
    const tip = ([x, y]: Vec): Vec => {
      const [dx, dy] = [x - HINGE[0], y - HINGE[1]];
      return [HINGE[0] + dx * Math.cos(angle) + dy * Math.sin(angle), HINGE[1] - dx * Math.sin(angle) + dy * Math.cos(angle)];
    };
    const neck = columns(5, -60, 260, [10, 17], [22, 56]);
    slab.fill(NECK, (x, y) => {
      const lean = x - y * 0.44 + 40;
      return stoneAt(neck.at(lean, y), x, y, clamp01(0.2 + (lean - 10) / 130) * 0.8, 5);
    });
    horn(slab, -7, 5, 1.4);
    // The dark of the mouth, and the fire far down in it.
    slab.fill([[-56, 14], tip([-60, 24]), tip([20, 26]), [36, 24], [10, 16]], (x, y) => (lumps(x, y, 6, 2) > 0.62 - clamp01((x - 4) / 60) * 0.4 && x > -14 ? HOT[x > 14 ? 1 : 0] : '#0d060d'));
    const skin = columns(8, -90, 80, [9, 14], [9, 20]);
    slab.fill(LOWER, (x, y) => stoneAt(skin.at(x + y * 0.3, y), x, y, clamp01(0.12 + y / 60 + (x + 60) / 420), 8));
    const tooth = (x: number, y: number, wide: number, high: number, turn: (v: Vec) => Vec) =>
      slab.fill(([[x, y], [x + 0.6, y + high * 0.75], [x + wide * 0.3, y + high], [x + wide * 0.75, y + high], [x + wide, y + high * 0.7], [x + wide, y]] as Vec[]).map(turn), (px, py) => (noise(px, py, 3) > 0.86 ? '#8d8272' : (px + py) % 9 < 2 ? '#a89c86' : '#cfc3a6'));
    for (let i = 0; i < 8; i++) tooth(-57 + i * 9.5, 15 + (i > 5 ? 2 : 0), 7, 7 + ((i * 5) % 4), (v) => v);
    for (let i = 0; i < 8; i++) tooth(-62 + i * 10, 27, 7.4, -8 - ((i * 3) % 4), tip);
    // The crown of pillars stands behind the brow.
    for (const [x, wide, high, back] of CROWN) {
      const foot = 56 + (x + 36) * 0.32;
      slab.fill(([[x, foot], [x + back, foot + high], [x + back + wide * 0.4, foot + high + 3], [x + back + wide, foot + high - 1], [x + wide, foot]] as Vec[]).map(tip), (px, py) => {
        const [bx] = tip([x + wide / 2, foot]);
        return stoneAt({ column: x, wide, across: clamp01((px - bx) / wide + 0.5), below: 9, seam: false }, px, py, 0.62, 4);
      });
    }
    slab.fill(UPPER.map(tip), (x, y) => stoneAt(skin.at(x + y * 0.4, y - 3), x, y, clamp01(0.14 + (y - 20) / 78 + (x + 60) / 500), 9));
    // The ridge over the eye, and the eye: small, and cold as those of all the Crown's dead.
    slab.fill(([[-52, 53], [-36, 60], [-16, 60], [-12, 55], [-30, 52], [-46, 48]] as Vec[]).map(tip), (x, y) => stoneAt({ column: 1, wide: 40, across: 0.8, below: 9, seam: false }, x, y, 0.72, 3));
    slab.fill(([[-42, 49], [-28, 53], [-20, 50], [-24, 44], [-36, 43]] as Vec[]).map(tip), () => '#050409');
    const [ex, ey] = tip([-31, 47.5]);
    for (const [dx, dy, c] of [[-4, 0, '#5a9a80'], [-3, 0, '#b8f0d0'], [-2, 0, '#eafff4'], [-1, 0, '#eafff4'], [0, 0, '#b8f0d0'], [1, 0, '#5a9a80'], [-3, 1, '#5a9a80'], [-2, 1, '#b8f0d0'], [-1, 1, '#5a9a80'], [-2, -1, '#5a9a80'], [-1, -1, '#5a9a80']] as const) slab.dot(ex + dx, ey + dy, c);
    // Nostril.
    slab.fill(([[-66, 38], [-60, 42], [-56, 40], [-60, 36]] as Vec[]).map(tip), () => '#050409');
    horn(slab, 0, 0, 0);
    slab.edge();
    // The ring.
    const [rx, ry] = tip([-69, 31]);
    for (let a = 0; a < 6.3; a += 0.07) for (const [r, c] of [[8.4, '#050409'], [7.4, '#6a6678'], [6.4, '#2c2935'], [5.4, '#050409']] as const) slab.dot(rx + Math.cos(a) * r - 1, ry - 4 + Math.sin(a) * r, c);
  });
}

/** Of the ring in his nose, and of his eye, for what is drawn over them. */
export function placesOf(open: number): { ring: Vec; eye: Vec } {
  const angle = (open * Math.PI) / 180;
  const tip = ([x, y]: Vec): Vec => [HINGE[0] + (x - HINGE[0]) * Math.cos(angle) + (y - HINGE[1]) * Math.sin(angle), HINGE[1] - (x - HINGE[0]) * Math.sin(angle) + (y - HINGE[1]) * Math.cos(angle)];
  return { ring: tip([-70, 33]), eye: tip([-32, 48]) };
}
