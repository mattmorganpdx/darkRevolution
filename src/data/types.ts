// Content, as plain data. Units are pixels of the 480×270 picture and steps (60 a second).
// x runs along the road to the right, z across it away from the viewer, y up from the ground.
import type { Button } from '../core/types';

export const HARM_KINDS = ['cut', 'crush', 'pierce'] as const;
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
  gives?: Partial<Pick<AttackDef, 'harm' | 'poiseHarm' | 'knockback' | 'knocksDown'>>;
}

/** Steps during which the attack carries the fighter forward, as in `StrikeSpan`. Backward if the speed is negative. */
export interface AttackMove {
  from: number;
  to: number;
  /** Pixels a step. */
  speed: number;
}

export interface AttackDef {
  /** Unique among all attacks: `sword.light1`, `knifer.cuts`. */
  id: string;
  /** From the first step to the last. */
  steps: number;
  /** Steps before it can hit. The same as the first span's `from`. A difficulty can stretch it; everything else keeps its length. */
  windup: number;
  spans: StrikeSpan[];
  harm: number;
  kind: HarmKind;
  poiseHarm: number;
  /** How far it pushes somebody whose poise it breaks, in pixels. */
  knockback: number;
  /** Knocks down somebody whose poise it breaks, or who staggers already. */
  knocksDown: boolean;
  /** Hits everything in the box. Otherwise each blow hits only the nearest. */
  through: boolean;
  stamina: number;
  moves: AttackMove[];
  /** Its moves carry it through whoever is in the way. Otherwise they stop at the first enemy's body. */
  passes?: boolean;
  /** A charge: when there is no more road in front of it, it goes straight on to what follows its moves. */
  charges?: boolean;
  /** From this step the next action may cut it short. */
  cancelFrom: number;
  /** The pose to draw: an id for `src/render/rig`. */
  pose: string;
  /** Steps the whole game holds still when it hits. */
  hold: number;
}

export interface WeaponDef {
  id: string;
  /** As shown to the player. */
  name: string;
  /** The chain of light attacks, in order. */
  light: AttackDef[];
  heavy: AttackDef;
  swapStrike: AttackDef;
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
  /** Weapons it carries, in the order they are swapped. Empty for enemies. */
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
  /** Has the long bar at the foot of the screen. */
  boss?: boolean;
  /** For a boss: a shout that throws players back without harm. At `at` of its `steps`, as far as `radius`, `push` pixels. */
  roar?: { steps: number; at: number; radius: number; push: number };
  /** For a boss: its second phase and any after it. Each begins with a roar once its health is down to `below` of the whole, and multiplies its walking speed, its wind-ups and its rest between attacks. */
  phases?: Array<{ below: number; speed: number; windup: number; rest: number }>;
  /** For one that takes its time to fall: how long it lies there, and the steps at which its weight comes down on the road. */
  falls?: { steps: number; lands: number[] };
  /** Sparks it leaves. */
  sparks: number;
}

export interface ClassDef {
  id: string;
  name: string;
  /** A line for the class screen. */
  about: string;
  meter: { name: string; full: number };
  power: { id: string; name: string; about: string };
  knack: { id: string; about: string };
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
  /** Multiplies enemies' health, and a boss's. */
  enemyHealth: number;
  bossHealth: number;
  /** Multiplies enemies' wind-ups. */
  enemyWindup: number;
  /** Multiplies a boss's rest between attacks. */
  bossRest: number;
  /** Enemies that may be attacking one player at once. */
  attackers: number;
  /** How large its crowds are: see `Spawn.more`. */
  crowd: number;
}

/** Up out of the ground, down from a wall, in from a side of the screen, or out of a gate behind the road: that is for a boss, and takes a while. */
export type EntryWay = 'left' | 'right' | 'ground' | 'wall' | 'gate';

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
  /** Enemies that may attack one player at once here, where the difficulty would allow more: for the first fights. */
  attackers?: number;
  /** On a difficulty where bone piles stay down, how many knit back together here all the same, so that everybody meets it. */
  knits?: number;
}

export interface ThingDef {
  id: string;
  name: string;
  health: number;
  /** Sparks that fall out of it, besides what it holds. */
  sparks: number;
  size: { width: number; height: number; depth: number };
}

export type PickupKind = 'sparks' | 'flask' | 'health';

export interface ThingPlace {
  /** Thing id. */
  thing: string;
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

export interface SignPlace {
  x: number;
  /** Its words, with the reader's key put in place of each `{light}`, `{move}` and so on. */
  text: string;
  action?: Button | 'move';
}

export interface StageDef {
  id: string;
  name: string;
  /** Of the road, in pixels. */
  length: number;
  /** Where the players begin. */
  start: number;
  /** Named stretches, in order. */
  parts: Array<{ id: string; name: string; from: number }>;
  encounters: EncounterDef[];
  things: ThingPlace[];
  /** Fighters who stand on the road from the start and are no part of any encounter: the toll-dummy. */
  standing: Array<{ fighter: string; x: number; z: number }>;
  beacons: BeaconPlace[];
  signs: SignPlace[];
  /** Id in `src/render/backdrop`. */
  backdrop: string;
  /** Id of its music in `src/audio`. */
  music: string;
}
