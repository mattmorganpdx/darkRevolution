// The state of a game, and what can happen in it. The state is plain JSON: no classes, Maps, Sets or functions.
import type { Axis, Button, InputFrame } from '../core/types';
import type { Rng } from '../core/rng';
import type { AttackDef, DifficultyDef, EntryWay, HarmKind, PickupKind, StageDef } from '../data/types';

export type Side = -1 | 1;
export type Team = 'elves' | 'crown';
export interface Point {
  x: number;
  y: number;
  z: number;
}

// ---- Fighters

interface Timed {
  /** Steps since it began. The first is 0. */
  step: number;
}
/** Something that takes a set time. */
interface Lasting extends Timed {
  length: number;
}

/** What a fighter is doing. The rules for each are in `src/sim/actions`, a file each. */
export type Action =
  | ({ kind: 'idle' } & Timed)
  | ({ kind: 'move' } & Timed)
  | ({
      kind: 'attack';
      /** Attack id. */
      attack: string;
      /** How it came about. `own` is an enemy's. */
      by: 'light' | 'heavy' | 'swap' | 'own';
      /** Its place in the weapon's light chain, from 0. */
      link: number;
      /** The wind-up as it is on this difficulty. `attackStep` in `attack-clock.ts` turns `step` into a step of the `AttackDef`. */
      windup: number;
      /** Who has been hit, and by which blow. */
      struck: Array<{ id: number; blow: number }>;
    } & Timed)
  | ({ kind: 'roll'; dirX: Axis; dirZ: Axis } & Lasting)
  | ({ kind: 'guard' } & Timed)
  | ({ kind: 'hurt' } & Lasting)
  /** Poise broken: open to anything. */
  | ({ kind: 'stagger' } & Lasting)
  | ({ kind: 'down' } & Lasting)
  /** Getting up. */
  | ({ kind: 'rise' } & Lasting)
  | ({ kind: 'dead' } & Lasting)
  /** A bone pile. `rises` if it will knit back together at the end of its length. */
  | ({ kind: 'pile'; rises: boolean } & Lasting)
  /** Coming onto the road. */
  | ({ kind: 'enter'; from: EntryWay } & Lasting)
  /** A boss's shout. What it does at `FighterDef.roar.at` is in `src/sim/roar.ts`. */
  | ({ kind: 'roar' } & Lasting)
  | ({ kind: 'drink' } & Lasting)
  | ({ kind: 'cast'; power: string } & Lasting);
export type ActionKind = Action['kind'];

/** A player's elf or an enemy: the same thing to every rule. */
export interface Fighter extends Point {
  id: number;
  /** Fighter id in `src/data`. */
  def: string;
  team: Team;
  /** Pixels a step. */
  vx: number;
  vy: number;
  vz: number;
  facing: Side;
  health: number;
  maxHealth: number;
  stamina: number;
  /** Steps before stamina refills. */
  rest: number;
  /** Harm to poise it can still take. */
  poise: number;
  /** Steps before poise comes back. */
  shaken: number;
  action: Action;
  /** Weapon in hand, for those that carry any. */
  weapon: string | null;
  /** The next hit of the light chain, and how many steps are left to press for it once the last is over. */
  chain: { link: number; left: number } | null;
  /** Steps its weapons still glow, after a Dawnburst. */
  glow: number;
  /** A press waiting until the fighter is free. */
  waiting: { button: Button; steps: number } | null;
  /** Mind id, or null for a player's and for one that only stands. */
  mind: string | null;
  /** Who its mind is after. */
  target: number | null;
  /**
   * For enemies: its turn to attack its target, given out by `systems/turns.ts`. `left` is the steps it has to begin
   * if it is its turn, and otherwise the steps until it may have another. A boss has turns of its own, beside the others'.
   */
  turn: { mine: boolean; left: number };
  /** For its mind to remember numbers in. */
  memory: Record<string, number>;
  /** It has knit back together once. */
  hasRisen: boolean;
  /** 1, and more for a boss as its fight goes on: see `FighterDef.phases`. */
  phase: number;
  /** Where in the stage's encounters it comes from, or null. By this the sim knows which have paid their Sparks. */
  spawn: string | null;
}

/**
 * What a fighter wants this step. Players' come from their `InputFrame`, enemies' from their minds, and the same rules
 * decide what comes of either.
 */
