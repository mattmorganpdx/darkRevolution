import { registry } from '../../core/registry';
import { faith } from './faith';
import type { MeterRule } from './types';

export const meters = registry<MeterRule>('meter', [faith]);
