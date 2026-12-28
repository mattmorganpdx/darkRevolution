import { registry } from '../../core/registry';
import { faith } from './faith';
import { focus } from './focus';
import { heat } from './heat';
import { resolve } from './resolve';
import type { MeterRule } from './types';

export const meters = registry<MeterRule>('meter', [faith, resolve, focus, heat]);