export interface Intent {
  moveX: Axis;
  moveZ: Axis;
  /** Buttons pressed this step. */
  pressed: Partial<Record<Button, boolean>>;
  /** Buttons held. */
  held: Partial<Record<Button, boolean>>;
  /** One of its own attacks, by id. For enemies. */
  attack?: string;
  guard?: boolean;
  /** Turns, if it is free to. Otherwise it faces the way it walks. */
  face?: Side;
}

// ---- Players

export interface PlayerSlot {
  joined: boolean;
  /** Fighter id, or null if nobody plays here. */
  fighter: number | null;
  name: string;
  cls: string;
  /** 0 is green, 1 rust red. */
  colour: number;
  /** Down for good, until raised or sent back to a Beacon. */
  fallen: boolean;
  /** 0 to 1, how far the other player is with raising them. */
  raising: number;
  /** The class's meter. */
  faith: number;
  flasks: number;
  /** Hits in a row, steps left before it ends, and the most there have been. */
  combo: { count: number; left: number; best: number };
  /** What was held the step before, to find presses. */
  last: InputFrame;
  /** For the results. */
  tally: { falls: number; hits: Record<string, number> };
}

// ---- The road

export interface EncounterState {
  /** Encounter id. */
  id: string;
  wave: number;
  /** Steps since the wave began. */
  step: number;
  /** How many of the wave's spawns have come, in order of their time. */
  come: number;
  /** How many piles have been let knit here, against `EncounterDef.knits`. */
  knit: number;
}

export interface StageState {
  /** Stage id. */
  id: string;
  /** The left edge of the screen. */
  scroll: number;
  locked: boolean;
  encounter: EncounterState | null;
  /** Ids of encounters dealt with. */
  cleared: string[];
  /** Beacons that burn. */
  lit: string[];
  /** The last one lit: where a fall goes back to. */
  beacon: string | null;
  /** For each sign of the stage, the step at which somebody did what it says, or null. It fades from then. */
  heeded: Array<number | null>;
  /** Steps since the last encounter was dealt with. 0 during one. */
  quiet: number;
  /** Enemies who have left their Sparks, by `Fighter.spawn`. They come back after a fall, but pay once. */
  paid: string[];
}

export interface Thing {
  id: number;
  /** Thing id in `src/data`. */
  thing: string;
  x: number;
  z: number;
  health: number;
  holds: { kind: PickupKind; amount: number } | null;
}

export interface Pickup {
  id: number;
  kind: PickupKind;
  amount: number;
  x: number;
  z: number;
}

export interface SimState {
  /** Steps since the start, held ones too. */
  step: number;
  rng: number;
  nextId: number;
  /** Difficulty id. */
  difficulty: string;
  /** Steps left of holding still after a hit. */
  hold: number;
  /** Everybody on the road, players' elves first. */
  fighters: Fighter[];
  /** Always as many as may play. */
  players: PlayerSlot[];
  stage: StageState;
  things: Thing[];
  pickups: Pickup[];
  /** Shared by the players. */
  sparks: number;
  /** Sparks left where the players fell, to be reclaimed. */
  flame: { x: number; z: number; amount: number } | null;
  /** By player, for `systems/turns.ts`: steps until another enemy may have its turn, and steps since one was last attacking. */
  pace: Array<{ gap: number; quiet: number }>;
  /** Get-ups left until the next Beacon, shared. */
  getUps: number;
  /** Once it is not `playing`, `step` does nothing. `returnToBeacon` goes on from `fallen`. */
  outcome: 'playing' | 'fallen' | 'cleared';
}

export interface PlayerSetup {
  name: string;
  /** Class id. */
  cls: string;
  /** The player's own if left out. */
  colour?: number;
}

/** All it takes to begin a game. Plain data. */
export interface SimSetup {
  stage: string;
  difficulty: string;
  seed: number;
  /** By player. Null for one who is not there. */
  players: Array<PlayerSetup | null>;
  /** A Beacon to begin at, already lit. */
  beacon?: string | null;
  sparks?: number;
}

/** What the sim's rules are handed. */
export interface World {
  readonly state: SimState;
  readonly stage: StageDef;
  readonly difficulty: DifficultyDef;
  readonly rng: Rng;
  emit(event: SimEvent): void;
}

