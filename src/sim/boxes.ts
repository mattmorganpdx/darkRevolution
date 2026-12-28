import { fighters } from '../data/fighters';
import type { StrikeBox, StrikeSpan } from '../data/types';
import { attackOf } from './attack-clock';
import type { Fighter, PartState } from './types';

/** On the road, not from anybody's feet. */
export interface WorldBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

/** Where a fighter can be hit. */
export function hurtBox(f: Pick<Fighter, 'def' | 'x' | 'y' | 'z'>): WorldBox {
  const { width, height, depth } = fighters.get(f.def).size;
  return { x0: f.x - width / 2, x1: f.x + width / 2, y0: f.y, y1: f.y + height, z0: f.z - depth / 2, z1: f.z + depth / 2 };
}

/** A part of a fighter, as a box on the road. */
export function partBox(f: Pick<Fighter, 'def' | 'x' | 'y' | 'z' | 'facing'>, part: Pick<PartState, 'id' | 'x' | 'y' | 'z'>): WorldBox {
  const { width, height, depth } = fighters.get(f.def).parts!.find((p) => p.id === part.id)!.size;
  const [x, y, z] = [f.x + f.facing * part.x, f.y + part.y, f.z + part.z];
  return { x0: x - width / 2, x1: x + width / 2, y0: y, y1: y + height, z0: z - depth / 2, z1: z + depth / 2 };
}

/** Everywhere a fighter can be hit now: its body, and each of its parts that is there. */
export function hurtBoxes(f: Fighter): Array<{ part: string | null; box: WorldBox }> {
  if (!f.parts.length) return [{ part: null, box: hurtBox(f) }];
  const parts = f.parts.filter((p) => p.there).map((p) => ({ part: p.id, box: partBox(f, p) }));
  return fighters.get(f.def).bodiless ? parts : [{ part: null, box: hurtBox(f) }, ...parts];
}

/** Which of these places something that is no swing reaches: one that can be hurt before one that cannot. */
export function placeUnder(f: Fighter, reaches: (box: WorldBox) => boolean): { part: string | null; box: WorldBox } | undefined {
  const places = hurtBoxes(f).filter(({ box }) => reaches(box));
  return places.find(({ part }) => !f.parts.find((p) => p.id === part)?.warded) ?? places[0];
}

export function placeBox(f: Pick<Fighter, 'x' | 'y' | 'z' | 'facing'>, box: StrikeBox): WorldBox {
  const [a, b] = [f.x + f.facing * box.x0, f.x + f.facing * box.x1];
  return { x0: Math.min(a, b), x1: Math.max(a, b), y0: f.y + box.y0, y1: f.y + box.y1, z0: f.z - box.z, z1: f.z + box.z };
}

/** Where a fighter's attack hits right now, and with which blow. */
export function strikeBoxes(f: Fighter): Array<{ blow: number; box: WorldBox; gives?: StrikeSpan['gives'] }> {
  const now = attackOf(f);
  if (!now) return [];
  return now.def.spans.flatMap((s) => {
    if (now.at < s.from || now.at >= s.to) return [];
    const part = s.part === undefined ? null : f.parts.find((p) => p.id === s.part);
    if (part === undefined || part?.there === false) return [];
    const from = part ? { x: f.x + f.facing * part.x, y: f.y + part.y, z: f.z + part.z, facing: f.facing } : f;
    return [{ blow: s.blow ?? 0, box: placeBox(from, s.box), gives: s.gives }];
  });
}

export const overlap = (a: WorldBox, b: WorldBox): boolean =>
  a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1 && a.z0 < b.z1 && b.z0 < a.z1;
