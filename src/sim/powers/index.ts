import { registry } from '../../core/registry';
import { brand } from './brand';
import { bulwark } from './bulwark';
import { dawnburst } from './dawnburst';
import { mend } from './mend';
import { pyre } from './pyre';
import { shot } from './shot';
import { stand } from './stand';
import type { PowerRule } from './types';
import { volley } from './volley';

export const powers = registry<PowerRule>('power', [dawnburst, mend, bulwark, stand, volley, shot, pyre, brand]);
