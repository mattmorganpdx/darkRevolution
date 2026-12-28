// What can be seen in the state from one look to the next but no event says: a weapon coming round, a foot on the
// ground. The picture and the sound each have a watch of their own, and read nothing else of a fighter's timing.
import { sizeOf, slamOf } from './data/blows';
import { DESCENT, ENTRANCE, PILES } from './data/crowd';
import { fighters } from './data/fighters';
import { stages } from './data/stages';
import { ROAD, VIEW } from './data/tuning';
import { attackOf, elfOf } from './sim';
import type { AttackDef } from './data/types';
import type { Action, Fighter, Point, Side, SimState, Team } from './sim/types';

interface Seen {
  who: number;
  team: Team;
  at: Point;
}
export type Sight =
  /** A weapon on its way into a blow, a moment before it can hit. */
  | (Seen & { type: 'swing'; attack: AttackDef; weapon: string | null; size: number; dir: Side })
  /** A blow has struck the road, whoever it hit. */
  | (Seen & { type: 'slam'; size: number; dir: Side })
  | (Seen & { type: 'footfall'; heavy: boolean })
  /** Something of a boss has come out of the ground (`FighterDef.roar.rips`), the last of them the largest. */
  | (Seen & { type: 'ripped'; size: number })
  /** A horse's, one of the four. */
  | (Seen & { type: 'hoof'; hard: boolean })
  /** Came down: knocked off its feet, off a wall, or felled. */
  | (Seen & { type: 'landed'; heavy: boolean; knocked: boolean })
  /** One who has fallen for good, and whose mouth is the way on, still breathes; and his heart beats. `near` is how close the players are to it, 0 to 1. */
  | (Seen & { type: 'breath'; near: number })
  | (Seen & { type: 'heart'; near: number })
  /** The heart of a place that has one (`StageDef.parts`, `beat`). */
  | { type: 'heartbeat'; who: null; at: Point }
  /** A pile that is about to stand up. `near` goes from 0 to 1. */
  | (Seen & { type: 'stirred'; near: number })
  /** A horn, far off down the road (`StageDef.horns`). */
  | { type: 'farHorn'; at: Point }
  /** A small light has gone in at a way off the road (`lureNow`). */
  | { type: 'lured'; at: Point }
  /** Something vast has put a foot down, far off (`StageDef.tremors`). */
  | { type: 'tremor'; size: number; at: Point };

/** Steps before a blow that its weapon is heard and seen to come round. */
const LEAD = 3;
/** A pile stirs for this long before it rises, every so many steps. */
export const STIRS = { from: 70, every: 9 };
/** Steps from breath to breath, and from beat to beat, of a giant who lies there. The picture's heart keeps the same time. */
export const LIES = { breath: 230, heart: 84 };
/** From this far off his heart can be heard. */
const HEARS = 420;
/** Steps to a footfall of one who walks out of a gate. */
const GATE_STRIDE = 29;
/** From this height on, a body shakes the ground. */
const GIANT = 70;

/**
 * How far into a beat the heart of this place is, and how long one lasts, by how far along the road the screen is. Null
 * where there is none, and once the boss of the stage has fallen: it is his to stop.
 */
export function heartNow({ step, stage: { id, scroll, cleared } }: Pick<SimState, 'step' | 'stage'>): { at: number; every: number } | null {
  const { parts, encounters } = stages.get(id);
  const every = parts.findLast((p) => p.from <= scroll + VIEW.width / 2)?.beat;
  return every && !encounters.some((e) => e.boss && cleared.includes(e.id)) ? { at: step % every, every } : null;
}

interface Last {
  action: Action;
  kind: Action['kind'];
  attack: string | null;
  step: number;
  /** The step of its attack it was at. */
  at: number;
  y: number;
  x: number;
  /** Strides, for a horse. */
  gait: number;
}

/** The steps of whatever walks far off, as they are now: how many times it has set out, and how long ago the last time was. Null where nothing does. */
export function tremorNow(state: Pick<SimState, 'step' | 'stage'>): { times: number; since: number } | null {
  const tremors = stages.get(state.stage.id).tremors;
  if (!tremors || state.stage.scroll >= tremors.until) return null;
  const on = state.step - tremors.first;
  return on < 0 ? null : { times: Math.floor(on / tremors.every), since: on % tremors.every };
}

