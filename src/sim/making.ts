import type { MakeDef } from '../data/types';
import { attackOf } from './attack-clock';
import { fighterOf, isAlive } from './fighter';
import { throwMissile } from './missiles';
import { layPatch } from './patches';
import type { Fighter, World } from './types';

/** Throws and lays whatever a fighter's attack `makes` at the step it has come to. */
export function make(world: World, f: Fighter): void {
  const { action } = f;
  if (action.kind !== 'attack') return;
  const { def, at } = attackOf(f)!;
  if (!def.makes) return;
  for (let next = action.made ?? 0; next < def.makes.length && def.makes[next].at <= at; next++) {
    makeOne(world, f, def.makes[next]);
    action.made = next + 1;
  }
}

function makeOne(world: World, f: Fighter, what: MakeDef): void {
  const { x, z = 0, aims } = what;
  const target = aims ? (fighterOf(world.state, f.target) ?? nearestFoe(world, f)) : undefined;
  if ('missile' in what) {
    const from = { x: f.x + f.facing * x, y: f.y + what.y, z: f.z + z };
    return void throwMissile(world, what.missile, { from, dir: f.facing, to: target, by: f });
  }
  const from = target ?? f;
  layPatch(world, what.patch, { x: from.x + f.facing * x, z: from.z + z, dir: f.facing, by: f });
}

const nearestFoe = ({ state }: World, f: Fighter): Fighter | undefined =>
  state.fighters.filter((o) => o.team !== f.team && isAlive(o)).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
