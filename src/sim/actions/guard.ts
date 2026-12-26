import { fighters } from '../../data/fighters';
import { begin, idle } from '../fighter';
import { harmOf, placeOf } from '../hits';
import type { Fighter, Intent } from '../types';
import { slide } from './lasting';
import type { ActionRule } from './types';

/** Holds its weapon across itself for as long as it wants to. It does not turn meanwhile, so one can get behind it. */
export const guard: ActionRule<'guard'> = {
  kind: 'guard',
  open: () => true,
  free: () => true,
  step(_, f, __, intent) {
    slide(f);
    if (!intent.guard) idle(f);
  },
  /** Holds against what it stops, from the front. Anything else breaks it: its poise is gone, and the blow lands as on anybody. */
  struck(world, f, _, blow) {
    const { state, emit } = world;
    const how = fighters.get(f.def).guard!;
    const { by, def, dir } = blow;
    if (def.breaksGuard || dir === f.facing || !how.stops.includes(def.kind)) {
      f.poise = 0;
      return false;
    }
    // It wears the fighter down, but what fells it has to get past.
    f.health = Math.max(1, f.health - Math.round(harmOf(world, blow).harm * how.takes));
    state.hold = Math.max(state.hold, Math.ceil(def.hold / 2));
    emit({ type: 'guarded', who: by?.id ?? null, whom: f.id, attack: def.id, at: placeOf(blow), dir });
    return true;
  },
};

/** Raises the guard, if the fighter has one and wants it. The caller sees to it that the fighter is free. */
export function raiseGuard(f: Fighter, intent: Intent): void {
  if (!intent.guard || f.action.kind === 'guard' || !fighters.get(f.def).guard) return;
  if (intent.face) f.facing = intent.face;
  begin(f, { kind: 'guard', step: 0 });
}
