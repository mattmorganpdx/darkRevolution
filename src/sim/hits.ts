import { DAWNBURST } from '../data/classes/cleric';
import { fighters } from '../data/fighters';
import { LENGTHS, POISE, PUSH } from '../data/tuning';
import { isOpen, ruleFor } from './actions';
import type { Blow } from './actions/types';
import { attackOf } from './attack-clock';
import { hurtBox, overlap, strikeBoxes } from './boxes';
import { at, begin, bossShare, stagger } from './fighter';
import { holdOf } from './hold';
import type { Fighter, Fit, Point, Side, World } from './types';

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
        .filter((f) => f.team !== by.team && isOpen(f) && !action.struck.some((s) => s.id === f.id && s.blow === blow) && overlap(box, hurtBox(f)))
        // The nearest first, but a bone pile never takes a blow meant for somebody standing.
        .sort((a, b) => Number(a.action.kind === 'pile') - Number(b.action.kind === 'pile') || Math.abs(a.x - by.x) - Math.abs(b.x - by.x));
      for (const whom of now.def.through ? reached : reached.slice(0, 1)) {
        action.struck.push({ id: whom.id, blow });
        blows.push({ by, whom, def: { ...now.def, ...gives }, box });
      }
    }
  }
  for (const blow of blows) if (isOpen(blow.whom) && !ruleFor(blow.whom.action).struck?.(world, blow.whom, blow.whom.action, blow)) land(world, blow);
}

const middle = (a0: number, a1: number, b0: number, b1: number) => (Math.max(a0, b0) + Math.min(a1, b1)) / 2;

/** Where on its target a blow lands. */
export function placeOf({ whom, box }: Blow): Point {
  const hurt = hurtBox(whom);
  return { x: middle(box.x0, box.x1, hurt.x0, hurt.x1), y: middle(box.y0, box.y1, hurt.y0, hurt.y1), z: whom.z };
}

/** The way a blow pushes. */
export const dirOf = ({ by, whom }: Blow): Side => (whom.x === by.x ? by.facing : whom.x > by.x ? 1 : -1);

/** What a blow takes from its target, by its kind, by a Dawnburst's glow, and by how open the target is. */
export function harmOf({ by, whom, def }: Blow): { harm: number; fit: Fit } {
  const target = fighters.get(whom.def);
  const times = target.takes[def.kind] ?? 1;
  const glow = by.glow > 0 && target.leavesPile ? DAWNBURST.glow.harm : 1;
  const open = whom.action.kind === 'stagger' ? (target.staggerTakes ?? 1) : 1;
  return { harm: Math.round(def.harm * times * glow * open), fit: times > 1 ? 'right' : times < 1 ? 'wrong' : 'plain' };
}

/** Takes health for a blow, and fells the target if that was the last of it. Gives back whether it was. */
export function takeHarm({ emit }: World, blow: Blow, harm: number): boolean {
  const { by, whom, def } = blow;
  whom.health = Math.max(0, whom.health - harm);
  if (whom.health > 0) return false;
  push(whom, blow);
  begin(whom, { kind: 'dead', step: 0, length: fighters.get(whom.def).falls?.steps ?? LENGTHS.dead });
  emit({ type: 'died', who: whom.id, def: whom.def, team: whom.team, by: by.id, kind: def.kind, at: at(whom), dir: dirOf(blow) });
  return true;
}

/** `slide` slows it before each move, so in all it comes to `knockback`. */
function push(whom: Fighter, blow: Blow): void {
  if (fighters.get(whom.def).steady) return;
  whom.vx = (dirOf(blow) * blow.def.knockback * (1 - PUSH.friction)) / PUSH.friction;
}

function land(world: World, blow: Blow): void {
  const { state, emit } = world;
  const { by, whom, def } = blow;
  const target = fighters.get(whom.def);
  const { harm, fit } = harmOf(blow);
  const staggers = whom.action.kind === 'stagger';
  // A boss has more poise for a second player, as he has more health.
  if (!staggers) whom.poise -= def.poiseHarm / (target.boss ? bossShare(state) : 1);
  whom.shaken = POISE.rest;
  const breaks = staggers || whom.poise <= 0;
  const falls = def.knocksDown && breaks && !target.steady;
  const fells = harm >= whom.health;
  const hold = holdOf(def, fit, fells);
  state.hold = Math.max(state.hold, hold);
  emit({ type: 'hit', who: by.id, whom: whom.id, attack: def.id, weapon: by.weapon, kind: def.kind, fit, harm, hold, knocksDown: falls, fells, at: placeOf(blow), dir: dirOf(blow) });

  if (takeHarm(world, blow, harm) || !breaks) return;
  push(whom, blow);
  if (falls) {
    whom.vy = PUSH.lift;
    whom.poise = target.poise;
    begin(whom, { kind: 'down', step: 0, length: LENGTHS.down });
    emit({ type: 'knockedDown', who: whom.id, at: at(whom) });
  } else if (!staggers) stagger(world, whom);
}
