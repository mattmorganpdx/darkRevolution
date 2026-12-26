import type { Rng } from '../../core/rng';
import type { DifficultyDef } from '../../data/types';
import type { Fighter, Intent, SimState } from '../types';

export interface MindView {
  /** The game as it is at the start of the step. To read only: `ai.test.ts` freezes it. */
  state: Readonly<SimState>;
  me: Readonly<Fighter>;
  difficulty: DifficultyDef;
  /** The game's own luck. */
  rng: Rng;
}

/** What a mind wants, and what is to be kept for it: the sim writes `target` and `remember` into its fighter. */
export interface Thought extends Partial<Intent> {
  target?: number | null;
  /** Merged into `memory`. */
  remember?: Record<string, number>;
}

/** Asked once a step for each fighter that has it, whatever the fighter is doing. It changes nothing itself. */
export type Mind = (view: MindView) => Thought;

export interface MindEntry {
  id: string;
  think: Mind;
}
