import { LENGTHS, ROAD, VIEW } from '../../data/tuning';
import type { Spawn } from '../../data/types';
import { addFighter, at, begin, isAlive } from '../fighter';
import type { World } from '../types';
import type { System } from '.';

/** Locks the screen, sends the waves, and unlocks it when none of them stands. */
export const encounters: System = (world) => {
  const { state, stage, emit } = world;
  const road = state.stage;
  if (!road.encounter) {
    const next = stage.encounters.find((e) => !road.cleared.includes(e.id));
    if (!next || road.scroll < next.at) return;
    road.locked = true;
    road.encounter = { id: next.id, wave: 0, step: 0, come: 0 };
    emit({ type: 'encounterBegan', encounter: next.id, boss: next.boss ?? null });
  }
  const now = road.encounter;
  const def = stage.encounters.find((e) => e.id === now.id)!;
  const inOrder = def.waves[now.wave].spawns.toSorted((a, b) => (a.at ?? 0) - (b.at ?? 0));
  while (now.come < inOrder.length && (inOrder[now.come].at ?? 0) <= now.step) enter(world, inOrder[now.come++]);
  now.step++;
  if (now.come < inOrder.length) return;

  const standing = state.fighters.filter((f) => f.team === 'crown' && isAlive(f)).length;
  const next = def.waves[now.wave + 1];
  if (next) {
    if (standing <= (next.whenLeft ?? 0)) road.encounter = { id: now.id, wave: now.wave + 1, step: 0, come: 0 };
  } else if (standing === 0) {
    road.cleared.push(now.id);
    road.encounter = null;
    road.locked = false;
    emit({ type: 'encounterCleared', encounter: now.id });
    emit({ type: 'screenUnlocked' });
  }
};

function enter(world: World, spawn: Spawn): void {
  const { scroll } = world.state.stage;
  const x = spawn.from === 'left' ? scroll - ROAD.beyond / 2 : spawn.from === 'right' ? scroll + VIEW.width + ROAD.beyond / 2 : scroll + (spawn.x ?? VIEW.width / 2);
  const f = addFighter(world, spawn.fighter, 'crown', { x, z: spawn.z, facing: x < scroll + VIEW.width / 2 ? 1 : -1 });
  // PLACEHOLDER: `wall` comes up out of the ground too, for now.
  if (spawn.from === 'ground' || spawn.from === 'wall') begin(f, { kind: 'enter', step: 0, length: LENGTHS.enter, from: spawn.from });
  world.emit({ type: 'enemyEntered', who: f.id, def: f.def, from: spawn.from, at: at(f) });
}
