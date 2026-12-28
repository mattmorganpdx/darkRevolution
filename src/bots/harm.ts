// How hard each weapon hits, measured by playing against straw dummies. For `pnpm harm` and the tests of its claims.
import { attacks } from '../data/attacks';
import { fighters } from '../data/fighters';
import type { Hands } from '../data/types';
import { FIRST_HANDS, movesOf, weaponFor, weapons } from '../data/weapons';
import { createSim, elfOf, step } from '../sim';
import { worldOf } from '../sim/create';
import { addFighter } from '../sim/fighter';
import type { Fighter } from '../sim/types';
import { NO_INPUT, type InputFrame } from '../core/types';

const STEPS = 60 * 60;
/** Across the road, from the elf: three side by side stand too far apart for one narrow blow. */
const PLACES = { one: [0], three: [0, -14, 14] };

export interface HarmRow {
  name: string;
  /** What was in his hands. */
  hands: string;
  /** Harm a second, holds counted, against one dummy and against three side by side. */
  one: number;
  three: number;
  /** The least stamina there was. */
  stamina: number;
}

/** What somebody does who plays one thing over and over, by what the elf is at. */
type Drill = (me: Fighter, last: InputFrame) => Partial<InputFrame>;
const tap = (button: 'light' | 'heavy', last: InputFrame) => ({ [button]: !last[button] });
const ended = (cuts: number): Drill => (me, last) => tap((me.chain?.link ?? 0) >= cuts ? 'heavy' : 'light', last);
/** So many hits, and then Big. */
const DRILLS: Record<string, Drill> = {
  'Hit': (_, last) => tap('light', last),
  'Big': (_, last) => tap('heavy', last),
  'Hit, Big': ended(1),
  'Hit Hit, Big': ended(2),
  'Hit Hit Hit, Big': ended(3),
  'Hit Hit Hit Hit, Big': ended(4),
  'hold Hit': (me) => ({ light: !(me.action.kind === 'aim' && me.action.step >= movesOf(me.hands!).draws) }),
};

function measure(drill: Drill, places: number[], hands: Hands): { harm: number; stamina: number } {
  const state = createSim({ stage: 'yard', difficulty: 'knight', seed: 1, players: [{ name: 'BOT', cls: 'cleric', hands }] });
  const elf = elfOf(state, 0)!;
  for (const beside of places) Object.assign(addFighter(worldOf(state, []), 'dummy', 'crown', { x: elf.x + 32, z: elf.z + beside, facing: -1 }), { health: 1e9, maxHealth: 1e9 });
  let [harm, stamina] = [0, elf.stamina];
  while (state.step < STEPS) {
    for (const event of step(state, [{ ...NO_INPUT, ...drill(elf, state.players[0].last) }])) if (event.type === 'hit') harm += event.harm;
    stamina = Math.min(stamina, elf.stamina);
  }
  return { harm: (harm * 60) / STEPS, stamina };
}

/** Each way of fighting that there is with a pair; all of them, unless told which. */
export const harmTable = (hands: Hands = FIRST_HANDS, names = Object.keys(DRILLS)): HarmRow[] =>
  names.map((name) => {
    const [one, three] = [measure(DRILLS[name], PLACES.one, hands), measure(DRILLS[name], PLACES.three, hands)];
    return { name, hands: `${hands.hit}, ${hands.big}`, one: one.harm, three: three.harm, stamina: Math.min(one.stamina, three.stamina) };
  });

/** Every two different weapons, each way round. */
export const pairs = (): Hands[] => weapons.all.flatMap((hit) => weapons.all.flatMap((big) => (hit === big ? [] : [{ hit: hit.id, big: big.id }])));

/** What each weapon does by itself in each hand, and each pair together at its best: as many hits as bring the late finisher. */
export const handTable = (): HarmRow[] => [
  ...weapons.all.flatMap(({ id }) => {
    const [first, second] = [pairs().find((p) => p.hit === id)!, pairs().find((p) => p.big === id)!];
    return [...harmTable(first, ['Hit', 'hold Hit']), ...harmTable(second, ['Big'])];
  }),
  ...pairs().flatMap((p) => harmTable(p, ['Hit, Big', movesOf(p).lateFrom < 3 ? 'Hit Hit, Big' : 'Hit Hit Hit, Big'])),
];

/** Seconds from the first press to the moment the elf could go on to something else, without holds. */
export function flowTimes(hands: Hands = FIRST_HANDS): Array<{ flow: string; seconds: number }> {
  const moves = movesOf(hands);
  const cut = (n: number) => attacks.get(moves.chain[n]);
  const { length } = moves.chain;
  /** A finisher begins the step after the cut before it could land. */
  const cuts = (many: number, ends: boolean) => Array.from({ length: many }, (_, i) => (ends && i === many - 1 ? cut(i).windup + 1 : cut(i).cancelFrom)).reduce((a, b) => a + b, 0);
  return [
    { flow: `all ${length} hits`, seconds: cuts(length, false) / 60 },
    { flow: `${moves.lateFrom - 1} and the early finisher, and Hit again`, seconds: (cuts(moves.lateFrom - 1, true) + attacks.get(moves.early).returns!) / 60 },
    { flow: `${moves.lateFrom} and the late one, and Hit again`, seconds: (cuts(moves.lateFrom, true) + attacks.get(moves.late).returns!) / 60 },
  ];
}

/** Every attack an elf has, with its times in seconds and how far in front of the elf's own body it reaches. */
export function attackTimes() {
  const front = fighters.get('elf').size.width / 2;
  return attacks.all
    .filter((a) => weaponFor(a.id))
    .map((a) => ({ id: a.id, impact: a.windup / 60, free: a.cancelFrom / 60, returns: (a.returns ?? a.cancelFrom) / 60, whole: a.steps / 60, reach: Math.max(...a.spans.map((s) => s.box.x1)) - front, harm: a.harm, poise: a.poiseHarm }));
}
