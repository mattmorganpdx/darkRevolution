import { registry } from '../../core/registry';
import type { ClassDef } from '../types';
import { cinderhand } from './cinderhand';
import { cleric } from './cleric';
import { ranger } from './ranger';
import { warden } from './warden';

/** The first is for a first game, and for whoever has not chosen. */
export const classes = registry<ClassDef>('class', [cleric, warden, ranger, cinderhand]);
