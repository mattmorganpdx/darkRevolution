import type { Phase } from '../../core/types';
import { makeWorld } from '../../sim/test-kit';
import type { Scene } from './types';

/** The moment a sword hits, with a second enemy winding up. */
function fight(players: number) {
  const w = makeWorld({ players });
  w.put('knifer', { ahead: 32, mind: null });
  const other = w.put('blade', { ahead: -44, beside: 1 });
  if (players > 1) w.put('dummy', { ahead: 90, beside: -20 });
  w.until('attackStarted');
  w.hold({}, 12);
  other.facing = 1;
  const from = w.events.length;
  w.until('hit', 60, { light: true });
  return { state: w.state, events: w.events.slice(from) };
}

/** The moment one of the elf's attacks hits, with three enemies around. */
function blow(weapon: string, button: 'light' | 'heavy' | 'swap') {
  const w = makeWorld();
  w.elf().weapon = weapon;
  for (const place of [{ ahead: 30 }, { ahead: 52, beside: 12 }, { ahead: 34, beside: -14 }]) w.put('blade', { ...place, mind: null, health: 500 });
  if (button === 'swap') w.press({ light: true }).until('hit');
  const from = w.events.length;
  w.hold({ [button]: true }, 1).until('hit');
  return { phase: 'stage' as const, state: w.state, events: w.events.slice(from) };
}

const over = (id: string, phase: Phase, players = 1): Scene => ({ id, make: () => ({ phase, ...fight(players) }) });

export const road: Scene[] = [
  { id: 'start', make: () => ({ phase: 'stage', state: makeWorld({ stage: 'cinder-road' }).state }) },
  over('fight', 'stage'),
  over('two', 'stage', 2),
  { id: 'hammer', make: () => blow('twinhead', 'heavy') },
  { id: 'sweep', make: () => blow('spear', 'heavy') },
  { id: 'swap-strike', make: () => blow('sword', 'swap') },
  over('paused', 'paused', 2),
  over('fallen', 'fallen'),
  over('results', 'results'),
];
