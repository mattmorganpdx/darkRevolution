// The weapons. The stars of the game (GDD §1): larger than life, each a real shape, in the brightest metal on the road.
// Drawn in pixels along the weapon (`u`, from the main grip) and across it (`v`, on the side of its edge).
import { gifts as giftDefs } from '../../data/gifts';
import type { Vec } from '../pixels';
import { ink, shade, type Ink, type Plate } from './plate';
import { onWeapon, type Held } from './body';

type At = (u: number, v: number) => Vec;

interface Metals {
  /** A blade or a head. */
  steel: Ink;
  /** The ground edge of a blade. */
  edge: Ink;
  /** A groove, or a line cut into it. */
  groove: Ink;
  /** The side of a blade that is turned from the light. */
  shadow: Ink;
  /** Guards, sockets, langets, the hammer. */
  iron: Ink;
  brass: Ink;
  wood: Ink;
  leather: Ink;
}

const metals = (by: number): Metals => {
  const s = (hex: string) => shade(hex, by);
  return {
    steel: ink(s('#b9c6d2'), { light: s('#e4edf3'), dark: s('#8796a6'), rim: s('#ffffff') }),
    edge: ink(s('#f4f9fc'), { rim: s('#ffffff') }),
    groove: ink(s('#5d6b7c')),
    shadow: ink(s('#8fa0b0')),
    iron: ink(s('#7d8a9a'), { light: s('#aab7c4'), dark: s('#535d6b'), rim: s('#d8e2ea') }),
    brass: ink(s('#c99b45'), { light: s('#e8c274'), dark: s('#8a6426'), rim: s('#ffe9ab') }),
    wood: ink(s('#7a5230'), { light: s('#98693f'), dark: s('#54361f'), rim: s('#b98757') }),
    leather: ink(s('#4a2f22'), { light: s('#6a4632'), dark: s('#33201a'), rim: s('#80563d') }),
  };
};
const BRIGHT = metals(1);
/** On the back and the hip, so that the one in hand stands out. */
const DULL = metals(0.6);

const all = (colour: string): Metals => {
  const one = ink(colour);
  return { steel: one, edge: one, groove: one, shadow: one, iron: one, brass: one, wood: one, leather: one };
};
const FLASH = all('#fff6d8');
const HOLY: Metals = { ...BRIGHT, steel: ink('#f3dc9a', { light: '#fff3cf', dark: '#d1a856', rim: '#ffffff' }), edge: ink('#fff8e2'), groove: ink('#c0903a'), shadow: ink('#dcb766'), iron: ink('#d9b870', { light: '#f5dda0', dark: '#a37d3c', rim: '#fff3cf' }) };

/** A weapon with gifts shows their colours: the newest along its edges, the oldest cut into it. */
const colours = new Map<string, Metals>();
function giftedMetals(gifts: readonly string[]): Metals {
  const key = gifts.join();
  const known = colours.get(key);
  if (known) return known;
  const [first, last] = [giftDefs.get(gifts[0]).colour, giftDefs.get(gifts.at(-1)!).colour];
  const cut = ink(first);
  const made: Metals = {
    ...BRIGHT,
    steel: ink('#b9c6d2', { light: shade(last, 1.15), dark: '#8796a6', rim: last }),
    edge: ink(shade(last, 1.2)),
    groove: cut,
    brass: ink(first, { light: shade(first, 1.25), dark: shade(first, 0.6), rim: shade(first, 1.4) }),
    iron: ink('#7d8a9a', { light: last, dark: '#535d6b', rim: last }),
  };
  colours.set(key, made);
  return made;
}

export type Sheen = 'bright' | 'dull' | 'flash' | 'holy';
const SHEENS: Record<Sheen, Metals> = { bright: BRIGHT, dull: DULL, flash: FLASH, holy: HOLY };

