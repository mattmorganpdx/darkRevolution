/** Luck in [0, 1) that is the same for the same numbers: a bot has no memory to keep dice in. */
export function chanceOf(...numbers: number[]): number {
  let h = 2166136261;
  for (const n of numbers) h = Math.imul(h ^ (n | 0), 16777619) ^ (h >>> 13);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32;
}
