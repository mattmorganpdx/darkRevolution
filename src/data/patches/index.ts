import { registry } from '../../core/registry';
import type { PatchDef } from '../types';

/** For ground that only burns: it never interrupts, pushes or stops the clock. */
const burning = { kind: 'fire', poiseHarm: 0, knockback: 0, knocksDown: false, hold: 0 } as const;

export const patches = registry<PatchDef>('patch', [
  // What a gob of red fire leaves.
  { ...burning, id: 'embers', look: 'flames', shape: { is: 'spot', radius: 16 }, warns: 8, lives: 170, every: 30, harm: 4, harms: 'players' },
  // A pillar of blue fire from off the top of the screen. It asks nobody whose side they are on.
  { id: 'skyfire', look: 'pillar', shape: { is: 'spot', radius: 24 }, warns: 66, lives: 16, harm: 22, kind: 'fire', poiseHarm: 30, knockback: 30, knocksDown: true, hold: 5, harms: 'both' },
  // Goes out from a stamp. As thick as a roll is long enough to go through.
  { id: 'shock', look: 'shock', shape: { is: 'ring', radius: 14, thick: 9 }, warns: 1, lives: 50, grows: 3.4, harm: 14, kind: 'crush', poiseHarm: 30, knockback: 30, knocksDown: true, hold: 4, harms: 'players' },
  // A line of blue fire that walks along the road, right across it.
  { id: 'crawl', look: 'wall', shape: { is: 'strip', width: 16, depth: 128 }, warns: 54, lives: 150, moves: 2.6, harm: 16, kind: 'fire', poiseHarm: 20, knockback: 20, knocksDown: false, hold: 4, harms: 'players' },
]);
