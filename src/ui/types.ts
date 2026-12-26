import type { Device, MenuInput, Options, Phase, PromptAction, SaveData, SavedRun, Tally, UiEvent } from '../core/types';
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
  before: { steps: number; tallies: Tally[] };
  /** By player. Null for one who is not there. */
  players: Array<PlayerSetup | null>;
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
  /** What Continue would go on from, if there is anything and the road still has it. */
  readonly savedRun: SavedRun | null;
  /** Readies the draft to go on from there. */
  draftSaved(): void;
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
