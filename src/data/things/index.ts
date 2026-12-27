import { registry } from '../../core/registry';
import type { ThingDef } from '../types';

export const things = registry<ThingDef>('thing', [
  { id: 'barrel', name: 'Barrel', health: 10, sparks: 5, size: { width: 18, height: 24, depth: 10 } },
  { id: 'crate', name: 'Crate', health: 14, sparks: 8, size: { width: 20, height: 18, depth: 12 } },
  { id: 'urn', name: 'Grave urn', health: 8, sparks: 10, size: { width: 16, height: 22, depth: 10 } },
  { id: 'cart', name: 'Cart', health: 40, sparks: 25, size: { width: 58, height: 34, depth: 18 } },
  // A black chain right across the road, from the wall to the near edge. It holds something open, or up: see `HazardPlace.until`.
  { id: 'chain', name: 'Black chain', health: 20, sparks: 15, size: { width: 16, height: 22, depth: 64 } },
  // A standing stone. Only a charge breaks it.
  { id: 'stone', name: 'Standing stone', health: null, sparks: 0, size: { width: 24, height: 52, depth: 12 }, solid: true, rams: 2 },
]);
