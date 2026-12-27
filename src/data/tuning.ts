// Numbers that belong to no one weapon, enemy or stage.

/** The picture, and so how much of the road is in sight. */
export const VIEW = { width: 480, height: 270 };

export const ROAD = {
  /** From the near edge (z 0) to the far one. */
  depth: 64,
  /** Players stay this far inside the screen's sides. */
  margin: 14,
  /** Where on the screen the foremost player walks before it scrolls. */
  lead: 230,
  /** Enemies may be this far off the screen, and no further. */
  beyond: 40,
  /** How close to the end of the road is the end. */
  exit: 60,
  /** The most it scrolls in a step, so that it glides after a player who has gone ahead. */
  glide: 3,
  /** Once it has scrolled this far past an encounter, nobody needs telling to go on. */
  goneOn: 48,
};

export const PLAYERS = {
  most: 2,
  /** Steps a press waits for its turn while the elf is busy. Longer than a cut takes to let go, and nobody who mashes could stop in time to roll. */
  patience: 10,
  flasks: 3,
  stamina: 100,
  /** Steps of standing or walking before he puts away another weapon and has the sword in his hand again. */
  sheathes: 40,
  /** How far apart they begin, across the road. */
  apart: 20,
  /** Longest name. */
  nameLength: 10,
  names: ['ELF', 'ELF TWO'],
};

/** How long things take that are not attacks, in steps. */
export const LENGTHS = {
  hurt: 16,
  stagger: 60,
  down: 46,
  /** The same for an enemy, who can be hit again as soon as he begins to get up: so the cuts after a slam find somebody. */
  downFoe: 28,
  rise: 22,
  drink: 44,
  dead: 50,
  /** Getting up from a fall, which nothing can interrupt. Longer than from a knockdown: whoever felled the elf is still there. */
  getUp: 48,
};

export const PUSH = {
  /** What is left of a push after each step. */
  friction: 0.85,
  gravity: 0.22,
  /** Up, for somebody knocked down. */
  lift: 2.2,
};

/** What a hit adds to the `hold` of its attack (`src/sim/hold.ts`). */
export const HOLD = {
  fit: { right: 1.3, plain: 1, wrong: 0.8 },
  /** Steps on top for the blow that fells somebody. */
  fells: 3,
  /** Longer than this drags when several fall one after another. */
  most: 12,
};

export const ROLL = {
  steps: 24,
  /** Of its steps, the first so many cannot be hurt. */
  safe: 12,
  /** How far it goes, along the road and across it. */
  along: 60,
  across: 34,
  stamina: 25,
  /** From this step a Hit may cut it short with a lunge. */
  lunges: 17,
  /** Steps after it in which a Hit is still a lunge. */
  after: 14,
  /** With nobody in front so near, a lunge turns to somebody as near behind, unless the player is steering. */
  seeks: 110,
};

/** Hit held down: the spear is drawn back, and thrust when it is let go. */
export const THRUST = {
  /** Steps Hit is held before it means this. The press itself was a cut, and by now that is over: so a tap never waits. */
  holds: 20,
  /** Steps to draw it back. Let go sooner, it goes when it is there. */
  draws: 12,
  /** How fast he walks meanwhile, as a share. */
  walks: 0.45,
};

export const STAMINA = {
  /** Steps after spending any before it refills. */
  rest: 30,
  /** The same, after spending the last of it. */
  winded: 60,
  /** What comes back each step. */
  refill: 1.2,
};

export const POISE = {
  /** Steps without a hit before it comes back. */
  rest: 90,
  /** The share of it that comes back each step. */
  refill: 1 / 120,
};

export const FLASK = {
  /** The step of the drink at which it does its work. Hit before that, the elf keeps the flask. */
  at: 26,
  /** Share of full health. */
  heals: 0.4,
};

export const COMBO = {
  /** Steps without a hit before it ends. */
  lasts: 120,
  /** What each hit gives, from so many hits on. `felled` multiplies the Sparks an enemy leaves. */
  ranks: [
    { from: 1, faith: 2, sparks: 0, felled: 1 },
    { from: 8, faith: 3, sparks: 1, felled: 1.5 },
    { from: 20, faith: 4, sparks: 2, felled: 2 },
    { from: 40, faith: 5, sparks: 3, felled: 3 },
  ],
  /** One in which all three weapons have hit is worth as much as one of so many more hits. */
  allThree: 12,
};

export const FALLS = {
  /** Of full health, for one who gets up or is raised. */
  health: 0.5,
  /** Steps of holding Power beside a fallen player to raise them. */
  raise: 100,
  /** How near, along the road and across it. */
  near: { x: 30, z: 24 },
};

export const BEACONS = {
  /** How near a player must stand to light one, along the road and across it. */
  near: { x: 34, z: 36 },
};

export const PICKUPS = {
  /** How near is walking over one, along the road and across it. */
  near: { x: 14, z: 10 },
  /** How far apart they fall when there is more than one. */
  apart: 16,
};

export const SIGNS = {
  /** Steps of walking before the sign about walking has done its work. */
  walked: 45,
  /** Steps a sign takes to fade once it has. */
  fade: 60,
};

/** Steps between the boss's encounter being over and the end of the stage: time to fall, and to be seen lying there. */
export const ENDING = 230;
