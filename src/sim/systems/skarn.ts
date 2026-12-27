import { SKARN } from '../../data/fighters/skarn';
import { ROAD, VIEW } from '../../data/tuning';
import { arrive } from '../arrive';
import { attackOf } from '../attack-clock';
import { at, begin, fighterOf, isAlive, isHeld } from '../fighter';
import { partOf } from '../parts';
import type { Fighter, PartState, World } from '../types';
import type { System } from '.';

const { feet, stamp, inside, lanes, head, calls, stoop } = SKARN;
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const other = (foot: string): string => feet.find((id) => id !== foot)!;

/** The foot his fire is in: the one that can be hurt, and the one he stamps with. */
export const burningFoot = (f: Fighter): PartState => f.parts.find((p) => feet.includes(p.id) && !p.warded) ?? partOf(f, feet[0]);

/** Skarn, the Walking Mountain (GDD §7.4): his feet, his head, whom he calls, and what falls with him. */
export const skarn: System = (world, events) => {
  for (const event of [...events]) {
    if (event.type !== 'partBroken' && event.type !== 'bossPhase' && event.type !== 'died') continue;
    const f = fighterOf(world.state, event.who);
    if (f?.def !== 'skarn') continue;
    if (event.type === 'partBroken') giveWay(world, f, event.part);
    else if (event.type === 'bossPhase') callUp(world, f, calls.count);
    else fall(world, f);
  }
  for (const f of world.state.fighters) if (f.def === 'skarn') tend(world, f);
};

function tend(world: World, f: Fighter): void {
  const { action } = f;
  if (action.kind === 'attack' && action.attack.startsWith('skarn.stamp')) return lift(world, f);
  if (action.kind === 'stoop') {
    // Half of him is gone: up he goes at once, and roars.
    if (isHeld(f)) action.step = Math.max(action.step, action.length - stoop.goes - 1);
    if (action.step >= action.length - 1) recover(world, f);
    return;
  }
  // Whatever cut a stamp short, the foot comes down again.
  if (isAlive(f) && !burningFoot(f).there) burningFoot(f).there = true;
}

/** The burning foot goes up, after whoever he is after, and comes down where its shadow was last. */
function lift({ state }: World, f: Fighter): void {
  const { def, at: now } = attackOf(f)!;
  const foot = burningFoot(f);
  // There again in time to strike.
  foot.there = now < stamp.up || now >= def.windup - 1;
  const target = fighterOf(state, f.target);
  if (now < stamp.up || now >= def.windup - stamp.locks || !target) return;
  const { scroll } = state.stage;
  const x = f.facing * (clamp(target.x, scroll + inside, scroll + VIEW.width - inside) - f.x);
  const z = clamp(target.z, ...lanes[foot.id]) - f.z;
  foot.x += clamp(x - foot.x, -stamp.follows, stamp.follows);
  foot.z += clamp(z - foot.z, -stamp.follows / 2, stamp.follows / 2);
}

/** Down goes his head, beside whoever he is after, and all the fire he has called goes out: this has been earned. */
function giveWay(world: World, f: Fighter, broken: string): void {
  if (!feet.includes(broken) || !isAlive(f)) return;
  const { state } = world;
  const { scroll } = state.stage;
  const [least, most] = [scroll + head.inside, scroll + VIEW.width - head.inside];
  const near = fighterOf(state, f.target);
  const target = near && isAlive(near) ? near : f;
  const from = target.x < f.x ? 1 : -1;
  const side = target.x + from * head.away >= least && target.x + from * head.away <= most ? from : -from;
  const part = partOf(f, 'head');
  part.x = f.facing * (clamp(target.x + side * head.away, least, most) - f.x);
  part.z = clamp(target.z, ...head.lane) - f.z;
  // The way he looks: at them.
  f.memory.looks = -side;
  state.patches = state.patches.filter((p) => p.by !== f.id);
  const friends = state.players.filter((p) => p.joined).length - 1;
  begin(f, { kind: 'stoop', step: 0, length: stoop.comes + stoop.lies + stoop.friend * friends + stoop.goes });
}

/** He is up again. The fire has gone over into the other foot, and the one that gave way is stone, and whole. */
function recover(world: World, f: Fighter): void {
  const gave = burningFoot(f);
  const next = partOf(f, other(gave.id));
  Object.assign(gave, { there: true, health: gave.maxHealth, warded: true });
  Object.assign(next, { there: true, health: next.maxHealth, warded: false });
  if (f.phase > 1 && !world.state.fighters.some((e) => e.def === calls.fighter && isAlive(e))) callUp(world, f, calls.again);
}

function callUp(world: World, f: Fighter, count: number): void {
  for (let i = 0; i < count; i++) {
    const { from, z } = calls.sides[i % calls.sides.length];
    arrive(world, { fighter: calls.fighter, from, z: clamp(z + 10 * Math.floor(i / 2), 0, ROAD.depth) }).target = f.target;
  }
}

/** Whoever he called up goes out with him. He lies where the road ends, if it ends in his mouth. */
function fall({ state, emit }: World, f: Fighter): void {
  for (const p of f.parts) p.there = false;
  for (const each of state.fighters) {
    if (each.def !== calls.fighter || !isAlive(each)) continue;
    each.health = 0;
    begin(each, { kind: 'dead', step: 0, length: 50 });
    emit({ type: 'died', who: each.id, def: each.def, team: each.team, by: null, kind: 'fire', forGood: true, at: at(each), dir: 1 });
  }
}
