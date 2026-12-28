import type { SimEventOf, World } from '../types';

/** What fills a class's meter (`ClassDef.meter.rule`), and what empties it but its spells. Each gives back how much: less than 0 to take some away. */
export interface MeterRule {
  id: string;
  /** For each hit the player lands on an enemy. `worth` is what the combo makes of it. */
  landed(world: World, player: number, hit: SimEventOf<'hit'>, worth: number): number;
  /** For each hit the player takes. */
  taken?(world: World, player: number, hit: SimEventOf<'hit'>): number;
  /** Once a step. */
  step?(world: World, player: number): number;
}
