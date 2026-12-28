import { registry } from '../../core/registry';
import type { FighterDef } from '../types';
import { blade } from './blade';
import { bowman } from './bowman';
import { briar } from './briar';
import { dummy } from './dummy';
import { elf } from './elf';
import { emberling } from './emberling';
import { emberlingBrute } from './emberling-brute';
import { grusk } from './grusk';
import { harrowroot } from './harrowroot';
import { knifer } from './knifer';
import { marrowKing } from './marrow-king';
import { pikeman } from './pikeman';
import { skarn } from './skarn';
import { marrowbound } from './marrowbound';
import { standIns } from './stand-ins';
import { stumpback } from './stumpback';
import { twigling } from './twigling';
import { horse, varn } from './varn';

const made: readonly FighterDef[] = [elf, dummy, knifer, blade, grusk, emberling, emberlingBrute, varn, horse, skarn, marrowKing, marrowbound, bowman, pikeman, twigling, briar, stumpback, harrowroot];

export const fighters = registry<FighterDef>('fighter', [...made, ...standIns.filter(({ id }) => !made.some((f) => f.id === id))]);
