// The state of a game, and what can happen in it. The state is plain JSON: no classes, Maps, Sets or functions.
import type { Axis, Button, InputFrame } from '../core/types';
import type { Rng } from '../core/rng';
import type { Gifts } from '../data/gifts';
import type { AttackDef, BurnDef, DifficultyDef, EntryWay, Hands, HarmKind, PickupKind, StageDef } from '../data/types';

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

/** Where a horse will run, as it is drawn on the road (`src/sim/ways.ts`). */
export interface Way {
  /** From where it starts to where it ends. It goes straight from each place to the next. */
  line: Array<{ x: number; z: number }>;
  /** Id of the rock it ends on, because somebody hid that from the rider. Null if it goes round them all. */
  into: number | null;
  /** It follows nobody any more. */
  set: boolean;
}

/** What a fighter is doing. The rules for each are in `src/sim/actions`, a file each. */
export type Action =
  | ({ kind: 'idle' } & Timed)
  | ({ kind: 'move' } & Timed)
  | ({
      kind: 'attack';
      /** Attack id. */
      attack: string;
      /** What began it: Hit, Big from standing, Big after cuts, or an enemy's mind. */
      by: 'light' | 'heavy' | 'finisher' | 'own';
      /** For a cut, its place in the chain, from 0. */
      link: number;
      /** The wind-up as it is on this difficulty. `attackStep` in `attack-clock.ts` turns `step` into a step of the `AttackDef`. */
      windup: number;
      /** Who has been hit, and by which blow. */
      struck: Array<{ id: number; blow: number }>;
      /** How many of the things it `makes` it has made. None if left out. */
      made?: number;
      /** How often a whirl has gone round again (`AttackDef.whirls`). */
      rounds?: number;
      /** Gifts of the weapon it was begun with. `attackOf` gives the attack as they make it. */
      gifts?: string[];
      /** For a charge that is shown first (`AttackDef.followsUntil`). */
      way?: Way;
    } & Timed)
  | ({ kind: 'roll'; dirX: Axis; dirZ: Axis } & Lasting)
  | ({ kind: 'guard' } & Timed)
  /** The weapon of the Hit hand drawn back while Hit is held. `loose` once it has been let go. */
  | ({ kind: 'aim'; loose: boolean } & Timed)
  | ({ kind: 'hurt' } & Lasting)
  /** Poise broken: open to anything. */
  | ({ kind: 'stagger' } & Lasting)
  | ({ kind: 'down' } & Lasting)
  /** Getting up. */
  | ({ kind: 'rise' } & Lasting)
  | ({ kind: 'dead' } & Lasting)
  /** A bone pile. `rises` if it will knit back together at the end of its length. One that `stays` gets up for nobody, whoever calls. */
  | ({ kind: 'pile'; rises: boolean; stays?: boolean } & Lasting)
  /** Coming onto the road. */
  | ({ kind: 'enter'; from: EntryWay } & Lasting)
  /** A boss's shout. What it does at `FighterDef.roar.at` is in `src/sim/roar.ts`. */
  | ({ kind: 'roar' } & Lasting)
  /** A king whose reins are cut, on his way down from his seat: `src/sim/actions/drop.ts`. */
  | ({ kind: 'drop' } & Lasting)
  /** In the saddle, for as long as `Fighter.rides` says. It climbs up in the first steps of it. */
  | ({ kind: 'ride' } & Timed)
  /** In the air, off the back of a horse. `stunned` if that was not its own idea. */
  | ({ kind: 'thrown'; stunned: boolean } & Timed)
  /** Whistles for its horse, and stands there until it comes. */
  | ({ kind: 'calls' } & Lasting)
  /** A horse on its way somewhere: to the end of the line. */
  | ({ kind: 'trot'; line: Way['line']; pace: number } & Timed)
  /** A horse shaking off the Marrow. */
  | ({ kind: 'shakes' } & Lasting)
  /** A giant that has been brought down (`FighterDef.stoops`): Skarn's head comes down, or Harrowroot sags. See the file in `src/sim/systems` with its name. */
  | ({ kind: 'stoop' } & Lasting)
  | ({ kind: 'drink' } & Lasting)
  /** Holding on to somebody, by fighter id: `systems/clinging.ts`. `attack` is the one it jumped with. */
  | ({ kind: 'cling'; to: number; attack: string } & Lasting)
  | ({ kind: 'cast'; power: string } & Lasting);
