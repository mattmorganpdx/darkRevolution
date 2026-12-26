import { registry } from '../../core/registry';
import { blade } from './blade';
import { knifer } from './knifer';
import { grusk } from './grusk';
import { plain } from './plain';
import type { MindEntry } from './types';

export const minds = registry<MindEntry>('mind', [knifer, blade, grusk, plain]);
