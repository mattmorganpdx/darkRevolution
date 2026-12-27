import { registry } from '../../core/registry';
import { blackbones } from './blackbones';
import { cinder } from './cinder';
import { gallery } from './gallery';
import { ground } from './ground';
import { grusk } from './grusk';
import { king } from './king';
import { moor } from './moor';
import { menus } from './menus';
import { mountain } from './mountain';
import { overlays } from './overlays';
import { road } from './road';
import { skarn } from './skarn';
import { shore } from './shore';
import { strips } from './strips';
import { varn } from './varn';
import type { Scene } from './types';

export const scenes = registry<Scene>('scene', [...menus, ...road, ...overlays, ...blackbones, ...gallery, ...cinder, ...strips, ...grusk, ...skarn, ...king, ...ground, ...varn, ...moor, ...mountain, ...shore]);
