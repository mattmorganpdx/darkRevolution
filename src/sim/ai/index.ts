import { registry } from '../../core/registry';
import { stub } from './stub';
import type { MindEntry } from './types';

export const minds = registry<MindEntry>('mind', [stub]);