// ---- Events. `who` and `whom` are fighter ids, `player` is an index. `at` is there because its fighter may not be by the time it is read.

/** How the kind of harm suited the target: one it takes more from, neither, or one it takes less from. */
export type Fit = 'right' | 'plain' | 'wrong';

export type SimEvent =
  // The fight
  | { type: 'attackStarted'; who: number; def: string; attack: string; weapon: string | null; windup: number; at: Point }
  | { type: 'hit'; who: number; whom: number; attack: string; weapon: string | null; kind: HarmKind; fit: Fit; harm: number; hold: number; knocksDown: boolean; /** The blow that fells its target. */ fells: boolean; at: Point; dir: Side }
  | { type: 'guarded'; who: number; whom: number; attack: string; at: Point; dir: Side }
  | { type: 'staggered'; who: number; at: Point }
  | { type: 'knockedDown'; who: number; at: Point }
  | { type: 'died'; who: number; def: string; team: Team; by: number | null; kind: HarmKind | null; at: Point; dir: Side }
  | { type: 'becamePile'; who: number; rises: boolean; at: Point }
  | { type: 'roseAgain'; who: number; at: Point }
  /** It will not get up by itself. Hit, and its bones still lie there; or `dust`, and it is gone. */
  | { type: 'pileDestroyed'; who: number; dust: boolean; at: Point }
  | { type: 'rolled'; who: number; at: Point }
  | { type: 'swapped'; who: number; weapon: string }
  /** Wanted to, and had no stamina left. */
  | { type: 'winded'; who: number; at: Point }
  | { type: 'swapStrike'; who: number; weapon: string; at: Point }
  | { type: 'comboChanged'; count: number; player: number }
  | { type: 'comboEnded'; count: number; player: number }
  /** The moment a power does its work, and how far from `at` it reaches: not when the elf begins to cast. */
  | { type: 'powerCast'; player: number; power: string; radius: number; at: Point }
  /** The moment the drink does its work. */
  | { type: 'flaskDrunk'; player: number; at: Point }
  // The road
  | { type: 'pickedUp'; player: number; kind: PickupKind; amount: number; at: Point }
  | { type: 'thingHit'; who: number; thing: string; attack: string; weapon: string | null; at: Point; dir: Side }
  | { type: 'thingBroken'; thing: string; at: Point }
  /** From somebody who fell. `player` is who felled them, or -1. Those in a pickup come as `pickedUp`. */
  | { type: 'sparksGained'; player: number; amount: number; at: Point }
  | { type: 'enemyEntered'; who: number; def: string; from: EntryWay; at: Point }
  | { type: 'encounterBegan'; encounter: string; boss: string | null }
  | { type: 'encounterCleared'; encounter: string }
  | { type: 'screenUnlocked' }
  | { type: 'beaconLit'; beacon: string; player: number; at: Point }
  /** A boss draws breath: `windup` steps until `roared`. */
  | { type: 'roarStarted'; who: number; windup: number; at: Point }
  /** The moment the shout goes out, as he comes in and at each new phase. It throws players within `radius` back, without harm. */
  | { type: 'roared'; who: number; radius: number; at: Point }
  /** In the same step as its `roared`. The piles have been called up by then: a `roseAgain` for each. */
  | { type: 'bossPhase'; who: number; phase: number; at: Point }
  | { type: 'stageCleared'; stage: string }
  // Falling
  | { type: 'playerFell'; player: number; at: Point }
  | { type: 'gotUp'; player: number; left: number; at: Point }
  /** `by` is a player too. */
  | { type: 'raised'; player: number; by: number; at: Point }
  | { type: 'sparksDropped'; amount: number; at: Point }
  | { type: 'sparksReclaimed'; amount: number; at: Point }
  /** Fallen again before they were reclaimed. */
  | { type: 'sparksLost'; amount: number }
  | { type: 'allFell' }
  | { type: 'returnedToBeacon'; beacon: string | null }
  // Coming and going
  | { type: 'playerJoined'; player: number }
  | { type: 'playerLeft'; player: number };

export type SimEventOf<T extends SimEvent['type']> = Extract<SimEvent, { type: T }>;

/** Everything about an attack in progress that the rules and the pictures need. */
export interface AttackNow {
  def: AttackDef;
  /** The step of `def` it is at. */
  at: number;
}
