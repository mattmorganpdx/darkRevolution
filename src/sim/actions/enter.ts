import { fighters } from '../../data/fighters';
import { DESCENT, ENTRANCE } from '../../data/crowd';
import { OAK } from '../../data/fighters/harrowroot';
import { THRONE } from '../../data/fighters/marrow-king';
import { ROAD } from '../../data/tuning';
import { hurtBox, overlap, strikeBoxes } from '../boxes';
import { at, idle, isAlive, stagger } from '../fighter';
import { partOf, placeOfPart } from '../parts';
import { layPatch } from '../patches';
import { shout, throwBack } from '../roar';
import type { Action, Fighter, World } from '../types';
import type { ActionRule } from './types';

/** On his way out of a gate, down from above or riding in, and not yet planted before the players; or waking on his seat, and not yet awake. */
export const isComing = ({ action, memory }: Pick<Fighter, 'action' | 'memory'>): boolean =>
  memory.comes > 0 ||
  (action.kind === 'enter' && ((action.from === 'gate' && action.step < ENTRANCE.opens + ENTRANCE.walks) || (action.from === 'above' && action.step < DESCENT.shouts) || (action.from === 'rooted' && action.step < OAK.wakes.shouts) || (action.from === 'seat' && action.step < THRONE.shouts)));

type Enter = Extract<Action, { kind: 'enter' }>;

/** Whether a player has held Roll for long enough to have a boss's entrance over with. Asked once a step. */
export function isHurried({ state }: World, f: Fighter): boolean {
  f.memory.held = state.players.some((p) => p.joined && !p.fallen && p.last.roll) ? (f.memory.held ?? 0) + 1 : 0;
  if (f.memory.held >= ENTRANCE.holds) f.memory.hurry = 1;
  return !!f.memory.hurry;
}

/** A player who holds Roll has it over with. Gives back whether the entrance came to a step just now. */
function hurried(world: World, f: Fighter, action: Enter): (at: number) => boolean {
  const before = action.step - 1;
  if (isHurried(world, f)) action.step = Math.min(action.length, action.step + ENTRANCE.hurry - 1);
  return (at) => before < at && action.step >= at;
}

/** On his seat: his eyes open; he pulls an old rein, a wall breathes fire, the rein snaps, and the fire dies. That is the whole fight, shown before it is asked for. */
function wake(world: World, f: Fighter, action: Enter): void {
  const came = hurried(world, f, action);
  f.vx = f.vz = 0;
  if (came(THRONE.pulls)) layPatch(world, THRONE.shows.patch, { x: f.x + f.facing * THRONE.shows.x, z: ROAD.depth / 2, by: f });
  if (came(THRONE.snaps)) world.emit({ type: 'partBroken', who: f.id, part: THRONE.old, at: placeOfPart(f, partOf(f, THRONE.old)) });
  if (came(THRONE.shouts)) shout(world, f);
  if (action.step >= action.length) idle(f);
}

/** An oak among oaks, until it is not one: the picture shows it wake (`OAK.wakes`), and then he shouts. */
function stir(world: World, f: Fighter, action: Enter): void {
  if (hurried(world, f, action)(OAK.wakes.shouts)) shout(world, f);
  if (action.step >= action.length) idle(f);
}

/** Down from above: each foot throws whoever stands under it clear, and then he shouts. */
function comeDown(world: World, f: Fighter, action: Enter): void {
  const now = hurried(world, f, action);
  const { step, length } = action;
  const { far, near, clears, throws, shouts } = DESCENT;
  for (const [at, id] of [[far, 'far-foot'], [near, 'near-foot']] as const) {
    const foot = f.parts.find((p) => p.id === id);
    if (foot && now(at)) throwBack(world.state, f, { x: f.x + f.facing * foot.x, z: f.z + foot.z }, clears, throws);
  }
  if (now(shouts) && fighters.get(f.def).roar) shout(world, f);
  if (step >= length) idle(f);
}

