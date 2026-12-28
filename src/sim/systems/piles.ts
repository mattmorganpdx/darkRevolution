import { PILES } from '../../data/crowd';
import { fighters } from '../../data/fighters';
import { at, begin, isAlive } from '../fighter';
import { powers } from '../powers';
import type { Action, Fighter, World } from '../types';
import type { System } from '.';
import { encounterNow } from './sides';

type Pile = Fighter & { action: Extract<Action, { kind: 'pile' }> };
export const isPile = (f: Fighter): f is Pile => f.action.kind === 'pile';

/** A pile that is going to stand up by itself. Whoever fights here is not done yet. */
export const willRise = (f: Fighter): boolean => isPile(f) && f.action.rises;

/** What is left of a Blackbone: a heap that knits back together once, unless something stops it (GDD §4.3). */
export const piles: System = (world, events) => {
  const { state, difficulty, emit } = world;
  for (const event of events) {
    if (event.type !== 'died' || !fighters.get(event.def).leavesPile) continue;
    const f = state.fighters.find((other) => other.id === event.who)!;
    const rises = !f.hasRisen && !event.forGood && (difficulty.pilesRise || knitsHere(world));
    begin(f, { kind: 'pile', step: 0, rises, ...(event.stays ? { stays: true } : {}), length: rises ? PILES.knits : PILES.lies });
    emit({ type: 'becamePile', who: f.id, rises, at: at(f) });
  }

  // After the deaths, so that whoever falls to it or beside it is dust too.
  for (const event of events) if (event.type === 'powerCast' && powers.get(event.power).dusts) dustPiles(world, event.at, event.radius);
  for (const f of state.fighters.filter(isPile)) if (f.action.rises && f.action.step >= f.action.length) raise(world, f);
  if (!bossIsHere(world)) state.fighters = state.fighters.filter((f) => !isPile(f) || f.action.step < f.action.length);
};

/** Where piles stay down, the encounter may let a few knit all the same. Each asked for is counted. */
function knitsHere({ state, stage }: World): boolean {
  const now = state.stage.encounter;
  if (!now || now.knit >= (encounterNow({ state, stage })?.knits ?? 0)) return false;
  now.knit++;
  return true;
}

/** A boss may call any of them up again, so while there is one they all stay. */
function bossIsHere({ state, stage }: World): boolean {
  return state.fighters.some((f) => fighters.get(f.def).boss && isAlive(f)) || !!encounterNow({ state, stage })?.boss;
}

function raise({ emit }: World, f: Pile): void {
  const { poise } = fighters.get(f.def);
  Object.assign(f, { health: Math.max(1, Math.round(f.maxHealth * PILES.health)), poise, hasRisen: true, vx: 0 });
  begin(f, { kind: 'rise', step: 0, length: PILES.rise });
  emit({ type: 'roseAgain', who: f.id, at: at(f) });
}

/** For something holy: every pile this near is dust, and is gone for good. Gives back how many. */
export function dustPiles({ state, emit }: World, from: { x: number; z: number }, radius: number): number {
  const reached = state.fighters.filter((f) => isPile(f) && Math.hypot(f.x - from.x, f.z - from.z) <= radius);
  state.fighters = state.fighters.filter((f) => !reached.includes(f));
  for (const f of reached) emit({ type: 'pileDestroyed', who: f.id, dust: true, at: at(f) });
  return reached.length;
}

/** Whether a boss can call it up: its bones have fallen, and no gift keeps them down. */
export const canBeCalled = (f: Fighter): boolean => isPile(f) && !f.action.stays && f.action.step >= PILES.settles;

/** For a boss: as many piles as this, the nearest to him, come together, and one of them stands up. False if there were none. */
export function knitPiles(world: World, by: Fighter, most: number): boolean {
  const { state, emit } = world;
  const [first, ...rest] = state.fighters.filter(canBeCalled).sort((a, b) => Math.abs(a.x - by.x) - Math.abs(b.x - by.x)).slice(0, most);
  if (!first) return false;
  state.fighters = state.fighters.filter((f) => !rest.includes(f));
  for (const f of rest) emit({ type: 'pileDestroyed', who: f.id, dust: true, at: at(f) });
  raise(world, first as Pile);
  return true;
}

/** For a boss: every pile on the road stands up now, however it fell, and on any difficulty. Only what a gift keeps down stays there. Gives back how many. */
export function raiseAllPiles(world: World): number {
  const lying = world.state.fighters.filter(isPile).filter((f) => !f.action.stays);
  for (const f of lying) raise(world, f);
  return lying.length;
}
