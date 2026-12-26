import { arrive } from '../../sim';
import { worldOf } from '../../sim/create';
import { makeWorld } from '../../sim/test-kit';
import type { Scene } from './types';

/** All that a Blackbone can be doing: a dart, a guard, a pile that knits, one climbing out of the ground. */
function crowd() {
  const w = makeWorld();
  const { x } = w.elf();
  const world = worldOf(w.state, w.events);
  w.put('knifer', { ahead: -30, beside: 14, mind: null }).action = { kind: 'pile', step: 60, length: 240, rises: true };
  const guard = w.put('blade', { ahead: 60, beside: 20, mind: null });
  arrive(world, { fighter: 'blade', from: 'ground', x: x + 120, z: 50 });
  w.put('knifer', { ahead: 62, beside: -4, turn: { mine: true, left: 100 } });
  w.until('attackStarted');
  w.run(26);
  guard.action = { kind: 'guard', step: 10 };
  return { state: w.state, events: [] };
}

export const blackbones: Scene[] = [{ id: 'blackbones', make: () => ({ phase: 'stage', ...crowd() }) }];