export type ActionKind = Action['kind'];

/** A place of its own to hit (`PartDef`), as it is now. A boss's rules may move it, take it away and bring it back: see `parts.ts`. */
export interface PartState {
  id: string;
  /** From the fighter: forward, up and across, as in `PartDef`. */
  x: number;
  y: number;
  z: number;
  /** It can be hit. */
  there: boolean;
  /** Null if a hit on it is a hit on the fighter. */
  health: number | null;
  maxHealth: number;
  /** Nothing hurts it now: a hit only rings (`turned`). Left out, it can be hurt. */
  warded?: boolean;
  /** Steps until it goes again, for one that was brought. Null if it stays. */
  left: number | null;
}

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
  /** The weapon he holds now, for those that carry any. Each attack brings its own: nobody chooses it in a fight. */
  weapon: string | null;
  /** What Hit strikes with, and what Big does (GDD §11.1). Null for those that carry none. Changed by `equip` in `create.ts`. */
  hands: Hands | null;
  /**
   * The cuts made since the chain began (a dash blow and a held one are cuts too), and how many steps are left to go on once the
   * last is over. `asked` is how often Hit was pressed for them, those that came too fast to be carried out too.
   */
  chain: { link: number; left: number; asked: number } | null;
  /** Steps its weapons still glow, after a Dawnburst. */
  glow: number;
  /** Steps in which nothing staggers him yet: the Warden's Stand. */
  stands: number;
  /** Hits of his that still burn: the Cinderhand's Brand. */
  brands: number;
  /** Steps in which a Hit is still out of a roll. */
  rolled: number;
  /** Steps Hit has been held. */
  holding: number;
  /** Nothing hurts it: a hit only rings (`turned`), and costs it neither health nor poise. Parts with health of their own can be hurt all the same. */
  warded: boolean;
  /** Id of the horse it sits on, or null. */
  rides: number | null;
  /** Empty for all but a boss made of parts. */
  parts: PartState[];
  burn: (BurnDef & { by: number | null }) | null;
  /** Steps it is still held to the ground (`StrikeDef.roots`). Left out, it is not. */
  rooted?: number;
  /** Steps in which it is still being dragged, though it is held (`StrikeDef.pulls` and `roots` at once). */
  dragged?: number;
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
  turn: { mine: boolean; left: number; /** Turns it has had since its last attack that ran out before it could begin one. */ lost?: number };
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
  /** What bosses have left them, by weapon id. */
  gifts: Gifts;
  /** How often each has been tempered, by weapon id. */
  tempers: Record<string, number>;
  /** The class's meter, whatever that calls it. */
  meter: number;
  flasks: number;
  /** Hits in a row, steps left before it ends, the most there have been, and the weapons that were in it. */
  combo: { count: number; left: number; best: number; used?: string[] };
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
  /** For each of the stage's hazards, the steps until its next. */
  hazards: number[];
  /** Where the players are, if they have left the road for a side place (`SidePlace`): since how many steps, and where the screen was. */
  side?: { id: string; step: number; scroll: number } | null;
  /** Steps somebody has walked on into a way off the road, or back out to it. And since they were last through one. */
  leaving?: number;
  /** Side places whose fight is won, and those whose stand somebody has walked up to. */
  sidesWon?: string[];
  standsReached?: string[];
}

