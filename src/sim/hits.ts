import { BRAND } from '../data/classes/cinderhand';
import { DAWNBURST } from '../data/classes/cleric';
import { STAND } from '../data/classes/warden';
import { fighters } from '../data/fighters';
import { LENGTHS, POISE, PUSH, ROOTED, TEMPER } from '../data/tuning';
import { isOpen, ruleFor } from './actions';
import type { Blow } from './actions/types';
import { attackOf, doneAt } from './attack-clock';
import { hurtBox, hurtBoxes, overlap, partBox, strikeBoxes } from './boxes';
import { at, begin, bossShare, leastHealth, playerOf, stagger } from './fighter';
import { holdOf } from './hold';
import { shelterOf, steadiedBy } from './patches';
import { fill } from './spells';
import type { Fighter, Fit, PartState, Point, Side, World } from './types';

/** Finds every blow that lands this step, then deals them all, so that two who strike at once both hit. */
export function dealHits(world: World): void {
  const blows: Blow[] = [];
  for (const by of world.state.fighters) {
    const { action } = by;
    const now = attackOf(by);
    if (action.kind !== 'attack' || !now) continue;
    for (const { blow, box, gives } of strikeBoxes(by)) {
      if (!now.def.through && action.struck.some((s) => s.blow === blow)) continue;
      const reached = world.state.fighters
        .filter((f) => f.team !== by.team && isOpen(f) && !action.struck.some((s) => s.id === f.id && s.blow === blow))
        .flatMap((f) => {
          const places = hurtBoxes(f).filter((each) => overlap(box, each.box));
          // One blow hits one place of a fighter: one that can be hurt before one that cannot, and the nearest of those.
          const soft = places.filter(({ part }) => !isWarded(f, part));
          const from = soft.length ? soft : places;
          return from.length ? [{ f, part: from.length > 1 ? nearest(from, by.x) : from[0].part }] : [];
        })
        // The nearest first, but a bone pile never takes a blow meant for somebody standing, nor one whom nothing hurts a blow meant for one it does.
        .sort((a, b) => Number(a.f.warded && !a.f.parts.length) - Number(b.f.warded && !b.f.parts.length) || Number(a.f.action.kind === 'pile') - Number(b.f.action.kind === 'pile') || Math.abs(a.f.x - by.x) - Math.abs(b.f.x - by.x));
      for (const { f: whom, part } of now.def.through ? reached : reached.slice(0, 1)) {
        action.struck.push({ id: whom.id, blow });
        const x = part === null ? whom.x : middleOf(whom, part);
        blows.push({ by, whom, part, def: { ...now.def, ...gives }, weapon: by.weapon, box, dir: x === by.x ? by.facing : x > by.x ? 1 : -1 });
      }
    }
  }
  for (const blow of blows) deal(world, blow);
}

/** Whether this part of it, and not all of it, is one that nothing can hurt now. */
const isWarded = (f: Fighter, part: string | null): boolean => !!f.parts.find((p) => p.id === part)?.warded;

const middleOf = (f: Fighter, part: string): number => f.x + f.facing * f.parts.find((p) => p.id === part)!.x;

function nearest(places: ReturnType<typeof hurtBoxes>, x: number): string | null {
  const far = ({ box }: (typeof places)[number]) => Math.max(box.x0 - x, x - box.x1, 0);
  return places.reduce((a, b) => (far(b) < far(a) ? b : a)).part;
}

/** The part a blow is on, if that has health of its own. */
const ownPart = ({ whom, part }: Blow): PartState | undefined => whom.parts.find((p) => p.id === part && p.health !== null);

/**
 * Deals a blow, whatever it comes from. False if its target cannot be hit now. A guard, a bone pile or a ward decide for
 * themselves what comes of it.
 */
export function deal(world: World, blow: Blow): boolean {
  const { whom, def, by, dir } = blow;
  if (!isOpen(whom)) return false;
  const part = ownPart(blow);
  if (part && !part.warded) hitPart(world, blow, part);
  else if (whom.warded || part?.warded) world.emit({ type: 'turned', who: by?.id ?? null, whom: whom.id, attack: def.id, at: placeOf(blow), dir });
  else if (!ruleFor(whom.action).struck?.(world, whom, whom.action, blow)) land(world, blow);
  return true;
}

const middle = (a0: number, a1: number, b0: number, b1: number) => (Math.max(a0, b0) + Math.min(a1, b1)) / 2;

/** Where on its target a blow lands. */
export function placeOf({ whom, part, box }: Blow): Point {
  const place = whom.parts.find((p) => p.id === part);
  const hurt = place ? partBox(whom, place) : hurtBox(whom);
  return { x: middle(box.x0, box.x1, hurt.x0, hurt.x1), y: middle(box.y0, box.y1, hurt.y0, hurt.y1), z: place ? (hurt.z0 + hurt.z1) / 2 : whom.z };
}

