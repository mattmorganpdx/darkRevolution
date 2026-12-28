import type { Fighter, SimState, World } from '../types';

/** What a spell does. Its numbers are with the class, in `src/data/classes`. */
export interface PowerRule {
  /** As in `ClassDef.spells`. */
  id: string;
  /** Steps the elf casts. */
  steps: number;
  /** The step at which it does its work, and `powerCast` is sent. */
  at: number;
  /** How far it reaches from the elf. */
  radius: number;
  /** Bone piles within its radius are dust. */
  dusts?: boolean;
  /** Raises a fallen friend by itself. Any other great spell is not cast by somebody who holds Power for that. */
  raises?: boolean;
  /** Whether it would do anything now. If not, it is not cast and costs nothing. */
  helps?(state: SimState, elf: Fighter): boolean;
  release(world: World, elf: Fighter, player: number): void;
}
