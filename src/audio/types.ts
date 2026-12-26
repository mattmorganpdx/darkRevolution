import type { UiEvent } from '../core/types';
import type { SimEvent } from '../sim/types';

export type GameEvent = SimEvent | UiEvent;

/** What a sound is made with. */
export interface AudioKit {
  ctx: AudioContext;
  /** Connect effects here, and music there. Volumes are already seen to. */
  effects: AudioNode;
  music: AudioNode;
}

/** Plays the sound of an event, from `kit.ctx.currentTime` on. */
export type Cue<E extends GameEvent['type']> = (kit: AudioKit, event: Extract<GameEvent, { type: E }>) => void;
/** A sound for each kind of event that has one. */
export type CueTable = { [E in GameEvent['type']]?: Cue<E> };

export interface AudioEngine {
  /** Browsers allow sound only after a key. Call it on every one: it does its work once. */
  start(): void;
  /** Reads the volumes from the options again. */
  applyOptions(): void;
}
