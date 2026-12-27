import { registry } from '../../core/registry';
import { blade } from './blade';
import { bowman } from './bowman';
import { emberling } from './emberling';
import { emberlingBrute } from './emberling-brute';
import { knifer } from './knifer';
import { grusk } from './grusk';
import { marrowKing } from './marrow-king';
import { horse } from './horse';
import { pikeman } from './pikeman';
import { plain } from './plain';
import { skarn } from './skarn';
import { varn } from './varn';
import { marrowbound } from './marrowbound';
import type { MindEntry } from './types';

export const minds = registry<MindEntry>('mind', [knifer, blade, grusk, varn, horse, skarn, marrowKing, marrowbound, plain, bowman, pikeman, emberling, emberlingBrute]);
