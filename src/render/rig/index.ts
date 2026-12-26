import { registry } from '../../core/registry';
import { blade, knifer } from './blackbones';
import { dummy } from './dummy';
import { elf } from './elf';
import { grusk } from './grusk';
import type { RigEntry } from './types';

export const rigs = registry<RigEntry>('rig', [elf, dummy, knifer, blade, grusk]);