/** A blow of a weapon that burns, for it is one of those a Brand counts. */
const isBranded = ({ by, weapon }: Pick<Blow, 'by' | 'weapon'>): boolean => !!weapon && !!by && by.brands > 0;

/** What a blow takes from its target, by its kind, by how often its weapon has been tempered, by a Dawnburst's glow or a Brand, by how open the target is, and by what shelters it. */
export function harmOf({ state, difficulty }: World, { by, whom, part, def, weapon }: Blow): { harm: number; fit: Fit } {
  const target = fighters.get(whom.def);
  const takes = target.parts?.find((p) => p.id === part)?.takes ?? target.takes;
  const times = takes[def.kind] ?? 1;
  const glow = by && by.glow > 0 && (target.leavesPile || target.bones) ? DAWNBURST.glow.harm : 1;
  const temper = weapon ? TEMPER[state.players[playerOf(state, by?.id ?? null)]?.tempers[weapon] ?? 0] : 1;
  const open = (whom.action.kind === 'stagger' ? (target.staggerTakes ?? 1) : 1) * (whom.rooted ? ROOTED.takes : 1);
  const hard = whom.team === 'elves' ? difficulty.enemyHarm * ((difficulty.mild && def.mild) || 1) * (whom.stands > 0 ? STAND.takes : 1) * shelterOf(state, whom) : 1;
  const fire = isBranded({ by, weapon }) ? BRAND.harm * (takes.fire ?? 1) * open : 0;
  const harm = def.harm * times * temper * glow * open * hard + fire;
  // Small blows would lose what tempering gives them in the rounding, so there it is to a quarter.
  return { harm: temper > 1 ? Math.round(harm * 4) / 4 : Math.round(harm), fit: times > 1 ? 'right' : times < 1 ? 'wrong' : 'plain' };
}

/** Takes health for a blow, and fells the target if that was the last of it. Gives back whether it was. */
export function takeHarm({ state, emit }: World, blow: Pick<Blow, 'by' | 'whom' | 'def' | 'dir'>, harm: number): boolean {
  const { by, whom, def, dir } = blow;
  whom.health = Math.max(Math.min(whom.health, leastHealth(whom)), whom.health - harm);
  if (whom.health > 0) return false;
  push(blow);
  whom.burn = null;
  begin(whom, { kind: 'dead', step: 0, length: fighters.get(whom.def).falls?.steps ?? LENGTHS.dead });
  emit({ type: 'died', who: whom.id, def: whom.def, team: whom.team, by: by?.id ?? null, kind: def.kind, forGood: def.kind === 'crush' || !!def.forGood, ...(def.forGood ? { stays: true } : {}), at: at(whom), dir });
  fill(state, playerOf(state, by?.id ?? null), def.feeds);
  return true;
}

/** `slide` slows it before each move, so in all it comes to `knockback`. */
function push({ whom, def, dir }: Pick<Blow, 'whom' | 'def' | 'dir'>): void {
  if (fighters.get(whom.def).steady) return;
  whom.vx = (dir * def.knockback * (1 - PUSH.friction)) / PUSH.friction;
}

/** Steps in which a pull runs out. */
const DRAGS = 26;
/** The same, to a place in front of whoever struck, from whichever side of it. */
function pull({ whom, def }: Pick<Blow, 'whom' | 'def'>, by: Fighter): void {
  whom.vx = ((by.x + by.facing * def.pulls! - whom.x) * (1 - PUSH.friction)) / PUSH.friction;
}

const hitOf = ({ by, whom, part, def, weapon, dir }: Blow, more: { fit: Fit; harm: number; hold: number; knocksDown: boolean; fells: boolean; at: Point }) =>
  ({ type: 'hit', who: by?.id ?? null, whom: whom.id, part, attack: def.id, weapon, kind: def.kind, dir, ...more }) as const;

/** A part wears down by itself. It has no poise, and what it is part of takes no harm. */
function hitPart(world: World, blow: Blow, part: PartState): void {
  const { state, emit } = world;
  const { harm: plain, fit } = harmOf(world, blow);
  const harm = Math.round(plain * (blow.def.wrecks ?? 1));
  const hold = holdOf(blow.def, fit, false);
  state.hold = Math.max(state.hold, hold);
  part.health = Math.max(0, part.health! - harm);
  const place = placeOf(blow);
  emit(hitOf(blow, { fit, harm, hold, knocksDown: false, fells: false, at: place }));
  if (isBranded(blow)) blow.by!.brands--;
  if (part.health > 0) return;
  part.there = false;
  emit({ type: 'partBroken', who: blow.whom.id, part: part.id, at: place });
}