export interface WeaponArt {
  id: string;
  paint(plate: Plate, at: At, metal: Metals): void;
  /** The part that leaves a trail, as a shape. */
  striking: readonly Vec[];
  /** The line of it that sweeps. For a two-sided head, on the side of the edge; `back` is the other. */
  sweep: readonly [Vec, Vec];
  back?: { striking: readonly Vec[]; sweep: readonly [Vec, Vec] };
  /** The line of it that leaves a trail when it goes all the way round: across it, so that the trail is a ribbon. */
  round?: readonly [Vec, Vec];
  /** How far along its point is. */
  tip: number;
  /** There is one in each hand (`Pose.offAim`). */
  pair?: boolean;
}

const mirror = (half: readonly Vec[]): Vec[] => [...half, ...half.toReversed().map(([u, v]): Vec => [u, -v])];

/** The lower half of a blade, for its bevel. */
const lower = (half: readonly Vec[]): Vec[] => [...half, [half.at(-1)![0], 0], [half[0][0], 0]];

const SWORD_HALF: readonly Vec[] = [[3, 2.6], [27, 2.4], [30, 1.7], [34, 0]];
const SWORD_BLADE = mirror(SWORD_HALF);
export const sword: WeaponArt = {
  id: 'sword',
  tip: 34,
  striking: SWORD_BLADE,
  sweep: [[4, 0], [34, 0]],
  paint(plate, at, m) {
    plate.line(at(-7, 0), at(2, 0), m.leather, 2);
    plate.disc(at(-8.5, 0), 2.1, m.brass);
    plate.polygon(SWORD_BLADE.map(([u, v]) => at(u, v)), m.steel);
    // The fuller: a groove down the middle that stops short of the point.
    plate.inlay(() => {
      plate.polygon(lower(SWORD_HALF).map(([u, v]) => at(u, v)), m.shadow);
      plate.line(at(5, 0), at(22, 0), m.groove);
    });
    plate.polygon(([[1, -7], [4.4, -7.4], [3.6, 0], [4.4, 7.4], [1, 7]] as Vec[]).map(([u, v]) => at(u, v)), m.brass);
  },
};

const AXE_BLADE: readonly Vec[] = [[38, 1], [39, 5], [43.5, 11.5], [42.5, 14], [39, 16.2], [34, 17], [29, 16.4], [24, 14.4], [20.5, 11.8], [25, 10], [28.5, 7], [30, 1]];
const AXE_EDGE: readonly Vec[] = [[43.5, 11.5], [42.5, 14], [39, 16.2], [34, 17], [29, 16.4], [24, 14.4], [20.5, 11.8], [24.5, 12.6], [29.5, 14.2], [34, 14.6], [38.5, 13.8]];
const HAMMER: readonly Vec[] = [[28.5, -4], [39.5, -4], [39.5, -12], [28.5, -12]];
export const twinhead: WeaponArt = {
  id: 'twinhead',
  tip: 42,
  striking: AXE_BLADE,
  sweep: [[16, 8], [43, 14]],
  round: [[36, -8], [36, 16.5]],
  back: { striking: HAMMER, sweep: [[17, -8], [41, -10]] },
  paint(plate, at, m) {
    const shape = (points: readonly Vec[], c: Ink) => plate.polygon(points.map(([u, v]) => at(u, v)), c);
    plate.line(at(-17, 0), at(40, 0), m.wood, 2);
    plate.inlay(() => {
      plate.line(at(-5, 0), at(4, 0), m.leather, 2);
      plate.line(at(-15, 0), at(-10, 0), m.leather, 2);
    });
    plate.disc(at(-18, 0), 1.8, m.iron);
    // Langets: straps that keep the haft from being cut through.
    plate.inlay(() => plate.line(at(19, 0), at(30, 0), m.iron, 2));
    shape(AXE_BLADE, m.steel);
    plate.inlay(() => shape(AXE_EDGE, m.edge));
    // The hammer: a neck, a square block, and a wider face.
    shape([[31, 0], [37, 0], [37, -5], [31, -5]], m.iron);
    shape(HAMMER, m.iron);
    shape([[27, -11.4], [41, -11.4], [41, -14.6], [27, -14.6]], m.steel);
    shape([[29.5, 2.4], [39, 2.4], [39, -2.4], [29.5, -2.4]], m.iron);
    shape([[39, 1.8], [44, 0], [39, -1.8]], m.steel);
  },
};

