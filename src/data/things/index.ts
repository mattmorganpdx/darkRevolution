import { registry } from '../../core/registry';
import type { ThingDef } from '../types';

export const things = registry<ThingDef>('thing', [
  { id: 'barrel', name: 'Barrel', health: 10, sparks: 5, size: { width: 18, height: 24, depth: 10 } },
  { id: 'crate', name: 'Crate', health: 14, sparks: 8, size: { width: 20, height: 18, depth: 12 } },
  { id: 'urn', name: 'Grave urn', health: 8, sparks: 10, size: { width: 16, height: 22, depth: 10 } },
  { id: 'cart', name: 'Cart', health: 40, sparks: 25, size: { width: 58, height: 34, depth: 18 } },
  // A black chain right across the road, from the wall to the near edge. It holds something open, or up: see `HazardPlace.until`.
  { id: 'chain', name: 'Black chain', health: 20, sparks: 15, size: { width: 16, height: 22, depth: 64 } },
  // A ship's boat, stove in. As a cart, but lower.
  { id: 'skiff', name: 'Broken boat', health: 40, sparks: 25, size: { width: 60, height: 26, depth: 18 } },
  // Sand that the fire has made into glass.
  { id: 'glass', name: 'Glass', health: 12, sparks: 7, size: { width: 18, height: 32, depth: 10 } },
  // What is left of a tree. Most of them are only that: see `stumpback`.
  { id: 'stump', name: 'Stump', health: 16, sparks: 8, size: { width: 30, height: 26, depth: 12 } },
  // A thorn bush, old bones in it.
  { id: 'bramble', name: 'Bramble', health: 9, sparks: 6, size: { width: 24, height: 20, depth: 10 } },
  // A standing stone. Only a charge breaks it.
  { id: 'stone', name: 'Standing stone', health: null, sparks: 0, size: { width: 24, height: 52, depth: 12 }, solid: true, rams: 2 },
]);
