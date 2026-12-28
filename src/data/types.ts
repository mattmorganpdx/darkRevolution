// Content, as plain data. Units are pixels of the 480×270 picture and steps (60 a second).
// x runs along the road to the right, z across it away from the viewer, y up from the ground.
import type { Button } from '../core/types';

/** What a thing is made of, for how a blow on it looks and sounds. */
export type Matter = 'bone' | 'flesh' | 'wood' | 'iron';

export const HARM_KINDS = ['cut', 'crush', 'pierce', 'fire'] as const;
export type HarmKind = (typeof HARM_KINDS)[number];

/** Where a blow lands, from the feet of whoever strikes. `x0` may be negative, to reach behind. */
export interface StrikeBox {
  /** Forward, the way the fighter faces. */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** Half its depth, either side of the fighter's own z. */
  z: number;
}

/** Steps during which an attack can hit: from `from`, up to and not including `to`. The first step of an attack is 0. */
export interface StrikeSpan {
  from: number;
  to: number;
  box: StrikeBox;
  /** Spans with the same number are one blow, and hit a target once between them: the first listed counts. Give a second cut its own number. 0 if left out. */
  blow?: number;
  /** Where this span differs from the rest of the attack: the shaken ground around a hammer blow. */
  gives?: Partial<Pick<AttackDef, 'harm' | 'mild' | 'poiseHarm' | 'knockback' | 'knocksDown'>>;
  /** For a fighter with `parts`: the box is measured from this one, and not from the feet. Hits only while it is there. */
  part?: string;
}

/** Steps during which the attack carries the fighter forward, as in `StrikeSpan`. Backward if the speed is negative. */
export interface AttackMove {
  from: number;
  to: number;
  /** Pixels a step. */
  speed: number;
}

/** A blow that goes round again for as long as Big is held: from its step `to` back to `from`, for so much stamina each time. */
export interface WhirlDef {
  from: number;
  to: number;
  stamina: number;
  /** How fast the elf may walk meanwhile, as a share. */
  walks: number;
}

/** Harm that goes on after a hit, `harm` every so many steps for `steps` in all. It never interrupts anybody. */
export interface BurnDef {
  harm: number;
  every: number;
  steps: number;
}

/** What a blow does to whoever it reaches, whatever deals it: a weapon, something in the air (`MissileDef`), the ground (`PatchDef`). */
export interface StrikeDef {
  harm: number;
  kind: HarmKind;
  /** 0 never interrupts. */
  poiseHarm: number;
  /** How far it pushes somebody whose poise it breaks, in pixels. */
  knockback: number;
  /** Knocks down somebody whose poise it breaks, or who staggers already. */
  knocksDown: boolean;
  /** Drags whoever it hits, unless they are `steady`, to this far in front of whoever struck. It interrupts them. */
  pulls?: number;
  /** Steps the whole game holds still when it hits. */
  hold: number;
  /** No guard stops it. */
  breaksGuard?: boolean;
  /** Sets whoever it hits burning. */
  burns?: BurnDef;
  /** One it fells leaves a pile that never rises by itself. A crushing blow does that anyway. */
  forGood?: boolean;
  /** Faith for the player who fells somebody with it, and for each hit, on top of what the combo gives. */
  feeds?: number;
  blesses?: number;
  /** Multiplies its harm to a part that has health of its own: a foot, a rein. */
  wrecks?: number;
  /** Where the difficulty is `mild`, multiplies its harm to players once more. */
  mild?: number;
  /** Of a class's spell. Its hits keep a combo going, but are no part of it: they pay neither the meter nor Sparks. */
  spell?: boolean;
  /** Holds whoever it hits to the ground for so many steps (`Fighter.rooted`): no push, no fall, and open meanwhile. One who is `steady` can still strike, but not walk. */
  roots?: number;
}