/** Steps from one time the light comes out to the next: it flies out over the road, waits, and goes back in where it came from. */
const LURE = { every: 300, out: 80, waits: 60, back: 70, far: { x: -74, z: -36 } };
/** The way off the road in this picture that still hides something. */
const hidingWay = ({ stage: road }: Pick<SimState, 'stage'>) =>
  road.side || road.locked ? undefined : stages.get(road.id).sides?.find(({ id, way, stand }) => stand.weapon && !road.standsReached?.includes(id) && way.x > road.scroll - 20 && way.x < road.scroll + VIEW.width + 20);
/** How far along the road from the middle of a way somebody still stands before it. */
const BEFORE = 34;
/** The same, if a player stands before it. */
export const wayBy = (state: SimState): { x: number } | undefined => {
  const way = hidingWay(state)?.way;
  return way && state.players.some((_, player) => Math.abs((elfOf(state, player)?.x ?? -1e6) - way.x) <= BEFORE) ? way : undefined;
};

/** The small light at a way off the road, while there is still something to be found there: where it is, and how bright, 0 to 1. */
export function lureNow({ step, stage: road }: Pick<SimState, 'step' | 'stage'>): (Point & { bright: number; colour: string }) | null {
  const side = hidingWay({ stage: road });
  if (!side) return null;
  const at = step % LURE.every;
  const { out, waits, back, far } = LURE;
  if (at >= out + waits + back) return null;
  const share = at < out ? at / out : at < out + waits ? 1 : 1 - (at - out - waits) / back;
  const eased = share * share * (3 - 2 * share);
  return {
    x: side.way.x + far.x * eased + Math.sin(at / 9) * 3, y: 20 + 7 * Math.sin(at / 13), z: ROAD.depth + far.z * eased,
    bright: Math.min(1, share * 5), colour: side.lure,
  };
}

export interface Watch {
  /** What has come to pass since the last look. */
  look(state: SimState): Sight[];
}

export function createWatch(): Watch {
  let last = new Map<number, Last>();
  let scroll: number | null = null;
  let step: number | null = null;
  let stepped: number | null = null;
  return {
    look(state) {
      const sights: Sight[] = [];
      const now = new Map<number, Last>();
      const heart = heartNow(state);
      if (heart && step !== null && state.step - step > heart.at) sights.push({ type: 'heartbeat', who: null, at: { x: state.stage.scroll + VIEW.width / 2, y: 0, z: 0 } });
      step = state.step;
      for (const f of state.fighters) {
        const { action } = f;
        const attack = attackOf(f);
        const is: Last = { action, kind: action.kind, attack: attack?.def.id ?? null, step: action.step, at: attack?.at ?? 0, y: f.y, x: f.x, gait: f.memory.gait ?? 0 };
        now.set(f.id, is);
        const was = last.get(f.id);
        // Seen for the first time, it did whatever it is doing before.
        if (was) see(f, was, is, attack?.def ?? null, sights);
        if (was && action.kind === 'dead' && action.step > action.length && fighters.get(f.def).falls?.stays) lie(state, f, was, sights);
      }
      last = now;
      const lure = lureNow(state);
      if (lure && state.step % LURE.every === LURE.out + LURE.waits) sights.push({ type: 'lured', at: { x: lure.x, y: lure.y, z: lure.z } });
      const { id, scroll: here } = state.stage;
      const from = scroll ?? here;
      if (stages.get(id).horns?.some((x) => from < x && here >= x)) sights.push({ type: 'farHorn', at: { x: here + VIEW.width, y: 0, z: 0 } });
      scroll = here;
      const far = tremorNow(state);
      const was = stepped;
      stepped = state.step;
      if (far && was !== null && state.step > was) {
        const before = far.since - (state.step - was);
        for (const { at, size } of stages.get(state.stage.id).tremors!.falls) if (before < at && far.since >= at) sights.push({ type: 'tremor', size, at: { x: state.stage.scroll + VIEW.width / 2, y: 0, z: 0 } });
      }
      return sights;
    },
  };
}

function lie(state: SimState, f: Fighter, was: Last, sights: Sight[]): void {
  const { step } = f.action;
  const exit = stages.get(state.stage.id).exit?.x ?? f.x;
  const elves = state.fighters.filter((e) => e.team !== f.team);
  const near = Math.max(0, Math.min(1, 1 - (exit - Math.max(...elves.map((e) => e.x), -1e9)) / HEARS));
  const one = { who: f.id, team: f.team, at: { x: exit, y: 60, z: f.z }, near };
  const passed = (every: number) => Math.floor(step / every) > Math.floor(was.step / every);
  if (passed(LIES.breath)) sights.push({ ...one, type: 'breath' });
  if (near > 0 && passed(LIES.heart)) sights.push({ ...one, type: 'heart' });
}

