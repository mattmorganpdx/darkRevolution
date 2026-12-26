// How hard each weapon hits, measured by playing against straw dummies. For `pnpm harm` and the tests of its claims.
import { attacks } from '../data/attacks';
import { fighters } from '../data/fighters';
import { weapons } from '../data/weapons';
import { createSim, elfOf, step } from '../sim';
import { worldOf } from '../sim/create';
import { addFighter } from '../sim/fighter';
import { bots } from '.';

const STEPS = 60 * 60;
/** Across the road, from the elf: three side by side stand too far apart for one narrow blow. */
const PLACES = { one: [0], three: [0, -14, 14] };

export interface HarmRow {
  name: string;
  /** Harm a second, holds counted, against one dummy and against three side by side. */
  one: number;
  three: number;
  /** The least stamina there was. */
  stamina: number;
}

function measure(bot: string, weapon: string, places: number[]): { harm: number; stamina: number } {
  const state = createSim({ stage: 'yard', difficulty: 'knight', seed: 1, players: [{ name: 'BOT', cls: 'cleric' }] });
  const elf = elfOf(state, 0)!;
  elf.weapon = weapon;
  for (const beside of places) Object.assign(addFighter(worldOf(state, []), 'dummy', 'crown', { x: elf.x + 32, z: elf.z + beside, facing: -1 }), { health: 1e9, maxHealth: 1e9 });
  let [harm, stamina] = [0, elf.stamina];
  while (state.step < STEPS) {
    for (const event of step(state, [bots.get(bot).play(state, 0)])) if (event.type === 'hit') harm += event.harm;
    stamina = Math.min(stamina, elf.stamina);
  }
  return { harm: (harm * 60) / STEPS, stamina };
}

/** Each weapon with lights only, and the swapper, who begins with the sword. */
export function harmTable(): HarmRow[] {
  const row = (name: string, bot: string, weapon: string): HarmRow => {
    const [one, three] = [measure(bot, weapon, PLACES.one), measure(bot, weapon, PLACES.three)];
    return { name, one: one.harm, three: three.harm, stamina: Math.min(one.stamina, three.stamina) };
  };
  return [...weapons.all.map((w) => row(w.id, 'masher', w.id)), row('swapper', 'swapper', weapons.all[0].id)];
}

/** Seconds from the press to the end of each weapon's light chain, when it could go on to something else, without holds. */
export const chainTimes = (): Array<{ weapon: string; seconds: number }> =>
  weapons.all.map((w) => ({ weapon: w.id, seconds: w.light.reduce((sum, a) => sum + a.cancelFrom, 0) / 60 }));

/** Every attack an elf has, with its times in seconds and how far in front of the elf's own body it reaches. */
export function attackTimes() {
  const front = fighters.get('elf').size.width / 2;
  return attacks.all
    .filter((a) => weapons.all.some((w) => a === w.heavy || a === w.swapStrike || w.light.includes(a)))
    .map((a) => ({ id: a.id, impact: a.windup / 60, free: a.cancelFrom / 60, whole: a.steps / 60, reach: Math.max(...a.spans.map((s) => s.box.x1)) - front, harm: a.harm, poise: a.poiseHarm }));
}