/** Jumps on whoever it hits and holds on (`src/sim/systems/clinging.ts`). It never holds them still: they only walk slower, and any swing or roll of theirs shakes it off. */
export interface ClingDef {
  /** Steps after which it lets go by itself. */
  steps: number;
  /** What is left of their walking speed. */
  slows: number;
  /** Harm it does every so many steps, which never interrupts them. */
  harm: number;
  every: number;
  /** The most that may hold one elf at once, and where the difficulty is `mild`. */
  most: number;
  mildMost: number;
}

/**
 * Something an attack makes at step `at`: a thing that flies (id in `src/data/missiles`) or a patch of ground that harms
 * (id in `src/data/patches`). `x` is forward from the feet, `y` up, `z` across the road. With `aims: 'target'` a missile
 * is thrown so as to come down where the target stands now, and a patch is laid there, `x` and `z` from it. `back` lays a
 * patch the other way round, for one that `moves` or `slides`.
 *
 * Or somebody: `calls` a fighter onto the road, `x` from the feet, and `knits` as many piles as that, the nearest, into one
 * Blackbone.
 */
export type MakeDef = { at: number; x: number; z?: number; aims?: 'target'; back?: boolean; /** Of a fighter with `parts`: measured from this one, and not from the feet. */ part?: string } & (
  | { missile: string; y: number }
  | { patch: string }
  | { calls: string; from: EntryWay }
  | { knits: number }
);

export interface AttackDef extends StrikeDef {
  /** Unique among all attacks: `sword.light1`, `knifer.cuts`. */
  id: string;
  /** From the first step to the last. */
  steps: number;
  /** Steps before it can hit. The same as the first span's `from`, or the first `at` of what it makes if that is sooner. A difficulty can stretch it; everything else keeps its length. */
  windup: number;
  /** May be empty for an attack that only `makes` something. */
  spans: StrikeSpan[];
  makes?: MakeDef[];
  /** Hits everything in the box. Otherwise each blow hits only the nearest. */
  through: boolean;
  stamina: number;
  moves: AttackMove[];
  /** Its moves carry it through whoever is in the way. Otherwise they stop at the first enemy's body. */
  passes?: boolean;
  /** At this step he turns round, if there is an enemy near behind him and none in front: for a blow that goes through them. */
  turnsAt?: number;
  whirls?: WhirlDef;
  /** A charge: when there is no more road in front of it, it goes straight on to what follows its moves. */
  charges?: boolean;
  /** What a charge does when it runs into a rock: goes on to what follows its moves, as at the end of the road, or staggers. `stops` if left out. */
  onRock?: 'stops' | 'staggers';
  /** For a charge that is shown on the road first: the line it will take follows its target up to this step of the wind-up, and then stays (`src/sim/ways.ts`). */
  followsUntil?: number;
  /** Its weapon catches on a rock that stands between the hands and the end of its box: that is the end of it, and whoever holds it staggers. */
  catches?: boolean;
  /** Whoever it hits and does not fell is held by whoever struck. */
  clings?: ClingDef;
  /** Knocks things that fly out of the air, if they are `clearable`. */
  clears?: boolean;
  /** Until its last blow is over, a hit with no more harm to poise than this hurts whoever makes it, but does not interrupt them. */
  braced?: number;
  /** From this step the next action may cut it short. */
  cancelFrom: number;
  /** From this step a Hit may cut it short, sooner than anything else, if it has struck somebody: for the blows of the Big hand. */
  returns?: number;
  /** Steps a press made during it waits for its turn, for a blow so slow that `PLAYERS.patience` would lose one made as it lands. */
  patience?: number;
  /** The pose to draw: an id for `src/render/rig`. */
  pose: string;
}

// ---- Things that fly, ground that harms

