import { ROAD, VIEW } from '../../data/tuning';
import { fighters } from '../../data/fighters';
import { ARRIVE } from '../../data/crowd';
import { patches } from '../../data/patches';
import { stages } from '../../data/stages';
import type { Wave } from '../../data/types';
import { arrive } from '../arrive';
import { isAlive } from '../fighter';
import { layPatch } from '../patches';
import type { Fighter, SimState, World } from '../types';
import { willRise } from './piles';
import type { System } from '.';
import { encounterNow, isWon, sideOf, wakesNow } from './sides';

/** How large a crowd comes here: see `Spawn.more`. */
const crowdOf = ({ state, difficulty }: Pick<World, 'state' | 'difficulty'>): number => difficulty.crowd + state.players.filter((p) => p.joined).length - 1;
const inOrderOf = (wave: Wave) => wave.spawns.toSorted((a, b) => (a.at ?? 0) - (b.at ?? 0));

/** Steps until what falls on one who is `doomed` does: a moment longer than it takes to climb out of the ground. */
const DOOM = ARRIVE.climb + 8;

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
  return outcome === 'playing' && !road.locked && !road.side && !!last && !(last === encounters.at(-1) && last.boss && !exit) && road.scroll < last.at + ROAD.goneOn;
}

/** Locks the screen, sends the waves, and unlocks it when nobody holds it any more. */
export const encounters: System = (world) => {
  const { state, stage, emit } = world;
  const road = state.stage;
  const side = sideOf(road, stage);
  if (!road.encounter) {
    const next = side ? (isWon(road, side) ? undefined : side.encounter) : stage.encounters.find((e) => !road.cleared.includes(e.id));
    if (!next || (side ? !wakesNow(world, side) : road.scroll < next.at)) {
      road.quiet++;
      return;
    }
    road.locked = true;
    road.quiet = 0;
    road.encounter = { id: next.id, wave: 0, step: 0, come: 0, knit: 0 };
    emit({ type: 'encounterBegan', encounter: next.id, boss: next.boss ?? null });
  }
  const now = road.encounter;
  const def = encounterNow(world)!;
  const crowd = crowdOf(world);
  const inOrder = inOrderOf(def.waves[now.wave]);
  for (; now.come < inOrder.length; now.come++) {
    const spawn = inOrder[now.come];
    // Nobody waits for one who will not come.
    if (crowd < (spawn.more ?? 0) || (spawn.hard && world.difficulty.mild)) continue;
    if ((spawn.at ?? 0) > now.step) break;
    const f = arrive(world, spawn);
    f.spawn = `${now.id}:${now.wave}:${now.come}`;
    if (spawn.doomed) {
      Object.assign(f, { mind: null, health: Math.min(f.health, patches.get(spawn.doomed).harm) });
      // Just when it has come out, on every difficulty, and before anybody can be there.
      const p = layPatch(world, spawn.doomed, f);
      p.warns = Math.min(p.warns, DOOM);
    }
  }
  now.step++;
  if (now.come < inOrder.length) return;

  const standing = state.fighters.filter(holdsRoad).length;
  const next = def.waves[now.wave + 1];
  if (next) {
    if (standing <= (next.whenLeft ?? 0)) road.encounter = { ...now, wave: now.wave + 1, step: 0, come: 0 };
  } else if (standing === 0) {
    // What is off the road is no part of what has to be done on it.
    if (side) road.sidesWon = [...(road.sidesWon ?? []), side.id];
    else road.cleared.push(now.id);
    road.encounter = null;
    road.locked = false;
    emit({ type: 'encounterCleared', encounter: now.id });
    emit({ type: 'screenUnlocked' });
  }
};

type Shown = Pick<World, 'state' | 'stage' | 'difficulty'>;
/** Whoever hangs in the walls and is not on the road: those still to come, and those who have been pulled back. For the picture. */
export const hangingOf = (world: Shown) => inSightOf(world, 'bound');
/** And whoever stands among the scenery, and has not come yet. */
export const hidingOf = (world: Shown) => inSightOf(world, 'hidden').filter((each) => !each.spent);

function inSightOf({ state, stage, difficulty }: Shown, way: 'bound' | 'hidden'): Array<{ fighter: string; x: number; z: number; spent: boolean }> {
  const { encounter, sidesWon } = state.stage;
  const cleared = [...state.stage.cleared, ...(stage.sides ?? []).filter((s) => sidesWon?.includes(s.id)).map((s) => s.encounter.id)];
  const crowd = crowdOf({ state, difficulty });
  return [...stage.encounters, ...(stage.sides ?? []).map((s) => s.encounter)].flatMap(({ id, at, waves }) =>
    waves.flatMap((wave, w) =>
      inOrderOf(wave).flatMap(({ fighter, from, x = VIEW.width / 2, z, more = 0, hard }, i) => {
        if (from !== way || crowd < more || (way === 'hidden' && hard && difficulty.mild)) return [];
        const now = encounter?.id === id ? encounter : null;
        const come = cleared.includes(id) || (now && (w < now.wave || (w === now.wave && i < now.come)));
        if (come && state.fighters.some((f) => f.spawn === `${id}:${w}:${i}`)) return [];
        return [{ fighter, x: at + x, z, spent: !!come }];
      }),
    ),
  );
}
