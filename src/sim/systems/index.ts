// Rules that look at the whole road once a step, after everybody has moved and every blow has landed. In this order.
import type { SimEvent, World } from '../types';
import { bosses } from './bosses';
import { breaking } from './breaking';
import { clinging } from './clinging';
import { combo } from './combo';
import { encounters } from './encounters';
import { ending } from './ending';
import { falling } from './falling';
import { king } from './king';
import { harrowroot } from './harrowroot';
import { hazards } from './hazards';
import { parts } from './parts';
import { pickups } from './pickups';
import { piles } from './piles';
import { riding } from './riding';
import { scroll } from './scroll';
import { skarn } from './skarn';
import { sides } from './sides';
import { signs } from './signs';
import { sparks } from './sparks';
import { turns } from './turns';

/** `events` is what has happened so far this step. */
export type System = (world: World, events: readonly SimEvent[]) => void;

export const systems: readonly System[] = [combo, clinging, parts, skarn, harrowroot, king, bosses, sparks, breaking, piles, falling, pickups, signs, scroll, encounters, sides, riding, hazards, turns, ending];