/** An arrow, a gob of fire, a thrown lance. Hits whoever is not on the side of whoever threw it, and is over then. */
export interface MissileDef extends StrikeDef {
  id: string;
  /** Of the box that hits, all round its middle. */
  size: { width: number; height: number; depth: number };
  /** Pixels a step along the road. For one thrown at a target that `falls`, the most. */
  speed: number;
  /** Up, as it is thrown, and what it loses of that each step. Left out, it flies level. */
  rises?: number;
  falls?: number;
  /** Goes on through whoever it hits. */
  through?: boolean;
  /** An attack that `clears` can knock it down. */
  clearable?: boolean;
  /** Any attack at all that comes near it sends it back at whoever threw it. From then on it is the missile with this id. */
  returns?: string;
  /** Drifts so many pixels a step after whoever it was thrown at, for as long as it is over their head: it comes down before them, wherever they have gone. */
  follows?: number;
  /** Lies where it comes down for so many steps, longer on Squire, before it is over. It harms nobody meanwhile. */
  lies?: number;
  /** One that has lain so long opens, and this comes out, unless so many of them stand already (one more for a second player). */
  hatches?: { fighter: string; most: number };
  /** Where it will fly is drawn on the road while it is made ready. For one that flies level. */
  shows?: boolean;
  /** Id of a patch it leaves where it ends, unless it was knocked down. */
  leaves?: string;
  /** Steps before it is gone anyway. */
  lasts: number;
  /** Id in `src/render/props/missiles.ts`. */
  look: string;
}

/**
 * The shape of a patch on the road. `spot` is round, `strip` a box, `ring` only the edge of a round, `thick` inwards.
 * Across the road counts the same as along it.
 */
export type PatchShape = { is: 'spot'; radius: number } | { is: 'strip'; width: number; depth: number } | { is: 'ring'; radius: number; thick: number };

/** Ground that harms: a burning patch, a pillar of fire from the sky, a shock ring. First it only warns, then it is live, then gone. */
export interface PatchDef extends StrikeDef {
  id: string;
  shape: PatchShape;
  /** Steps it is drawn before it does harm. Longer on Squire, as wind-ups are, if it can harm players. */
  warns: number;
  /** Steps it does harm. 0 for one that is only a warning. */
  lives: number;
  /** Steps between two harms to the same fighter who stays in it. Left out, it harms each only once. */
  every?: number;
  harms: 'players' | 'enemies' | 'both';
  /** Whoever is in the safe half of a roll as it goes over them is through it for good, whichever way they roll. For one that harms once. */
  passes?: boolean;
  /** Pixels a step while it is live: its radius, or half its width. */
  grows?: number;
  /** Pixels a step while it is live, the way it was laid. */
  moves?: number;
  /** While it is live, carries everybody who stands on it so many pixels a step, the way it was laid: a floor that tilts. */
  slides?: number;
  /** While it is live, whoever walks on it has only this share of their speed. A roll is as quick as ever. Only for those it `harms`. */
  slows?: number;
  /** While it is live, whoever is on the side it does not harm and stands on it takes only this share of any harm. */
  shelters?: number;
  /** And nothing stops a blow of theirs in there, nor throws them. */
  steadies?: boolean;
  /** Whoever laid it burns in it as well, for this share of its harm. Left out, nobody is harmed by what is their own. */
  own?: number;
  /** Id in `src/render/props/patches.ts`. */
  look: string;
}

/** A patch the road itself lays again and again: a vent in the floor, fire that falls from the sky. */
export interface HazardPlace {
  patch: string;
  /** Steps from one to the next, and before the first. */
  every: number;
  first?: number;
  /** Where. Laid only while it is in sight. Left out, it is anywhere on the screen, or with `seeks` where a player stands. */
  x?: number;
  z?: number;
  /** Or away from every player: on an enemy who stands clear of them, or else on empty road. */
  spares?: boolean;
  /** What differs where the difficulty is `mild`. */
  mild?: Partial<Pick<HazardPlace, 'every' | 'seeks' | 'spares'>>;
  seeks?: boolean;
  /** Only while the left edge of the screen is between these. */
  between?: readonly [from: number, to: number];
  /** Id of a thing on the road (`ThingPlace.id`). Once that is broken this is over for good, and what it had laid goes out. */
  until?: string;
}