function see(f: Fighter, was: Last, is: Last, attack: AttackDef | null, sights: Sight[]): void {
  const { action } = f;
  const def = fighters.get(f.def);
  const heavy = def.size.height >= GIANT;
  const one = { who: f.id, team: f.team, at: { x: f.x, y: f.y, z: f.z } };
  // A whirl that goes round again is a new blow.
  const same = is.step >= was.step && (was.action === action || (was.kind === is.kind && was.attack === is.attack));
  const before = same ? was.step : -1;

  if (attack) {
    const from = same ? was.at : -1;
    const passed = (step: number) => from < step && is.at >= step;
    const blows = new Map<number, number>();
    for (const s of attack.spans) blows.set(s.blow ?? 0, Math.min(blows.get(s.blow ?? 0) ?? Infinity, s.from));
    for (const [blow, at] of blows) {
      if (passed(Math.max(0, at - LEAD))) sights.push({ ...one, type: 'swing', attack, weapon: f.weapon, size: sizeOf(attack), dir: f.facing });
      const slam = passed(at) ? slamOf(attack, blow) : null;
      // A giant's foot strikes where the foot is.
      const part = f.parts.find((p) => p.id === attack.spans.find((s) => (s.blow ?? 0) === blow)?.part);
      if (slam) sights.push({ ...one, type: 'slam', size: slam.size, dir: f.facing, at: { x: f.x + f.facing * (slam.ahead + (part?.x ?? 0)), y: 0, z: f.z + (part?.z ?? 0) } });
    }
  }
  if (action.kind === 'move' || (action.kind === 'enter' && (action.from === 'left' || action.from === 'right'))) {
    // As `stride` in `render/rig/motion.ts`: a step is about half the height of whoever takes it.
    const { strides } = def;
    // One who goes by strides of his own puts a foot down each time he has gone so far.
    const passed = strides && Math.floor(f.x / strides) !== Math.floor(was.x / strides);
    const speed = Math.max(0.5, Math.hypot(f.vx, f.vz * 1.4));
    const steps = (step: number) => Math.floor((step * speed * 2) / def.size.height);
    if (strides ? passed : steps(is.step) > steps(Math.max(0, before))) sights.push({ ...one, type: 'footfall', heavy });
  }
  if (action.kind === 'roar') for (const [i, at] of (def.roar?.rips ?? []).entries()) if (before < at && is.step >= at) sights.push({ ...one, type: 'ripped', size: i === def.roar!.rips!.length - 1 ? 1 : 0.6, at: { x: f.x + (i === def.roar!.rips!.length - 1 ? 0 : (i % 2 ? 1 : -1) * (i < 2 ? 130 : 70)), y: 0, z: 58 } });
  if (def.mount) {
    // As `foot` in `render/rig/horse.ts`: at a trot two feet come down together, at a gallop one after another.
    const hard = action.kind === 'attack';
    const beats = (gait: number) => (hard ? [0, 0.12, 0.5] : [0, 0.5]).reduce((sum, at) => sum + Math.floor(gait - at + 1), 0);
    if (beats(is.gait) > beats(was.gait)) sights.push({ ...one, type: 'hoof', hard });
  }
  if (action.kind === 'enter' && action.from === 'gate') {
    const steps = (step: number) => Math.floor(Math.min(ENTRANCE.walks, Math.max(0, step - ENTRANCE.opens)) / GATE_STRIDE);
    if (steps(is.step) > steps(Math.max(0, before))) sights.push({ ...one, type: 'footfall', heavy });
  }
  if (action.kind === 'enter' && action.from === 'above') {
    for (const [at, id] of [[DESCENT.far, 'far-foot'], [DESCENT.near, 'near-foot']] as const) {
      const foot = f.parts.find((p) => p.id === id);
      if (foot && before < at && is.step >= at) sights.push({ ...one, type: 'landed', heavy, knocked: false, at: { x: f.x + f.facing * foot.x, y: 0, z: f.z + foot.z } });
    }
  }
  if (action.kind === 'dead') for (const at of def.falls?.lands ?? []) if (before < at && is.step >= at) sights.push({ ...one, type: 'landed', heavy, knocked: false });
  if (was.y > 0 && is.y === 0) sights.push({ ...one, type: 'landed', heavy, knocked: action.kind !== 'enter' });
  if (action.kind === 'pile' && action.rises) {
    const left = PILES.knits - is.step;
    const stirs = (step: number) => Math.floor((step - (PILES.knits - STIRS.from)) / STIRS.every);
    if (left <= STIRS.from && left > 0 && stirs(is.step) > stirs(Math.max(0, before))) sights.push({ ...one, type: 'stirred', near: 1 - left / STIRS.from });
  }
}
