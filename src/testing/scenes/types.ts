import type { Moment } from '../../game';

/** The game in a certain moment, for a picture: `?scene=ID`, and `pnpm shot`. */
export interface Scene {
  id: string;
  make(): Moment;
}
