import { registry } from '../../core/registry';
import { blade, bowman, knifer, pikeman } from './blackbones';
import { dummy } from './dummy';
import { elf } from './elf';
import { emberling, emberlingBrute } from './emberlings';
import { grusk } from './grusk';
import { marrowKing } from './marrow-king';
import { horse } from './horse';
import { varn } from './varn';
import { marrowbound } from './marrowbound';
import { briar, stumpback, twigling } from './timber';
import type { RigDef, RigEntry } from './types';

const entry = (def: RigDef): RigEntry => ({ ...def, look: (fighter, of, context) => ({ ...context, fighter, def: of }) });

export const rigs = registry<RigEntry>('rig', [elf, dummy, knifer, blade, grusk, emberling, emberlingBrute, varn, horse, marrowKing, marrowbound, bowman, pikeman, twigling, briar, stumpback].map(entry));