export interface Thing {
  id: number;
  /** Thing id in `src/data`. */
  thing: string;
  x: number;
  z: number;
  /** Null for one no weapon can break. */
  health: number | null;
  /** Times something has charged into it. Left out, never. */
  rams?: number;
  holds: { kind: PickupKind; amount: number } | null;
  /** `ThingPlace.id`, if it has one. */
  place?: string;
}

export interface Pickup {
  id: number;
  kind: PickupKind;
  amount: number;
  x: number;
  z: number;
}

/** Something in the air. The point is its middle. */
export interface Missile extends Point {
  id: number;
  /** Missile id in `src/data`. */
  missile: string;
  team: Team;
  /** Who threw it, or null if nobody did. */
  by: number | null;
  vx: number;
  vy: number;
  vz: number;
  /** Steps it has flown. */
  step: number;
  /** Fighters it has hit already, or who have rolled through it. */
  passed: number[];
  /** Whom it was thrown at, if it `follows`. */
  after?: number;
  /** It lies on the road, and has so many steps left until it opens (`MissileDef.lies`). */
  left?: number;
}

/** A patch of ground that harms. How large it is now is in `patches.ts`. */
export interface Patch {
  id: number;
  /** Patch id in `src/data`. */
  patch: string;
  x: number;
  z: number;
  dir: Side;
  by: number | null;
  /** Steps since it was laid. It is live from `warns`. */
  step: number;
  warns: number;
  /** Who was harmed, and at which step of it. */
  struck: Array<{ id: number; at: number }>;
}

export interface SimState {
  /** Steps since the start, held ones too. */
  step: number;
  rng: number;
  nextId: number;
  /** Difficulty id. */
  difficulty: string;
  /** Which pass through the game this is, from 1. */
  revolution: number;
  /** Steps left of holding still after a hit. */
  hold: number;
  /** Everybody on the road, players' elves first. */
  fighters: Fighter[];
  /** Always as many as may play. */
  players: PlayerSlot[];
  stage: StageState;
  things: Thing[];
  pickups: Pickup[];
  missiles: Missile[];
  patches: Patch[];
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
  gifts?: Gifts;
  /** The first pair if left out. */
  hands?: Hands;
  tempers?: Record<string, number>;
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
  /** Hidden weapons they have already: those stand nowhere. */
  found?: string[];
  /** 1 if left out. */
  revolution?: number;
}

