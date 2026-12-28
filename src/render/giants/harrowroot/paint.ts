// What he is made of, painted once and then only moved about (`../skarn/paint.ts` has the tools): bark, leaves, knots of
// root. Places are from the middle of his foot, up.
import type { Vec } from '../../pixels';
import { art, clamp01, lumps, noise, type Art, type Slab } from '../skarn/paint';

/** Awake, and asleep for good: the black goes out of his bark. */
export type Mood = 'awake' | 'asleep';
const BARK: Record<Mood, readonly string[]> = {
  awake: ['#0a0a0d', '#131216', '#1d1b1f', '#2a2628', '#3a3433', '#50483f', '#6c6250'],
  asleep: ['#140e0b', '#211711', '#33241a', '#483426', '#5f4733', '#7b6044', '#9a7d58'],
};
const LEAF: Record<Mood, readonly string[]> = {
  awake: ['#070c0a', '#0d1611', '#15231a', '#203425', '#2f4b30', '#48693c'],
  asleep: ['#0c150e', '#152517', '#213a21', '#30552b', '#467437', '#6b9c49'],
};
const MOSS = ['#1c2a1c', '#2b4028', '#41593a'];
const RIM: Record<Mood, string> = { awake: '#6f9080', asleep: '#a9b57e' };
/** Of the light in him, from its edge to its middle. */
export const LIT = ['#1d4a1c', '#3c8a2a', '#7ad43e', '#c4ff7a', '#f6ffdc'] as const;
export const GREEN = '#86e04a';

/** The middle of his trunk, and half its width, so high up. He is not straight. */
const middle = (y: number) => Math.sin(y / 46) * 4;
const half = (y: number) => 45 + 34 * Math.exp(-y / 14) + 26 * Math.max(0, (y - 104) / 60) ** 1.5;

/** The shade of his bark at a place: long ridges that run up it, and part round where the hollow is. */
function barkAt(x: number, y: number, mood: Mood, far = 1): string {
  const u = (x - middle(y)) / half(y);
  // Ridges go round a knot as water round a stone.
  const [kx, ky] = [x - 2, (y - 62) / 2.1];
  const round = Math.exp(-(kx * kx + ky * ky) / 620);
  const bent = u * 11 + Math.sign(kx || 1) * round * 2.2 + lumps(x, y, 26, 3) * 3.4;
  const ridge = Math.sin(bent * 1.9);
  const deep = Math.sin(bent * 1.9 + 1.2) > 0.93 || (noise(Math.round(bent * 3), Math.floor(y / 17), 5) > 0.88 && Math.floor(y) % 17 < 2);
  if (y > 6 && u < -0.1 && lumps(x, y, 15, 8) + lumps(x, y, 5, 9) * 0.4 > 1.02 + u * 0.12) return MOSS[Math.min(2, Math.floor((ridge + 1.1) + noise(x, y) * 0.8))];
  // The light is behind him and to the left.
  const tone = 2.3 + ridge * 1.25 - u * 1.25 - Math.max(0, Math.abs(u) - 0.78) * 2.4 + (lumps(x, y, 6, 1) - 0.5) * 1.5 + (noise(x, y, 2) - 0.5) * 0.7 - (deep ? 2 : 0) - clamp01((y - 96) / 70) * 0.7 - (1 - far) * 2;
  return BARK[mood][Math.max(0, Math.min(6, Math.round(tone)))];
}

const TRUNK: readonly Vec[] = [
  [-86, -4], [-70, 6], [-56, 17], [-49, 34], [-45, 60], [-46, 86], [-54, 110], [-72, 132], [-100, 150], [-134, 166], [-130, 182], [-94, 172], [-62, 162], [-42, 166], [-34, 214],
  [12, 214], [14, 184], [28, 166], [54, 172], [84, 196], [100, 214], [122, 208], [96, 168], [70, 138], [54, 112], [49, 86], [47, 58], [52, 32], [60, 16], [74, 6], [92, -4], [66, -7], [44, -3], [22, -8], [-6, -4], [-30, -8], [-58, -3],
];
/** The hollow, open from the crack down to his foot like the flap of a tent; and by how much its edges are bent out. */
const DOOR: readonly Vec[] = [[1, 116], [-7, 98], [-11, 76], [-19, 50], [-25, 24], [-29, -4], [31, -4], [27, 22], [20, 48], [15, 74], [8, 98]];
/** What is left of that while it is shut: a line that is not straight. */
const CRACK: readonly Vec[] = [[1, 114], [-2, 103], [3, 92], [-3, 80], [2, 69], [-2, 58], [1, 48]];

