import type { AttackDef, FighterDef } from '../types';

/** For the two of them together: `src/sim/systems/riding.ts`. Steps, and pixels. */
export const RIDING = {
  /** He comes in this far, rears up for so long, and shouts so many steps into it. */
  enters: 116,
  rears: 64,
  shouts: 22,
  /** The stone he shows it on is at least this far from him. */
  runUp: 110,
  /** Steps off the screen before the horn. */
  waits: 34,
  /** How near behind somebody a stone must be for him not to see it, and how much farther with every charge that comes to nothing. Longer on Squire, as wind-ups are. */
  hides: 84,
  careless: 45,
  /** After so many he sees no stone at all: nobody is safe between two of them for ever, and no fight stalls. */
  blind: 4,
  /** How well somebody must stand in the line to hide anything. */
  between: 9,
  /** The most the line moves across the road in a step, after its target. */
  follows: 1.6,
  /** Off he goes: up, and along the road. With less road than this in front of him he goes back the other way. */
  thrown: { up: 2.6, along: 2.5, road: 96 },
  /** Steps he lies there. Longer on Squire. */
  stunned: 126,
  /** Steps he fights on foot, once he is on his feet, before he whistles. Shorter on Squire, by as much as wind-ups are longer. */
  foot: 560,
  /** Steps to climb up. */
  mounts: 26,
  /** How near the horse must be. */
  near: 34,
  /** In his second phase, from so far inside the edge he throws a lance before he rides off. */
  throws: 62,
  /** The horse alone, in his second phase: steps it waits off the screen, and the least time on foot he must have left. */
  alone: { waits: 130, left: 150 },
  /** Once he has fallen: the step of his fall at which the horse comes, how far from him the horse stops, how long it looks at him, and how long it shakes itself. */
  free: { comes: 84, beside: 78, looks: 34, shakes: 84, pace: 0.7 },
};

/** For `src/sim/ai/varn.ts`, as `GRUSK`. */
export const VARN = {
  thrust: { from: 34, to: 84, aim: 5 },
  sweep: { to: 62, aim: 15 },
  /** Nearer than this he may hop back. */
  hop: 40,
  near: 44,
  /** Steps from one attack to the next, at the least, where enemies attack one at a time. */
  breath: 270,
};

const his = { through: true, stamina: 0, knocksDown: true } as const;
/** On foot he hits hard, so that a blow not seen coming costs; less so on Squire. */
const onFoot = { ...his, mild: 0.75 } as const;

