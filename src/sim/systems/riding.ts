// A rider and his horse, who are two fighters (GDD §7.3). In the saddle nothing hurts him. The horse runs along a line that
// is seen on the road first; it goes round the stones, but for one that somebody hides by standing before it. There the
// horse stops dead, and he does not.
//
// What each of them is doing is their action, as for everybody. This decides what comes next.
import { fighters } from '../../data/fighters';
import { RIDING } from '../../data/fighters/varn';
import { ENTRANCE } from '../../data/crowd';
import { ROAD, VIEW } from '../../data/tuning';
import { runsUntil } from '../actions/attack';
import { isHurried } from '../actions/enter';
import { attackOf } from '../attack-clock';
import { addFighter, at, begin, beginAttack, idle, isAlive } from '../fighter';
import { shout } from '../roar';
import { boxOfThing, rocksOf } from '../rocks';
import type { Fighter, Side, SimEvent, SimState, Thing, Way, World } from '../types';
import { findWay, zAt } from '../ways';
import type { System } from '.';
import { isLeftAlone, threatens } from './turns';

export const riding: System = (world, events) => {
  const { state } = world;
  for (const f of [...state.fighters]) if (fighters.get(f.def).rides && f.action.kind === 'enter' && f.mind) comeIn(world, f);
  for (const horse of [...state.fighters]) {
    if (!fighters.get(horse.def).mount) continue;
    const rider = state.fighters.find((f) => fighters.get(f.def).rides === horse.def && isAlive(f));
    // For the picture: how far it has gone, in strides.
    horse.memory.gait = (horse.memory.gait ?? 0) + Math.hypot(horse.vx, horse.vz) / 100;
    if (!rider) setFree(world, horse);
    else {
      if (rider.rides === horse.id) mounted(world, events, rider, horse);
      else onFoot(world, rider, horse);
      if (horse.action.kind === 'attack') lead(world, rider, horse);
    }
  }
  for (const f of state.fighters) if (fighters.get(f.def).rides && f.mind && f.rides === null && isAlive(f)) getUp(world, f);
};

const middle = ({ stage }: SimState) => stage.scroll + VIEW.width / 2;
/** Those he could be led into: on the screen. The rest of the road has stones of its own, and they are nothing to him. */
const stonesOf = (state: SimState): Thing[] => rocksOf(state).filter((t) => t.x > state.stage.scroll && t.x < state.stage.scroll + VIEW.width);
/** Off the screen, on the side of a place. */
const outside = (state: SimState, horse: Fighter, x: number): number => {
  const { beyond } = fighters.get(horse.def).mount!;
  return x < middle(state) ? state.stage.scroll - beyond : state.stage.scroll + VIEW.width + beyond;
};
const isOutside = (state: SimState, { x }: Fighter) => x < state.stage.scroll - 30 || x > state.stage.scroll + VIEW.width + 30;

function goTo(state: SimState, horse: Fighter, to: number, { z = horse.z, pace = 1 } = {}): void {
  begin(horse, { kind: 'trot', step: 0, line: findWay(state, horse, { to, z, free: isOutside(state, horse) }), pace });
}

/** Whoever comes in from a side comes in riding. */
function comeIn(world: World, f: Fighter): void {
  const { state } = world;
  const horse = addFighter(world, fighters.get(f.def).rides!, 'crown', { x: f.x, z: f.z, facing: f.x < middle(state) ? 1 : -1 });
  horse.x = outside(state, horse, f.x);
  sit(world, f, horse, RIDING.mounts);
  f.memory.comes = 1;
  goTo(state, horse, horse.facing > 0 ? state.stage.scroll + RIDING.enters : state.stage.scroll + VIEW.width - RIDING.enters);
}

function sit(_: World, f: Fighter, horse: Fighter, step: number): void {
  Object.assign(f, { rides: horse.id, warded: true, vx: 0, vz: 0, vy: 0 });
  begin(f, { kind: 'ride', step });
}

/** Into the saddle, or on his way up to it. */
function hold(f: Fighter, horse: Fighter): void {
  const { seat } = fighters.get(horse.def).mount!;
  const t = f.action.kind === 'ride' ? Math.min(1, f.action.step / RIDING.mounts) : 1;
  const x = horse.x - horse.facing * 3;
  f.x += (x - f.x) * (t < 1 ? 0.2 : 1);
  // Just before it, so that he is drawn over it.
  f.z += (Math.max(0, horse.z - 0.01) - f.z) * (t < 1 ? 0.2 : 1);
  f.y = seat * Math.sin((t * Math.PI) / 2);
  f.vy = 0;
  f.facing = horse.facing;
  // For the picture, as the horse has it.
  const rears = f.memory.comes && horse.action.kind === 'idle' ? Math.sin(Math.min(1, horse.action.step / RIDING.rears) * Math.PI) : 0;
  f.y += rears * 12;
  f.x -= horse.facing * rears * 9;
  horse.memory.rears = rears;
  Object.assign(f.memory, { gait: horse.memory.gait, rears, couched: horse.action.kind === 'attack' ? 1 : 0 });
}

