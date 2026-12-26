import type { Moment } from '../../game';
import type { Ctx } from '../../render/types';

/** The game in a certain moment, for a picture: `?scene=ID`, and `pnpm shot`. */
export interface Scene {
  id: string;
  make(): Moment;
  /** Paints over the whole picture, for a scene that is not the game. Sixty times a second. `live` as in `?live`. */
  paint?(ctx: Ctx, live: boolean): void;
  /** A key was pressed, by its `KeyboardEvent.code`. Gives back whether it means anything. For a scene that paints. */
  press?(code: string): boolean;
}
