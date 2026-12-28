import { NO_INPUT, type Axis, type InputFrame } from '../core/types';
import { patches } from '../data/patches';
import { stages } from '../data/stages';
import { movesOf } from '../data/weapons';
import { coldBeaconBy, elfOf, isAlive, spellOf } from '../sim';
import type { Fighter, SimState } from '../sim/types';
import { burnsUnder, reachesIn, wayOut } from './dangers';
import { bait } from './baiting';
import { chanceOf } from './chance';
import { aimAt, canHurt, errand, foesOf, podBy } from './errands';
import { blowIn } from './fighting';
import type { BotEntry } from './types';

/** How a nine-year-old plays the first time. All in steps, or as a share. */
const CHILD = {
  /** The mood lasts so long: which button is being mashed, and how fast. */
  mood: 70,
  /** Shares of the moods: mashes Big, does as the sign said (Hit, Hit, Hit, Big), holds Hit down too long, stands and looks. The rest is Hit. */
  heavy: 0.16, finishes: 0.1, holds: 0.04, stands: 0.07,
  /** Presses come this many steps apart. */
  beat: { from: 9, to: 20 },
  /** The share of attacks seen coming at all, and how long before the blow the roll comes: often too soon or too late. */
  sees: 0.35, rolls: { from: -4, to: 18 },
  /** The share of burning ground, or ground about to burn, that a child walks out of, and how long it takes to see it. */
  flees: 0.7, slow: { from: 10, to: 50 },
  /** Looks at the meter, and at the flasks, every so often, and then sometimes does something about it. */
  looks: 120, power: 0.5, small: 0.25, flask: 0.3,
  /** The share of pods that a child sees and goes to hit. */
  pods: 0.7,
  /** Things to break that are this near are broken first. */
  breaks: 110,
  /** Knows that the stones are the thing, but not always which way round, and is often slow to get off the line. */
  baits: { tries: 0.6, late: 0.3, sloppy: 14 },
};

/** Mashes unevenly, and does not always do the sensible thing. */
export const child: BotEntry = {
  id: 'child',
  about: 'A child on a first try: mashes unevenly, does what the signs say, breaks what can be broken, rolls too soon or too late, forgets flasks',
  play(state, player, seed = 0) {
    const me = elfOf(state, player);
    if (!me || !isAlive(me)) return { ...NO_INPUT };
    const who = me.id * 31 + player;
    const now = state.step;
    const mood = Math.floor(now / CHILD.mood);
    const luck = (what: number, every = mood) => chanceOf(what, every, who, seed);
    const { from, to } = CHILD.beat;
    const beat = from + Math.floor(luck(1) * (to - from));
    const press = now % beat < beat / 2;

    const foes = foesOf(state);
    if (!foes.length) return idling(state, player, me, press);

    const led = bait(state, player, CHILD.baits, seed);
    if (led) return { ...led, roll: led.roll && press };

    for (const foe of foes) {
      const began = foe.action.kind === 'attack' ? now - foe.action.step : 0;
      if (!began || luck(2 + foe.id, began) > CHILD.sees) continue;
      const soon = blowIn(foe, me);
      const at = CHILD.rolls.from + luck(3 + foe.id, began) * (CHILD.rolls.to - CHILD.rolls.from);
      if (soon !== null && soon <= at) return { ...NO_INPUT, roll: press, moveX: luck(4, began) < 0.5 ? -1 : 1 };
    }
    const ground = burnsUnder(state, me);
    if (ground && luck(8, ground.id) < CHILD.flees && ground.step > CHILD.slow.from + luck(9, ground.id) * (CHILD.slow.to - CHILD.slow.from)) {
      const out = wayOut(state, me);
      if (out) return { ...NO_INPUT, moveX: out.moveX, moveZ: out.moveZ };
    }
    // And now and then rolls at a wall of fire, or whatever else comes along the road.
    const comes = state.patches.filter((p) => patches.get(p.patch).moves && luck(8, p.id) < CHILD.sees);
    const coming = comes.length ? reachesIn({ ...state, patches: comes }, me, 8) : null;
    if (coming) return { ...NO_INPUT, roll: press, moveX: coming.from };
    const look = Math.floor(now / CHILD.looks);
    const slot = state.players[player];
    const ready = spellOf(state, player);
    // A small one that is always good for something is spent sooner than it should be.
    if (ready && luck(5, look) < (ready.is === 'great' ? CHILD.power : ready.spell.heals ? 0 : CHILD.small)) return { ...NO_INPUT, power: press };
    if (me.health < me.maxHealth * 0.35 && slot.flasks > 0 && luck(6, look) < CHILD.flask) return { ...NO_INPUT, flask: press };

    const kind = luck(7);
    if (kind < CHILD.stands) return { ...NO_INPUT };
    // Something that lies there and wobbles is there to be hit, most of the time.
    const lies = podBy(state, me);
    const pod = lies && luck(10, lies.id) < CHILD.pods ? lies : null;
    const near = [...(foes.some(canHurt) ? foes.filter(canHurt) : pod ? [] : foes).map((f) => aimAt(me, f)), ...(pod ? [pod] : [])].reduce((a, b) => (far(b, me) < far(a, me) ? b : a));
    const [dx, dz] = [near.x - me.x, near.z - me.z];
    // Lines up only roughly, and swings from too far off.
    const go = { ...NO_INPUT, moveX: Math.sign(dx) as Axis, moveZ: (Math.abs(dz) > 9 ? Math.sign(dz) : 0) as Axis };
    if (Math.abs(dx) > 62 || Math.abs(dz) > 16) return go;
    const { stands, heavy, finishes, holds } = CHILD;
    if (kind < stands + heavy) return { ...go, heavy: press };
    if (kind < stands + heavy + finishes) return { ...go, [endsNow(me) ? 'heavy' : 'light']: press };
    // Until the mood is over, and then it goes.
    if (kind < stands + heavy + finishes + holds) return { ...go, light: true };
    return { ...go, light: press };
  },
};

