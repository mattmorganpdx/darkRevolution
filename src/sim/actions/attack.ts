import { attackOf } from '../attack-clock';
import { idle } from '../fighter';
import type { ActionRule } from './types';

/** Moves the fighter as its `AttackDef` says. Whom it hits is decided in `../hits.ts`, once everybody has moved. */
export const attack: ActionRule<'attack'> = {
  kind: 'attack',
  open: () => true,
  free(f) {
    const now = attackOf(f);
    return !!now && now.at >= now.def.cancelFrom;
  },
  step(_, f) {
    const { def, at } = attackOf(f)!;
    f.vx = f.facing * def.moves.reduce((sum, m) => (at >= m.from && at < m.to ? sum + m.speed : sum), 0);
    f.vz = 0;
    if (at >= def.steps) idle(f);
  },
};