const LEAF_HALF: readonly Vec[] = [[38, 1.2], [42, 3.6], [46, 4.6], [51, 3.4], [60, 0]];
const LEAF = mirror(LEAF_HALF);
export const spear: WeaponArt = {
  id: 'spear',
  tip: 60,
  striking: LEAF,
  sweep: [[36, 0], [60, 0]],
  round: [[50, -4], [50, 4]],
  paint(plate, at, m) {
    plate.line(at(-32, 0), at(37, 0), m.wood, 2);
    plate.inlay(() => {
      plate.line(at(-4, 0), at(4, 0), m.leather, 2);
      plate.line(at(-32, 0), at(-28, 0), m.iron, 2);
      // Langets, from the socket down the shaft.
      plate.line(at(24, 0), at(36, 0), m.iron, 2);
    });
    plate.polygon(([[33, 2], [38, 1.6], [38, -1.6], [33, -2]] as Vec[]).map(([u, v]) => at(u, v)), m.iron);
    plate.polygon(LEAF.map(([u, v]) => at(u, v)), m.steel);
    plate.inlay(() => {
      plate.polygon(lower(LEAF_HALF).map(([u, v]) => at(u, v)), m.shadow);
      plate.line(at(40, 0), at(54, 0), m.groove);
    });
    // A collar with two short wings under the leaf.
    plate.polygon(([[34.5, -4], [36.5, -4], [36.5, 4], [34.5, 4]] as Vec[]).map(([u, v]) => at(u, v)), m.brass);
  },
};

const FANG: readonly Vec[] = [[2, -1.8], [2, 2.4], [8, 3.6], [13, 3], [17, 1], [20.6, -2.8], [14.6, -1.5], [8, -1.2]];
/** One of the two: curved like what they are named for, thick at the back and all edge in front. */
export const fangs: WeaponArt = {
  id: 'fangs',
  tip: 20,
  pair: true,
  striking: FANG,
  sweep: [[4, 0], [20, 0]],
  round: [[17, -3], [17, 4]],
  paint(plate, at, m) {
    plate.line(at(-5, 0), at(1, 0), m.leather, 2);
    plate.disc(at(-6.4, 0), 1.7, m.brass);
    plate.polygon(FANG.map(([u, v]) => at(u, v)), m.steel);
    plate.inlay(() => {
      plate.polygon(([[3, 1.1], [8, 2], [13, 1.6], [18, 0], [13, 3], [8, 3.6], [3, 2.5]] as Vec[]).map(([u, v]) => at(u, v)), m.edge);
      plate.line(at(4, -0.2), at(11, 0.2), m.groove);
    });
    plate.polygon(([[0.4, -3.4], [2.4, -3.8], [2.6, 0], [2.4, 4.6], [0.4, 3.8]] as Vec[]).map(([u, v]) => at(u, v)), m.brass);
  },
};

