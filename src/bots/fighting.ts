// How the bots that know the game fight. Each of them is a few choices put into `fighting`.
import { NO_INPUT, type Axis, type InputFrame } from '../core/types';
import { fighters } from '../data/fighters';
import { patches } from '../data/patches';
import { ROLL } from '../data/tuning';
import { attacks } from '../data/attacks';
import { movesOf } from '../data/weapons';
import { finisherOf, hasCut, staminaFor } from '../sim/chain';
import { attackOf, doneAt, elfOf, hurtBox, isAlive } from '../sim';
import { overlap, placeBox } from '../sim/boxes';
import type { AttackDef } from '../data/types';
import type { Fighter, SimState } from '../sim/types';
import { isWall, keepOut, mindful, reachesIn, staysOut, wayOut } from './dangers';
import { bait, type Baiting } from './baiting';
import { aimAt, canHurt, cutChain, errand, foesOf, podBy } from './errands';
import { casts } from './spells';
import type { Bot } from './types';

export interface Habits {
  /** Rolls when a blow is about to land. */
  rolls?: boolean;
  /** What he does with Big: ends his cuts with it, or keeps it for somebody who staggers. Nothing, if left out. */
  big?: 'ends' | 'staggers';
  /** Hits out of his rolls, and holds Hit for whoever is on the way to him. */
  dashes?: boolean;
  /** Casts the lesser spell too, as soon as it would do him good: he never waits for the great one. */
  lesser?: boolean;
  /** The share of attacks it does not see coming, as a person would not. It is the same few in the same fight. */
  misses?: number;
  /** Leads a rider into the stones, so well. Left out, he has seen once how it is done and does it every time. */
  baits?: Baiting;
}

const KNOWS: Baiting = { tries: 1, late: 0, sloppy: 0 };

/** A roll begun this many steps before a blow is safe while it lands. */
const LATE = 6;
const HURRY = 0.4;
/** Steps of the same wave after which it swings anyway. A boss takes as long as it takes. */
const IMPATIENT = 60 * 60;

/** Steps until an enemy's next blow could land on somebody who stays where they are, or null if none would. */
export function blowIn(foe: Fighter, me: Fighter): number | null {
  const now = attackOf(foe);
  // A charge along a line is not met by waiting for it: `baiting.ts`.
  if (!now || (foe.action.kind === 'attack' && foe.action.way)) return null;
  for (const { from, to, box, part } of now.def.spans) {
    if (now.at >= to) continue;
    // It may still move forward before then.
    const ahead = now.def.moves.reduce((sum, m) => sum + Math.max(0, Math.min(m.to, to) - Math.max(m.from, now.at)) * m.speed, 0);
    // A giant's foot comes down where its shadow is.
    const place = foe.parts.find((p) => p.id === part);
    const at = place ? { x: foe.x + foe.facing * place.x, y: 0, z: foe.z + place.z, facing: foe.facing } : foe;
    if (!overlap(placeBox(at, { ...box, x1: box.x1 + Math.max(0, ahead) + 6, z: box.z + 3 }), hurtBox(me))) continue;
    const { step, windup } = foe.action as Extract<Fighter['action'], { kind: 'attack' }>;
    return Math.max(0, windup + (from - now.def.windup) - step);
  }
  return ringIn(foe, me);
}

/** The same for a ring that is about to go out from somebody: until it is as large as he is far. Once it is on the road, `reachesIn` sees it. */
function ringIn(foe: Fighter, me: Fighter): number | null {
  const now = attackOf(foe)!;
  const { step, windup } = foe.action as Extract<Fighter['action'], { kind: 'attack' }>;
  for (const make of now.def.makes ?? []) {
    if (!('patch' in make) || make.aims || now.at >= make.at) continue;
    const { shape, grows = 0, lives, warns } = patches.get(make.patch);
    if (shape.is !== 'ring') continue;
    const far = Math.hypot(foe.x + foe.facing * make.x - me.x, foe.z + (make.z ?? 0) - me.z) - fighters.get(me.def).size.width / 2;
    if (far > shape.radius + grows * lives) continue;
    return Math.max(0, windup + (make.at - now.def.windup) - step + warns + (grows ? Math.max(0, (far - shape.radius) / grows) : 0));
  }
  return null;
}

/** Whether a bot that `misses` some takes no notice of this attack. By when it began: a bot has no memory to keep a roll of the dice in. */
function goesUnseen(state: SimState, foe: Fighter, misses: number): boolean {
  if (!misses || foe.action.kind !== 'attack') return false;
  return slips(state.step - foe.action.step, foe.id, misses);
}
const slips = (began: number, id: number, misses: number) => ((((Math.floor(began / 64) * 73 + id * 151) * 2654435761) >>> 0) % 1000) / 1000 < misses;