/** In the middle of a blow that this is too small to stop (`AttackDef.braced`). */
function isBraced(f: Fighter, poiseHarm: number): boolean {
  const now = attackOf(f);
  return !!now && poiseHarm <= (now.def.braced ?? 0) && now.at < doneAt(now.def);
}

function land(world: World, blow: Blow): void {
  const { state, emit } = world;
  const { by, whom, def } = blow;
  const target = fighters.get(whom.def);
  const { harm, fit } = harmOf(world, blow);
  const staggers = whom.action.kind === 'stagger';
  // A boss has more poise for a second player, as he has more health.
  if (!staggers) whom.poise -= def.poiseHarm / (target.boss ? bossShare(state) : 1);
  // What only burns leaves poise alone.
  if (def.poiseHarm > 0) whom.shaken = POISE.rest;
  // Whoever Stands is hurt, and goes on with what he does; and so does everybody within a Bulwark.
  const breaks = def.poiseHarm > 0 && (staggers || whom.poise <= 0) && whom.stands <= 0 && !steadiedBy(state, whom);
  const falls = def.knocksDown && breaks && !target.steady;
  const fells = harm >= whom.health && !leastHealth(whom);
  const hold = holdOf(def, fit, fells);
  state.hold = Math.max(state.hold, hold);
  emit(hitOf(blow, { fit, harm, hold, knocksDown: falls, fells, at: placeOf(blow) }));
  if (target.sparks > 0) fill(state, playerOf(state, by?.id ?? null), def.blesses);

  const burns = isBranded(blow) ? BRAND.burns : def.burns;
  if (isBranded(blow)) by!.brands--;
  if (takeHarm(world, blow, harm)) return;
  if (burns) {
    // One who burns already goes on at the same beat, or quick blows would put off the next of it for ever.
    const { every, steps } = burns;
    const beat = whom.burn && whom.burn.every === every ? whom.burn.steps % every : 0;
    whom.burn = { ...burns, steps: beat ? steps - every + beat : steps, by: by?.id ?? null };
  }
  const pulled = def.pulls !== undefined && by && !target.steady;
  if (def.roots) {
    holdDown(world, whom, def.roots);
    // First to him, and there he stays.
    if (pulled) pull(blow, by), (whom.dragged = DRAGS);
    if (!target.steady) return;
  }
  if (!pulled && (!breaks || (!falls && isBraced(whom, def.poiseHarm)))) return;
  if (pulled) pull(blow, by);
  else push(blow);
  if (pulled && !breaks) return begin(whom, { kind: 'hurt', step: 0, length: LENGTHS.hurt });
  if (falls) {
    whom.vy = PUSH.lift;
    whom.poise = target.poise;
    begin(whom, { kind: 'down', step: 0, length: whom.team === 'crown' ? LENGTHS.downFoe : LENGTHS.down });
    emit({ type: 'knockedDown', who: whom.id, at: at(whom) });
  } else if (!staggers) stagger(world, whom);
}

/** Roots hold it. Whoever is small stands there open until they let go. One who is `steady` only cannot take a step. */
function holdDown(world: World, whom: Fighter, steps: number): void {
  const { steady, poise } = fighters.get(whom.def);
  Object.assign(whom, { rooted: steps, vx: 0, vz: 0 });
  world.emit({ type: 'rooted', who: whom.id, steps, at: at(whom) });
  if (steady) return;
  if (whom.action.kind !== 'stagger') world.emit({ type: 'staggered', who: whom.id, at: at(whom) });
  whom.poise = poise;
  begin(whom, { kind: 'stagger', step: 0, length: steps });
}

/** The way from a place to somebody, or the way it goes if they stand on it. */
export const awayFrom = (x: number, whom: Point, otherwise: Side): Side => (whom.x === x ? otherwise : whom.x > x ? 1 : -1);

/** Takes what burning takes from everybody who burns. */
export function burnOn(world: World): void {
  for (const f of world.state.fighters) {
    const { burn } = f;
    if (!burn) continue;
    burn.steps--;
    if (burn.steps % burn.every === 0 && isOpen(f) && !f.warded) {
      const by = world.state.fighters.find((each) => each.id === burn.by) ?? null;
      world.emit({ type: 'burned', who: f.id, harm: burn.harm, at: at(f) });
      // Whoever burns away falls where they stand.
      if (f.action.kind !== 'pile') takeHarm(world, { by, whom: f, dir: f.facing === 1 ? -1 : 1, def: { id: 'burn', harm: burn.harm, kind: 'fire', poiseHarm: 0, knockback: 0, knocksDown: false, hold: 0 } }, burn.harm);
    }
    if (burn.steps <= 0) f.burn = null;
  }
}
