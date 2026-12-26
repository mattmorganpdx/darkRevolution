import { things } from '../../data/things';
import { PICKUPS } from '../../data/tuning';
import type { PickupKind } from '../../data/types';
import { attackOf } from '../attack-clock';
import { overlap, strikeBoxes, type WorldBox } from '../boxes';
import type { Thing, World } from '../types';
import type { System } from '.';

export function thingBox({ thing, x, z }: Pick<Thing, 'thing' | 'x' | 'z'>): WorldBox {
  const { width, height, depth } = things.get(thing).size;
  return { x0: x - width / 2, x1: x + width / 2, y0: 0, y1: height, z0: z - depth / 2, z1: z + depth / 2 };
}

/** Barrels, crates and carts are hit by the players' attacks, and break. */
export const breaking: System = (world) => {
  const { state, emit } = world;
  if (!state.things.length) return;
  for (const by of state.fighters) {
    const { action } = by;
    if (by.team !== 'elves' || action.kind !== 'attack') continue;
    const { def } = attackOf(by)!;
    for (const { blow, box, gives } of strikeBoxes(by)) {
      // Kept apart from the blows on fighters, so that a barrel in the way never saves an enemy.
      const mark = -1 - blow;
      for (const thing of state.things) {
        if (thing.health <= 0 || action.struck.some((s) => s.id === thing.id && s.blow === mark) || !overlap(box, thingBox(thing))) continue;
        action.struck.push({ id: thing.id, blow: mark });
        thing.health -= gives?.harm ?? def.harm;
        state.hold = Math.max(state.hold, def.hold);
        const at = { x: thing.x, y: things.get(thing.thing).size.height / 2, z: thing.z };
        emit({ type: 'thingHit', who: by.id, thing: thing.thing, attack: def.id, weapon: by.weapon, at, dir: thing.x < by.x ? -1 : 1 });
        if (thing.health <= 0) breakUp(world, thing);
      }
    }
  }
  state.things = state.things.filter((t) => t.health > 0);
};

function breakUp({ state, emit }: World, { thing, x, z, holds }: Thing): void {
  const { sparks } = things.get(thing);
  const falls: Array<{ kind: PickupKind; amount: number }> = [...(sparks ? [{ kind: 'sparks' as const, amount: sparks }] : []), ...(holds ? [holds] : [])];
  falls.forEach(({ kind, amount }, i) => state.pickups.push({ id: state.nextId++, kind, amount, x: x + (i - (falls.length - 1) / 2) * PICKUPS.apart, z }));
  emit({ type: 'thingBroken', thing, at: { x, y: 0, z } });
}
