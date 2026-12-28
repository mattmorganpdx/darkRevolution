// Two hands (GDD §11.1): the rack, on the road and as a screen, and other pairs.
import type { Journey } from '../../core/types';
import type { Hands } from '../../data/types';
import type { Moment } from '../../game';
import { equip } from '../../sim';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Scene } from './types';

export const travels = (hands: Hands[], gifts: Journey['players'][number]['gifts'] = {}): Journey => ({
  revolution: 1, difficulty: 'squire', sparks: 1840, finished: [], together: hands.length > 1,
  players: hands.map((pair, i) => ({ name: ['BRAMBLE', 'DAD'][i], cls: 'cleric', hands: pair, tempers: TEMPERS[i], gifts: i ? {} : gifts, given: [], owed: [] })),
});

const ALONE: Hands = { hit: 'spear', big: 'twinhead' };
const TEMPERS: Array<Record<string, number>> = [{ spear: 2, sword: 1 }, {}];
const ALL = ['fangs', 'reaper', 'chainstar'];
const OTHER: Hands = { hit: 'twinhead', big: 'sword' };

/** By the rack where the Cinder Road begins, or at its Beacon. */
export function beside(hands: Hands[], beacon?: string, sparks = 1840): TestWorld {
  const w = makeWorld({ stage: 'cinder-road', difficulty: 'squire', beacon, sparks, players: hands.map((pair, i) => ({ name: ['BRAMBLE', 'DAD'][i], cls: 'cleric', hands: pair, tempers: TEMPERS[i] })) });
  w.run(60);
  hands.forEach((_, player) => Object.assign(w.elf(player), { x: w.elf(player).x + 34 }));
  return w.run(1);
}
const screen = (id: string, hands: Hands[], more: Partial<Moment> = {}, beacon?: string, gifts = {}): Scene => ({
  id,
  make: () => ({ phase: 'rack', state: beside(hands, beacon).state, travels: travels(hands, gifts), ...more }),
});

/** In front of enemies who only stand, with a pair and a class meter half full. */
function armed(hands: Hands): Moment {
  const w = makeWorld({ stage: 'cinder-road', difficulty: 'squire', beacon: 'square' });
  equip(w.state, 0, { hands });
  w.state.players[0].meter = 60;
  w.elf().health = 28;
  w.elf().x += 90;
  w.put('blade', { ahead: 60, mind: null });
  w.press({ light: true }).run(9);
  return { phase: 'stage', state: w.state };
}

export const hands: Scene[] = [
  { id: 'rack-road', make: () => ({ phase: 'stage', state: beside([ALONE]).state }) },
  { id: 'rack-beacon', make: () => ({ phase: 'stage', state: beside([OTHER], 'square').state }) },
  screen('rack', [ALONE], {}, undefined, { spear: ['toll'], sword: ['skyfire'] }),
  screen('rack-first', [{ hit: 'sword', big: 'twinhead' }], {}, 'square'),
  screen('rack-two', [ALONE, OTHER], {}, 'square'),
  // With all there is to find, and one of them tempered just now.
  screen('rack-full', [{ hit: 'fangs', big: 'reaper' }], { found: ALL, presses: [{}], settles: 4 }, 'square', { reaper: ['skyfire'] }),
  screen('rack-full-two', [{ hit: 'chainstar', big: 'sword' }, { hit: 'spear', big: 'fangs' }], { found: ALL }, 'square'),
  { id: 'hud-fangs', make: () => armed({ hit: 'fangs', big: 'chainstar' }) },
  { id: 'hud-reaper', make: () => armed({ hit: 'reaper', big: 'fangs' }) },
  { id: 'hud-spear', make: () => armed(ALONE) },
  { id: 'hud-hammer', make: () => armed(OTHER) },
];
