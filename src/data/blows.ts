// How large an attack is and what it lands on, for the picture and the sound of it. No rule of the fight reads this.
import type { AttackDef, FighterDef, Matter } from './types';

export type { Matter };

/** What a fighter is made of, or one of its parts. */
export const matterOf = (def: Pick<FighterDef, 'id' | 'leavesPile' | 'bones' | 'parts' | 'matter'>, part: string | null = null): Matter =>
  def.parts?.find((p) => p.id === part)?.matter ?? def.matter ?? (def.leavesPile || def.bones ? 'bone' : def.id === 'dummy' ? 'wood' : 'flesh');

/** An attack with this much harm, and one this long in coming, are each as large as they get. */
const LARGEST = { harm: 34, windup: 62 };

/** How large an attack is, 0 to 1, from its harm and its wind-up. A new enemy's or a boss's needs no line anywhere. */
export function sizeOf({ harm, windup = 0, knocksDown }: Pick<AttackDef, 'harm' | 'knocksDown'> & { windup?: number }): number {
  return Math.min(1, (Math.min(1.2, harm / LARGEST.harm) + Math.min(1.2, windup / LARGEST.windup)) / 2 + (knocksDown ? 0.12 : 0));
}

/** The highest part of a box that still counts as along the ground. */
const LOW = 20;

/** How hard an attack strikes the road itself, 0 for one that does not, and how far in front of the feet. */
export function slamOf(def: Pick<AttackDef, 'spans' | 'moves' | 'kind' | 'harm' | 'windup' | 'knocksDown'>, blow: number): { size: number; ahead: number } | null {
  const spans = def.spans.filter((s) => (s.blow ?? 0) === blow);
  const down = spans.find(({ box }) => box.y0 <= 0);
  if (!down) return null;
  // One that carries its fighter all the way through goes along the road, not into it.
  if (def.moves.some((m) => m.speed > 0 && m.from <= down.from && m.to >= down.to)) return null;
  const { x0, x1, y1 } = down.box;
  const ahead = x0 >= 0 ? x1 * 0.75 : (x0 + x1) / 2;
  if (def.kind === 'crush' || def.knocksDown) return { size: sizeOf(def), ahead };
  return y1 <= LOW ? { size: 0.3, ahead } : null;
}
