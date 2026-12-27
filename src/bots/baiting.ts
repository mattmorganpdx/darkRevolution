// How bots lead a rider into a stone. They see what a person sees: the line on the road, the stones, the horse.
//
// Stand before a stone, on the side the horse will come from; wait until the line stays where it is; step off it.
import { NO_INPUT, type Axis, type InputFrame } from '../core/types';
import { fighters } from '../data/fighters';
import { ROAD, VIEW } from '../data/tuning';
import { attackOf, elfOf, isAlive, rocksOf } from '../sim';
import type { Fighter, SimState } from '../sim/types';
import { zAt } from '../sim/ways';
import { chanceOf } from './chance';

export interface Baiting {
  /** The share of charges for which he goes and stands before a stone. For the rest he only keeps off the line. */
  tries: number;
  /** The share of lines he is too slow to get off. */
  late: number;
  /** How far beside the right place he may stand, across the road. */
  sloppy: number;
}

/** How far before a stone to stand. */
const BEFORE = 44;
/** This far from the middle of the line, across the road, nothing of the horse comes. */
const OFF = 17;

export const horseOf = (state: SimState): Fighter | undefined => state.fighters.find((f) => fighters.get(f.def).mount);

/** What to do about a rider in the saddle, or a horse on its own. Null when there is something better to do. */
export function bait(state: SimState, player: number, { tries, late, sloppy }: Baiting, seed = 0): InputFrame | null {
  const me = elfOf(state, player);
  const horse = horseOf(state);
  if (!me || !horse) return null;
  const rider = state.fighters.find((f) => f.rides === horse.id && isAlive(f));
  const ridden = !!rider;
  const { action } = horse;
  const charging = action.kind === 'attack' && !!action.way;
  if (!ridden && !charging) return null;
  // One number for each charge, so that he keeps to what he has made up his mind to.
  const round = charging ? state.step - action.step : 0;
  const luck = (what: number) => chanceOf(what, round, me.id, seed);

  if (charging && action.way!.set) {
    const { def, at } = attackOf(horse)!;
    const passed = at >= def.windup && (horse.x - me.x) * horse.facing > 20;
    const { line, into } = action.way!;
    const stone = state.things.find((t) => t.id === into);
    // Beyond the stone it ends on nobody is in its way.
    if (passed || at > def.spans[0].to || (stone && (me.x - stone.x) * horse.facing > 0)) return ridden ? { ...NO_INPUT } : null;
    // It is as long as it is: what counts is where it is while it is beside him.
    const by = [0, 20, 40, 60].map((back) => me.z - zAt(line, me.x - horse.facing * back)).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
    if (Math.abs(by) >= OFF) return ridden ? { ...NO_INPUT } : null;
    if (luck(1) < late) return ridden ? { ...NO_INPUT } : null;
    const room = (way: number) => (way > 0 ? ROAD.depth - me.z : me.z) + way * by;
    const way: Axis = (by >= 0 ? 1 : -1) * (room(by >= 0 ? 1 : -1) >= OFF ? 1 : -1) as Axis;
    const near = Math.abs(horse.x - me.x) < 130 && at >= def.windup - 4;
    return { ...NO_INPUT, moveZ: way, roll: near && !state.players[player].last.roll };
  }
  if (!rider) return null;
  // Made up before the horn, and kept to until this charge is over.
  const ride = (rider.memory.at ?? 0) * 8 + (rider.memory.misses ?? 0);
  if (chanceOf(2, ride, me.id, seed) >= tries) return { ...NO_INPUT };
  return standBefore(state, me, horse, sloppy * (chanceOf(3, ride, me.id, seed) * 2 - 1));
}

/** Goes to the nearest place before a stone, and stands there. */
function standBefore({ stage, things }: SimState, me: Fighter, horse: Fighter, beside: number): InputFrame {
  const middle = stage.scroll + VIEW.width / 2;
  const { action } = horse;
  // It comes from the side it is on, or is on its way to.
  const from = action.kind === 'trot' ? action.line.at(-1)!.x : horse.x;
  const dir = from < middle ? 1 : -1;
  const places = rocksOf({ things } as SimState)
    .map((t) => ({ x: t.x - dir * BEFORE, z: t.z + beside }))
    .filter(({ x }) => x > stage.scroll + ROAD.margin + 6 && x < stage.scroll + VIEW.width - ROAD.margin - 6);
  if (!places.length) return { ...NO_INPUT };
  const far = (p: { x: number; z: number }) => Math.abs(p.x - me.x) + 1.6 * Math.abs(p.z - me.z);
  const { x, z } = places.reduce((a, b) => (far(b) < far(a) ? b : a));
  const to = (d: number, slack: number): Axis => (Math.abs(d) <= slack ? 0 : d < 0 ? -1 : 1);
  return { ...NO_INPUT, moveX: to(x - me.x, 4), moveZ: to(z - me.z, 2) };
}