/** Out of a gate behind the road: waits while it opens, walks out, plants itself and shouts. A player who holds Roll has it over with. */
function comeOut(world: World, f: Fighter, action: Enter): void {
  const { opens, walks, depth, shouts } = ENTRANCE;
  const elves = world.state.fighters.filter((e) => e.team !== f.team && isAlive(e));
  const came = hurried(world, f, action);
  const { step, length } = action;
  const out = Math.min(1, Math.max(0, (step - opens) / walks));
  f.vx = 0;
  f.vz = ROAD.depth - depth * out - f.z;
  const nearest = elves.toSorted((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
  if (nearest) f.facing = nearest.x < f.x ? -1 : 1;
  if (came(opens + walks + shouts) && fighters.get(f.def).roar) shout(world, f);
  if (step >= length) {
    f.vz = 0;
    idle(f);
  }
}

/** How far from the wall it stands once it is free. */
const OUT = 16;

/** Hangs in the wall until somebody comes near, or it has waited long enough. Then it tears itself free, and steps down onto the road. */
function tearFree(world: World, f: Fighter, action: Extract<Action, { kind: 'enter' }>): void {
  const { wakes, patience } = fighters.get(f.def).bound!;
  const near = world.state.fighters.filter((e) => e.team !== f.team && isAlive(e)).toSorted((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
  f.vx = f.vz = 0;
  if (near) f.facing = near.x < f.x ? -1 : 1;
  if (!f.memory.awake) {
    f.memory.waits = (f.memory.waits ?? 0) + 1;
    if (f.memory.waits < patience && !(near && Math.abs(near.x - f.x) <= wakes)) return void (action.step = 0);
    f.memory.awake = 1;
    world.emit({ type: 'enemyEntered', who: f.id, def: f.def, from: 'bound', at: at(f) });
  }
  const { step, length } = action;
  const steps = Math.floor(length * 0.35);
  if (step >= length) idle(f);
  else if (step >= length - steps) f.vz = -OUT / steps;
}

/** Struck where it hides, it is up in so much of the time it would take, */
const FOUND = 0.5;

/** Stands there like any stump, until somebody is past it, or strikes it, or it has waited long enough. Then it gets up. */
function getUp(world: World, f: Fighter, action: Enter): void {
  const { past, patience, long } = fighters.get(f.def).hides!;
  const elves = world.state.fighters.filter((e) => e.team !== f.team && isAlive(e));
  f.vx = f.vz = 0;
  if (!f.memory.awake) {
    f.memory.waits = (f.memory.waits ?? 0) + 1;
    const found = elves.some((e) => strikeBoxes(e).some(({ box }) => overlap(box, hurtBox(f))));
    const alone = !world.state.fighters.some((o) => o !== f && o.team === f.team && o.mind && isAlive(o) && !(o.action.kind === 'enter' && o.action.from === 'hidden' && !o.memory.awake));
    if (!found && f.memory.waits < (alone ? patience : long) && !elves.some((e) => e.x - f.x >= past)) return void (action.step = 0);
    Object.assign(f.memory, { awake: 1, found: found ? 1 : 0 });
    if (found) action.step = Math.round(action.length * (1 - FOUND));
    world.emit({ type: 'enemyEntered', who: f.id, def: f.def, from: 'hidden', at: at(f) });
  }
  const near = elves.toSorted((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
  if (near && action.step < action.length * 0.6) f.facing = near.x < f.x ? -1 : 1;
  if (action.step < action.length) return;
  // and stands there dazed: whoever looked twice has the first blows.
  if (f.memory.found) stagger(world, f);
  else idle(f);
}

/** Coming onto the road (`../arrive.ts`). Nothing can hurt it, and it can hurt nobody, until it is there. */
export const enter: ActionRule<'enter'> = {
  kind: 'enter',
  open: () => false,
  free: () => false,
  step(world, f, action) {
    if (action.from === 'gate') return comeOut(world, f, action);
    if (action.from === 'seat') return wake(world, f, action);
    if (action.from === 'rooted') return stir(world, f, action);
    if (action.from === 'above') return comeDown(world, f, action);
    if (action.from === 'bound') return tearFree(world, f, action);
    if (action.from === 'hidden') return getUp(world, f, action);
    const { from, step, length } = action;
    f.vx = from === 'left' || from === 'right' ? f.facing * fighters.get(f.def).speed.along : 0;
    f.vz = 0;
    if (step >= length) {
      f.vx = 0;
      idle(f);
    }
  },
};