const SCYTHE: readonly Vec[] = [[41, -3], [46.5, -2], [50, 4], [50, 11], [46.5, 18.5], [40, 25], [31, 29.5], [21, 31], [29, 26], [35.5, 20], [39.5, 13], [41, 6]];
const SCYTHE_EDGE: readonly Vec[] = [[41, 6], [39.5, 13], [35.5, 20], [29, 26], [21, 31], [30.4, 27.4], [37.6, 21.4], [42, 13.6], [43.4, 6]];
/** A war scythe: a shaft as long as he is, and a blade like the new moon that comes back towards whoever holds it. */
export const reaper: WeaponArt = {
  id: 'reaper',
  tip: 46,
  striking: SCYTHE,
  sweep: [[28, 27], [49, 7]],
  round: [[44, -4], [44, 19]],
  paint(plate, at, m) {
    const shape = (points: readonly Vec[], c: Ink) => plate.polygon(points.map(([u, v]) => at(u, v)), c);
    plate.line(at(-24, 0), at(42, 0), m.wood, 2);
    plate.inlay(() => {
      plate.line(at(-4, 0), at(4, 0), m.leather, 2);
      plate.line(at(-17, 0), at(-11, 0), m.leather, 2);
      plate.line(at(28, 0), at(38, 0), m.iron, 2);
    });
    plate.disc(at(-25, 0), 1.8, m.iron);
    shape(SCYTHE, m.steel);
    plate.inlay(() => {
      shape(SCYTHE_EDGE, m.edge);
      plate.line(at(47, 6), at(43.5, 17), m.groove);
    });
    // The socket, with a spike behind the blade.
    shape([[37, 2.4], [43, 2.6], [43, -2.6], [37, -2.4]], m.iron);
    shape([[39, -2], [42.5, -2], [39.5, -8.5]], m.steel);
  },
};

/** The haft, the chain as it hangs, and how far off the star is when it is swung. */
const FLAIL = { haft: 14, hangs: 12, star: 34, spikes: 7.4 };
const RAYS = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4 + 0.3);
/**
 * A star on a chain. What it does with its width is its own: held at 1 it is swung, and the chain is taut; at 0 it hangs
 * straight down from the haft. Seen longer than it is (`Pose.long`), only more chain has been let out.
 */
export const chainstar: WeaponArt = {
  id: 'chainstar',
  tip: 40,
  striking: [[28, 0], [30, 4.4], [34, 6], [38, 4.4], [40, 0], [38, -4.4], [34, -6], [30, -4.4]],
  sweep: [[20, 0], [40, 0]],
  round: [[34, -5], [34, 5]],
  paint(plate, at, m) {
    const [o, along, across] = [at(0, 0), at(1, 0), at(0, 1)];
    const long = Math.max(0.2, Math.hypot(along[0] - o[0], along[1] - o[1]));
    const taut = Math.min(1, Math.hypot(across[0] - o[0], across[1] - o[1]));
    const end = at(FLAIL.haft / long, 0);
    const out = at(FLAIL.star, 0);
    const star: Vec = [end[0] + (out[0] - end[0]) * taut, end[1] - FLAIL.hangs * (1 - taut) + (out[1] - end[1]) * taut];
    plate.line(at(-9 / long, 0), end, m.wood, 2);
    plate.inlay(() => plate.line(at(-7 / long, 0), at(2 / long, 0), m.leather, 2));
    plate.disc(at(-10 / long, 0), 1.7, m.iron);
    const links = Math.max(3, Math.round(Math.hypot(star[0] - end[0], star[1] - end[1]) / 3));
    // Between hanging and swung it is loose, and bends.
    const loose = 5 * taut * (1 - taut) * 4;
    for (let i = 1; i < links; i++) {
      const t = i / links;
      plate.disc([end[0] + (star[0] - end[0]) * t, end[1] + (star[1] - end[1]) * t - Math.sin(t * Math.PI) * loose], i % 2 ? 1.3 : 0.8, i % 2 ? m.iron : m.steel);
    }
    plate.disc(end, 1.9, m.brass);
    plate.together(() => {
      for (const a of RAYS) {
        const [cos, sin] = [Math.cos(a), Math.sin(a)];
        plate.polygon([[star[0] - sin * 1.9, star[1] + cos * 1.9], [star[0] + cos * FLAIL.spikes, star[1] + sin * FLAIL.spikes], [star[0] + sin * 1.9, star[1] - cos * 1.9]], m.steel);
      }
      plate.disc(star, 4.3, m.iron);
    });
    plate.inlay(() => plate.disc([star[0] - 1.3, star[1] + 1.4], 1.3, m.edge));
  },
};

