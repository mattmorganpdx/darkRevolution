// A boss made of parts. Where each part is, and whether it is there, is plain state in `Fighter.parts`: a boss's own rules
// (its action, or a file in `systems`) set `x`, `y`, `z` and move it, and call these to bring one and take it away.
import { partBox } from './boxes';
import type { Fighter, PartState, Point, World } from './types';

export function partOf(f: Fighter, id: string): PartState {
  const part = f.parts.find((p) => p.id === id);
  if (!part) throw new Error(`${f.def} has no part "${id}". There are: ${f.parts.map((p) => p.id).join(', ')}`);
  return part;
}

/** The middle of a part, on the road. */
export function placeOfPart(f: Fighter, part: PartState): Point {
  const { x0, x1, y0, y1, z0, z1 } = partBox(f, part);
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2 };
}

/** Puts a part there, whole. With `steps` it goes again by itself after so many. */
export function bringPart({ emit }: World, f: Fighter, id: string, steps: number | null = null): void {
  const part = partOf(f, id);
  const came = !part.there;
  Object.assign(part, { there: true, left: steps });
  if (part.health !== null) part.health = part.maxHealth;
  if (came) emit({ type: 'partCame', who: f.id, part: id, at: placeOfPart(f, part) });
}

export function takePart(f: Fighter, id: string): void {
  Object.assign(partOf(f, id), { there: false, left: null });
}
