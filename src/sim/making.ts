import { classes } from '../data/classes';
import { CINDERS } from '../data/classes/cinderhand';
import type { MakeDef } from '../data/types';
import { attackOf } from './attack-clock';
import { arrive } from './arrive';
import { fighterOf, isAlive, playerOf } from './fighter';
import { throwMissile } from './missiles';
import { partOf } from './parts';
import { layPatch } from './patches';
import { knitPiles } from './systems/piles';
import type { Fighter, Side, World } from './types';

/** Throws, lays and calls whatever a fighter's attack `makes` at the step it has come to. */
export function make(world: World, f: Fighter): void {
  const { action } = f;
  if (action.kind !== 'attack') return;
  const { def, at } = attackOf(f)!;
  if (action.by === 'finisher' && at === def.windup && !action.rounds) leaveFire(world, f);
  if (!def.makes) return;
  for (let next = action.made ?? 0; next < def.makes.length && def.makes[next].at <= at; next++) {
    makeOne(world, f, def.makes[next]);
    action.made = next + 1;
  }
}

/** The Cinderhand's knack: every finisher leaves a little fire, whether it hits or not. */
function leaveFire(world: World, f: Fighter): void {
  const slot = world.state.players[playerOf(world.state, f.id)];
  if (slot && classes.get(slot.cls).knack.id === 'cinders') layPatch(world, CINDERS.patch, { x: f.x + f.facing * CINDERS.ahead, z: f.z, dir: f.facing, by: f });
}

function makeOne(world: World, f: Fighter, what: MakeDef): void {
  if ('knits' in what) return void knitPiles(world, f, what.knits);
  if ('calls' in what) {
    const { scroll, encounter } = world.state.stage;
    const come = arrive(world, { fighter: what.calls, from: what.from, x: f.x + f.facing * what.x - scroll, z: what.z ?? f.z });
    // However many he calls, their Sparks are paid once: or he would be the richest man on the road.
    come.spawn = `${encounter?.id ?? ''}:${f.def}:${what.calls}`;
    return;
  }
  const { x, z = 0, aims, part } = what;
  const target = aims ? (fighterOf(world.state, f.target) ?? nearestFoe(world, f)) : undefined;
  if ('missile' in what) {
    const from = { x: f.x + f.facing * x, y: f.y + what.y, z: f.z + z };
    return void throwMissile(world, what.missile, { from, dir: f.facing, to: target, by: f, after: target });
  }
  const of = part === undefined ? undefined : partOf(f, part);
  const from = target ?? (of ? { x: f.x + f.facing * of.x, z: f.z + of.z } : f);
  layPatch(world, what.patch, { x: from.x + f.facing * x, z: from.z + z, dir: (what.back ? -f.facing : f.facing) as Side, by: f });
}

const nearestFoe = ({ state }: World, f: Fighter): Fighter | undefined =>
  state.fighters.filter((o) => o.team !== f.team && isAlive(o)).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
