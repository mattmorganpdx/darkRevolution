import { ROAD } from '../../data/tuning';
import { fighters } from '../../data/fighters';
import { stages } from '../../data/stages';
import { arrive } from '../arrive';
import { isAlive } from '../fighter';
import type { Fighter, SimState } from '../types';
import { willRise } from './piles';
import type { System } from '.';

/** Still on its way down, one who `stays` where it falls. */
const isFalling = ({ def, action }: Readonly<Fighter>): boolean => action.kind === 'dead' && action.step < action.length && !!fighters.get(def).falls?.stays;

/** Whether a fighter keeps an encounter from being over: every enemy that stands or will stand again, and one whose fall is a long one, but not one that only stands there, like the toll-dummy. */
export function holdsRoad(f: Readonly<Fighter>): boolean {
  const { mind, mount } = fighters.get(f.def);
  // Nor a horse that is nobody's any more, on its way off.
  return f.team === 'crown' && mind !== null && !(mount && f.mind === null) && (isAlive(f) || willRise(f) || isFalling(f));
}

/** Whether to tell the players to go on: an encounter is over and they have not moved on yet. For the arrow. */
export function pointsOn({ outcome, stage: road }: Readonly<SimState>): boolean {
  const { encounters, exit } = stages.get(road.id);
  const last = encounters.find((e) => e.id === road.cleared.at(-1));
  return outcome === 'playing' && !road.locked && !!last && !(last === encounters.at(-1) && last.boss && !exit) && road.scroll < last.at + ROAD.goneOn;
}

/** Locks the screen, sends the waves, and unlocks it when nobody holds it any more. */
export const encounters: System = (world) => {
  const { state, stage, difficulty, emit } = world;
  const road = state.stage;
  if (!road.encounter) {
    const next = stage.encounters.find((e) => !road.cleared.includes(e.id));
    if (!next || road.scroll < next.at) {
      road.quiet++;
      return;
    }
    road.locked = true;
    road.quiet = 0;
    road.encounter = { id: next.id, wave: 0, step: 0, come: 0, knit: 0 };
    emit({ type: 'encounterBegan', encounter: next.id, boss: next.boss ?? null });
  }
  const now = road.encounter;
  const def = stage.encounters.find((e) => e.id === now.id)!;
  const crowd = difficulty.crowd + state.players.filter((p) => p.joined).length - 1;
  const inOrder = def.waves[now.wave].spawns.toSorted((a, b) => (a.at ?? 0) - (b.at ?? 0));
  for (; now.come < inOrder.length; now.come++) {
    const spawn = inOrder[now.come];
    // Nobody waits for one who will not come.
    if (crowd < (spawn.more ?? 0)) continue;
    if ((spawn.at ?? 0) > now.step) break;
    arrive(world, spawn).spawn = `${now.id}:${now.wave}:${now.come}`;
  }
  now.step++;
  if (now.come < inOrder.length) return;

  const standing = state.fighters.filter(holdsRoad).length;
  const next = def.waves[now.wave + 1];
  if (next) {
    if (standing <= (next.whenLeft ?? 0)) road.encounter = { ...now, wave: now.wave + 1, step: 0, come: 0 };
  } else if (standing === 0) {
    road.cleared.push(now.id);
    road.encounter = null;
    road.locked = false;
    emit({ type: 'encounterCleared', encounter: now.id });
    emit({ type: 'screenUnlocked' });
  }
};