function mounted(world: World, events: readonly SimEvent[], f: Fighter, horse: Fighter): void {
  if (f.action.kind === 'idle' || f.action.kind === 'move') begin(f, { kind: 'ride', step: RIDING.mounts });
  for (const e of events) if (e.type === 'rammed' && e.who === horse.id) return throwOff(world, f, e.dir);
  const hurried = !!f.memory.comes && isHurried(world, f);
  if (hurried && horse.action.kind === 'trot') horse.action.pace = ENTRANCE.hurry;
  if (hurried && horse.action.kind === 'idle') horse.action.step += ENTRANCE.hurry - 1;
  if (horse.action.kind === 'idle' && f.action.kind === 'ride' && f.action.step >= RIDING.mounts) next(world, f, horse, horse.action.step);
  if (f.rides !== null) hold(f, horse);
}

/** What the two of them do once the horse stands still. `step` is for how long it has. */
function next(world: World, f: Fighter, horse: Fighter, step: number): void {
  const { state } = world;
  const { memory } = f;
  if (memory.comes) {
    if (step >= RIDING.shouts && memory.comes < 2) {
      shout(world, f);
      memory.comes = 2;
    }
    if (step < RIDING.rears) return;
    memory.comes = 0;
    if (showThem(world, horse, f)) return;
    // Not from here: then on his way back in.
    memory.owes = 1;
  }
  if (!stonesOf(state).length) return isOutside(state, horse) ? goTo(state, horse, middle(state) + (horse.x < middle(state) ? -90 : 90)) : jumpDown(world, f);
  if (isOutside(state, horse)) {
    if (memory.owes) {
      memory.owes = 0;
      horse.facing = horse.x < middle(state) ? 1 : -1;
      if (showThem(world, horse, f)) return;
    }
    if (memory.ran) {
      memory.ran = memory.side = 0;
      memory.misses = (memory.misses ?? 0) + 1;
    }
    if (step < RIDING.waits) return;
    memory.ran = 1;
    return charge(world, horse, 'charge');
  }
  // The far side from whoever he is after: they are to see him come. He keeps to it, or between two players he would never get there.
  const target = state.fighters.find((each) => each.id === f.target);
  memory.side ||= (target ? target.x < middle(state) : horse.x > middle(state)) ? 1 : -1;
  const edge = outside(state, horse, middle(state) + memory.side);
  if (f.phase > 1 && !memory.threw) {
    const inside = edge < horse.x ? state.stage.scroll + RIDING.throws : state.stage.scroll + VIEW.width - RIDING.throws;
    if (Math.abs(horse.x - inside) > 24) return goTo(state, horse, inside, { z: ROAD.depth / 2 });
    memory.threw = 1;
    horse.facing = target && target.x < horse.x ? -1 : 1;
    f.facing = horse.facing;
    return beginAttack(world, f, 'varn.lance', 'own');
  }
  goTo(state, horse, edge);
}

function charge(world: World, horse: Fighter, how: 'charge' | 'alone'): void {
  const { state } = world;
  horse.facing = horse.x < middle(state) ? 1 : -1;
  const target = state.fighters.find((f) => f.id === horse.target);
  Object.assign(horse.memory, { line: target?.z ?? ROAD.depth / 2, lineAt: -1 });
  beginAttack(world, horse, `${horse.def}.${how}`, 'own');
  if (horse.action.kind === 'attack') horse.action.way = { line: findWay(state, horse, { to: farSide(state, horse), z: horse.memory.line, free: true }), into: null, set: false };
}
const farSide = (state: SimState, horse: Fighter): number => outside(state, horse, middle(state) + horse.facing);

/** How far aside of a line somebody stands, at the least, while a horse on it goes by. It reaches this far before its middle. */
const REACH = [0, 20, 40, 60];
const asideOf = (line: Way['line'], dir: Side, f: Fighter): number => Math.min(...REACH.map((back) => Math.abs(f.z - zAt(line, f.x - dir * back))));

/** Whether a horse on this line runs into the rock, and does not brush past it. */
function hits(line: Way['line'], horse: Fighter, rock: Thing): boolean {
  const { size } = fighters.get(horse.def);
  const box = boxOfThing(rock);
  const z = zAt(line, rock.x - horse.facing * ((size.width + box.x1 - box.x0) / 2));
  return z > box.z0 - size.depth / 2 + 1 && z < box.z1 + size.depth / 2 - 1;
}

