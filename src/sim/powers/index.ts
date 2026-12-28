import { registry } from '../../core/registry';
import { dawnburst } from './dawnburst';
import { mend } from './mend';
import type { PowerRule } from './types';

export const powers = registry<PowerRule>('power', [dawnburst, mend]);
