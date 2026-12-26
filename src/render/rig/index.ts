import { registry } from '../../core/registry';
import { blade, knifer } from './blackbones';
import { dummy } from './dummy';
import { elf } from './elf';
import { grusk } from './grusk';
import { standIn } from './stand-in';
import type { RigDef, RigEntry } from './types';

const entry = (def: RigDef): RigEntry => ({ ...def, look: (fighter, of, context) => ({ ...context, fighter, def: of }) });

export const rigs = registry<RigEntry>('rig', [elf, dummy, knifer, blade, grusk, standIn].map(entry));
