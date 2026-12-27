import type { Phase } from '../../core/types';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Scene } from './types';

/** The moment a sword hits, with a second enemy winding up. */
export function fight(players: number) {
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
function blow(play: (w: TestWorld) => void) {
  const w = makeWorld();
  for (const place of [{ ahead: 30 }, { ahead: 52, beside: 12 }, { ahead: 34, beside: -14 }]) w.put('blade', { ...place, mind: null, health: 500 });
  play(w);
  const from = w.events.length;
  w.until('hit');
  return { phase: 'stage' as const, state: w.state, events: w.events.slice(from) };
}

/** So many cuts that land. */
function cuts(w: TestWorld, many: number): TestWorld {
  for (let i = 0; i < many; i++) w.press({ light: true }).until('hit');
  return w;
}

const over = (id: string, phase: Phase, players = 1): Scene => ({ id, make: () => ({ phase, ...fight(players) }) });

export const road: Scene[] = [
  { id: 'start', make: () => ({ phase: 'stage', state: makeWorld({ stage: 'cinder-road' }).state }) },
  over('fight', 'stage'),
  over('two', 'stage', 2),
  { id: 'hammer', make: () => blow((w) => w.hold({ heavy: true }, 1)) },
  { id: 'sweep', make: () => blow((w) => cuts(w, 1).hold({ heavy: true }, 1)) },
  { id: 'slam', make: () => blow((w) => cuts(w, 3).hold({ heavy: true }, 1)) },
  { id: 'thrust', make: () => blow((w) => w.hold({ light: true }, 48).run(1)) },
];
