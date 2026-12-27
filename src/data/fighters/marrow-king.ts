import type { AttackDef, FighterDef, MakeDef, PartDef } from '../types';

/**
 * His seat, over the far edge of the road and in the middle of the screen, and how he comes to it and off it. In steps
 * and pixels. While he sits he faces left, so what is forward of him is on the left of the screen.
 */
export const THRONE = {
  /** How high he sits: over the reach of every weapon. */
  y: 66,
  /** His entrance. His eyes open; he pulls an old rein and a wall breathes; it snaps; he shouts; he begins. */
  wakes: 30,
  pulls: 62,
  snaps: 122,
  shouts: 158,
  enters: 200,
  /** The rein that snaps by itself, and what it did. */
  old: 'old-rein',
  shows: { patch: 'old-breath', x: -194 },
  /** All three cut: he hangs on the slack chains, then comes down onto the road in an arc so much higher, and lands so deep. */
  hangs: 40,
  leaps: 34,
  arc: 26,
  lands: 32,
};

const at = (z: number) => z - 64;
/** The three stand over the iron eyes in the floor of the heart chamber: 100, 240 and 380 from its left. Where a chain comes down to its ring in the floor. The box is the part of it that a sword can reach. */
const rein = (id: string, x: number, z: number): PartDef => ({ id, x, y: -THRONE.y, z: at(z), size: { width: 30, height: 48, depth: 22 }, health: 170, takes: { cut: 1.25, pierce: 0.8 }, matter: 'iron' });

/** For `src/sim/ai/marrow-king.ts` and `src/sim/systems/king.ts`. */
export const KING = {
  /** What each rein does, in the order he pulls them. A rein that is cut does nothing any more. */
  pulls: [
    { rein: 'rein-floor', attacks: ['king.tilt-left', 'king.tilt-right'] },
    { rein: 'rein-bones', attacks: ['king.call', 'king.call-two'] },
    { rein: 'rein-fire', attacks: ['king.breath-left', 'king.breath-right', 'king.breath-sides'] },
  ],
  /** The fire comes first where a player stands, then on the other side, and so by turns; and on both, so often. */
  sides: 0.3,
  /** Blackbones he will have about him, and one more for a second player. */
  guard: 2,
  /** On foot. The farthest he begins each from, from the middle of one to the middle of the other, and how well he lines up first. */
  chain: 84,
  chainAim: 11,
  thrust: { from: 58, to: 128, aim: 5 },
  ring: 96,
  rings: 0.45,
  /** He knits so often when he can, and not again for so long. */
  knits: 0.6,
  knitAgain: 600,
  near: 66,
  /** The heart burns: a wall of fire on either side for the rest of the fight, so far from the middle, and drops of it on whoever stands still. */
  heart: { patch: 'heartfire', x: 200, drop: 'heart-drop', every: 150, /** He himself keeps this far inside the screen. */ keeps: 96 },
};

/** He pulls a rein: nothing of him hits anybody. */
const pull = (id: string, windup: number, makes: MakeDef[]): AttackDef => ({
  id: `king.${id}`, pose: `king.${id.split('-')[0]}`,
  steps: windup + 46, windup, cancelFrom: windup + 46,
  spans: [], moves: [], makes,
  harm: 14, kind: 'fire', poiseHarm: 0, knockback: 0, knocksDown: false, hold: 0, through: true, stamina: 0,
});
const his = { through: true, stamina: 0, kind: 'cut', hold: 7 } as const;

