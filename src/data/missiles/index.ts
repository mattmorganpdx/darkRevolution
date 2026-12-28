import { registry } from '../../core/registry';
import { OAK } from '../fighters/harrowroot';
import type { MissileDef } from '../types';

export const missiles = registry<MissileDef>('missile', [
  // Level and quick. A roll goes through it, a rock stops it, a Twinhead knocks it down.
  {
    id: 'arrow', look: 'arrow',
    size: { width: 20, height: 4, depth: 5 },
    speed: 5, lasts: 160, clearable: true, shows: true,
    harm: 15, mild: 0.48, kind: 'pierce', poiseHarm: 8, knockback: 14, knocksDown: false, hold: 3,
  },
  // A Briar's, as long as a hand. Straight at whoever it was meant for, across the road too.
  {
    id: 'thorn', look: 'thorn',
    size: { width: 14, height: 6, depth: 5 },
    speed: 3.4, lasts: 160, clearable: true,
    harm: 12, mild: 0.5, kind: 'pierce', poiseHarm: 8, knockback: 10, knocksDown: false, hold: 3,
  },
  // Thrown high, and burns where it comes down.
  {
    id: 'gob', look: 'gob',
    size: { width: 12, height: 12, depth: 8 },
    speed: 3.2, rises: 2.6, falls: 0.1, lasts: 240, clearable: true, leaves: 'embers',
    harm: 10, mild: 0.7, kind: 'fire', poiseHarm: 6, knockback: 10, knocksDown: false, hold: 3,
  },
  // The Ranger's Shot. Thick across the road, for whoever only roughly lines up.
  {
    id: 'shot', look: 'shot', spell: true,
    size: { width: 26, height: 16, depth: 14 },
    speed: 9, lasts: 90, through: true,
    harm: 58, kind: 'cut', poiseHarm: 50, knockback: 26, knocksDown: false, hold: 4, breaksGuard: true,
  },
  // Varn's, from the saddle: over whoever is near, and down where its target stood.
  {
    id: 'lance', look: 'lance',
    size: { width: 26, height: 6, depth: 7 },
    speed: 6.4, rises: 0.6, falls: 0.07, lasts: 200, clearable: true,
    harm: 24, kind: 'pierce', poiseHarm: 20, knockback: 30, knocksDown: true, hold: 5,
  },
  // Harrowroot's. It comes down slowly, lies there, and opens. Hit it, and it is his again.
  {
    id: 'pod', look: 'pod',
    size: { width: 20, height: 20, depth: 14 },
    speed: 4, rises: 1.6, falls: 0.055, lasts: 400, through: true, follows: 1.2, returns: 'pod-back', lies: 130, hatches: OAK.hatch,
    harm: 4, mild: 0.25, kind: 'crush', poiseHarm: 0, knockback: 0, knocksDown: false, hold: 3,
  },
  {
    id: 'pod-back', look: 'pod-back',
    size: { width: 22, height: 22, depth: 20 },
    speed: 12, falls: 0.16, lasts: 90, through: true,
    harm: OAK.each, kind: 'crush', poiseHarm: 20, knockback: 30, knocksDown: true, hold: 9,
  },
]);
