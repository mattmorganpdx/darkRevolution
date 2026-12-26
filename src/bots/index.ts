import { registry } from '../core/registry';
import { masher } from './masher';
import type { BotEntry } from './types';

export const bots = registry<BotEntry>('bot', [masher]);
