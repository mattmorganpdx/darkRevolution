import type { DifficultyDef, RevolutionDef } from '../types';

/** By Revolution, from the first (GDD §7.1). It gets no harder after the last of these. */
export const REVOLUTIONS: readonly RevolutionDef[] = [
  { enemyHealth: 1, bossHealth: 1, enemyHarm: 1, enemyWindup: 1, crowd: 0 },
  { enemyHealth: 1.15, bossHealth: 1.15, enemyHarm: 1.1, enemyWindup: 0.94, crowd: 1 },
  { enemyHealth: 1.3, bossHealth: 1.3, enemyHarm: 1.15, enemyWindup: 0.9, crowd: 1 },
  { enemyHealth: 1.45, bossHealth: 1.4, enemyHarm: 1.2, enemyWindup: 0.86, crowd: 1 },
  { enemyHealth: 1.6, bossHealth: 1.5, enemyHarm: 1.25, enemyWindup: 0.82, crowd: 2 },
];

/** Steps that a person needs to read an attack. No Revolution shortens a wind-up below this; one that is shorter anyway stays as it is. */
export const LEAST_WINDUP = 26;

/** A difficulty as it is in a Revolution. Every rule reads this one, so none has to know of Revolutions. */
export function inRevolution(difficulty: DifficultyDef, revolution: number): DifficultyDef {
  const by = REVOLUTIONS[Math.max(1, Math.min(REVOLUTIONS.length, revolution)) - 1];
  if (by === REVOLUTIONS[0]) return difficulty;
  return {
    ...difficulty,
    enemyHealth: difficulty.enemyHealth * by.enemyHealth,
    bossHealth: difficulty.bossHealth * by.bossHealth,
    enemyHarm: difficulty.enemyHarm * by.enemyHarm,
    enemyWindup: difficulty.enemyWindup * by.enemyWindup,
    crowd: difficulty.crowd + by.crowd,
  };
}

/** A wind-up of so many steps, `times` as long: never shorter than can be read. */
export const windupOf = (steps: number, times: number): number => Math.max(Math.round(steps * times), times < 1 ? Math.min(steps, LEAST_WINDUP) : 0);

const NAMES = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
export const revolutionName = (n: number): string => (NAMES[n - 1] ? `${NAMES[n - 1]} Revolution` : `Revolution ${n}`);