const KNIFE: readonly Vec[] = [[2, -1.5], [2, 1.9], [15, 2.1], [20, 1], [24, -1.5], [17, -1.5]];
/** The Knifer's: one edge, a clipped point. */
export const knife: WeaponArt = {
  id: 'knife',
  tip: 24,
  striking: KNIFE,
  sweep: [[4, 0], [24, 0]],
  paint(plate, at, m) {
    plate.line(at(-4, 0), at(1, 0), m.leather, 2);
    plate.polygon(KNIFE.map(([u, v]) => at(u, v)), m.steel);
    plate.polygon(([[0.5, -3], [2.5, -3], [2.5, 3.4], [0.5, 3.4]] as Vec[]).map(([u, v]) => at(u, v)), m.iron);
  },
};

const LONG_HALF: readonly Vec[] = [[3, 2.1], [34, 1.8], [40, 1.2], [45, 0]];
const LONG_BLADE = mirror(LONG_HALF);
/** The Blade's: long, thin and clean, with a grip for two hands. */
export const longsword: WeaponArt = {
  id: 'longsword',
  tip: 45,
  striking: LONG_BLADE,
  sweep: [[6, 0], [45, 0]],
  paint(plate, at, m) {
    plate.line(at(-11, 0), at(2, 0), m.leather, 2);
    plate.disc(at(-12, 0), 1.9, m.iron);
    plate.polygon(LONG_BLADE.map(([u, v]) => at(u, v)), m.steel);
    plate.inlay(() => {
      plate.polygon(lower(LONG_HALF).map(([u, v]) => at(u, v)), m.shadow);
      plate.line(at(5, 0), at(18, 0), m.groove);
    });
    plate.polygon(([[1, -8], [3, -8], [3, 8], [1, 8]] as Vec[]).map(([u, v]) => at(u, v)), m.iron);
  },
};

const TOLL_BLADE: readonly Vec[] = [[12.5, 1], [11.5, 5], [8, 8.4], [3, 10], [4.4, 13], [8.6, 16.2], [13.6, 18], [19, 18], [24, 16], [27.6, 12.2], [28.4, 8.4], [24.6, 6.4], [23, 1]];
const TOLL_EDGE: readonly Vec[] = [[3, 10], [4.4, 13], [8.6, 16.2], [13.6, 18], [19, 18], [24, 16], [27.6, 12.2], [28.4, 8.4], [25.6, 11.6], [22.6, 14], [20.4, 15.2], [19.6, 14.2], [18.4, 15.8], [14, 15.6], [9.4, 13.8], [6, 11.4]];
const COIN_RIM = ink('#c08a30', { light: '#f0cc70', dark: '#7c5a1c', rim: '#ffe9ab' });
const COIN_HOLE = ink('#3a2614');
/** Grusk's, in his own size: twice this in pixels. As long as he is, with a beard on the blade, a hook behind it, and coins let into the steel. */
export const tollAxe: WeaponArt = {
  id: 'tollAxe',
  tip: 30,
  striking: TOLL_BLADE,
  sweep: [[8, 9], [27, 15]],
  round: [[17, -7], [17, 18]],
  paint(plate, at, m) {
    const shape = (points: readonly Vec[], c: Ink) => plate.polygon(points.map(([u, v]) => at(u, v)), c);
    plate.limb(at(-18, 0), at(24, 0), 1, 1, m.wood);
    plate.inlay(() => {
      for (const u of [-15, -12.6, -3, -0.6, 1.8, 4.2]) shape([[u, 1.2], [u + 1.5, 1.2], [u + 0.7, -1.2], [u - 0.8, -1.2]], m.leather);
    });
    shape([[-17, 1.8], [-19, 1.8], [-21, 0], [-19, -1.8], [-17, -1.8]], m.iron);
    // The hook at the back, for pulling riders down.
    shape([[21.6, -1], [22.4, -4.4], [18, -11], [16.4, -11.6], [17.6, -5.6], [14, -1]], m.iron);
    shape(TOLL_BLADE, m.steel);
    plate.inlay(() => {
      shape(TOLL_EDGE, m.edge);
      for (const [u, v] of [[12.6, 7.4], [17.4, 7.4], [22.2, 7.4]] as const) {
        plate.disc(at(u, v), 1.5, COIN_RIM);
        plate.disc(at(u, v), 0.5, COIN_HOLE);
      }
    });
    // The socket, its rivets, and the langets down the haft.
    shape([[11.6, 2], [24, 2], [24, -2], [11.6, -2]], m.iron);
    shape([[11.6, 1], [5.6, 0.6], [5.6, -0.6], [11.6, -1]], m.iron);
    plate.inlay(() => {
      for (const u of [13.6, 17.8, 22]) plate.disc(at(u, 0), 0.7, m.brass);
    });
    shape([[24, 1.7], [30, 0], [24, -1.7]], m.steel);
  },
};

