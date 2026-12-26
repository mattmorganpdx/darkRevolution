import type { Fighter, World } from '../types';

/** What a class's power does. Its numbers are with the class, in `src/data/classes`. */
export interface PowerRule {
  /** As in `ClassDef.power`. */
  id: string;
  /** Steps the elf casts. */
  steps: number;
  /** The step at which it does its work, and `powerCast` is sent. */
  at: number;
  /** How far it reaches from the elf. */
  radius: number;
  release(world: World, elf: Fighter, player: number): void;
}
