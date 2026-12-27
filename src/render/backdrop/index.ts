import { registry } from '../../core/registry';
import { barrowMoor } from './barrow';
import { cinderRoad } from './cinder';
import { flat } from './flat';
import type { Backdrop } from './types';

export const backdrops = registry<Backdrop>('backdrop', [flat('flat'), cinderRoad(), barrowMoor()]);
