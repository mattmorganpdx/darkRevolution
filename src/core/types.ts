// What the whole game shares: what a player holds, where the game is, what is kept. Pure: the sim imports from here.

/** What one player can do besides move: `light` is Hit, and `heavy` is Big. Held, not pressed: the sim finds presses by comparing with the frame before. */
export const BUTTONS = ['light', 'heavy', 'roll', 'power', 'flask'] as const;
export type Button = (typeof BUTTONS)[number];

export type Axis = -1 | 0 | 1;

/** What one player holds during one step. Plain data. */
export interface InputFrame extends Record<Button, boolean> {
  /** 1 is right along the road. */
  moveX: Axis;
  /** 1 is away from the viewer, up the screen. */
  moveZ: Axis;
}

export const NO_INPUT: Readonly<InputFrame> = Object.freeze({
  moveX: 0, moveZ: 0, light: false, heavy: false, roll: false, power: false, flask: false,
});

/** Anything a prompt can name the key for. */
export type PromptAction = Button | 'move' | 'pause' | 'join' | 'confirm' | 'back';

/** What somebody plays with: a half of the keyboard, the touch controls, or a gamepad by its index. */
export type Device = 'left' | 'right' | 'touch' | { pad: number };

/** What was pressed in a menu since it was last asked. Anybody's keys count. */
export interface MenuInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  confirm: boolean;
  back: boolean;
  pause: boolean;
  /** The last thing pressed, if it is on one of these. */
  device: Device | null;
  /** A second player asks to come in: Enter, or any button on a gamepad nobody plays with. Only on the road. */
  join: 'keys' | { pad: number } | null;
  /** Letters, digits and spaces typed, while the screen says it is `typing`. They are not menu moves then. */
  typed: string;
  /** Backspaces, while typing. */
  erased: number;
  /** Where on the picture it was tapped. `src/game.ts` finds what was there (`src/ui/spots.ts`). */
  tap: { x: number; y: number } | null;
  /** The choice that was touched, by its place in the list. */
  pick: number | null;
}

export const NOTHING_PRESSED: Readonly<MenuInput> = Object.freeze({
  up: false, down: false, left: false, right: false, confirm: false, back: false, pause: false, device: null, join: null, typed: '', erased: 0, tap: null, pick: null,
});

export const PHASES = ['title', 'stages', 'options', 'seats', 'name', 'class', 'difficulty', 'stage', 'paused', 'rack', 'fallen', 'gift', 'ending', 'results'] as const;
export type Phase = (typeof PHASES)[number];

/** Things that happen in the menus, for the audio. They travel on the same bus as the sim's events. */
export type UiEvent = { type: 'phaseChanged'; from: Phase; to: Phase } | { type: 'menuMoved' } | { type: 'menuChosen' } | { type: 'menuBack' }
  /** A player has given a boss's gift to a weapon. */
  | { type: 'giftGiven'; player: number; weapon: string; gift: string }
  /** A weapon put in one of a player's hands, at a rack. */
  | { type: 'handChanged'; player: number; hand: 'hit' | 'big'; weapon: string }
  /** A weapon tempered once more there, for so many times in all; or not, for want of Sparks. */
  | { type: 'weaponTempered'; player: number; weapon: string; times: number }
  | { type: 'sparksWanted'; player: number }
  /** At the very end, on the shore. */
  | { type: 'lastBeaconLit' }
  /** The road begins again, harder. */
  | { type: 'wheelTurned'; revolution: number };

export interface Options {
  /** 0 to 1. */
  volume: { master: number; effects: number; music: number };
  /** 0 to 1. */
  shake: number;
  lessFlashing: boolean;
}

export interface BestResult {
  /** Steps. */
  time: number;
  falls: number;
  combo: number;
  sparks: number;
}

/** What a player has done so far, for the results. */
export interface Tally {
  falls: number;
  /** The longest. */
  combo: number;
  /** Hits by weapon id. */
  hits: Record<string, number>;
}

/** A game as it was at the last Beacon lit. */
export interface SavedRun {
  stage: string;
  beacon: string;
  difficulty: string;
  sparks: number;
  /** Of those, what was brought from the stages before, less what has been spent since. */
  brought: number;
  players: Array<{ name: string; cls: string }>;
  /** Steps since the road began, and what was done in them. By player, as `players`. */
  steps: number;
  tallies: Tally[];
}

/** One player on their way through the whole game. */
export interface Traveller {
  name: string;
  cls: string;
  /** Gift ids by weapon id, oldest first. Theirs for good. */
  gifts: Record<string, string[]>;
  /** The weapons in the two hands, by id. Null for whoever has never changed them. */
  hands: { hit: string; big: string } | null;
  /** How often each weapon has been tempered, by its id. */
  tempers: Record<string, number>;
  /** Gifts given in this Revolution: each boss gives his once in each. */
  given: string[];
  /** Gifts left by a boss and not given to a weapon yet, oldest first. */
  owed: string[];
}

/** The way through the whole game, stage after stage and round again. The rules for it are in `src/journey.ts`. */
export interface Journey {
  /** From 1. */
  revolution: number;
  difficulty: string;
  /** Sparks they set out with on the next stage: all they had at the end of the last, less what has been spent since. */
  sparks: number;
  /** Ids of the stages finished in this Revolution. */
  finished: string[];
  /** By player. The second stays here when they stop playing, with what is theirs. */
  players: Traveller[];
  /** Two were playing when it was last kept. */
  together: boolean;
}

export interface SaveData {
  /** The names last given, by player. */
  names: string[];
  /** Last chosen. */
  cls: string;
  difficulty: string;
  /** What Continue goes on from. */
  run: SavedRun | null;
  /** Hidden weapons that have been found, by id. For good, whoever plays and however often they begin again. */
  found: string[];
  journey: Journey | null;
  /** By `stage:difficulty`. */
  best: Record<string, BestResult>;
}
