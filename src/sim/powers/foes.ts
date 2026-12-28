import { VIEW } from '../../data/tuning';
import { hurtBoxes } from '../boxes';
import { isAlive } from '../fighter';
import type { Fighter, SimState } from '../types';

/** Enemies in sight for a spell to do something to. Not one who is still on his way in, or who only looks like a stump. */
export const foesInSight = (state: SimState, elf: Fighter): Fighter[] =>
  state.fighters.filter((f) => f.team !== elf.team && isAlive(f) && f.action.kind !== 'enter' && f.x > state.stage.scroll && f.x < state.stage.scroll + VIEW.width);

/** Where the nearest of them can be hurt, those in front of him first. */
export function nearestPlace(state: SimState, elf: Fighter): { x: number; z: number } | null {
  const places = foesInSight(state, elf).flatMap((f) => {
    const all = hurtBoxes(f).filter(({ part }) => part === null ? !f.warded : !f.parts.find((p) => p.id === part)?.warded);
    return all.map(({ box }) => ({ x: (box.x0 + box.x1) / 2, z: (box.z0 + box.z1) / 2 }));
  });
  const far = ({ x, z }: { x: number; z: number }) => Math.abs(x - elf.x) + 2 * Math.abs(z - elf.z) + ((x - elf.x) * elf.facing < 0 ? VIEW.width : 0);
  return places.length ? places.reduce((a, b) => (far(b) < far(a) ? b : a)) : null;
}

/** Turns to them, if there is nobody in front of him. Somebody who presses Power does not think of which way he faces. */
export function faceFoes(state: SimState, elf: Fighter): { x: number; z: number } | null {
  const place = nearestPlace(state, elf);
  if (place && place.x !== elf.x) elf.facing = place.x < elf.x ? -1 : 1;
  return place;
}
