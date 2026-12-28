import { registry } from '../../core/registry';
import type { StageDef } from '../types';
import { barrowMoor } from './barrow-moor';
import { cinderRoad } from './cinder-road';
import { insideTheMountain } from './inside-the-mountain';
import { mountainArena } from './mountain-arena';
import { scorchedShore } from './scorched-shore';
import { thornwood } from './thornwood';
import { throne } from './throne';
import { stoneRing } from './stone-ring';
import { yard } from './yard';

/** The whole game, in the order it is walked. */
export const ROAD_OF_STAGES: readonly StageDef[] = [cinderRoad, barrowMoor, scorchedShore, insideTheMountain];

export const stages = registry<StageDef>('stage', [...ROAD_OF_STAGES, mountainArena, thornwood, throne, yard, stoneRing]);

export const FIRST_STAGE = cinderRoad.id;
