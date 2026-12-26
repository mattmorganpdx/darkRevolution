// When an attack's poses are due. They are placed in the parts of the attack (wind-up, each blow, recovery) and never at
// fixed steps, so that they follow whatever the attack's data says.
import type { AttackDef } from '../../data/types';
import { inward, mix, outward, pose, sample, smooth, type Key, type Pose } from './pose';

/** The poses of one attack. Times in each list run from 0 to 1 over that part. */
export interface Strike {
  /** Differs from the figure's stance throughout. */
  stance?: Partial<Pose>;
  /** Up to the first blow. From its last key it snaps to the blow's first. */
  wind: readonly Key[];
  /**
   * One list for each blow. The first key is the moment it can first hit: the weapon is on the target already, because
   * that is the frame the game holds still.
   */
  blows: ReadonlyArray<readonly Key[]>;
  /** Between one blow and the next, by the blow before: poses on the way, for a weapon that is raised again. Left out, it is thrown straight on. */
  between?: ReadonlyArray<readonly Key[] | null>;
  /** From the last blow to the end. Ends in the stance. */
  rest?: readonly Key[];
}

/**
 * Steps from which and up to which each blow can hit, in order. Spans that are one blow count as one. For an attack that
 * only throws or lays something, letting go of each is a blow.
 */
export function blowsOf(def: Pick<AttackDef, 'spans' | 'makes'>): Array<{ from: number; to: number }> {
  if (!def.spans.length) return (def.makes ?? []).map(({ at }) => ({ from: at, to: at + 4 }));
  const blows = new Map<number, { from: number; to: number }>();
  for (const { from, to, blow = 0 } of def.spans) {
    const had = blows.get(blow);
    blows.set(blow, had ? { from: Math.min(had.from, from), to: Math.max(had.to, to) } : { from, to });
  }
  return [...blows.values()].sort((a, b) => a.from - b.from);
}

/** `at` is a step of the `AttackDef` and need not be whole. */
export function strikePose(strike: Strike, def: Pick<AttackDef, 'spans' | 'makes' | 'windup' | 'steps'>, stance: Pose, at: number): Pose {
  const stand = strike.stance ? pose(stance, strike.stance) : stance;
  const blows = blowsOf(def);
  const keysOf = (i: number) => strike.blows[Math.min(i, strike.blows.length - 1)];
  const start = blows[0]?.from ?? def.windup;
  if (at < start) return sample([[0, {}], ...strike.wind, [1, keysOf(0)[0][1]]], stand, at / start, smooth);
  for (let i = 0; i < blows.length; i++) {
    const { from, to } = blows[i];
    if (at < to) return sample(keysOf(i), stand, (at - from) / Math.max(1, to - from), outward);
    const next = blows[i + 1];
    // Held at the end of one blow, then thrown into the next.
    const by = strike.between?.[i];
    if (next && at < next.from && by) return sample([[0, keysOf(i).at(-1)![1]], ...by, [1, keysOf(i + 1)[0][1]]], stand, (at - to) / (next.from - to));
    if (next && at < next.from) return mix(sample(keysOf(i), stand, 1), sample(keysOf(i + 1), stand, 0), inward((at - to) / (next.from - to)));
  }
  const last = blows.at(-1)?.to ?? start;
  const end = keysOf(blows.length - 1).at(-1)![1];
  const back = pose(stance);
  const t = (at - last) / Math.max(1, def.steps - last);
  const rest = strike.rest ?? [[0.35, end]];
  // The recovery ends in the figure's own stance, whatever the attack's was.
  const last2 = rest.at(-1)!;
  if (t > last2[0]) return mix(pose(stand, last2[1]), back, smooth((t - last2[0]) / Math.max(0.01, 1 - last2[0])));
  return sample([[0, end], ...rest], stand, t);
}

/** The step of the `AttackDef` a fighter is at, with a stretched wind-up gone through evenly instead of in whole steps. */
export const evenStep = (step: number, windup: number, def: Pick<AttackDef, 'windup'>): number => (step < windup ? (step * def.windup) / windup : step - windup + def.windup);
