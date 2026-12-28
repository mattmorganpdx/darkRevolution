import type { Gifts } from '../data/gifts';
import type { GiftDef, Hands, StageDef } from '../data/types';
import type { Device, InputFrame, Journey, MenuInput, Options, Phase, PromptAction, SaveData, SavedRun, Tally, UiEvent } from '../core/types';
import type { Ctx } from '../render/types';
import type { PlayerSetup, SimState } from '../sim/types';
import type { Results } from './readout';

/** What is being chosen on the way from the title to the road. */
export interface Draft {
  stage: string;
  /** Difficulty id. */
  difficulty: string;
  /** A Beacon to begin at. */
  beacon: string | null;
  sparks: number;
  /** What was done before that Beacon, if the game goes on from one. */
  before: { steps: number; tallies: Tally[]; /** Sparks brought to the stage, less what has been spent in it. */ sparks: number };
  /** By player. Null for one who is not there. */
  players: Array<PlayerSetup | null>;
  /** A new game, that begins a new journey. Otherwise it goes on with the one there is. */
  fresh: boolean;
}

/** What a screen can see and do. `src/game.ts` is behind it. */
export interface Game {
  readonly phase: Phase;
  /** Throws if there is no way there (`src/core/phase.ts`). */
  go(to: Phase): void;
  readonly draft: Draft;
  /** The game on the road, or the last one. Read only: change it with what is below. */
  readonly state: SimState | null;
  /** Readies the draft for a new game, from the start of the road. */
  draftNew(players: 1 | 2): void;
  /** How far they have come through the whole game, or null before the first. Read only. */
  readonly journey: Readonly<Journey> | null;
  /** The stage to go on to after what is finished, `wheel` if the road begins again, or null if the rest is not made yet. */
  readonly next: string | 'wheel' | null;
  /** The stages that can be chosen, and all that are offered. */
  readonly reached: readonly string[];
  readonly offered: readonly StageDef[];
  /** Whether Continue has anywhere to go. */
  readonly canContinue: boolean;
  /** What Continue would go on from, if there is a Beacon and the road still has it. */
  readonly savedRun: SavedRun | null;
  /** Readies the draft to go on: from that Beacon, or else with the next stage. */
  draftSaved(): void;
  /** Readies the draft for a stage from its start, with the gifts there are and whoever plays now. */
  draftStage(stage: string, difficulty?: string): void;
  /** The same for the next stage. Turns the wheel, if it is time. */
  draftNext(): void;
  /** Goes to the stage in the draft, by way of the gifts that are still to be given. */
  setOut(): void;
  /** What a player has to give to a weapon now, if anything, and which can take it. */
  owed(player: number): { gift: GiftDef; weapons: readonly string[] } | null;
  /** What a player's weapons hold. */
  giftsOf(player: number): Gifts;
  give(player: number, weapon: string): void;
  /** Every weapon there is to choose from at a rack, and what a player has in his hands and has tempered. */
  readonly armoury: readonly string[];
  handsOf(player: number): Readonly<Hands>;
  tempersOf(player: number): Readonly<Record<string, number>>;
  /** Puts a weapon in one hand of a player on the road, and keeps it. If the other hand has it, they change over. */
  hold(player: number, hand: keyof Hands, weapon: string): void;
  /** One more step for a weapon, for the Sparks they have (`temperCost`). */
  temper(player: number, weapon: string): void;
  /** Whether a stage still has a weapon that nobody has found. */
  hides(stage: StageDef): boolean;
  /** Makes him another class. Where a stage begins. */
  beClass(player: number, cls: string): void;
  /** On from the gifts, once nobody has any to give. */
  leaveGifts(): void;
  /** What each player holds down. Once a step, by a screen that has to know who pressed. */
  held(): readonly InputFrame[];
  /** Begins the stage in the draft and goes there. */
  startStage(): void;
  /** One step of the sim, with what the players hold. The stage's screen calls it. */
  stepSim(): void;
  /** After a fall: stands everybody at the last Beacon and goes back to the stage. */
  returnToBeacon(): void;
  /** How the game on the road has gone, with what came before its Beacon. Null if there is none. */
  results(): Results | null;
  /** Which of the results are the best yet. Empty the first time. */
  readonly records: readonly string[];
  /** Whether a player is in the draft, or on the road if there is a game. */
  hasPlayer(player: number): boolean;
  /** Brings the second player in on the road, with the keys or gamepad they asked with. */
  join(how: 'keys' | { pad: number }): void;
  leave(player: number): void;
  /** Says who plays with what. */
  seat(devices: readonly [Device, Device | null]): void;
  readonly seated: readonly [Device, Device | null];
  readonly options: Readonly<Options>;
  /** Keeps them, and they take effect at once. */
  setOptions(options: Options): void;
  readonly save: SaveData;
  /** Writes `save` as it is now. */
  keepSave(): void;
  /** The name of the key for an action, for whoever is reading. */
  label(action: PromptAction, player?: number): string;
  /** Whether whoever is reading plays by touch: then there are no keys to name, and what is drawn is to be touched. */
  readonly touching: boolean;
  /** Who plays with the controls on the screen, if anybody does. */
  readonly toucher: number | null;
  /** Tells the audio. */
  emit(event: UiEvent): void;
}

/** One phase of the game. Made once; `enter` readies it each time. */
export interface Screen {
  phase: Phase;
  /** Letters are typed and not menu moves. */
  typing?: boolean;
  enter?(game: Game, from: Phase | null): void;
  /** Once a step, before `update`, with what was pressed since. */
  input(game: Game, menu: MenuInput): void;
  /** Once a step. */
  update?(game: Game): void;
  /** Once a frame. If there is a game on the road it is drawn already, in the phases `ON_THE_ROAD`; otherwise the picture is clear. */
  draw(game: Game, ctx: Ctx): void;
}