/** The steps of something far away. */
export interface TremorDef {
  /** Steps of the sim from one time to the next, and before the first. */
  every: number;
  first: number;
  /** When its feet come down, in steps from there, and how hard, 0 to 1. */
  falls: ReadonlyArray<{ at: number; size: number }>;
  /** Only while the left edge of the screen is short of this. */
  until: number;
}

/** What a weapon does in the Hit hand (GDD §11.1). Ids of its attacks. */
export interface HitSet {
  /** Hit, and Hit again, and round. Two at the least. After as many as `LATE` (`src/data/weapons`), or after its last if it is shorter, Big is the late finisher. */
  chain: string[];
  /** The first of the chain again, straight after a blow of the other hand. The chain's own first if left out. */
  back?: string;
  /** Hit, out of a roll. It counts as the first of the chain. */
  dash: string;
  /** Hit, held and let go. */
  held: string;
  /** Steps it takes to draw it back for that. Let go sooner, it goes when it is there. */
  draws: number;
}

/** What it does in the Big hand. */
export interface BigSet {
  /** Big, after a hit or two. */
  early: string;
  /** Big, after more. */
  late: string;
  /** Big, from standing: slow. */
  standing: string;
}

/** Weapon ids: the one Hit strikes with, and the one Big does. Never the same. */
export interface Hands {
  hit: string;
  big: string;
}

export interface WeaponDef {
  id: string;
  /** As shown to the player. */
  name: string;
  /** What it is for, at the rack: seven short words or fewer for each hand. */
  about: { hit: string; big: string };
  /** All that is done with it, in either hand. */
  attacks: AttackDef[];
  hit: HitSet;
  big: BigSet;
  /** Its great blows, by id: what a gift does to the `heavy` it does to these. */
  great: string[];
  /** Nobody has it from the start: it stands on the stand of a side place (`SidePlace.stand`) until it is found. */
  hidden?: boolean;
}

/**
 * A place of its own to hit, on a fighter made of parts: a giant's foot, a king's rein. Any size. Where it is and whether
 * it is there now is in `Fighter.parts`, for the boss's own rules to change (`src/sim/parts.ts`).
 */
export interface PartDef {
  id: string;
  /** From the fighter's place: forward, up to its lowest edge, and across the road to its middle. */
  x: number;
  y: number;
  z: number;
  size: { width: number; height: number; depth: number };
  /** Its own health, and `partBroken` when that is gone. Left out, a hit on it is a hit on the fighter. */
  health?: number;
  /** What it is made of, if not of what the fighter is. */
  matter?: Matter;
  /** As for the fighter, if it differs. */
  takes?: Partial<Record<HarmKind, number>>;
  /** Not there when the fight begins. */
  away?: boolean;
  /** Nothing hurts it when the fight begins (`PartState.warded`). */
  warded?: boolean;
  /** When it is broken this other part comes for so many steps. Then that goes, and this one is whole again. */
  brings?: { part: string; steps: number };
}

export interface BoundDef {
  /** It wakes when a player is this near along the road, or after so many steps anyway. */
  wakes: number;
  patience: number;
  /** Steps it takes to tear itself free. */
  tears: number;
  /** How far along the road from where it hung its chains let it go. */
  leash: number;
}

/** Stands among the scenery as if it were a part of it, until somebody is past it. It comes only by way of `hidden`. */
export interface HideDef {
  /** It wakes when a player is this far past it, along the road. Or is struck, and then it is found: it staggers. */
  past: number;
  /** Or after so many steps with nobody else left to fight, and `long` with somebody. */
  patience: number;
  long: number;
  /** Steps it takes to get up. More where wind-ups are longer. */
  rises: number;
}

