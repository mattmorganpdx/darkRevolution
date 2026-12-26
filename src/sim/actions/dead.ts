import { slide } from './lasting';
import type { ActionRule } from './types';

/** Stays where it is. `../systems/falling.ts` takes enemies off the road, and decides what becomes of players. */
export const dead: ActionRule<'dead'> = { kind: 'dead', open: () => false, free: () => false, step: (_, f) => slide(f) };
