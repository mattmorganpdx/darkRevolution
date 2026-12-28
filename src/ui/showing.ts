// An elf in a menu who shows what a weapon does, over and over.
import { attacks } from '../data/attacks';
import type { Action } from '../sim/types';

const REST = 26;

/** What he is at now. `chained` blows follow each other as they do on the road; others come one by one. */
export function showing(moves: readonly string[], time: number, chained: boolean): Action {
  const all = moves.map((id, i) => {
    const def = attacks.get(id);
    return { def, steps: chained && i < moves.length - 1 ? def.cancelFrom : def.steps, rest: chained && i ? 0 : REST };
  });
  let at = time % all.reduce((sum, m) => sum + m.steps + m.rest, 0);
  for (const { def, steps, rest } of all) {
    if (at < rest) return { kind: 'idle', step: time };
    at -= rest;
    if (at < steps) return { kind: 'attack', attack: def.id, by: 'light', link: 0, windup: def.windup, step: at, struck: [] };
    at -= steps;
  }
  return { kind: 'idle', step: time };
}
