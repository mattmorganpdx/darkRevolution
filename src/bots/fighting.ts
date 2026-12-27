// How the bots that know the game fight. Each of them is a few choices put into `fighting`.
import { NO_INPUT, type Axis, type InputFrame } from '../core/types';
import { classes } from '../data/classes';
import { fighters } from '../data/fighters';
import { patches } from '../data/patches';
import { gifts } from '../data/gifts';
import { weapons } from '../data/weapons';
import { attackOf, doneAt, elfOf, hurtBox, isAlive } from '../sim';
import { overlap, placeBox } from '../sim/boxes';
import type { Fighter, SimState } from '../sim/types';
import { isWall, keepOut, mindful, reachesIn, staysOut, wayOut } from './dangers';
import { bait, type Baiting } from './baiting';
import { aimAt, canHurt, cutChain, errand, foesOf } from './errands';
import type { Bot } from './types';

export interface Habits {
  /** Rolls when a blow is about to land. */
  rolls?: boolean;
  /** Uses the heavy on somebody who staggers. */
  heavies?: boolean;
  /** Ends every light chain with a swap strike. */
  swaps?: boolean;
  /** Swaps after every hit of a chain, and not only the last. */
  juggles?: boolean;
  /** Fights with this weapon and no other. */
  only?: string;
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

/** With a gift for the first blow out of a roll he rolls in to strike when nobody is about to: from so far out of reach, if he has this much stamina. */
const ROLLS_IN = { from: 20, to: 110, stamina: 75 };

/** Whether there is time for all of this player's next light before the first blow lands. */
const hasTime = (soonest: number, me: Fighter) => soonest > weapons.get(me.weapon!).light[0].cancelFrom + LATE;

export const fighting = ({ rolls, heavies, swaps, juggles, only, misses = 0, baits = KNOWS }: Habits): Bot => (state: SimState, player: number, seed = 0): InputFrame => {
  const slot = state.players[player];
  const me = elfOf(state, player);
  const out: InputFrame = { ...NO_INPUT };
  if (!me || !isAlive(me)) return out;
  // Only a press does anything, so let go in between.
  const press = (button: 'light' | 'heavy' | 'roll' | 'swap' | 'power' | 'flask'): InputFrame => ({ ...out, [button]: !slot.last[button] });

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
  if (slot.faith >= classes.get(slot.cls).meter.full && far(foe) < 70) return press('power');
  if (me.health < me.maxHealth * HURRY && slot.flasks > 0 && soonest === Infinity && far(foe) > 60) return press('flask');

  // What a chain holds open is worth shutting, if it is nearer than anybody and nobody is about to strike.
  if (soonest === Infinity && me.action.kind !== 'attack') {
    const cut = cutChain(state, player, Math.min(160, far(foe) - 10));
    if (cut) return cut;
  }

  const weapon = weapons.get(me.weapon!);
  const { action } = me;
  if (only && weapon.id !== only) return press('swap');
  if (action.kind === 'attack') {
    const now = attackOf(me)!;
    const last = action.by === 'light' && (juggles || action.link === weapon.light.length - 1);
    if (swaps && last && action.struck.length) return now.at >= now.def.windup ? press('swap') : out;
    if (swaps && last) return out;
  }
  const { width } = aim;
  const reach = weapon.light[0].spans[0].box.x1 + width / 2 - 4;
  // Nothing to be done but to stay out of its way.
  if (!hurtable.length) return out;
  if (rolls && (slot.gifts[weapon.id] ?? []).some((id) => gifts.get(id).afterRoll)) {
    const far = Math.abs(dx);
    if (me.rolled > 0 && Math.abs(dz) <= 8 && far < reach + 40 && hasTime(soonest, me)) return { ...press('light'), moveX: towards };
    if (far >= reach + ROLLS_IN.from && far <= reach + ROLLS_IN.to && Math.abs(dz) <= 8 && me.stamina >= ROLLS_IN.stamina && foes.every((f) => f.action.kind !== 'attack')) return { ...press('roll'), moveX: towards };
  }
  const moveZ: Axis = Math.abs(dz) <= 3 ? 0 : dz < 0 ? -1 : 1;
  if (Math.abs(dx) > reach || Math.abs(dz) > 6) {
    const go = { ...out, moveX: Math.abs(dx) > reach - 6 ? towards : 0, moveZ } satisfies InputFrame;
    return rolls ? staysOut(state, me, keepOut(seen, me, go)) : go;
  }
  // Nobody waits for the right moment for ever: two Knifers in turn can leave none for a slow weapon.
  const impatient = (state.stage.encounter?.step ?? 0) > IMPATIENT && !foes.some((f) => fighters.get(f.def).boss);
  if (rolls && !impatient && !hasTime(soonest, me)) return out;
  const turn = me.facing === towards ? 0 : towards;
  const { action: theirs } = foe;
  // A giant never kneels: its head lies there for as long, and a foot that has just come down stands still for a while.
  const done = foe.parts.length ? attackOf(foe) : null;
  const left = theirs.kind === 'stagger' || theirs.kind === 'stoop' ? theirs.length - theirs.step : done && done.at >= doneAt(done.def) && soonest === Infinity && !state.patches.length ? done.def.steps - done.at : 0;
  const open = left > weapon.heavy.windup;
  return { ...press(heavies && open && me.stamina > weapon.heavy.stamina + 25 ? 'heavy' : 'light'), moveX: turn };
};