/** His first charge is nobody's doing: straight into a stone, so that everybody sees what comes of it. The one with nobody in the way to it, if there is one. False if there is none he can run into from here. */
function showThem(world: World, horse: Fighter, f: Fighter): boolean {
  const { state } = world;
  const far = (t: { x: number }) => (t.x - horse.x) * horse.facing;
  const elves = state.fighters.filter((e) => e.team !== horse.team && isAlive(e));
  const could = stonesOf(state).filter((t) => far(t) >= RIDING.runUp).flatMap((stone) => {
    const line = findWay(state, horse, { to: stone.x, z: stone.z, into: stone.id, free: isOutside(state, horse) });
    const before = elves.filter((e) => far(e) < far(stone) + 20);
    return hits(line, horse, stone) ? [{ stone, line, clear: Math.min(24, ...before.map((e) => asideOf(line, horse.facing, e))) }] : [];
  });
  const best = could.toSorted((a, b) => b.clear - a.clear || far(a.stone) - far(b.stone))[0];
  if (!best) return false;
  f.memory.shows = 1;
  beginAttack(world, horse, `${horse.def}.charge`, 'own');
  if (horse.action.kind === 'attack') horse.action.way = { line: best.line, into: best.stone.id, set: true };
  return true;
}

/** A charge under way. Its line goes after its target, then stays; and it is reined in once it has run somebody down. */
function lead(world: World, f: Fighter, horse: Fighter): void {
  const { state, emit } = world;
  const { action } = horse;
  if (action.kind !== 'attack' || !action.way) return;
  const { def, at: now } = attackOf(horse)!;
  const { way } = action;
  if (way.set) {
    const running = now >= def.windup && now < runsUntil(def);
    if (!running || way.into === null || !action.struck.length || f.memory.shows) return;
    way.into = null;
    action.step += runsUntil(def) - now;
    return;
  }
  const target = state.fighters.find((each) => each.id === horse.target);
  if (target && !isLeftAlone(target)) {
    const by = target.z - horse.memory.line;
    horse.memory.line += Math.sign(by) * Math.min(Math.abs(by), RIDING.follows);
  }
  const into = f.rides === horse.id ? hiddenRock(world, f, horse) : null;
  const z = Math.round(horse.memory.line);
  // Worked out anew only when something has changed.
  if (z !== horse.memory.lineAt || (into?.id ?? 0) !== horse.memory.lineInto) {
    Object.assign(horse.memory, { lineAt: z, lineInto: into?.id ?? 0 });
    draw(state, horse, way, z, into);
  }
  if (now < (def.followsUntil ?? 0)) return;
  way.set = true;
  emit({ type: 'chargeSet', who: horse.id, at: at(horse), dir: horse.facing });
}

function draw(state: SimState, horse: Fighter, way: Way, z: number, into: Thing | null): void {
  const all = { to: farSide(state, horse), z, free: true };
  const line = into && findWay(state, horse, { ...all, into: into.id });
  // It must run onto it, however the line got there.
  if (into && line && hits(line, horse, into)) Object.assign(way, { line, into: into.id });
  else Object.assign(way, { line: findWay(state, horse, all), into: null });
}

/** The rock he does not see, because somebody stands in his way close before it. */
function hiddenRock({ state, difficulty }: World, f: Fighter, horse: Fighter): Thing | null {
  const dir = horse.facing;
  const z = horse.memory.line;
  const depth = fighters.get(horse.def).size.depth / 2;
  const hides = RIDING.hides * Math.max(1, difficulty.enemyWindup) + RIDING.careless * (f.memory.misses ?? 0);
  const elves = state.fighters.filter((e) => e.team !== f.team && isAlive(e) && Math.abs(e.z - z) <= RIDING.between);
  return stonesOf(state)
    .filter((t) => {
      const box = boxOfThing(t);
      if (z <= box.z0 - depth + 1 || z >= box.z1 + depth - 1) return false;
      // Past all patience he sees nothing but whoever he is after, wherever they stand.
      return (f.memory.misses ?? 0) >= RIDING.blind || elves.some((e) => (t.x - e.x) * dir > 8 && (t.x - e.x) * dir <= hides);
    })
    .toSorted((a, b) => (a.x - b.x) * dir)[0] ?? null;
}

/** Steps he will fight on foot. */
const footOf = ({ difficulty }: World): number => Math.round(RIDING.foot / Math.max(1, difficulty.enemyWindup));

function throwOff(world: World, f: Fighter, dir: Side): void {
  const { state, emit } = world;
  const { up, along, road } = RIDING.thrown;
  const room = dir > 0 ? state.stage.scroll + VIEW.width - f.x : f.x - state.stage.scroll;
  Object.assign(f, { rides: null, vx: (room > road + 30 ? dir : -dir) * along, vy: up, vz: 0 });
  Object.assign(f.memory, { foot: footOf(world), misses: 0, ran: 0, shows: 0, called: 0, bolts: 1, at: state.step });
  begin(f, { kind: 'thrown', step: 0, stunned: true });
  emit({ type: 'thrown', who: f.id, at: at(f), dir });
}

