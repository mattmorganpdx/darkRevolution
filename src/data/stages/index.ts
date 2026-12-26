import { registry } from '../../core/registry';
import type { StageDef } from '../types';
import { cinderRoad } from './cinder-road';
import { yard } from './yard';

export const stages = registry<StageDef>('stage', [cinderRoad, yard]);

export const FIRST_STAGE = cinderRoad.id;