/** Draws back for a held blow at whoever is so far out of reach of the chain, at least and at most. */
const WAITS = { from: 24, to: 120 };
/** In reach of an early finisher, along the road and across it. */
const CROWD = { x: 44, z: 20 };

/** Whether there is time for all of a blow before the first of theirs lands. */
const hasTime = (soonest: number, steps: number) => soonest > steps + LATE;

const reachOf = ({ spans }: AttackDef) => Math.max(...spans.map((s) => s.box.x1));

export const fighting = ({ rolls, big, dashes, lesser, misses = 0, baits = KNOWS }: Habits): Bot => (state: SimState, player: number, seed = 0): InputFrame => {
  const slot = state.players[player];
  const me = elfOf(state, player);
  const out: InputFrame = { ...NO_INPUT };
  if (!me?.hands || !isAlive(me)) return out;
  const moves = movesOf(me.hands);
  const cut = attacks.get(moves.chain[0]);
  // Only a press does anything, so let go in between.
  const press = (button: 'light' | 'heavy' | 'roll' | 'power' | 'flask'): InputFrame => ({ ...out, [button]: !slot.last[button] });

  const foes = foesOf(state);
  if (!foes.length) return mindful(state, me, cutChain(state, player) ?? errand(state, player));
  // A giant with its head down does nothing for a while: time to raise a friend.
  if (state.players.some((p) => p.fallen) && foes.every((f) => f.action.kind === 'stoop')) return errand(state, player);
  const far = (f: Fighter) => {
    const at = aimAt(me, f);
    return Math.abs(at.x - me.x) + 2 * Math.abs(at.z - me.z);
  };
  const hurtable = foes.filter(canHurt);
  const foe = (hurtable.length ? hurtable : foes).reduce((a, b) => (far(b) < far(a) ? b : a));
  const aim = aimAt(me, foe);
  const [dx, dz] = [aim.x - me.x, aim.z - me.z];
  const towards: Axis = dx < 0 ? -1 : 1;
  const soonest = Math.min(...foes.map((f) => (goesUnseen(state, f, misses) ? null : blowIn(f, me)) ?? Infinity));

  // What falls or burns goes unseen as often as a blow does, but not half a room on fire.
  const seen = misses ? { ...state, patches: state.patches.filter((p) => isWall(p) || !slips(state.step - p.step, p.id, misses)) } : state;
  if (rolls && (state.missiles.length || state.patches.length)) {
    const coming = reachesIn(seen, me, LATE);
    if (coming && soonest > LATE) return { ...press('roll'), moveX: coming.from };
    const out = wayOut(seen, me);
    if (out) return { ...NO_INPUT, ...out, roll: !!out.roll && !slot.last.roll };
  }
  const led = rolls ? bait(state, player, baits, seed) : null;
  if (led) return led;
  if (rolls && soonest <= LATE) return { ...press('roll'), moveX: towards };
  const places = hurtable.map((f) => ({ f, at: aimAt(me, f) })).map(({ f, at }) => ({ f, dx: at.x - me.x, dz: at.z - me.z }));
  if (casts({ state, me, places, beside: far(foe) < 70, soonest }, player, !!lesser)) return press('power');
  if (me.health < me.maxHealth * HURRY && slot.flasks > 0 && soonest === Infinity && far(foe) > 60) return press('flask');

  // What a chain holds open is worth shutting, if it is nearer than anybody and nobody is about to strike.
  if (soonest === Infinity && me.action.kind !== 'attack') {
    const chain = cutChain(state, player, Math.min(160, far(foe) - 10));
    if (chain) return chain;
  }

  const { action } = me;
  const { width } = aim;
  const reach = cut.spans[0].box.x1 + width / 2 - 4;
  const theirs = foe.action;
  // A giant never kneels: its head lies there for as long, and a foot that has just come down stands still for a while.
  const done = foe.parts.length ? attackOf(foe) : null;
  const open = theirs.kind === 'stagger' || theirs.kind === 'stoop' ? theirs.length - theirs.step : done && done.at >= doneAt(done.def) && soonest === Infinity && !state.patches.length ? done.def.steps - done.at : 0;

  // Round again, for as long as somebody is in reach of it, there is breath left to roll, and nobody is about to strike.
  const whirl = action.kind === 'attack' ? attacks.get(action.attack).whirls : undefined;
  if (whirl && action.kind === 'attack' && action.step < whirl.to) {
    const goesOn = me.stamina > whirl.stamina + ROLL.stamina && hasTime(soonest, whirl.to - whirl.from) && hurtable.some((f) => Math.abs(aimAt(me, f).x - me.x) < CROWD.x + 8 && Math.abs(aimAt(me, f).z - me.z) < CROWD.z);
    return { ...out, heavy: goesOn, moveX: Math.abs(dx) > 24 ? towards : 0, moveZ: Math.abs(dz) <= 5 ? 0 : dz < 0 ? -1 : 1 };
  }

  // Big. It ends the cuts at once, so it is pressed as soon as the last of them has struck.
  const ends = finisherOf(me);
  if (big && ends && hasCut(me) && action.kind === 'attack' && action.struck.length && me.stamina > staminaFor(ends) + ROLL.stamina && hasTime(soonest, attacks.get(ends).returns!)) {
    // Short knives reach fewer than anything else does.
    const within = Math.min(CROWD.x, reachOf(attacks.get(moves.early)) + 6);
    const near = hurtable.filter((f) => ['down', 'rise'].includes(f.action.kind) === false).map((f) => aimAt(me, f)).filter((at) => Math.abs(at.x - me.x) < within && Math.abs(at.z - me.z) < CROWD.z).length;
    if (big === 'staggers' ? open > 0 : ends === moves.late || near > 1) return press('heavy');
  }
  // What flies back when it is hit is worth more than anybody, but for a boss who lies open.
  const pod = podBy(state, me);
  if (pod && !slips(0, pod.id, misses) && !(foe.parts.length && canHurt(foe) && Math.abs(pod.x - me.x) > 60)) {
    const [px, pz] = [pod.x - me.x, pod.z - me.z];
    const way: Axis = px < 0 ? -1 : 1;
    if (Math.abs(px) > cut.spans[0].box.x1 || Math.abs(pz) > 10) return staysOut(state, me, keepOut(seen, me, { ...out, moveX: Math.abs(px) > 20 ? way : 0, moveZ: (Math.abs(pz) > 6 ? Math.sign(pz) : 0) as Axis }));
    return hasTime(soonest, cut.cancelFrom) ? { ...press('light'), moveX: me.facing === way ? 0 : way } : out;
  }
  // Nothing to be done but to stay out of its way.
  if (!hurtable.length) return out;

  const lined = Math.abs(dz) <= 5;
  if (me.rolled > 0) {
    const dash = attacks.get(moves.dash);
    // Who never uses it waits until a Hit is the first of the chain again.
    if (!dashes) return out;
    if (lined && Math.abs(dx) < reachOf(dash) + 16 && hasTime(soonest, dash.cancelFrom)) return { ...press('light'), moveX: towards };
  }
  if (dashes && soonest === Infinity && lined && Math.abs(dx) > (action.kind === 'aim' ? reach - 10 : reach + WAITS.from) && Math.abs(dx) < reach + WAITS.to) {
    const { x1 } = attacks.get(moves.held).spans[0].box;
    // Let go when whoever comes is in reach. Until then he stays drawn back, and walks to meet them.
    return { ...out, light: !(action.kind === 'aim' && action.step >= moves.draws && Math.abs(dx) < x1 + width / 2), moveX: towards };
  }
  const moveZ: Axis = Math.abs(dz) <= 3 ? 0 : dz < 0 ? -1 : 1;
  if (Math.abs(dx) > reach || Math.abs(dz) > 6) {
    const go = { ...out, moveX: Math.abs(dx) > reach - 6 ? towards : 0, moveZ } satisfies InputFrame;
    return rolls ? staysOut(state, me, keepOut(seen, me, go)) : go;
  }
  // Nobody waits for the right moment for ever: two Knifers in turn can leave none.
  const impatient = (state.stage.encounter?.step ?? 0) > IMPATIENT && !foes.some((f) => fighters.get(f.def).boss);
  // The last of a chain holds him longer than the others.
  const next = attacks.get(moves.chain[(me.chain?.link ?? 0) % moves.chain.length]);
  if (rolls && !impatient && !hasTime(soonest, next.cancelFrom)) return out;
  const slow = attacks.get(moves.standing);
  const swings = big === 'staggers' && !ends && open > slow.windup && me.stamina > slow.stamina + ROLL.stamina;
  return { ...press(swings ? 'heavy' : 'light'), moveX: me.facing === towards ? 0 : towards };
};
