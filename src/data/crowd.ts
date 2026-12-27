// Numbers for enemies as a crowd: how they take turns, how they come in, and what becomes of their bones.

export const TURNS = {
  /** Steps between one enemy's turn on a player and the next one's. */
  gap: 24,
  /** Steps an enemy has to begin its attack before the turn goes to another. */
  patience: 150,
  /** Steps with nobody attacking a player after which rest is over for everybody. */
  quiet: 110,
  /** Steps a player who gets up is left alone. */
  mercy: 40,
  /** How far inside the screen an enemy has to be to attack. */
  inside: 20,
};

export const ARRIVE = {
  /** How far off the screen one that walks in begins. */
  outside: 20,
  /** How far onto the screen it walks before it can fight. */
  inside: 28,
  /** Steps to climb out of the ground. */
  climb: 50,
  /** How high up the wall is. */
  wall: 130,
  /** Steps to straighten up after the drop. */
  land: 16,
  /** Nobody comes up or down closer to a player than this. */
  clear: 56,
};

/** How a boss comes out of a gate (GDD §4.4). In steps, one after another. */
export const ENTRANCE = {
  /** The gate goes up. He waits in the dark behind it. */
  opens: 70,
  /** He walks out, this far towards the viewer. */
  walks: 70,
  depth: 24,
  /** He plants himself, and shouts so many steps into it. */
  stands: 60,
  shouts: 26,
  /** Steps a player holds Roll to have it over with, and how many times as fast it all goes then. A roll by habit is not enough. */
  holds: 30,
  hurry: 6,
};

/**
 * How a boss comes down from above the screen, who is too large to be seen whole. In steps from the first. It shows what
 * he is and how he is hurt: his fire burns the sand to a spike of glass, he treads on it, and his head comes down.
 */
export const DESCENT = {
  /** Fire falls where his near foot will, and leaves the spike. */
  fire: 34,
  /** The far foot comes down, and then the near one, on the spike. */
  far: 74,
  near: 132,
  /** Whoever stands this near to a foot is thrown clear of it, without harm, so many pixels. */
  clears: 62,
  throws: 60,
  /** The head is down, and shouts; it goes up again; and he is ready. */
  bows: 176,
  shouts: 190,
  rises: 240,
  steps: 280,
};

export const BOSS = {
  /** Health for each player after the first, as a share of its own. */
  perPlayer: 0.8,
  /** While a phase of its own is still to come, nothing brings its health below this share of where that phase begins: brought so far, it gets up at once and begins it. So no phase is ever skipped, however many strike at once. */
  holds: 0.6,
  /** How far inside the screen it stays. */
  inside: 30,
  /** Steps the game holds when it falls. */
  hold: 24,
};

export const PILES = {
  /** Steps until a pile stands up again. */
  knits: 240,
  /** Steps the bones take to fall and lie still. Until then they cannot be broken. */
  settles: 30,
  /** Steps a pile that will not get up lies there. */
  lies: 300,
  /** Steps it takes to stand up out of a pile. Nothing can hurt it meanwhile. */
  rise: 40,
  /** Part of its health that it gets up with. */
  health: 0.5,
  /** Steps the game holds when one is broken. */
  hold: 3,
};