const KING_HALF: readonly Vec[] = [[4, 3.4], [8, 2.5], [26, 2.1], [32, 1.5], [36.5, 0]];
const KING_BLADE = mirror(KING_HALF);
/** The Marrow King's, in his own size: a sword for two hands, as long as the elf is tall and half as long again, with lugs above the guard. */
export const kingSword: WeaponArt = {
  id: 'kingSword',
  tip: 36.5,
  striking: KING_BLADE,
  sweep: [[8, 0], [36.5, 0]],
  round: [[30, -2], [30, 2]],
  paint(plate, at, m) {
    const shape = (points: readonly Vec[], c: Ink) => plate.polygon(points.map(([u, v]) => at(u, v)), c);
    plate.limb(at(-10, 0), at(1, 0), 0.9, 0.9, m.leather);
    plate.disc(at(-11, 0), 1.6, m.brass);
    shape(KING_BLADE, m.steel);
    plate.inlay(() => {
      shape(lower(KING_HALF), m.shadow);
      plate.line(at(6, 0), at(23, 0), m.groove, 0.5);
    });
    // Two lugs that catch another blade, and a guard whose ends turn up like a crown's.
    shape([[5.4, 2], [7.6, 5], [8.2, 2]], m.steel);
    shape([[5.4, -2], [7.6, -5], [8.2, -2]], m.steel);
    shape([[0.4, 1], [1.4, 7], [4.6, 8.6], [3, 5], [2.6, 0], [3, -5], [4.6, -8.6], [1.4, -7], [0.4, -1]], m.brass);
  },
};

const PENNON = ink('#2f6f78', { light: '#4fa0a4', dark: '#1d454c', rim: '#8fe0d8' });
/** Varn's, in his own units. Pale ash bound with iron, a long head, a plate to keep the hand, and what is left of a pennon. */
export const lance: WeaponArt = {
  id: 'lance',
  tip: 56,
  striking: [[42, 1.4], [46, 3], [56, 0], [46, -3], [42, -1.4]],
  sweep: [[34, 0], [56, 0]],
  round: [[46, -3], [46, 3]],
  paint(plate, at, m) {
    const shape = (points: readonly Vec[], c: Ink) => plate.polygon(points.map(([u, v]) => at(u, v)), c);
    plate.limb(at(-24, 0), at(42, 0), 1.3, 0.9, m.wood);
    plate.inlay(() => {
      for (let u = -20; u < 38; u += 7) plate.line(at(u, -1.2), at(u + 2, 1.2), m.iron, 1);
      plate.line(at(-4, 0), at(4, 0), m.leather, 2);
    });
    shape([[36, 0], [28, 3.4], [22, 1.6], [16, 5.4], [18, 0.4]], PENNON);
    shape([[7, -3.6], [9.4, -1.4], [9.4, 1.4], [7, 3.6], [6, 0]], m.brass);
    shape([[40, 1.6], [45, 3.2], [56, 0], [45, -3.2], [40, -1.6]], m.steel);
    plate.inlay(() => plate.line(at(42, 0), at(52, 0), m.groove));
  },
};

