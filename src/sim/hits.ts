import { fighters } from '../data/fighters';
import { LENGTHS, PUSH } from '../data/tuning';
import type { AttackDef } from '../data/types';
import { isOpen } from './actions';
import { attackOf } from './attack-clock';
import { hurtBox, overlap, strikeBoxes, type WorldBox } from './boxes';
import { at, begin } from './fighter';
import type { Fighter, Fit, Side, World } from './types';

interface Blow {
  by: Fighter;
  whom: Fighter;
  def: AttackDef;
  box: WorldBox;
}

/** Finds every blow that lands this step, then deals them all, so that two who strike at once both hit. */
export function dealHits(world: World): void {
  const blows: Blow[] = [];
  for (const by of world.state.fighters) {
    const { action } = by;
    const now = attackOf(by);
    if (action.kind !== 'attack' || !now) continue;
    for (const { blow, box } of strikeBoxes(by)) {
      if (!now.def.through && action.struck.some((s) => s.blow === blow)) continue;
      const reached = world.state.fighters
        .filter((f) => f.team !== by.team && isOpen(f) && !action.struck.some((s) => s.id === f.id && s.blow === blow) && overlap(box, hurtBox(f)))
        .sort((a, b) => Math.abs(a.x - by.x) - Math.abs(b.x - by.x));
      for (const whom of now.def.through ? reached : reached.slice(0, 1)) {
        action.struck.push({ id: whom.id, blow });
        blows.push({ by, whom, def: now.def, box });
      }
    }
  }
  for (const blow of blows) if (isOpen(blow.whom)) strike(world, blow);
}

const middle = (a0: number, a1: number, b0: number, b1: number) => (Math.max(a0, b0) + Math.min(a1, b1)) / 2;

function strike(world: World, { by, whom, def, box }: Blow): void {
  const { state, emit } = world;
  const target = fighters.get(whom.def);
  const dir: Side = whom.x === by.x ? by.facing : whom.x > by.x ? 1 : -1;
  const times = target.takes[def.kind] ?? 1;
  const fit: Fit = times > 1 ? 'right' : times < 1 ? 'wrong' : 'plain';
  const harm = Math.round(def.harm * times);
  const hurt = hurtBox(whom);
  const where = { x: middle(box.x0, box.x1, hurt.x0, hurt.x1), y: middle(box.y0, box.y1, hurt.y0, hurt.y1), z: whom.z };

  whom.health = Math.max(0, whom.health - harm);
  whom.poise -= def.poiseHarm;
  state.hold = Math.max(state.hold, def.hold);
  emit({ type: 'hit', who: by.id, whom: whom.id, attack: def.id, weapon: by.weapon, kind: def.kind, fit, harm, hold: def.hold, knocksDown: def.knocksDown, at: where, dir });

  // `slide` slows it before each move, so in all it comes to `knockback`.
  const push = (dir * def.knockback * (1 - PUSH.friction)) / PUSH.friction;
  if (whom.health <= 0) {
    whom.vx = push;
    begin(whom, { kind: 'dead', step: 0, length: LENGTHS.dead });
    emit({ type: 'died', who: whom.id, def: whom.def, team: whom.team, by: by.id, at: at(whom), dir });
  } else if (def.knocksDown) {
    whom.vx = push;
    whom.vy = PUSH.lift;
    whom.poise = target.poise;
    begin(whom, { kind: 'down', step: 0, length: LENGTHS.down });
    emit({ type: 'knockedDown', who: whom.id, at: at(whom) });
  } else if (whom.poise <= 0) {
    whom.vx = push;
    whom.poise = target.poise;
    // PLACEHOLDER: breaking poise only hurts for now; `stagger` is for the elf's fight (M1).
    begin(whom, { kind: 'hurt', step: 0, length: LENGTHS.hurt });
  }
}
