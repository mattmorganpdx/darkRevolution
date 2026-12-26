import type { InputFrame } from '../core/types';
import type { SimState } from '../sim/types';

/**
 * Plays as a player would: it sees the state, and holds buttons. It changes nothing, and has no memory but the state.
 * `seed` is the game's, for one whose habits differ from game to game.
 */
export type Bot = (state: SimState, player: number, seed?: number) => InputFrame;

export interface BotEntry {
  id: string;
  /** What sort of player it is like. */
  about: string;
  play: Bot;
}