/** So many of these: dark, lit, and wider with each pod. `open` is the last. */
export type Crack = 0 | 1 | 2 | 3 | 'open';

const nearest = (x: number, y: number): number => {
  let best = 99;
  for (let i = 0; i + 1 < CRACK.length; i++) {
    const [[x0, y0], [x1, y1]] = [CRACK[i], CRACK[i + 1]];
    const t = clamp01(((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2));
    best = Math.min(best, Math.hypot(x - x0 - (x1 - x0) * t, y - y0 - (y1 - y0) * t));
  }
  return best;
};

export function trunkArt(crack: Crack, mood: Mood = 'awake'): Art {
  return art(`oak trunk ${crack} ${mood}`, [140, 128, 200, 8], (slab) => {
    slab.fill(TRUNK, (x, y) => barkAt(x, y, mood));
    if (crack === 'open') {
      const wide = DOOR.flatMap(([x, y], i): Vec[] => {
        const [nx, ny] = DOOR[(i + 1) % DOOR.length];
        const out = (px: number, py: number, k: number): Vec => [px * 1.2 + (px > 0 ? 1 : -1) * (1 + 4 * noise(i, k, 12)), py > 100 ? py + 6 : py];
        return i === 5 || y < 0 ? [out(x, y, 0)] : [out(x, y, 0), out((x + nx) / 2, (y + ny) / 2, 1)];
      });
      // Raw wood along the edges, bent out.
      slab.fill(wide, (x, y) => ['#5a4630', '#8a6c46', '#b9965f'][Math.min(2, Math.floor(lumps(x, y, 5, 4) * 3.2 * (x < 0 ? 0.8 : 1)))]);
      // Light that comes up from the ground in him, in strands.
      slab.fill(DOOR, (x, y) => {
        const deep = Math.hypot((x - 1) * 1.15, Math.max(0, y - 30) * 0.5) / 34;
        const strand = Math.sin(x * 0.9 + Math.sin(y / 9) * 1.6) * 0.45;
        const tone = 2.9 - deep * 2.9 + strand * clamp01(deep * 2) + (noise(x, y, 6) - 0.5) * 0.9;
        return tone < 0 ? '#081208' : LIT[Math.min(3, Math.floor(tone))];
      });
    } else {
      const most = [1.1, 1.7, 3.2, 5][crack];
      slab.fill([[-14, 40], [-14, 122], [14, 122], [14, 40]], (x, y) => {
        const d = nearest(x, y);
        // Widest at its middle.
        const r = most * (0.45 + 0.75 * Math.sin(clamp01((y - 44) / 74) * Math.PI));
        if (d < r) return crack === 0 ? '#050507' : LIT[d < r * 0.45 ? Math.min(4, crack + 1) : 2];
        return d < r + 1.6 ? '#070708' : null;
      });
    }
    slab.edge(RIM[mood]);
  });
}

const round = (x: number, y: number, r: number): Vec[] => Array.from({ length: 14 }, (_, i) => [x + Math.cos((i / 14) * Math.PI * 2) * r * (1 + 0.1 * Math.sin(i * 2.7)), y + Math.sin((i / 14) * Math.PI * 2) * r * 1.1]);

function leaves(slab: Slab, x: number, y: number, light: number, mood: Mood): void {
  // Three dots to a leaf, one of them in the light.
  const tone = light * 4.6 + (noise(x, y, 11) - 0.5) * 1.8;
  const at = (n: number) => LEAF[mood][Math.max(0, Math.min(5, Math.round(tone + n)))];
  slab.dot(x, y, at(0));
  slab.dot(x + 1, y, at(-0.6));
  slab.dot(x, y + 1, at(0.9));
  slab.dot(x + 1, y + 1, at(0.2));
}

/** How low his crown hangs, in pixels from the top of it, at a place along the picture. */
const hangs = (x: number, seed: number) => 30 + lumps(x, 0, 46, seed) * 34 + lumps(x, 0, 13, seed + 1) * 15 + 16 * Math.min(1, Math.abs(x) / 230) ** 2;
/** A strip of leaves all along the top of the picture. Its point is the middle of its upper edge. */
export function crownArt(layer: 'far' | 'near', mood: Mood = 'awake'): Art {
  const seed = layer === 'far' ? 41 : 57;
  return art(`oak crown ${layer} ${mood}`, [350, 350, 0, 104], (slab) => {
    for (let x = -348; x < 348; x += 2) {
      // Thinner towards its ends: from afar it is seen where it stops.
      const low = hangs(x, seed) * (layer === 'far' ? 1.2 : 0.86) * Math.sqrt(clamp01((346 - Math.abs(x)) / 90));
      for (let down = 0; down < low; down += 2) {
        const clump = lumps(x, down, 17, seed + 2);
        // Ragged at the edge, and there are holes in it.
        if (down > low - 9 && noise(x, down, seed) > (low - down) / 9) continue;
        if (layer === 'near' && clump < 0.17) continue;
        const light = (layer === 'far' ? 0.12 : 0.24) + (clump - 0.35) * 0.95 + (down / low) * 0.1;
        leaves(slab, x, -down - 2, clamp01(light), mood);
      }
    }
  });
}

/** A round bunch of leaves, for a bough. */
export function bunchArt(size: 0 | 1 | 2, turn = 0): Art {
  const r = [11, 16, 22][size];
  return art(`oak bunch ${size} ${turn}`, [r + 3, r + 3, r + 3, r + 3], (slab) => {
    for (let y = -r; y < r; y += 2) for (let x = -r; x < r; x += 2) {
      const far = Math.hypot(x, y * 1.15) / r;
      if (far > 0.72 + lumps(x + turn * 40, y, 6, 70) * 0.42) continue;
      leaves(slab, x, y, clamp01(0.5 + y / (r * 3) - x / (r * 5) + (lumps(x + turn * 40, y, 8, 71) - 0.5) * 0.9), 'awake');
    }
    slab.edge(null);
  });
}

/** What a limb is laid down in, one after another, each all along it: the dark round it, light on its upper left, its bark, and a ridge along that. */
export type Coat = 'shade' | 'rim' | 'bark' | 'ridge';
/** One knot of a root or a bough: a chain of these, close together, is a limb. `size` is its radius. */
export function knotArt(coat: Coat, size: number): Art {
  const r = coat === 'shade' ? size + 1.6 : coat === 'ridge' ? size * 0.55 : size;
  const reach = Math.ceil(r) + 2;
  return art(`oak knot ${coat} ${size}`, [reach, reach, reach, reach], (slab) => knotOn(slab, coat, size, 0, 0));
}
function knotOn(slab: Slab, coat: Coat, size: number, cx: number, cy: number): void {
  const r = coat === 'shade' ? size + 1.6 : coat === 'ridge' ? size * 0.55 : size;
  slab.fill(round(cx, cy, r), (x, y) => {
    if (coat === 'shade') return '#070509';
    if (coat === 'rim') return RIM.awake;
    // By where it is in the knot, so that a chain of them has strands and not rings.
    const grain = noise(Math.round(x - cx), Math.round(y - cy), size) - 0.5;
    return BARK.awake[Math.round((coat === 'bark' ? 1.7 : 3.7) + grain * (coat === 'bark' ? 1.3 : 2.2))];
  });
}
/** Each coat, and how far aside it lies, for a knot of one pixel. */
export const COATS: ReadonlyArray<readonly [Coat, number]> = [['shade', 0], ['rim', 0], ['bark', 0], ['ridge', 0.28]];
/** How far the bark is from the rim that shows beside it. */
export const RIMMED = 1;

const EARTH = ['#17110f', '#2a201c', '#403229', '#54443a', '#6b5848'] as const;
/** A clod of the wood's floor, with stones in it and moss on top, that his roots tore out and still hold. It is what comes down in a stamp. Its point is on the ground under the middle of it. */
export function clodArt(): Art {
  return art('oak clod', [36, 36, 26, 8], (slab) => {
    slab.fill([[-29, -2], [-31, 6], [-24, 13], [-13, 17], [-2, 16], [9, 19], [20, 14], [29, 9], [30, 1], [22, -4], [8, -6], [-8, -5], [-20, -5]], (x, y) => {
      if (y > 9 + lumps(x, 3, 7, 21) * 9) return MOSS[Math.min(2, Math.floor(noise(x, y, 4) * 3))];
      const tone = 0.6 + (y + 5) / 10 + (lumps(x, y, 5, 22) - 0.5) * 2.4 + (noise(x, y, 7) - 0.5);
      return EARTH[Math.max(0, Math.min(4, Math.round(tone)))];
    });
    for (const [x, y, r] of [[-17, 3, 3], [2, 1, 4], [18, 4, 3], [-5, 8, 2]]) slab.fill(round(x, y, r), (_, py) => (py > y ? '#7d7466' : '#4c463f'));
    slab.edge(RIM.awake);
  });
}
/** Where a root goes into the ground: a little earth pushed up round it. */
export function burrowArt(): Art {
  return art('oak burrow', [12, 12, 8, 5], (slab) => {
    slab.fill([[-9, -2], [-7, 2], [-2, 4], [4, 3], [8, 1], [9, -2], [2, -4], [-5, -4]], (x, y) => EARTH[Math.max(0, Math.min(3, Math.round(1.2 + y / 3 + (noise(x, y, 31) - 0.5) * 1.8)))]);
    slab.edge(null);
  });
}

/** Torn ends that hang from under him, once he is out of the ground. */
export function tornArt(): Art {
  return art('oak torn', [66, 66, 14, 26], (slab) => {
    for (const [dx, long] of [[-52, 13], [-34, 19], [-12, 14], [10, 20], [30, 15], [54, 12]]) for (const [coat, share] of COATS) for (let i = 0; i <= 5; i++) {
      const size = Math.round(6 - i * 0.6);
      const aside = coat === 'rim' ? RIMMED : share * size;
      knotOn(slab, coat, size, dx + Math.sin(i + dx) * 2 - aside, 6 - (i / 5) * (long + 6) + aside);
    }
  });
}

/** The roots he stands in the ground by, each on its own so that each can be torn out: from the trunk out along the verge, and down into it. */
export const PLANTED: ReadonlyArray<{ foot: number; spine: readonly Vec[]; thick: number }> = [
  { foot: -132, spine: [[-44, 24], [-76, 15], [-104, 4], [-132, -9]], thick: 12 },
  { foot: 138, spine: [[46, 22], [78, 14], [108, 3], [138, -10]], thick: 12 },
  { foot: -66, spine: [[-32, 20], [-48, 8], [-60, -5], [-70, -18]], thick: 13 },
  { foot: 74, spine: [[34, 20], [52, 8], [64, -5], [76, -18]], thick: 13 },
];
export function plantedArt(i: number, mood: Mood = 'awake'): Art {
  const { spine, thick } = PLANTED[i];
  return art(`oak planted ${i} ${mood}`, [160, 160, 44, 28], (slab) => {
    const steps = 60;
    for (let k = 0; k <= steps; k++) {
      const s = (k / steps) * (spine.length - 1);
      const j = Math.min(spine.length - 2, Math.floor(s));
      const t = s - j;
      const [x, y] = [spine[j][0] + (spine[j + 1][0] - spine[j][0]) * t, spine[j][1] + (spine[j + 1][1] - spine[j][1]) * t + Math.sin(k / 5 + i) * 1.6];
      // Out of the bark by degrees, so that nothing shows where it begins.
      const r = thick * (1 - (k / steps) * 0.72) * Math.min(1, 0.25 + k / 11);
      for (let dy = -r; dy <= r; dy++) for (let dx = -2; dx <= 2; dx++) {
        const tone = 2.2 + (dy / r) * 1.9 + Math.sin(k * 0.35 + dy * 0.9 + lumps(x, dy, 7, i) * 4) * 0.9 + (noise(x + dx, y + dy, 6) - 0.5) * 0.8;
        slab.dot(x + dx, y + dy, dy > r - 1 && dx === 0 && k > 14 ? RIM[mood] : dy <= 1 - r ? '#070509' : BARK[mood][Math.max(0, Math.min(6, Math.round(tone)))]);
      }
    }
  });
}

/** What he leaves behind: the hole he stood in, and clods thrown up round it. */
export function holeArt(): Art {
  return art('oak hole', [150, 150, 16, 22], (slab) => {
    slab.fill([[-124, -2], [-92, 6], [-30, 9], [40, 9], [98, 5], [128, -3], [92, -12], [30, -17], [-40, -16], [-98, -11]], (x, y) => (lumps(x, y, 9, 81) > 0.62 ? '#17110f' : '#080607'));
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2;
      const [x, y, r] = [Math.cos(a) * (118 + noise(i, 1) * 22), Math.sin(a) * (11 + noise(i, 2) * 4) - 3, 3 + noise(i, 3) * 5];
      slab.fill(round(x, y, r), (px, py) => (py > y + r * 0.2 ? '#54443a' : noise(px, py, 5) > 0.7 ? '#403229' : '#2a201c'));
    }
    slab.edge(null);
  });
}