const attacks: AttackDef[] = [
  // ---- On his seat
  pull('breath-left', 34, [{ at: 34, patch: 'hall-fire', x: 150, z: at(32) }]),
  pull('breath-right', 34, [{ at: 34, patch: 'hall-fire', x: -150, z: at(32) }]),
  pull('breath-sides', 34, [{ at: 34, patch: 'hall-fire-side', x: 195, z: at(32) }, { at: 34, patch: 'hall-fire-side', x: -195, z: at(32) }]),
  // Everybody slides towards the side where the grate is open.
  pull('tilt-left', 40, [{ at: 40, patch: 'tilt', x: 0, z: at(32) }, { at: 40, patch: 'grate', x: 206, z: at(32) }]),
  pull('tilt-right', 40, [{ at: 40, patch: 'tilt', x: 0, z: at(32), back: true }, { at: 40, patch: 'grate', x: -206, z: at(32) }]),
  pull('call', 44, [{ at: 44, calls: 'blade', from: 'wall', x: -110, z: 50 }]),
  pull('call-two', 44, [{ at: 44, calls: 'knifer', from: 'wall', x: 110, z: 50 }, { at: 60, calls: 'knifer', from: 'wall', x: -110, z: 22 }]),

  // ---- On the floor
  // One, two, and a third from over his head, which is the one to be afraid of. A roll gets through each; so does going back out of reach.
  {
    ...his,
    id: 'king.chain', pose: 'king.chain',
    steps: 190, windup: 42,
    spans: [
      { from: 42, to: 48, box: { x0: -14, x1: 94, y0: 0, y1: 70, z: 17 } },
      { from: 78, to: 84, box: { x0: -14, x1: 94, y0: 0, y1: 70, z: 17 }, blow: 1 },
      { from: 122, to: 127, box: { x0: 0, x1: 98, y0: 0, y1: 96, z: 9 }, blow: 2, gives: { harm: 55, mild: 0.24, knockback: 44, knocksDown: true } },
    ],
    moves: [{ from: 36, to: 42, speed: 1.6 }, { from: 64, to: 78, speed: 1.7 }, { from: 106, to: 122, speed: 1.8 }],
    harm: 10, mild: 0.45, poiseHarm: 24, knockback: 26, knocksDown: false,
    cancelFrom: 190,
  },
  // Along the road, as long as the spear and longer. A step across it is enough.
  {
    ...his,
    id: 'king.thrust', pose: 'king.thrust', kind: 'pierce',
    steps: 118, windup: 46,
    spans: [{ from: 46, to: 52, box: { x0: 0, x1: 116, y0: 12, y1: 50, z: 7 } }],
    moves: [{ from: 40, to: 50, speed: 3.2 }],
    harm: 15, mild: 0.7, poiseHarm: 26, knockback: 44, knocksDown: true,
    cancelFrom: 118,
  },
  // The sword goes into the floor, and bones come up out of it in a ring that runs outwards.
  {
    ...his,
    id: 'king.ring', pose: 'king.ring', kind: 'crush',
    steps: 128, windup: 52,
    spans: [], moves: [],
    makes: [{ at: 52, patch: 'bone-ring', x: 14 }],
    harm: 18, poiseHarm: 30, knockback: 30, knocksDown: true,
    cancelFrom: 128,
  },
  // Two piles become one Blackbone. Staggered in time, he does not get to it.
  {
    ...his,
    id: 'king.knit', pose: 'king.knit',
    steps: 104, windup: 58,
    spans: [], moves: [],
    makes: [{ at: 58, x: 0, knits: 2 }],
    harm: 14, poiseHarm: 0, knockback: 0, knocksDown: false,
    cancelFrom: 104,
  },
];

const REINS = ['rein-fire', 'rein-floor', 'rein-bones'];

export const marrowKing: FighterDef = {
  id: 'marrow-king',
  name: 'The Marrow King',
  health: 1520,
  mild: { health: 0.72 },
  speed: { along: 1.25, across: 0.85 },
  poise: 245,
  poiseReturns: 900,
  staggers: 145,
  staggerTakes: 1.5,
  steady: true,
  size: { width: 30, height: 96, depth: 14 },
  takes: { crush: 1.15, cut: 1, pierce: 0.6 },
  bones: true,
  attacks,
  weapons: [],
  mind: 'marrow-king',
  waits: { ring: 60, rest: 28 },
  rig: 'marrow-king',
  boss: true,
  ends: true,
  seated: true,
  warded: true,
  parts: [
    rein('rein-floor', 140, 38),
    rein('rein-bones', 0, 24),
    rein('rein-fire', -140, 38),
    { ...rein(THRONE.old, -202, 40), health: 1, away: true },
  ],
  bars: { health: REINS },
  roar: { steps: 96, at: 44, radius: 170, push: 80, raises: false },
  phases: [
    // Not by his health: he is in it once he is down from his seat.
    { below: 0, speed: 1, windup: 1, rest: 0.75 },
    { below: 1 / 3, speed: 1.25, windup: 0.85, rest: 0.45 },
  ],
  falls: { steps: 600, lands: [40, 104] },
  epitaph: 'THE CROWN IS BROKEN',
  sparks: 500,
};