export interface FighterDef {
  id: string;
  name: string;
  health: number;
  /** Pixels a step, along the road and across it. */
  speed: { along: number; across: number };
  /** Harm to poise it takes before a hit interrupts it. */
  poise: number;
  /** Steps it staggers when its poise breaks. `LENGTHS.stagger` if left out. With 0 it only flinches (`hurt`), as the elf does. */
  staggers?: number;
  /** Harm is multiplied by this while it staggers. 1 if left out. */
  staggerTakes?: number;
  /** Steps for the whole of its poise to come back, once it does. `POISE.refill` if left out. */
  poiseReturns?: number;
  /** Cannot be knocked down, nor pushed. What would knock it down staggers it. */
  steady?: boolean;
  /** For being hit. Width and depth are whole, centred on its feet. */
  size: { width: number; height: number; depth: number };
  /** Harm is multiplied by this. 1 if left out; more than 1 is a weakness, less is a resistance. */
  takes: Partial<Record<HarmKind, number>>;
  /** Its own attacks. A fighter with weapons has none. */
  attacks: AttackDef[];
  /** Weapons it carries at first: in the Hit hand, which it stands with, and in the Big hand. Empty for enemies. */
  weapons: string[];
  /** Id in `src/sim/ai`. Null for players and for things that only stand there. */
  mind: string | null;
  /** For enemies: how far from its target it waits for its turn, and the steps it rests between turns (up to half as long again). */
  waits?: { ring: number; rest: number };
  /** Id in `src/render/rig`. */
  rig: string;
  /** Holding a weapon across itself (GDD §4.2). Left out if it cannot. */
  guard?: { stops: HarmKind[]; takes: number };
  /** Falls into a bone pile (GDD §4.3). */
  leavesPile?: boolean;
  /** What it is made of, if that is not bone or flesh. */
  matter?: Matter;
  /** Is bones, though it leaves no pile. */
  bones?: boolean;
  /** Comes in on the back of this fighter, by id, and gets up again when he can: `src/sim/systems/riding.ts`. */
  rides?: string;
  /** Can be ridden. How far off the screen it may go, and how high the saddle is. */
  mount?: { beyond: number; seat: number };
  /** Grown into the wall by black chains. It comes only by way of `bound`, and is a Blackbone, but leaves no pile: felled, it is pulled back to where it hung. */
  bound?: BoundDef;
  /** Hides as a piece of the scenery. */
  hides?: HideDef;
  /** Has the long bar at the foot of the screen. */
  boss?: boolean;
  /** Nothing hurts it from the start: sets `Fighter.warded`, which its own rules may take away and give back. */
  warded?: boolean;
  /** Places to hit besides its body, or instead of it if it is `bodiless`: then `size` is only how much room it takes. */
  parts?: PartDef[];
  bodiless?: boolean;
  /** For a boss: which parts its two bars show, by id, while any of those is there. Left out, or with none there, its own health and poise. */
  bars?: { health?: string[]; poise?: string[] };
  /** For a boss: the large words when it falls. TYRANT FALLEN if left out, and none if null. */
  epitaph?: string | null;
  /** When it falls the whole game is over, and the ending is shown before the results. */
  ends?: boolean;
  /** Begins on a seat over the road (`THRONE` in `src/data/fighters/marrow-king.ts`), however its `Spawn` says it comes, and out of reach until all of its parts that have health are cut. */
  seated?: boolean;
  /** For a boss: a shout that throws players back without harm. At `at` of its `steps`, as far as `radius`, `push` pixels. The piles rise at it, unless `raises` is false. `rips` are the steps at which something of him comes out of the ground: to be seen and heard (`src/watch.ts`). */
  roar?: { steps: number; at: number; radius: number; push: number; raises?: boolean; rips?: number[] };
  /** For a boss: its second phase and any after it. Each begins with a roar once its health is down to `below` of the whole, and multiplies its walking speed, its wind-ups and its rest between attacks. */
  phases?: Array<{ below: number; speed: number; windup: number; rest: number }>;
  /** Where the difficulty is `mild`, multiplies its health (a boss's too, and that of his parts) and its wind-ups once more. How hard it hits there is `StrikeDef.mild`. */
  mild?: { health?: number; windup?: number };
  /**
   * For one that takes its time to fall: how long it lies there, and the steps at which its weight comes down on the road.
   * One that `stays` lies there for good, and its fight is not over, nor the road open, until those steps are.
   */
  falls?: { steps: number; lands: number[]; stays?: boolean };
  /** For a giant that can be brought down (the action `stoop`): the part that is there to be hit meanwhile, the steps it takes to come and to go again, how long it lies there, and how much longer against two. */
  stoops?: { part: string; comes: number; lies: number; goes: number; friend: number };
  /** Pixels from one footfall to the next, where that is not half its height. */
  strides?: number;
  /** Comes onto the road in a way of its own, whatever its `Spawn` says: `x` from the left of the screen. */
  comes?: { from: EntryWay; x: number; z: number };
  /** Sparks it leaves. */
  sparks: number;
}

