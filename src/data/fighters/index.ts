import { registry } from '../../core/registry';
import type { FighterDef } from '../types';
import { blade } from './blade';
import { dummy } from './dummy';
import { elf } from './elf';
import { grusk } from './grusk';
import { knifer } from './knifer';
import { marrowKing } from './marrow-king';
import { skarn } from './skarn';
import { standIns } from './stand-ins';
import { horse, varn } from './varn';

const made: readonly FighterDef[] = [elf, dummy, knifer, blade, grusk, varn, horse, skarn, marrowKing];

export const fighters = registry<FighterDef>('fighter', [...made, ...standIns.filter(({ id }) => !made.some((f) => f.id === id))]);
