import { registry } from '../../core/registry';
import { OAK } from '../fighters/harrowroot';
import type { PatchDef } from '../types';

/** For ground that only burns: it never interrupts, pushes or stops the clock. */
const burning = { kind: 'fire', poiseHarm: 0, knockback: 0, knocksDown: false, hold: 0 } as const;

const line = { look: 'breath', shape: { is: 'strip', width: 16, depth: 21 }, warns: 48, lives: 175, harm: 36, kind: 'fire', poiseHarm: 20, knockback: 24, knocksDown: true, hold: 4, harms: 'players', passes: true } as const;

export const patches = registry<PatchDef>('patch', [
  // What a gob of red fire leaves.
  { ...burning, id: 'embers', look: 'flames', shape: { is: 'spot', radius: 16 }, warns: 8, lives: 150, every: 30, harm: 3, mild: 0.67, harms: 'players' },
  // Thorns out of the road. They hold whoever walks in them, and prick, and never stop anybody.
  { id: 'thorns', look: 'thorns', shape: { is: 'spot', radius: 22 }, warns: 44, lives: 400, every: 40, slows: 0.5, harm: 3, mild: 0.67, kind: 'pierce', poiseHarm: 0, knockback: 0, knocksDown: false, hold: 0, harms: 'players' },
  // A pillar of blue fire from off the top of the screen. It asks nobody whose side they are on.
  { id: 'skyfire', look: 'pillar', shape: { is: 'spot', radius: 24 }, warns: 66, lives: 16, harm: 22, kind: 'fire', poiseHarm: 30, knockback: 30, knocksDown: true, hold: 5, harms: 'both' },
  // A vent in the floor breathes blue fire.
  { id: 'vent', look: 'vent', shape: { is: 'spot', radius: 20 }, warns: 60, lives: 40, harm: 14, mild: 0.5, kind: 'fire', poiseHarm: 20, knockback: 26, knocksDown: false, hold: 4, harms: 'both' },
  // A mouth in the wall breathes it, right across the road.
  { id: 'breath', look: 'mouth', shape: { is: 'strip', width: 64, depth: 72 }, warns: 64, lives: 54, harm: 16, mild: 0.5, kind: 'fire', poiseHarm: 30, knockback: 40, knocksDown: true, hold: 5, harms: 'both' },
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
  { id: 'bone-ring', look: 'bones', shape: { is: 'ring', radius: 22, thick: 8 }, warns: 1, lives: 48, grows: 3.8, harm: 13, kind: 'crush', poiseHarm: 30, knockback: 30, knocksDown: true, hold: 4, harms: 'players' },
  // The heart burns: both ends of the room for the rest of the fight, and drops of it from above.
  { ...burning, id: 'heartfire', look: 'grate', shape: { is: 'strip', width: 80, depth: 128 }, warns: 90, lives: 60 * 60 * 10, every: 28, harm: 4, harms: 'players' },
  { id: 'heart-drop', look: 'pillar', shape: { is: 'spot', radius: 20 }, warns: 58, lives: 14, harm: 7, kind: 'fire', poiseHarm: 10, knockback: 14, knocksDown: false, hold: 3, harms: 'players' },
  // What a weapon with Skyfire throws.
  { id: 'blaze', look: 'blaze', shape: { is: 'strip', width: 20, depth: 26 }, warns: 0, lives: 42, moves: 4.4, harm: 8, kind: 'fire', poiseHarm: 6, knockback: 14, knocksDown: false, hold: 2, harms: 'enemies' },
  { id: 'blaze-low', look: 'blaze', shape: { is: 'strip', width: 20, depth: 26 }, warns: 0, lives: 30, moves: 4.4, harm: 5, kind: 'fire', poiseHarm: 3, knockback: 10, knocksDown: false, hold: 1, harms: 'enemies' },
  // ---- What the classes' spells lay
  // The Warden's ring of shields: whoever comes to it is thrown back, and players in it take half, and nothing stops their blows.
  { spell: true, id: 'bulwark', look: 'shields', shape: { is: 'spot', radius: 78 }, warns: 0, lives: 300, every: 45, shelters: 0.5, steadies: true, harm: 6, kind: 'crush', poiseHarm: 26, knockback: 54, knocksDown: false, hold: 0, harms: 'enemies' },
  // The Ranger's arrows, right across the road. Broad heads, that cut: they are of use against bones too.
  { spell: true, id: 'volley', look: 'volley', shape: { is: 'strip', width: 280, depth: 128 }, warns: 8, lives: 108, every: 12, harm: 22, kind: 'cut', poiseHarm: 34, knockback: 6, knocksDown: false, hold: 0, breaksGuard: true, harms: 'enemies' },
  // The Cinderhand's fires. The great one burns him as well, but never throws him.
  { ...burning, poiseHarm: 14, spell: true, id: 'pyre', look: 'pyre', shape: { is: 'strip', width: 230, depth: 30 }, warns: 0, lives: 330, every: 24, harm: 26, own: 0.08, mild: 0.4, harms: 'enemies' },
  { ...burning, spell: true, id: 'cinders', look: 'flames', shape: { is: 'spot', radius: 15 }, warns: 0, lives: 130, every: 26, harm: 5, harms: 'enemies' },
  // Skarn's. His pillar is the road's own, called down by somebody. The line is two of three thirds, side by side.
  { id: 'skarn.fire', look: 'pillar', shape: { is: 'spot', radius: 24 }, warns: 60, lives: 16, harm: 38, mild: 0.53, kind: 'fire', poiseHarm: 30, knockback: 30, knocksDown: true, hold: 5, harms: 'both' },
  { ...line, id: 'skarn.line', moves: 3 },
  { ...line, id: 'skarn.line-back', moves: -3 },
  { id: 'skarn.shock', look: 'shock', shape: { is: 'ring', radius: 44, thick: 9 }, warns: 0, lives: 28, grows: 3.4, harm: 32, kind: 'crush', poiseHarm: 30, knockback: 30, knocksDown: true, hold: 4, harms: 'players', passes: true },
  // His tail, all along the road at once and gone.
  { id: 'skarn.tail', look: 'tail', shape: { is: 'strip', width: 34, depth: 128 }, warns: 24, lives: 90, moves: 6.5, harm: 46, kind: 'crush', poiseHarm: 40, knockback: 50, knocksDown: true, hold: 6, harms: 'players', passes: true },
  // Harrowroot's. The road cracks, and a root breaks out of it. What he stamps goes out in a ring, and his bough is dragged along the road.
  { id: 'harrowroot.root', look: 'root', shape: { is: 'spot', radius: 21 }, warns: 54, lives: 20, harm: 18, mild: 0.7, kind: 'crush', poiseHarm: 30, knockback: 26, knocksDown: true, hold: 5, harms: 'players' },
  { id: 'harrowroot.shock', look: 'shock', shape: { is: 'ring', radius: 38, thick: 9 }, warns: 0, lives: 24, grows: 3.4, harm: 46, mild: 0.4, kind: 'crush', poiseHarm: 30, knockback: 30, knocksDown: true, hold: 4, harms: 'players', passes: true },
  { id: 'harrowroot.bough', look: 'bough', shape: { is: 'strip', width: 34, depth: 128 }, warns: OAK.bough, lives: 46, moves: 5, harm: 23, mild: 0.7, kind: 'crush', poiseHarm: 40, knockback: 50, knocksDown: true, hold: 6, harms: 'players', passes: true },
]);