/** There is no stone left to throw him, so he gets down by himself and stays down. */
function jumpDown(_: World, f: Fighter): void {
  Object.assign(f, { rides: null, vx: f.facing * 1.6, vy: 1.8, vz: 0 });
  Object.assign(f.memory, { foot: 0, called: 0 });
  begin(f, { kind: 'thrown', step: 0, stunned: false });
}

function onFoot(world: World, f: Fighter, horse: Fighter): void {
  const { state } = world;
  if (horse.action.kind !== 'idle') return;
  const { memory } = f;
  if (memory.called) {
    if (Math.abs(horse.x - f.x) > RIDING.near) return goTo(state, horse, f.x, { z: f.z, pace: 1.5 });
    const ready = f.action.kind === 'idle' || f.action.kind === 'move' || (f.action.kind === 'calls' && f.action.step >= f.action.length);
    if (!ready) return;
    Object.assign(memory, { called: 0, threw: 0, side: 0 });
    sit(world, f, horse, 0);
    return world.emit({ type: 'mounted', who: f.id, at: at(f) });
  }
  if (!isOutside(state, horse)) {
    // Not over the stone it has just run into, but back the way it came.
    const back = memory.bolts ? middle(state) - horse.facing : horse.x;
    memory.bolts = 0;
    return goTo(state, horse, outside(state, horse, back), { pace: 1.5 });
  }
  const { waits, left } = RIDING.alone;
  if (f.phase > 1 && horse.action.step >= waits && memory.foot > left && ['idle', 'move'].includes(f.action.kind)) charge(world, horse, 'alone');
}

/** Counts his time on foot, and has him whistle at the end of it. */
function getUp(world: World, f: Fighter): void {
  const { state, emit } = world;
  if (!['idle', 'move', 'attack'].includes(f.action.kind)) return;
  f.memory.foot = Math.max(0, (f.memory.foot ?? footOf(world)) - 1);
  if (f.memory.foot > 0 || f.memory.called || f.action.kind === 'attack' || !stonesOf(state).length) return;
  const rides = fighters.get(f.def).rides!;
  const horse = state.fighters.find((h) => h.def === rides) ?? addFighter(world, rides, 'crown', { x: state.stage.scroll - 1000, z: f.z });
  if (threatens(horse) || horse.action.kind === 'attack') return;
  if (isOutside(state, horse)) horse.x = outside(state, horse, f.x);
  idle(horse);
  f.memory.called = 1;
  begin(f, { kind: 'calls', step: 0, length: 40 });
  emit({ type: 'whistled', who: f.id, at: at(f) });
}

/** He has fallen. The horse comes to look, shakes the Marrow off, and goes its own way. Nobody may go on until it has. */
function setFree(world: World, horse: Fighter): void {
  const { state, emit } = world;
  const { memory } = horse;
  const { comes, beside, looks, shakes, pace } = RIDING.free;
  const { action } = horse;
  const body = state.fighters.find((f) => fighters.get(f.def).rides === horse.def);
  if (!memory.free) {
    // Out of everybody's way first, whatever it was in the middle of, until he lies there.
    if (action.kind === 'attack') goTo(state, horse, farSide(state, horse), { pace: 1.5 });
    if (body?.action.kind === 'dead' && body.action.step < comes) return;
    memory.free = 1;
    const x = body?.x ?? middle(state);
    if (isOutside(state, horse)) horse.x = outside(state, horse, x);
    const side = horse.x < x ? -1 : 1;
    return goTo(state, horse, Math.max(state.stage.scroll + 60, Math.min(state.stage.scroll + VIEW.width - 60, x + side * beside)), { z: body?.z ?? horse.z, pace });
  }
  if (memory.free === 1 && action.kind === 'idle' && action.step >= looks) {
    memory.free = 2;
    return begin(horse, { kind: 'shakes', step: 0, length: shakes });
  }
  if (memory.free === 2 && (action.kind !== 'shakes' || action.step >= shakes / 2)) {
    memory.free = 3;
    emit({ type: 'shookFree', who: horse.id, at: at(horse) });
  }
  if (memory.free === 3 && action.kind === 'idle') {
    memory.free = 4;
    // Nobody's horse, and nobody waits for it.
    horse.mind = null;
    return goTo(state, horse, outside(state, horse, state.stage.scroll + VIEW.width), { pace });
  }
  if (memory.free === 4 && action.kind === 'idle') state.fighters = state.fighters.filter((f) => f !== horse);
}
