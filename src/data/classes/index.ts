import { registry } from '../../core/registry';
import type { ClassDef } from '../types';
import { cleric } from './cleric';

export const classes = registry<ClassDef>('class', [cleric]);