/** One pod: a husk of plates that overlap, with the light between them. `open` from 0 to 2, how far it has split. */
export function podArt(open: 0 | 1 | 2): Art {
  return art(`oak pod ${open}`, [16, 16, 16, 16], (slab) => {
    const r = 10;
    slab.fill(round(0, 0, r + open), (x, y) => {
      const u = x / (r + open);
      const seam = Math.abs(Math.sin(u * 4.4 + y * 0.12)) < 0.2 + open * 0.17;
      if (seam) return LIT[Math.min(4, 2 + open)];
      const plate = Math.floor((y + 20 + Math.abs(u) * 5) / 5);
      const tone = 1.6 + (y - x) / r * 1.3 + ((y + 20 + Math.abs(u) * 5) % 5) * 0.35 + (plate % 2) * 0.3;
      return ['#1d2a14', '#31451d', '#4f6b2a', '#7b963c', '#b3c964'][Math.max(0, Math.min(4, Math.round(tone)))];
    });
    // Its stalk.
    slab.line([0, r], [2, r + 4], '#6c6250', 2);
    slab.edge('#cfe88a');
  });
}

/** What is seen of him first, as he comes into view: one a frame. */
export const FIRST: ReadonlyArray<() => unknown> = [() => crownArt('far'), () => crownArt('near'), () => trunkArt(0), ...PLANTED.map((_, i) => () => plantedArt(i)), () => podArt(0)];

/** All there is to paint, for the steps in which he wakes. */
export const PAINTS: ReadonlyArray<() => unknown> = [
  ...([1, 2, 3, 'open'] as const).map((crack) => () => trunkArt(crack)),
  ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((size) => () => COATS.forEach(([coat]) => knotArt(coat, size))),
  ...([0, 1, 2] as const).flatMap((size) => [() => bunchArt(size), () => bunchArt(size, 1)]),
  ...([0, 1, 2] as const).map((open) => () => podArt(open)),
  clodArt, burrowArt, holeArt, tornArt,
  () => trunkArt(0, 'asleep'),
  () => crownArt('near', 'asleep'),
  () => crownArt('far', 'asleep'),
  ...PLANTED.map((_, i) => () => plantedArt(i, 'asleep')),
];
