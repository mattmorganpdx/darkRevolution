// When a bot that knows the game casts what it has. A spell that is not here is cast at whoever is near.
import { fighters } from '../data/fighters';
import { OAK } from '../data/fighters/harrowroot';
import { spellOf } from '../sim';
import type { Fighter, SimState } from '../sim/types';

export interface Seen {
  state: SimState;
  me: Fighter;
  /** Those that can be hurt now, and where, from him: along the road and across it. */
  places: ReadonlyArray<{ f: Fighter; dx: number; dz: number }>;
  /** Somebody is beside him, whether he can be hurt or not. */
  beside: boolean;
  /** Steps until the next blow could land on him. */
  soonest: number;
}

/** Of his health: below it a small heal is worth half a meter. */
const HURT = 0.6;
/** So near counts as beside him. */
const NEAR = 70;

const near = ({ places }: Seen, far = NEAR) => places.filter(({ dx, dz }) => Math.abs(dx) + 2 * Math.abs(dz) < far);
const isBoss = (f: Fighter) => !!fighters.get(f.def).boss;
/** What stays where it is falls lasts about as long as this: with less left, whoever sees the light go out keeps his meter. */
const LASTS = 90;
/** Steps for which what he aims at can still be hurt: of a giant, until its head is up again, or until the foot it stands open for is down. */
function openFor(f: Fighter): number {
  const { bodiless, stoops } = fighters.get(f.def);
  if (!bodiless) return Infinity;
  if (f.action.kind === 'stoop') return f.action.length - f.action.step - (stoops?.goes ?? 0);
  return f.action.kind === 'attack' && f.parts.some((p) => p.there && p.health === null) ? f.action.windup - f.action.step + OAK.stamp.stays : 0;
}
/** Not a foot that is gone again in a moment: he waits until the head is down. */
const stays = ({ f }: Seen['places'][number]) => openFor(f) >= LASTS;
/** Worth a whole meter: a boss, or more than one. */
const many = (all: Seen['places']) => all.length > 1 || all.some(({ f }) => isBoss(f));

const WHEN: Partial<Record<string, (seen: Seen) => boolean>> = {
  dawnburst: ({ beside }) => beside,
  mend: ({ me }) => me.health < me.maxHealth * HURT,
  // Before a blow that is on its way, or among several.
  stand: (seen) => near(seen).length > 1 || (near(seen).length > 0 && seen.soonest < 40),
  bulwark: (seen) => many(near(seen, 110)) || (near(seen).length > 0 && seen.me.health < seen.me.maxHealth * HURT),
  shot: ({ places }) => places.some(({ dx, dz }) => Math.abs(dx) > 30 && Math.abs(dx) < 260 && Math.abs(dz) < 30),
  volley: ({ places }) => many(places.filter(({ dx }) => Math.abs(dx) < 240).filter(stays)),
  brand: (seen) => near(seen).length > 0,
  pyre: ({ places }) => many(places.filter(({ dx, dz }) => Math.abs(dx) > 14 && Math.abs(dx) < 200 && Math.abs(dz) < 24).filter(stays)),
};

/** Whether what is ready is worth casting now. */
export function casts(seen: Seen, player: number, lesser: boolean): boolean {
  const spell = spellOf(seen.state, player);
  if (!spell || (spell.is === 'lesser' && !lesser)) return false;
  return (WHEN[spell.spell.id] ?? ((all: Seen) => near(all).length > 0))(seen);
}
