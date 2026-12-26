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

export const BOSS = {
  /** Health for each player after the first, as a share of its own. */
  perPlayer: 0.8,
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