export interface SpellDef {
  /** Id in `src/sim/powers`, where what it does is. */
  id: string;
  name: string;
  about: string;
  /** Only good for somebody who is hurt: the HUD speaks of it only then. */
  heals?: boolean;
}

/** What a class changes in the elf himself. Each multiplies: his health, how fast he walks, how far he rolls, how fast stamina comes back, what a Dewflask heals him. */
export type BodyChange = 'health' | 'speed' | 'roll' | 'refill' | 'flask';

/** GDD §11.3. */
export interface ClassDef {
  id: string;
  name: string;
  /** A line for the class screen. */
  about: string;
  /** `rule` is what fills it: an id in `src/sim/meters`. `colours` are the four rows of its bar, from the top. */
  meter: { name: string; full: number; rule: string; colours?: readonly [string, string, string, string] };
  /** What fills it, for the class screen. */
  fills: string;
  /** Power casts what is ready: the great one with a full meter, and the lesser with `SPELLS.lesser` of it, which it costs. */
  spells: { lesser: SpellDef; great: SpellDef };
  knack: { id: string; about: string };
  /** What it costs to be one, in words. Null for nothing. */
  cost: string | null;
  /** The numbers of its knack and its cost. */
  body?: Partial<Record<BodyChange, number>>;
}

/** The table in GDD §3.5. */
export interface DifficultyDef {
  id: string;
  name: string;
  about: string;
  /** Times the players get up where they fell between Beacons, shared. */
  getUps: number;
  /** Sparks stay on the road where you fell. */
  dropsSparks: boolean;
  /** Bone piles knit back together, once. */
  pilesRise: boolean;
  /** For a child: whatever has a `mild` form of its own takes it (`FighterDef`, `HazardPlace`, `Spawn`). */
  mild?: boolean;
  /** Multiplies enemies' health, and a boss's. */
  enemyHealth: number;
  bossHealth: number;
  /** Multiplies the health of a boss's parts once more. 1 if left out. */
  bossParts?: number;
  /** Multiplies enemies' wind-ups. */
  enemyWindup: number;
  /** Multiplies the harm done to players, whatever does it. */
  enemyHarm: number;
  /** Rocks that can break do. */
  rocksBreak: boolean;
  /** Multiplies a boss's rest between attacks. */
  bossRest: number;
  /** Enemies that may be attacking one player at once. */
  attackers: number;
  /** How large its crowds are: see `Spawn.more`. */
  crowd: number;
  /** Steps after a cut or a finisher is over in which the next press still goes on with the chain. */
  grace: number;
}

/**
 * Up out of the ground, down from a wall, in from a side of the screen, or out of a gate behind the road: that is for a
 * boss, and takes a while. `seat` is for one who is `seated`, and `above` for one so large that only its feet come down (`DESCENT`). `bound`
 * hangs in the wall in plain sight until somebody comes near, and is for a fighter that is `bound`. `hidden` stands on the road
 * at `x` and `z` in plain sight too, but nobody can tell what it is: for one that `hides`. `rooted` has stood there all along, and only wakes (`OAK` in
 * `src/data/fighters/harrowroot.ts`).
 */
export type EntryWay = 'left' | 'right' | 'ground' | 'wall' | 'gate' | 'seat' | 'above' | 'bound' | 'hidden' | 'rooted';

