import { registry } from '../../core/registry';
import type { FighterDef } from '../types';
import { blade } from './blade';
import { dummy } from './dummy';
import { elf } from './elf';
import { grusk } from './grusk';
import { knifer } from './knifer';

export const fighters = registry<FighterDef>('fighter', [elf, dummy, knifer, blade, grusk]);
