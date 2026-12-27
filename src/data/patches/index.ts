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

  // ---- The Marrow King's
  // A wall breathes blue fire over half of the room, or over both its ends. Whoever has seen it has time to walk out.
  { ...burning, id: 'hall-fire', look: 'hall', shape: { is: 'strip', width: 180, depth: 128 }, warns: 74, lives: 66, every: 30, harm: 17, harms: 'players' },
  { ...burning, id: 'hall-fire-side', look: 'hall', shape: { is: 'strip', width: 100, depth: 128 }, warns: 74, lives: 66, every: 30, harm: 17, harms: 'players' },
  // The one he shows as he wakes. It harms nobody.
  { ...burning, id: 'old-breath', look: 'hall', shape: { is: 'strip', width: 92, depth: 128 }, warns: 14, lives: 48, harm: 0, harms: 'players' },
  // The floor drops at one end and everybody slides that way, slower than an elf walks. At the low end a grate opens for as long as that.
  { ...burning, kind: 'crush', id: 'tilt', look: 'tilt', shape: { is: 'strip', width: 1200, depth: 128 }, warns: 48, lives: 150, slides: 1, harm: 0, harms: 'both' },
  { ...burning, id: 'grate', look: 'grate', shape: { is: 'strip', width: 72, depth: 128 }, warns: 48, lives: 150, every: 30, harm: 5, harms: 'players' },
  // Rising bones. As a shock ring: as thick as a roll goes through.
  { id: 'bone-ring', look: 'bones', shape: { is: 'ring', radius: 22, thick: 8 }, warns: 1, lives: 48, grows: 3.8, harm: 25, kind: 'crush', poiseHarm: 30, knockback: 30, knocksDown: true, hold: 4, harms: 'players' },
  // The heart burns: both ends of the room for the rest of the fight, and drops of it from above.
  { ...burning, id: 'heartfire', look: 'grate', shape: { is: 'strip', width: 80, depth: 128 }, warns: 90, lives: 60 * 60 * 10, every: 28, harm: 10, harms: 'players' },
  { id: 'heart-drop', look: 'pillar', shape: { is: 'spot', radius: 20 }, warns: 58, lives: 14, harm: 14, kind: 'fire', poiseHarm: 10, knockback: 14, knocksDown: false, hold: 3, harms: 'players' },
]);
