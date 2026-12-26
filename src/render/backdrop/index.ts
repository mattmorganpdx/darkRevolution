import { registry } from '../../core/registry';
import { flat } from './flat';
import type { Backdrop } from './types';

export const backdrops = registry<Backdrop>('backdrop', [flat('flat'), flat('cinder-road')]);
