import type { AttackDef, FighterDef, MakeDef } from '../types';

/** For his own rules (`src/sim/systems/harrowroot.ts`), his mind, his picture and the words over him. Steps, and pixels on the road. */
export const OAK = {
  /** How he wakes. He stands there like any oak; leaves fall; the crack in his bark lights; he shouts; he begins. */
  wakes: { stirs: 40, lights: 84, shouts: 130, steps: 176 },
  /** So many pods in the crack and he sags. Each takes `each` of its health, whatever the difficulty and however many play. */
  pods: 3,
  each: 30,
  /** Steps he reels for each. */
  reels: 26,
  /** Steps the bough hangs over the edge of the road before it comes down. */
  bough: 62,
  /** What comes out of a pod that is left, and how many of them there may be, and one more for a second player. */
  hatch: { fighter: 'twigling', most: 3 },
  /** His feet, once he walks. One goes up so many steps into a stamp, follows whoever he is after, and stands still for the last `locks` of it. */
  stamp: { up: 14, follows: 4, locks: 30, inside: 40, lane: [16, 46] as const, /** The hollow is open for so long after it has come down. */ stays: 46 },
  feet: { 'left-foot': -78, 'right-foot': 78 } as Record<string, number>,
  /** How far from the middle of the screen he walks, and how near to whoever he is after he wants to be. */
  roams: 66,
  near: 26,
};

const his = { stamina: 0, through: true, hold: 0 } as const;
/** An attack that only makes something. The harm is what its warning is as large as. */
const makes = (id: string, steps: number, what: MakeDef[], harm: number, pose = id): AttackDef => ({
  ...his, id: `harrowroot.${id}`, steps, windup: what[0].at, spans: [], moves: [], makes: what, harm, kind: 'crush', poiseHarm: 0, knockback: 0, knocksDown: true, cancelFrom: steps, pose: `harrowroot.${pose}`,
});

const stamp = (side: 'left' | 'right'): AttackDef => ({
  ...his, id: `harrowroot.stamp-${side}`,
  steps: 176, windup: 104, moves: [],
  spans: [{ from: 104, to: 108, part: `${side}-foot`, box: { x0: -36, x1: 36, y0: 0, y1: 30, z: 16 } }],
  makes: [{ at: 104, patch: 'harrowroot.shock', x: 0, part: `${side}-foot` }],
  harm: 46, mild: 0.42, kind: 'crush', poiseHarm: 40, knockback: 44, knocksDown: true, hold: 8,
  cancelFrom: 176,
  pose: 'harrowroot.stamp',
});

const attacks: AttackDef[] = [
  // Two pods out of his crown, at where whoever he is after stands as each is let go.
  makes('pods', 128, [{ at: 40, missile: 'pod', x: -74, y: 150, aims: 'target' }, { at: 72, missile: 'pod', x: 80, y: 150, aims: 'target' }], 10),
  // The road cracks where they stand, and again where they have gone, and again.
  makes('roots', 166, [0, 1, 2].map((i) => ({ at: 34 + i * 36, patch: 'harrowroot.root', x: 0, aims: 'target' })), 24),
  // A bough goes up on one side, comes down at the edge of the screen, and is dragged in along the road to his foot.
  makes('branch-left', 190, [{ at: 24, patch: 'harrowroot.bough', x: -252 }], 28, 'branch'),
  makes('branch-right', 190, [{ at: 24, patch: 'harrowroot.bough', x: 252, back: true }], 28, 'branch'),
  stamp('left'),
  stamp('right'),
];

const foot = (id: string) => ({ id, x: OAK.feet[id], y: 0, z: -30, size: { width: 52, height: 30, depth: 20 }, health: 1, warded: true, away: true });

/** GDD §11.4. An oak with a hole in it, and something green alive inside. No blow hurts his bark: his own pods do. */
export const harrowroot: FighterDef = {
  id: 'harrowroot',
  name: 'Harrowroot, the Old Oak',
  health: 970,
  speed: { along: 0.42, across: 0 },
  // It is the pods that bring him down.
  poise: 1e6,
  steady: true,
  size: { width: 90, height: 190, depth: 20 },
  takes: {},
  bodiless: true,
  parts: [
    // The crack, over the reach of every weapon. It is what a pod that is sent back flies at.
    { id: 'crack', x: 0, y: 72, z: 6, size: { width: 14, height: 50, depth: 30 }, health: OAK.pods * OAK.each },
    // Where the green light is, once it is open: low, and far enough out over the road for a sword.
    { id: 'hollow', x: 0, y: 4, z: -24, size: { width: 74, height: 66, depth: 56 }, takes: { cut: 1.3, crush: 0.9, fire: 1.4 }, away: true },
    { id: 'bark', x: 0, y: 0, z: 2, size: { width: 104, height: 120, depth: 26 }, health: 1, warded: true },
    foot('left-foot'),
    foot('right-foot'),
  ],
  bars: { poise: ['crack'] },
  stoops: { part: 'hollow', comes: 34, lies: 330, goes: 34, friend: 60 },
  attacks,
  weapons: [],
  mind: 'harrowroot',
  waits: { ring: 60, rest: 20 },
  rig: 'harrowroot',
  matter: 'wood',
  boss: true,
  comes: { from: 'rooted', x: 240, z: 64 },
  // He tears his roots out of the ground one after another, and shouts as the last comes free.
  roar: { steps: 236, at: 176, radius: 210, push: 80, raises: false, rips: [34, 70, 102, 130, 160] },
  phases: [{ below: 0.5, speed: 1, windup: 0.9, rest: 0.8 }],
  falls: { steps: 260, lands: [70], stays: true },
  epitaph: 'THE OAK SLEEPS',
  strides: 26,
  sparks: 250,
};