/** What the sim's rules are handed. */
export interface World {
  readonly state: SimState;
  readonly stage: StageDef;
  /** With what the Revolution makes of it. */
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
  /** `who` is null for what nobody threw or laid. `attack` may be the id of a missile or a patch: `strikeOf` in `src/data/attacks.ts` finds any of them. `part` is which of a boss's parts was hit. */
  | { type: 'hit'; who: number | null; whom: number; part: string | null; attack: string; weapon: string | null; kind: HarmKind; fit: Fit; harm: number; hold: number; knocksDown: boolean; /** The blow that fells its target. */ fells: boolean; at: Point; dir: Side }
  /** A hit on somebody nothing can hurt now (`Fighter.warded`). It did nothing. */
  | { type: 'turned'; who: number | null; whom: number; attack: string; at: Point; dir: Side }
  /** One of a boss's parts has no health left. It is not there any more. */
  | { type: 'partBroken'; who: number; part: string; at: Point }
  /** One that was away is there. */
  | { type: 'partCame'; who: number; part: string; at: Point }
  /** Harm from burning on. Not a hit: it is no part of a combo. */
  | { type: 'burned'; who: number; harm: number; at: Point }
  /** Has jumped on somebody and holds on. */
  | { type: 'clung'; who: number; whom: number; at: Point }
  /** Harm from one that holds on. As with burning, it is no hit, and interrupts nobody. */
  | { type: 'nipped'; who: number; whom: number; harm: number; at: Point }
  /** And has let go: `shaken` off by what they did or by a blow, or of its own accord. */
  | { type: 'letGo'; who: number; whom: number; shaken: boolean; at: Point; dir: Side }
  | { type: 'guarded'; who: number | null; whom: number; attack: string; at: Point; dir: Side }
  | { type: 'staggered'; who: number; at: Point }
  | { type: 'knockedDown'; who: number; at: Point }
  | { type: 'died'; who: number; def: string; team: Team; by: number | null; kind: HarmKind | null; /** Its bones will not rise by themselves. */ forGood: boolean; /** Nor for anybody who calls them: a gift felled it. */ stays?: boolean; at: Point; dir: Side }
  | { type: 'becamePile'; who: number; rises: boolean; at: Point }
  | { type: 'roseAgain'; who: number; at: Point }
  /** It will not get up by itself. Hit, and its bones still lie there; or `dust`, and it is gone. */
  | { type: 'pileDestroyed'; who: number; dust: boolean; at: Point }
  | { type: 'rolled'; who: number; at: Point }
  /** Another weapon has come into his hands, in the middle of a blow. */
  | { type: 'swapped'; who: number; weapon: string }
  /** Wanted to, and had no stamina left. */
  | { type: 'winded'; who: number; at: Point }
  /** Big, straight out of cuts: the early one or the late. */
  | { type: 'finisher'; who: number; attack: string; weapon: string; at: Point }
  | { type: 'comboChanged'; count: number; player: number }
  | { type: 'comboEnded'; count: number; player: number }
  /** The moment a spell does its work, and how far from `at` it reaches: not when the elf begins to cast. */
  | { type: 'powerCast'; player: number; power: string; radius: number; at: Point }
  /** The moment the drink does its work. */
  | { type: 'flaskDrunk'; player: number; at: Point }
  // In the air and on the ground
  | { type: 'missileThrown'; id: number; missile: string; who: number | null; at: Point }
  /** `struck` is out of the air, by an attack. */
  | { type: 'missileEnded'; id: number; missile: string; how: 'hit' | 'rock' | 'ground' | 'struck' | /** It has lain there long enough. */ 'opened'; at: Point }
  /** One that `lies` has come down. */
  | { type: 'missileLanded'; id: number; missile: string; at: Point }
  /** A blow of `who` has sent it back at `whom`, who threw it. */
  | { type: 'missileSentBack'; id: number; missile: string; who: number; whom: number | null; at: Point; dir: Side }
  /** Held to the ground, for so many steps. */
  | { type: 'rooted'; who: number; steps: number; at: Point }
  | { type: 'patchLaid'; id: number; patch: string; warns: number; at: Point }
  /** It has begun to harm. */
  | { type: 'patchLit'; id: number; patch: string; at: Point }
  /** A charge has run into a rock. `broken` if that was the end of the rock. */
  | { type: 'rammed'; who: number; thing: number; def: string; broken: boolean; at: Point; dir: Side }
  // Rider and horse
  /** The line of a charge has stopped following anybody: now is the time to step off it. */
  | { type: 'chargeSet'; who: number; at: Point; dir: Side }
  /** Thrown off its horse, by a rock. */
  | { type: 'thrown'; who: number; at: Point; dir: Side }
  | { type: 'whistled'; who: number; at: Point }
  | { type: 'mounted'; who: number; at: Point }
  /** The Marrow is off it, and it is nobody's horse any more. */
  | { type: 'shookFree'; who: number; at: Point }
  /** A long weapon has caught on a rock (`AttackDef.catches`). Its `staggered` follows. */
  | { type: 'caught'; who: number; thing: number; at: Point; dir: Side }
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
  /** Off the road into a side place, or back to it. */
  | { type: 'wentAside'; side: string; back: boolean }
  /** Somebody has walked up to the stand of a side place whose fight is won, for the first time. `weapon` is what is on it. */
  | { type: 'standReached'; side: string; weapon: string | null; player: number; at: Point }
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
