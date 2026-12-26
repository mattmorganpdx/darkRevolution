import { fighters } from '../data/fighters';
import { LENGTHS, PUSH } from '../data/tuning';
import { isOpen } from './actions';
import { at, begin } from './fighter';
import type { Fighter, World } from './types';

/** A boss's shout: every player near it is thrown back and flinches, and is not hurt. One who is rolling or down is let be. */
export function shout({ state, emit }: World, f: Fighter): void {
  const { radius, push } = fighters.get(f.def).roar!;
  emit({ type: 'roared', who: f.id, radius, at: at(f) });
  for (const elf of state.fighters) {
    if (elf.team === f.team || !isOpen(elf) || Math.hypot(elf.x - f.x, elf.z - f.z) > radius) continue;
    begin(elf, { kind: 'hurt', step: 0, length: LENGTHS.hurt });
    elf.vx = ((elf.x < f.x ? -1 : 1) * push * (1 - PUSH.friction)) / PUSH.friction;
  }
}
