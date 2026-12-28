import type { AttackDef, FighterDef, MakeDef } from '../types';

/** For his own rules (`src/sim/systems/skarn.ts`), his mind and his picture. Steps, and pixels on the road. */
export const SKARN = {
  feet: ['near-foot', 'far-foot'],
  /** A foot is up so many steps into a stamp. Its shadow goes after whoever he is after, and stands still for the last `locks` steps. */
  stamp: { up: 14, follows: 5, locks: 26 },
  /** Where a foot may come down: this far inside the screen, and how deep on the road each of them stands. */
  inside: 62,
  lanes: { 'near-foot': [12, 28], 'far-foot': [40, 58] } as Record<string, readonly [number, number]>,
  /** Once a foot gives way: the head takes `comes` steps to come down, lies there, and takes `goes` to go up again. Against two it lies `friend` steps longer: time to raise the other. */
  stoop: { comes: 46, lies: 400, goes: 40, friend: 80 },
  /** From whoever he is after to the middle of his head, and how far inside the screen that stays. */
  head: { away: 100, inside: 84, lane: [20, 44] as const },
  /** Emberlings out of the surf: so many as his second phase begins, and `again` so many each time he has risen while there are none. */
  calls: { fighter: 'emberling', count: 2, again: 0, sides: [{ from: 'right', z: 14 }, { from: 'left', z: 48 }] as const },
};

const his = { stamina: 0, through: true, hold: 0 } as const;
/** An attack that only calls something down. The harm is what its warning is as large as. */
const calls = (id: string, steps: number, makes: MakeDef[], pose = 'skarn.calls'): AttackDef => ({
  ...his, id, steps, windup: makes[0].at, spans: [], moves: [], makes, harm: 38, kind: 'fire', poiseHarm: 0, knockback: 0, knocksDown: true, cancelFrom: steps, pose,
});

const stampOf = (foot: string, id: string): AttackDef => ({
  ...his, id,
  steps: 148, windup: 70, moves: [],
  spans: [{ from: 70, to: 74, part: foot, box: { x0: -42, x1: 42, y0: 0, y1: 30, z: 17 } }],
  makes: [{ at: 70, patch: 'skarn.shock', x: 0, part: foot }],
  harm: 32, mild: 0.75, kind: 'crush', poiseHarm: 40, knockback: 44, knocksDown: true, hold: 8,
  cancelFrom: 148,
  pose: 'skarn.stamp',
});

/** Pillars one after another, each where his target stands as it is called. */
const chase = (count: number, apart: number): MakeDef[] => Array.from({ length: count }, (_, i) => ({ at: 40 + i * apart, patch: 'skarn.fire', x: 0, aims: 'target' }));
/** From where he stands, the whole screen in eight columns. */
const COLUMNS = Array.from({ length: 8 }, (_, i) => 310 - i * 60);
/** Every column burns on one side of the road, turn about, and then on the other. */
const rows = (apart: number): MakeDef[] => [0, 1].flatMap((turn) => COLUMNS.map((x, i): MakeDef => ({ at: 40 + turn * apart, patch: 'skarn.fire', x, z: (i + turn) % 2 ? 16 : -16 })));
/** The line is two thirds of the road deep: `gap` is the third with nothing in it. It comes in from his own side, or from the other. */
const line = (gap: number, back: boolean, at = 40): MakeDef[] => [0, 1, 2].filter((third) => third !== gap).map((third) => ({ at, patch: back ? 'skarn.line-back' : 'skarn.line', x: back ? 326 : -126, z: (third - 1) * 22 }));

const attacks: AttackDef[] = [
  stampOf('near-foot', 'skarn.stamp-near'),
  stampOf('far-foot', 'skarn.stamp-far'),
  calls('skarn.sweep', 168, [{ at: 46, patch: 'skarn.tail', x: -168 }], 'skarn.sweep'),
  calls('skarn.chase', 172, chase(3, 34)),
  calls('skarn.chases', 200, chase(5, 27)),
  calls('skarn.rows', 176, rows(50)),
  ...[0, 1, 2].flatMap((gap) => [false, true].map((back) => calls(`skarn.line-${gap}${back ? '-back' : ''}`, 190, line(gap, back)))),
  // His second phase: one from each side, with the way through in another place.
  ...[0, 1, 2].map((gap) => calls(`skarn.lines-${gap}`, 230, [...line(gap, false), ...line((gap + 1) % 3, true, 96)])),
];

const foot = { y: 0, size: { width: 84, height: 44, depth: 24 }, health: 215, takes: { cut: 1.12, crush: 1.2, pierce: 0.85, fire: 0.4 } };

/** GDD §7.4. All that is ever seen of him is two legs, a tail and, when a foot gives way, his head. */
export const skarn: FighterDef = {
  id: 'skarn',
  name: 'Skarn, the Walking Mountain',
  health: 1690,
  speed: { along: 0, across: 0 },
  // It is his feet that give way.
  poise: 1e6,
  steady: true,
  size: { width: 60, height: 400, depth: 20 },
  takes: {},
  bodiless: true,
  // Clear of the corner where a thumb is, for whoever plays on a phone.
  parts: [
    { ...foot, id: 'near-foot', x: 112, z: -14 },
    { ...foot, id: 'far-foot', x: 6, z: 18, warded: true },
    { id: 'head', x: 90, y: 0, z: 0, size: { width: 130, height: 64, depth: 34 }, takes: { cut: 1.81, crush: 1.54, pierce: 1.53, fire: 0.4 }, away: true },
  ],
  bars: { poise: ['near-foot', 'far-foot'] },
  stoops: { part: 'head', ...SKARN.stoop },
  attacks,
  weapons: [],
  mind: 'skarn',
  waits: { ring: 60, rest: 18 },
  rig: 'skarn',
  boss: true,
  comes: { from: 'above', x: 340, z: 32 },
  roar: { steps: 110, at: 48, radius: 190, push: 70 },
  phases: [{ below: 0.5, speed: 1, windup: 0.85, rest: 0.6 }],
  falls: { steps: 330, lands: [66, 150], stays: true },
  epitaph: null,
  sparks: 300,
};