/** Each hits for fewer steps than a roll is safe for. */
const attacks: AttackDef[] = [
  // Drawn right back, and then all the length of the lance.
  {
    ...onFoot,
    id: 'varn.thrust',
    steps: 104,
    windup: 46,
    spans: [{ from: 46, to: 53, box: { x0: 8, x1: 88, y0: 16, y1: 42, z: 7 } }],
    harm: 46,
    kind: 'pierce',
    poiseHarm: 30,
    knockback: 40,
    moves: [{ from: 42, to: 49, speed: 2 }],
    cancelFrom: 104,
    pose: 'varn.thrust',
    hold: 7,
  },
  // On Knight, and in his second phase: and once more, a step further on, after whoever has stepped back.
  {
    ...onFoot,
    id: 'varn.thrusts',
    steps: 140,
    windup: 46,
    spans: [{ from: 46, to: 53, box: { x0: 8, x1: 88, y0: 16, y1: 42, z: 7 } }, { from: 86, to: 93, box: { x0: 8, x1: 88, y0: 16, y1: 42, z: 7 }, blow: 1 }],
    harm: 46,
    kind: 'pierce',
    poiseHarm: 30,
    knockback: 40,
    moves: [{ from: 42, to: 49, speed: 2 }, { from: 78, to: 88, speed: 2.6 }],
    cancelFrom: 140,
    pose: 'varn.thrusts',
    hold: 7,
  },
  {
    ...onFoot,
    id: 'varn.sweep',
    steps: 112,
    windup: 52,
    spans: [{ from: 52, to: 59, box: { x0: -24, x1: 68, y0: 6, y1: 48, z: 20 } }],
    harm: 41,
    kind: 'cut',
    poiseHarm: 30,
    knockback: 44,
    moves: [{ from: 47, to: 53, speed: 1 }],
    cancelFrom: 112,
    pose: 'varn.sweep',
    hold: 6,
  },
  // Low at the ankles, and away.
  {
    ...onFoot,
    id: 'varn.hop',
    steps: 84,
    windup: 38,
    spans: [{ from: 38, to: 43, box: { x0: 0, x1: 52, y0: 0, y1: 18, z: 12 } }],
    harm: 25,
    kind: 'crush',
    poiseHarm: 20,
    knockback: 26,
    moves: [{ from: 40, to: 56, speed: -4.4 }],
    cancelFrom: 84,
    pose: 'varn.hop',
    hold: 4,
  },
  // The same, and as soon as he lands all the length of the lance at whoever came after him.
  {
    ...onFoot,
    id: 'varn.hops',
    steps: 146,
    windup: 38,
    spans: [
      { from: 38, to: 43, box: { x0: 0, x1: 52, y0: 0, y1: 18, z: 12 }, gives: { harm: 25, poiseHarm: 20, knockback: 26 } },
      { from: 92, to: 99, box: { x0: 8, x1: 88, y0: 16, y1: 42, z: 7 }, blow: 1 },
    ],
    harm: 46,
    kind: 'pierce',
    poiseHarm: 30,
    knockback: 40,
    moves: [{ from: 40, to: 56, speed: -4.4 }, { from: 84, to: 95, speed: 3.4 }],
    cancelFrom: 146,
    pose: 'varn.hops',
    hold: 6,
  },
  // From the saddle.
  {
    ...his,
    id: 'varn.lance',
    steps: 84,
    windup: 52,
    spans: [],
    makes: [{ at: 52, missile: 'lance', x: 22, y: 30, aims: 'target' }],
    harm: 24,
    kind: 'pierce',
    poiseHarm: 20,
    knockback: 30,
    moves: [],
    cancelFrom: 84,
    pose: 'varn.lance',
    hold: 5,
  },
];

/** Varn the Barrow Rider (GDD §7.3). In the saddle nothing hurts him. */
export const varn: FighterDef = {
  id: 'varn',
  name: 'Varn the Barrow Rider',
  health: 1550,
  mild: { health: 0.85 },
  speed: { along: 1.3, across: 0.8 },
  poise: 120,
  poiseReturns: 900,
  staggers: 120,
  staggerTakes: 1.5,
  steady: true,
  size: { width: 24, height: 58, depth: 12 },
  takes: { crush: 1.16 },
  attacks,
  weapons: [],
  mind: 'varn',
  waits: { ring: 60, rest: 8 },
  rig: 'varn',
  rides: 'varn-horse',
  bones: true,
  boss: true,
  roar: { steps: 84, at: 40, radius: 150, push: 80 },
  phases: [{ below: 0.5, speed: 1.2, windup: 0.86, rest: 0.5 }],
  falls: { steps: 620, lands: [30, 96] },
  sparks: 300,
};

/** So many steps at the most to run right across the screen. */
const RUNS = 110;
const run = (id: string, windup: number, x1: number, harm: number): AttackDef => ({
  ...his,
  id: `varn-horse.${id}`,
  steps: windup + RUNS + 58,
  windup,
  followsUntil: windup - 36,
  spans: [{ from: windup, to: windup + RUNS, box: { x0: 0, x1, y0: 0, y1: 60, z: 8 } }],
  harm,
  kind: 'crush',
  poiseHarm: 30,
  knockback: 60,
  moves: [{ from: windup, to: windup + RUNS, speed: 6.4 }],
  passes: true,
  charges: true,
  cancelFrom: windup + RUNS + 58,
  pose: `varn-horse.${id}`,
  hold: 8,
  mild: 0.85,
});

/** His horse. Nothing ever hurts it. It has no wish of its own until he falls. */
export const horse: FighterDef = {
  id: 'varn-horse',
  name: 'The Barrow Horse',
  health: 1000,
  speed: { along: 3.2, across: 1.4 },
  poise: 1e6,
  steady: true,
  warded: true,
  size: { width: 72, height: 62, depth: 12 },
  takes: {},
  // With him on its back, the point of the lance goes before it.
  attacks: [run('charge', 92, 58, 26), run('alone', 84, 46, 20)],
  weapons: [],
  mind: 'horse',
  rig: 'varn-horse',
  mount: { beyond: 66, seat: 37 },
  sparks: 0,
};
