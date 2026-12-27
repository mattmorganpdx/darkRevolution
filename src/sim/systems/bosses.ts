import { BOSS } from '../../data/crowd';
import { fighters } from '../../data/fighters';
import { patches } from '../../data/patches';
import { LENGTHS } from '../../data/tuning';
import { at, begin, idle, isAlive, isHeld } from '../fighter';
import type { Fighter, World } from '../types';
import type { System } from '.';
import { isPile } from './piles';

/** Begins a boss's next phase, and has the Blackbones fall with it: what called them up is gone. Before the rules that hear who died. */
export const bosses: System = (world, events) => {
  const { state } = world;
  for (const f of state.fighters) {
    if (f.action.kind === 'stagger' && isHeld(f)) idle(f);
    if (isDue(f)) roar(world, f);
  }
  for (const event of [...events]) if (event.type === 'died' && fighters.get(event.def).boss) crumble(world);
};

/** Its attack is cut short for it, but a stagger is not, for the players have earned that: only once there is nothing left to take before it (`isHeld`). */
function isDue(f: Fighter): boolean {
  const next = fighters.get(f.def).phases?.[f.phase - 1];
  return !!next && f.health <= f.maxHealth * next.below && ['idle', 'move', 'attack'].includes(f.action.kind);
}

function roar({ emit }: World, f: Fighter): void {
  const { roar: how, poise } = fighters.get(f.def);
  f.poise = poise;
  begin(f, { kind: 'roar', step: 0, length: how!.steps });
  emit({ type: 'roarStarted', who: f.id, windup: how!.at, at: at(f) });
}

function crumble({ state, emit }: World): void {
  state.hold = Math.max(state.hold, BOSS.hold);
  // What he threw and laid goes with him.
  state.missiles = state.missiles.filter((m) => m.team !== 'crown');
  state.patches = state.patches.filter((p) => patches.get(p.patch).harms === 'enemies');
  for (const f of state.fighters) {
    const { leavesPile, bound, falls } = fighters.get(f.def);
    if (f.team !== 'crown' || !(leavesPile || bound)) continue;
    if (isPile(f)) f.action.rises = false;
    if (!isAlive(f)) continue;
    f.health = 0;
    begin(f, { kind: 'dead', step: 0, length: falls?.steps ?? LENGTHS.dead });
    // As from a blow that breaks bones: they will not get up.
    emit({ type: 'died', who: f.id, def: f.def, team: f.team, by: null, kind: 'crush', forGood: true, at: at(f), dir: f.facing === 1 ? -1 : 1 });
  }
}