/** Has cut as often as the sign says. */
const endsNow = (me: Fighter): boolean => (me.chain?.link ?? 0) >= movesOf(me.hands!).lateFrom;

const far = (f: { x: number; z: number }, me: Fighter) => Math.abs(f.x - me.x) + Math.abs(f.z - me.z);
/** With nobody to fight: does what a sign says, breaks what is near, and else what any player does. */
function idling(state: SimState, player: number, me: Fighter, press: boolean): InputFrame {
  const { signs } = stages.get(state.stage.id);
  const others = state.players.some((p, i) => i !== player && p.fallen);
  if (others || coldBeaconBy(state, player)) return errand(state, player);
  const sign = signs.find((s, i) => state.stage.heeded[i] === null && s.action && s.action !== 'move' && s.action !== 'power' && s.action !== 'flask' && Math.abs(s.x - me.x) < (s.action === 'dash' ? 80 : 30));
  switch (sign?.action) {
    case undefined: break;
    case 'finish': return { ...NO_INPUT, [endsNow(me) ? 'heavy' : 'light']: press };
    // Up and down before the sign, until a Hit comes in time.
    case 'dash': return { ...NO_INPUT, [me.rolled > 0 ? 'light' : 'roll']: press, moveX: me.x > sign!.x ? -1 : 1 };
    case 'held': return { ...NO_INPUT, light: me.holding < 45 };
    case 'roll': return { ...NO_INPUT, roll: press, moveX: 1 };
    default: return { ...NO_INPUT, [sign!.action!]: press };
  }
  const thing = state.things.find((t) => t.health !== null && Math.abs(t.x - me.x) < CHILD.breaks && t.x > state.stage.scroll + 20);
  const pickup = state.pickups.find((p) => p.kind === 'sparks' && Math.abs(p.x - me.x) < CHILD.breaks && p.x > state.stage.scroll + 20);
  const goal = pickup ?? thing;
  if (!goal) return errand(state, player);
  const [dx, dz] = [goal.x - me.x, goal.z - me.z];
  const near = goal === thing ? 26 : 6;
  // Standing in the middle of a cart, any way he faces will do. But nothing of a star on a chain comes behind him.
  const moveX = (Math.abs(dx) > near || (goal === thing && Math.abs(dx) > 3 && Math.sign(dx) !== me.facing) ? Math.sign(dx) : 0) as Axis;
  const moveZ = (Math.abs(dz) > 5 ? Math.sign(dz) : 0) as Axis;
  return { ...NO_INPUT, moveX, moveZ, light: goal === thing && !moveX && !moveZ && press };
}