/** Half of a bow, from the grip to its upper end, and back down its inner side. */
const BOW_HALF: readonly Vec[] = [[2.2, 0], [2.4, 5], [0.8, 12], [-3, 20], [-7, 25.6], [-5.6, 29], [-8.4, 28], [-9.4, 25], [-5, 18.6], [-1.4, 11], [0.2, 5], [0, 0]];
/** The Bowman's, taller than he is. `u` is the way the arrow goes, and `v` along the bow. Drawn, more of `u` is seen: it bends. */
export const longbow: WeaponArt = {
  id: 'longbow',
  tip: 26,
  striking: BOW_HALF,
  sweep: [[0, -28], [0, 28]],
  paint(plate, at, m) {
    plate.together(() => {
      for (const side of [1, -1]) plate.polygon(BOW_HALF.map(([u, v]) => at(u, v * side)), m.wood);
    });
    plate.inlay(() => plate.line(at(1.2, -4), at(1.2, 4), m.leather, 2));
    for (const side of [1, -1]) plate.polygon(([[-5.6, 26], [-5, 29.4], [-8.8, 28.4], [-8, 25.8]] as Vec[]).map(([u, v]) => at(u, v * side)), m.steel);
  },
};
/** Where the string is tied. */
export const BOW_ENDS: readonly [Vec, Vec] = [[-7.4, 28], [-7.4, -28]];

/** On the string, held by its end. */
export const arrow: WeaponArt = {
  id: 'arrow',
  tip: 30,
  striking: [[24, 1.4], [30, 0], [24, -1.4]],
  sweep: [[0, 0], [30, 0]],
  paint(plate, at, m) {
    plate.line(at(0, 0), at(25, 0), m.wood);
    plate.polygon(([[0, 2.2], [6, 1.8], [7.4, 0], [6, -1.8], [0, -2.2], [1.6, 0]] as Vec[]).map(([u, v]) => at(u, v)), m.edge);
    plate.polygon(([[23.6, 2.4], [31, 0], [23.6, -2.4]] as Vec[]).map(([u, v]) => at(u, v)), m.steel);
  },
};

const PIKE_HALF: readonly Vec[] = [[62, 1.2], [65, 2.6], [70, 2.2], [78, 0]];
const PIKE_POINT = mirror(PIKE_HALF);
/** The Pikeman's: twice as long as he is tall, with a point like a needle and a cross-bar under it. */
export const pike: WeaponArt = {
  id: 'pike',
  tip: 78,
  striking: PIKE_POINT,
  sweep: [[56, 0], [78, 0]],
  paint(plate, at, m) {
    plate.line(at(-24, 0), at(62, 0), m.wood, 2);
    plate.inlay(() => {
      plate.line(at(-3, 0), at(4, 0), m.leather, 2);
      plate.line(at(14, 0), at(20, 0), m.leather, 2);
      plate.line(at(46, 0), at(61, 0), m.iron, 2);
    });
    // The butt is shod, for shoving.
    plate.polygon(([[-22, 2.6], [-28, 2.2], [-28, -2.2], [-22, -2.6]] as Vec[]).map(([u, v]) => at(u, v)), m.iron);
    plate.polygon(PIKE_POINT.map(([u, v]) => at(u, v)), m.steel);
    plate.inlay(() => plate.polygon(lower(PIKE_HALF).map(([u, v]) => at(u, v)), m.shadow));
    plate.polygon(([[60, -5.6], [62, -5.6], [62, 5.6], [60, 5.6]] as Vec[]).map(([u, v]) => at(u, v)), m.iron);
  },
};

export const weaponArt: Readonly<Record<string, WeaponArt>> = { sword, twinhead, spear, fangs, reaper, chainstar, knife, longsword, tollAxe, kingSword, lance, longbow, arrow, pike };

export function paintWeapon(plate: Plate, art: WeaponArt, held: Held, sheen: Sheen = 'bright', gifts: readonly string[] = []): void {
  art.paint(plate, (u, v) => onWeapon(held, u, v), sheen === 'bright' && gifts.length ? giftedMetals(gifts) : SHEENS[sheen]);
}