export interface Spawn {
  /** Fighter id. */
  fighter: string;
  from: EntryWay;
  /** From the left of the screen. Not for `left` and `right`. */
  x?: number;
  z: number;
  /** Steps after its wave begins. */
  at?: number;
  /** Comes only where the crowd is at least this large: the difficulty's `crowd`, and one more for a second player. */
  more?: number;
  /** Does not come where the difficulty is `mild`. */
  hard?: boolean;
  /** Id of a patch that is laid under it as it comes. It only stands there, and falls to that: for showing the players what the patch does. */
  doomed?: string;
}

export interface Wave {
  spawns: Spawn[];
  /** Begins when no more than this many of those before it stand. 0 if left out. */
  whenLeft?: number;
}

export interface EncounterDef {
  id: string;
  /** The left edge of the screen when it locks. Encounters are in order along the road. */
  at: number;
  waves: Wave[];
  /** Fighter id of a boss in it. */
  boss?: string;
  /** Id of the music while it lasts, for one with a boss. If left out, the track with the boss's own id, or else `boss`. */
  music?: string;
  /** Enemies that may attack one player at once here, where the difficulty would allow more: for the first fights. */
  attackers?: number;
  /** So many more than the difficulty allows may attack one player at once here, unless it is `mild`: for the hard fights off the road. */
  bold?: number;
  /** On a difficulty where bone piles stay down, how many knit back together here all the same, so that everybody meets it. */
  knits?: number;
}

export interface ThingDef {
  id: string;
  name: string;
  /** Null if no weapon can break it. */
  health: number | null;
  /** Sparks that fall out of it, besides what it holds. */
  sparks: number;
  size: { width: number; height: number; depth: number };
  /** A rock: nobody walks through it, and things that fly end on it. They are all set up again after a fall. */
  solid?: boolean;
  /** For a rock: times something can charge into it before it breaks, where the difficulty lets rocks break. Never, if left out. */
  rams?: number;
}

export type PickupKind = 'sparks' | 'flask' | 'health';

export interface ThingPlace {
  /** Thing id. */
  thing: string;
  /** A name of its own, for rules that ask for this one, and for a hazard to hang on (`HazardPlace.until`). */
  id?: string;
  x: number;
  z: number;
  holds?: { kind: PickupKind; amount: number };
}

export interface BeaconPlace {
  id: string;
  x: number;
  z: number;
  small?: boolean;
}

/** What a sign can teach: a button, or a move made of several: the late finisher, the dash blow, the held blow. It has done its work once somebody does it, with whatever is in his hands. */
export type Lesson = Button | 'move' | 'finish' | 'dash' | 'held';

export interface SignPlace {
  x: number;
  /** Its words, with the reader's key put in place of each `{light}`, `{move}` and so on, and `{meter}` and `{great}` as his class calls them. */
  text: string;
  action?: Lesson;
}

/**
 * A place off the road, one screen wide: a way in that is easy to miss, a hard fight that can be left alone, and a stand at
 * the end of it (GDD §11.2). The rules are in `src/sim/systems/sides.ts`.
 */
export interface SidePlace {
  id: string;
  name: string;
  /** The gap at the far edge of the road: its middle, and how far to either side of that it goes. Whoever walks on into it is there. */
  way: { x: number; half: number };
  /** The left edge of its screen, beyond the end of the road by a screen or more. The way back is at the left. */
  at: number;
  /** Where it is, for the list of stages once the stage has been finished: a riddle a child can solve. */
  hint: string;
  /** The colour of the small light that goes in there and comes out again while there is something to be found. */
  lure: string;
  /** Begins when a player is `wakes` pixels inside, and not before: until then they can turn round. Its `at` is the same. */
  wakes: number;
  encounter: EncounterDef;
  /** What the fight was for. `weapon` is the id of a weapon to be found there: `standReached` is sent when somebody walks up to it. `leaves` comes down before it when the fight is won. */
  stand: { x: number; z: number; weapon: string | null; leaves: Array<{ kind: PickupKind; amount: number }> };
}

