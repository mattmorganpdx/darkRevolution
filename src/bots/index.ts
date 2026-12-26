import { registry } from '../core/registry';
import { careful } from './careful';
import { hammerer } from './hammerer';
import { learner } from './learner';
import { masher } from './masher';
import { swapper } from './swapper';
import type { BotEntry } from './types';

export const bots = registry<BotEntry>('bot', [masher, hammerer, careful, swapper, learner]);
