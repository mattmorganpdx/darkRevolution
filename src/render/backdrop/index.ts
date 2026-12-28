import { registry } from '../../core/registry';
import { barrowMoor } from './barrow';
import { cinderRoad } from './cinder';
import { scorchedShore } from './shore';
import { flat } from './flat';
import { insideTheMountain } from './mountain';
import { thornwood } from './thorn';
import type { Backdrop } from './types';

export const backdrops = registry<Backdrop>('backdrop', [flat('flat'), cinderRoad(), barrowMoor(), scorchedShore(), insideTheMountain(), thornwood()]);