/** For a stage's road and its light. The backdrop `flat` is painted in these; a backdrop of its own may use them or not. */
export interface StageColours {
  sky: string;
  far: string;
  verge: string;
  road: string;
  roadLit: string;
  /** Falls on everything on the road, the fighters too: white is as they are. */
  light: string;
}

export interface StageDef {
  id: string;
  name: string;
  /** Not to be offered by the game yet. `?stage=ID` still reaches it. Take this line out when the stage is done. */
  unfinished?: boolean;
  /** Of the road, in pixels. */
  length: number;
  /** Where the players begin. */
  start: number;
  /** Named stretches, in order. `beat` is for a place with a heart in it: steps from one beat to the next (`heartNow` in `src/watch.ts`). */
  parts: Array<{ id: string; name: string; from: number; beat?: number }>;
  encounters: EncounterDef[];
  things: ThingPlace[];
  /** Fighters who stand on the road from the start and are no part of any encounter: the toll-dummy. */
  standing: Array<{ fighter: string; x: number; z: number }>;
  beacons: BeaconPlace[];
  signs: SignPlace[];
  hazards?: HazardPlace[];
  sides?: SidePlace[];
  /** Where a horn is heard far off: each time the left edge of the screen passes one of these. Somebody may be seen there too, by the backdrop. */
  horns?: number[];
  /** Something vast walks far off: the road shakes with its steps. To be seen and heard only (`src/watch.ts`); no rule of the fight reads it. */
  tremors?: TremorDef;
  /** The stage ends when everybody who stands has walked this far, once its encounters are over. For one that does not end with a boss's fall. */
  exit?: { x: number };
  /** Id in `src/render/backdrop`. */
  backdrop: string;
  colours?: StageColours;
  /** Id of its music in `src/audio`. One that is not written yet is a quiet stand-in, and `none` is silence. */
  music: string;
}

// ---- Revolutions and gifts

/** What a pass through the game changes, on top of the difficulty. All but `crowd` multiply. */
export interface RevolutionDef {
  enemyHealth: number;
  bossHealth: number;
  enemyHarm: number;
  /** Never brings a wind-up under `LEAST_WINDUP`. */
  enemyWindup: number;
  /** Added to the difficulty's. */
  crowd: number;
}

/** What a gift does to an attack. */
export interface GiftChange {
  /** Multiplies these. */
  times?: Partial<Record<'harm' | 'poiseHarm' | 'knockback' | 'hold', number>>;
  /** Puts these in as they are. */
  gives?: Partial<Pick<AttackDef, 'kind' | 'knocksDown' | 'through' | 'passes' | 'clears' | 'breaksGuard' | 'burns' | 'forGood' | 'feeds' | 'blesses' | 'wrecks' | 'roots'>>;
  /** Carries the elf so many pixels further forward, into the blow. */
  carries?: number;
  /** Besides what the attack makes already. Here `at` is from the step at which its blow lands, whichever attack it is. */
  makes?: MakeDef[];
}

/** Which of a weapon's attacks it changes. An attack may be more than one of these; the changes add up in this order. */
export interface GiftChanges {
  every?: GiftChange;
  /** In place of `every`, for the hits of a chain (`HitSet.chain`) that another follows. */
  links?: GiftChange;
  /** The weapon's great blows (`WeaponDef.great`): all it does in the Big hand, its held blow, and the sword's last cut. */
  heavy?: GiftChange;
}

/** What a fallen boss leaves (GDD §7.2): a change for good to one weapon. */
export interface GiftDef extends GiftChanges {
  /** The weapon burns with it in the hand: small flames of this kind along its edge. */
  aflame?: 'blue';
  id: string;
  name: string;
  /** Fighter id of the boss who leaves it. */
  from: string;
  /** What it does, in six words or fewer. */
  line: string;
  /** Of the weapon's edge, in the hand and in the HUD. */
  colour: string;
  /** Where one weapon is to be changed otherwise, by weapon id. In place of the same line above, not on top of it. */
  on?: Partial<Record<string, GiftChanges>>;
}
