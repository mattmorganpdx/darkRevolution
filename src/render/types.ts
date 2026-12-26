import type { Options, PromptAction } from '../core/types';
import type { SimEvent, SimState } from '../sim/types';

export type Ctx = CanvasRenderingContext2D;

/** Where the picture is looking. */
export interface Camera {
  /** The left edge, in road pixels. Whole. */
  x: number;
  /** Shake, in pixels. Whole. */
  shakeX: number;
  shakeY: number;
}

/** What the effects do to a fighter for one frame, and where its weapon was drawn. */
export interface Mark {
  /** Drawn in one pale colour: all of it, or only the part of a giant that was hit. */
  flash: boolean;
  part?: string | null;
  /** Pixels aside, and up. */
  aside: number;
  up: number;
  /** Where on the picture the weapon's glint sits. Filled in as the fighter is drawn, so only `draw` can read it. */
  tip: { x: number; y: number } | null;
}

/** All a layer needs to draw one frame of the road. */
export interface RoadFrame {
  ctx: Ctx;
  /** Read only. */
  state: SimState;
  /** What happened since the last frame, oldest first. The same list to every layer, once. */
  events: readonly SimEvent[];
  camera: Camera;
  /** By fighter id. Made anew every frame, and filled in by the layers' `update`. */
  marks: Map<number, Mark>;
  /** Frames drawn so far. It goes on while the sim holds or is paused. */
  time: number;
  options: Options;
  /** The name of a player's key for an action, for signs and prompts. */
  label(action: PromptAction, player: number): string;
}

/** Part of the picture that keeps something from frame to frame: sparks, dust, a shake. */
export interface Layer {
  /** Every frame, before anything is drawn. */
  update?(frame: RoadFrame): void;
  /** On the road, under everybody who stands on it. */
  under?(frame: RoadFrame): void;
  draw(frame: RoadFrame): void;
}

export interface Renderer {
  /** Draws the road over the whole picture. `events` are those since the last call. */
  draw(state: SimState, events: readonly SimEvent[], options: Options): void;
  /** Forgets what the layers keep, for a new game. */
  reset(): void;
}
