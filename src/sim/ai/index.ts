import { registry } from '../../core/registry';
import { blade } from './blade';
import { knifer } from './knifer';
import { stub } from './stub';
import type { MindEntry } from './types';

export const minds = registry<MindEntry>('mind', [stub, knifer, blade]);
