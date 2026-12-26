import { fighters } from '../../data/fighters';
import { attackOf } from '../attack-clock';
import { idle, isAlive } from '../fighter';
import type { Fighter, World } from '../types';
import type { ActionRule } from './types';

/** How far a fighter can step forward before it stands against an enemy. */
function room({ state }: World, f: Fighter): number {
  const { width, depth } = fighters.get(f.def).size;
  const gaps = state.fighters.flatMap((other) => {
    if (other.team === f.team || !isAlive(other)) return [];
    const { size } = fighters.get(other.def);
    const ahead = (other.x - f.x) * f.facing;
    return ahead > 0 && Math.abs(other.z - f.z) < (depth + size.depth) / 2 ? [ahead - (width + size.width) / 2] : [];
  });
  return Math.max(0, Math.min(...gaps));
}

/** Moves the fighter as its `AttackDef` says. Whom it hits is decided in `../hits.ts`, once everybody has moved. */
export const attack: ActionRule<'attack'> = {
  kind: 'attack',
  open: () => true,
  free(f) {
    const now = attackOf(f);
    return !!now && now.at >= now.def.cancelFrom;
  },
  step(world, f, action) {
    const { def, at } = attackOf(f)!;
    // A stretched wind-up is slower, not farther.
    const pace = action.step < action.windup ? def.windup / action.windup : 1;
    const speed = pace * def.moves.reduce((sum, m) => (at >= m.from && at < m.to ? sum + m.speed : sum), 0);
    f.vx = f.facing * (speed > 0 && !def.passes ? Math.min(speed, room(world, f)) : speed);
    f.vz = 0;
    if (at >= def.steps) idle(f);
  },
};
