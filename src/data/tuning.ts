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
};

export const PLAYERS = {
  most: 2,
  /** Steps a press waits for its turn while the elf is busy. */
  patience: 10,
  flasks: 3,
  stamina: 100,
  /** Steps after a light or a swap strike is over in which the next light still goes on with the chain. */
  grace: 12,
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
  rise: 22,
  enter: 40,
  drink: 44,
  dead: 50,
};

export const PUSH = {
  /** What is left of a push after each step. */
  friction: 0.85,
  gravity: 0.22,
  /** Up, for somebody knocked down. */
  lift: 2.2,
};

export const ROLL = {
  steps: 24,
  /** Of its steps, the first so many cannot be hurt. */
  safe: 12,
  /** How far it goes, along the road and across it. */
  along: 60,
  across: 34,
  stamina: 25,
};

export const STAMINA = {
  /** Steps after spending any before it refills. */
  rest: 30,
  /** The same, after spending the last of it. */
  winded: 60,
  /** What comes back each step. */
  refill: 1.2,
  /** What a swap strike gives back. */
  swapStrike: 12,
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
  /** What each hit gives, from so many hits on. */
  ranks: [
    { from: 1, faith: 2, sparks: 0 },
    { from: 8, faith: 3, sparks: 1 },
    { from: 20, faith: 4, sparks: 2 },
    { from: 40, faith: 5, sparks: 3 },
  ],
};
