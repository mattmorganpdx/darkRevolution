// Rules that look at the whole road once a step, after everybody has moved and every blow has landed. In this order.
import type { SimEvent, World } from '../types';
import { combo } from './combo';
import { encounters } from './encounters';
import { ending } from './ending';
import { falling } from './falling';
import { scroll } from './scroll';

/** `events` is what has happened so far this step. */
export type System = (world: World, events: readonly SimEvent[]) => void;

export const systems: readonly System[] = [combo, falling, scroll, encounters, ending];
