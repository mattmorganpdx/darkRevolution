// What gifts make of an attack. Everything that asks what an attack is gets the changed one (`attackOf` in the sim), so
// its boxes, its picture and its rules never disagree.
import type { AttackDef, GiftChange } from '../types';
import { weaponFor } from '../weapons';
import { gifts } from '.';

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
  if (makes) out.makes = [...(def.makes ?? []), ...makes.map((m) => ({ ...m, at: def.windup + m.at }))].sort((a, b) => a.at - b.at);
  if (carries && def.spans.length) {
    const [from, to] = [Math.max(0, def.windup - RUN_UP), def.spans[0].to];
    out.moves = [...def.moves, { from, to, speed: carries / (to - from) }];
  }
  return out;
}

const known = new Map<string, AttackDef>();

/** The attack as its weapon's gifts make it. */
export function gifted(def: AttackDef, held: readonly string[] = []): AttackDef {
  if (!held.length) return def;
  const key = `${def.id} ${held.join()}`;
  const before = known.get(key);
  if (before) return before;
  const weapon = weaponFor(def.id);
  let out = def;
  for (const id of held) {
    const gift = gifts.get(id);
    const { every, heavy } = gift.on?.[weapon?.id ?? ''] ?? gift;
    for (const each of [every, weapon?.great.includes(def.id) ? heavy : undefined]) if (each) out = change(out, each);
  }
  known.set(key, out);
  return out;
}
