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
  roll: 26,
  enter: 40,
  drink: 50,
  cast: 40,
  dead: 50,
};

export const PUSH = {
  /** What is left of a push after each step. */
  friction: 0.85,
  gravity: 0.22,
  /** Up, for somebody knocked down. */
  lift: 2.2,
};

export const COMBO = {
  /** Steps without a hit before it ends. */
  lasts: 120,
};
