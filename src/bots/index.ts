import { registry } from '../core/registry';
import { careful } from './careful';
import { masher } from './masher';
import { swapper } from './swapper';
import type { BotEntry } from './types';

export const bots = registry<BotEntry>('bot', [masher, careful, swapper]);
