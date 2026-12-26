import { registry } from '../../core/registry';
import { PALETTE } from '../palette';
import { boxRig } from './box';
import type { RigEntry } from './types';

export const rigs = registry<RigEntry>('rig', [
  boxRig('elf', PALETTE.green),
  boxRig('dummy', PALETTE.gold),
  boxRig('knifer', PALETTE.ash, 24),
  boxRig('blade', PALETTE.mist, 40),
  boxRig('grusk', PALETTE.dusk, 80),
]);
