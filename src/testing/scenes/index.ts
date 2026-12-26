import { registry } from '../../core/registry';
import { menus } from './menus';
import { road } from './road';
import type { Scene } from './types';

export const scenes = registry<Scene>('scene', [...menus, ...road]);
