// What gifts make of an attack. Everything that asks what an attack is gets the changed one (`attackOf` in the sim), so
// its boxes, its picture and its rules never disagree.
import type { Action } from '../../sim/types';
import type { AttackDef, GiftChange } from '../types';
import { weapons } from '../weapons';
import { gifts } from '.';

type By = Extract<Action, { kind: 'attack' }>['by'];
export interface Gifted {
  /** Gift ids. */
  gifts?: readonly string[];
  /** Begun out of a roll. */
  rolled?: boolean;
  by: By;
}

const NUMBERS = ['harm', 'poiseHarm', 'knockback', 'hold'] as const;
/** A lunge begins so many steps before the blow, at the most. */
const RUN_UP = 10;

function change(def: AttackDef, { times = {}, gives, carries, makes }: GiftChange): AttackDef {
  const scaled = <T extends Partial<AttackDef>>(of: T): T => {
    const out = { ...of };
    for (const what of NUMBERS) if (times[what] !== undefined && out[what] !== undefined) out[what] = Math.round(out[what] * times[what]);
    return out;
  };
  const out: AttackDef = { ...scaled(def), ...gives, spans: def.spans.map((s) => (s.gives ? { ...s, gives: scaled(s.gives) } : s)) };
  if (makes) out.makes = [...(def.makes ?? []), ...makes].sort((a, b) => a.at - b.at);
  if (carries && def.spans.length) {
    const [from, to] = [Math.max(0, def.windup - RUN_UP), def.spans[0].to];
    out.moves = [...def.moves, { from, to, speed: carries / (to - from) }];
  }
  return out;
}

const weaponOf = new Map(weapons.all.flatMap((w) => [...w.light, w.heavy, w.swapStrike].map((a) => [a.id, w.id] as const)));
const known = new Map<string, AttackDef>();

/** The attack as its weapon's gifts make it. */
export function gifted(def: AttackDef, { gifts: held = [], rolled = false, by }: Gifted): AttackDef {
  if (!held.length) return def;
  const key = `${def.id} ${by === 'heavy'} ${rolled} ${held.join()}`;
  const before = known.get(key);
  if (before) return before;
  let out = def;
  for (const id of held) {
    const gift = gifts.get(id);
    const { every, heavy, afterRoll } = gift.on?.[weaponOf.get(def.id) ?? ''] ?? gift;
    for (const each of [every, by === 'heavy' ? heavy : undefined, rolled ? afterRoll : undefined]) if (each) out = change(out, each);
  }
  known.set(key, out);
  return out;
}
