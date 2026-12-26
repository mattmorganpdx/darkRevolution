import { registry } from '../core/registry';
import { careful } from './careful';
import { child } from './child';
import { hammerer } from './hammerer';
import { learner } from './learner';
import { masher } from './masher';
import { juggler, onlySpear, onlySword, onlyTwinhead } from './single';
import { swapper } from './swapper';
import type { BotEntry } from './types';

export const bots = registry<BotEntry>('bot', [masher, child, hammerer, careful, swapper, juggler, learner, onlySword, onlyTwinhead, onlySpear]);
