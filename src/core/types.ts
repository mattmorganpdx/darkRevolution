// What the whole game shares: what a player holds, where the game is, what is kept. Pure: the sim imports from here.

/** What one player can do besides move. Held, not pressed: the sim finds presses by comparing with the frame before. */
export const BUTTONS = ['light', 'heavy', 'roll', 'swap', 'swapBack', 'power', 'flask'] as const;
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
  moveX: 0, moveZ: 0, light: false, heavy: false, roll: false, swap: false, swapBack: false, power: false, flask: false,
});

/** Anything a prompt can name the key for. */
export type PromptAction = Button | 'move' | 'pause' | 'join' | 'confirm' | 'back';

/** What was pressed in a menu since it was last asked. Anybody's keys count. */
export interface MenuInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  confirm: boolean;
  back: boolean;
  pause: boolean;
  /** A second player asks to come in: Enter, or any button on a gamepad nobody plays with. In a menu, only the numpad's Enter. */
  join: 'keys' | { pad: number } | null;
  /** Letters, digits and spaces typed, while the screen says it is `typing`. They are not menu moves then. */
  typed: string;
  /** Backspaces, while typing. */
  erased: number;
}

export const PHASES = ['title', 'name', 'class', 'difficulty', 'stage', 'paused', 'fallen', 'results'] as const;
export type Phase = (typeof PHASES)[number];

/** Things that happen in the menus, for the audio. They travel on the same bus as the sim's events. */
export type UiEvent = { type: 'phaseChanged'; from: Phase; to: Phase } | { type: 'menuMoved' } | { type: 'menuChosen' } | { type: 'menuBack' };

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

export interface SaveData {
  /** The names last given, by player. */
  names: string[];
  cls: string;
  difficulty: string;
  /** The last Beacon lit, to go on from. */
  beacon: { stage: string; beacon: string } | null;
  sparks: number;
  /** By `stage:difficulty`. */
  best: Record<string, BestResult>;
}
