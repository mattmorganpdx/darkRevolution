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

const over = (id: string, phase: Phase, players = 1): Scene => ({ id, make: () => ({ phase, ...fight(players) }) });

export const road: Scene[] = [
  { id: 'start', make: () => ({ phase: 'stage', state: makeWorld({ stage: 'cinder-road' }).state }) },
  over('fight', 'stage'),
  over('two', 'stage', 2),
  over('paused', 'paused', 2),
  over('fallen', 'fallen'),
  over('results', 'results'),
];
