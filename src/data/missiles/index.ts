import { registry } from '../../core/registry';
import type { MissileDef } from '../types';

export const missiles = registry<MissileDef>('missile', [
  // Level and quick. A roll goes through it, a rock stops it, a Twinhead knocks it down.
  {
    id: 'arrow', look: 'arrow',
    size: { width: 20, height: 4, depth: 5 },
    speed: 5, lasts: 160, clearable: true,
    harm: 12, kind: 'pierce', poiseHarm: 8, knockback: 14, knocksDown: false, hold: 3,
  },
  // Thrown high, and burns where it comes down.
  {
    id: 'gob', look: 'gob',
    size: { width: 12, height: 12, depth: 8 },
    speed: 3.2, rises: 2.6, falls: 0.1, lasts: 240, clearable: true, leaves: 'embers',
    harm: 10, kind: 'fire', poiseHarm: 6, knockback: 10, knocksDown: false, hold: 3,
  },
]);
