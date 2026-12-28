import { attacks } from '../../data/attacks';
import { ROAD } from '../../data/tuning';
import { attackOf } from '../attack-clock';
import { at, begin, fighterOf, isAlive, stagger } from '../fighter';
import { takeHarm } from '../hits';
import type { Fighter, Side, World } from '../types';
import type { System } from '.';

/** Where it holds on: before their chest, so that any cut of theirs finds it. */
const HOLDS = { ahead: 6, up: 13, beside: -1 };
/** How it comes off, along the road and up, and how long it takes one that let go by itself to find its feet. */
const OFF = { push: 3.4, lift: 1.6, steps: 26 };

/** Which elf it has hold of, for as long as it is not known to have let go. */
const heldBy = (f: Fighter): number => f.memory.holds ?? 0;

/**
 * One that `clings` and has hit somebody holds on to them: they walk slower (`../drag.ts`) and it nips them. It can never
 * keep anybody: any swing of theirs shakes it off, whether that hits it or not, and so does a roll, and any blow it takes
 * from anybody. Otherwise it lets go by itself.
 */
export const clinging: System = (world, events) => {
  const { state, difficulty, emit } = world;
  for (const e of events) {
    if (e.type !== 'hit' || e.fells || !attacks.has(e.attack)) continue;
    const { clings } = attacks.get(e.attack);
    const [f, whom] = [fighterOf(state, e.who), fighterOf(state, e.whom)];
    if (!clings || f?.action.kind !== 'attack' || f.action.attack !== e.attack || !whom || !isAlive(whom)) continue;
    if (state.fighters.filter((o) => o.action.kind === 'cling' && o.action.to === whom.id).length >= (difficulty.mild ? clings.mildMost : clings.most)) continue;
    begin(f, { kind: 'cling', step: 0, length: clings.steps, to: whom.id, attack: e.attack });
    f.memory.holds = whom.id;
    emit({ type: 'clung', who: f.id, whom: whom.id, at: at(f) });
  }

  for (const f of state.fighters) {
    if (!heldBy(f)) continue;
    // A blow has taken it off already.
    if (f.action.kind !== 'cling') {
      letGo(world, f, true);
      continue;
    }
    const { action } = f;
    const whom = fighterOf(state, action.to);
    if (!whom || !isAlive(whom) || ['down', 'rise'].includes(whom.action.kind)) comeOff(world, f, false);
    else if (whom.action.kind === 'roll' || swings(whom)) comeOff(world, f, true);
    else if (action.step >= action.length) comeOff(world, f, false);
    else {
      Object.assign(f, { x: whom.x + whom.facing * HOLDS.ahead, y: whom.y + HOLDS.up, z: Math.max(0, Math.min(ROAD.depth, whom.z + HOLDS.beside)), facing: -whom.facing as Side });
      nip(world, f, whom);
    }
  }
};

/** Has come round with any weapon, wherever that went. */
function swings(f: Fighter): boolean {
  const now = attackOf(f);
  return !!now && now.at >= now.def.windup;
}

function nip(world: World, f: Fighter, whom: Fighter): void {
  if (f.action.kind !== 'cling' || !f.action.step) return;
  const def = attacks.get(f.action.attack);
  const { every, harm: plain } = def.clings!;
  if (f.action.step % every) return;
  const { difficulty } = world;
  const harm = Math.max(1, Math.round(plain * difficulty.enemyHarm * ((difficulty.mild && def.mild) || 1)));
  world.emit({ type: 'nipped', who: f.id, whom: whom.id, harm, at: at(f) });
  takeHarm(world, { by: f, whom, def, dir: f.facing }, harm);
}

function letGo({ emit }: World, f: Fighter, shaken: boolean): void {
  emit({ type: 'letGo', who: f.id, whom: heldBy(f), shaken, at: at(f), dir: f.facing === 1 ? -1 : 1 });
  f.memory.holds = 0;
}

/** Off the way it came. Thrown off, it lies open for a while. */
function comeOff(world: World, f: Fighter, shaken: boolean): void {
  letGo(world, f, shaken);
  if (shaken) stagger(world, f);
  else begin(f, { kind: 'hurt', step: 0, length: OFF.steps });
  f.vx = -f.facing * OFF.push;
  f.vy = OFF.lift;
}
