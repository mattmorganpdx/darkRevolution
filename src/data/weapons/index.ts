import { registry } from '../../core/registry';
import type { WeaponDef } from '../types';
import { spear } from './spear';
import { sword } from './sword';
import { twinhead } from './twinhead';

export const weapons = registry<WeaponDef>('weapon', [sword, twinhead, spear]);
