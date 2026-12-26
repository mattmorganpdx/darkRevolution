import { registry } from '../../core/registry';
import type { ThingDef } from '../types';

export const things = registry<ThingDef>('thing', [
  { id: 'barrel', name: 'Barrel', health: 10, size: { width: 18, height: 24, depth: 10 } },
  { id: 'crate', name: 'Crate', health: 10, size: { width: 20, height: 18, depth: 12 } },
]);
