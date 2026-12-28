// The picture shakes, and those in a blow shake with it.
import { sizeOf } from '../../data/blows';
import { fighters } from '../../data/fighters';
import { patches } from '../../data/patches';
import type { SimEventOf } from '../../sim/types';
import type { Layer } from '../types';
import { markOf } from './marks';
import type { Pulse } from './pulse';

/** The most the picture moves, along the road and up and down, in pixels. */
export const MOST_SHAKE = { x: 7, y: 5 };

/** How many pixels a blow shakes the picture by, from the steps the game holds still for it. */
export const shakeOf = (hold: number, option: number): number => Math.min(MOST_SHAKE.x, Math.max(0, hold - 1) * 0.5) * option;

/** The same for a blow that strikes the road, by its size, 0 to 1. */
export const quakeOf = (size: number, option: number): number => (size < 0.4 ? 0 : 1 + 4 * size) * option;

/** What is left of a shake after each step. */
const FADES = 0.87;

/** Steps since landing, to pixels off the ground: two hops, the second smaller. */
export function bounceOf(step: number): number {
  const hop = (from: number, long: number, high: number) => (step >= from && step < from + long ? 4 * high * ((step - from) / long) * (1 - (step - from) / long) : 0);
  return Math.round(hop(0, 13, 6) + hop(13, 8, 2));
}

export function createShake(pulse: Pulse): Layer {
  let now = 0;
  /** The way of the last blow: the picture is thrown that way first. */
  let dir = 1;
  let age = 0;
  let blow: { step: number; hold: number; by: Set<number>; whom: Set<number>; struck: boolean; drawn: number } | null = null;
  const landed = new Map<number, number>();
  /** Which part of a boss was hit last. */
  const parts = new Map<number, string>();
  const shake = (by: number, way = dir) => {
    if (by < now) return;
    [now, dir, age] = [by, way, 0];
  };
  return {
    update({ state, events, options, camera, marks }) {
      age += pulse.steps;
      now *= FADES ** pulse.steps;

      const hits = events.filter((e): e is SimEventOf<'hit' | 'guarded'> => e.type === 'hit' || e.type === 'guarded');
      if (hits.length) {
        const hold = Math.max(...hits.map((e) => (e.type === 'hit' ? e.hold : 2)));
        blow = { step: state.step, hold, by: new Set(hits.flatMap((e) => e.who ?? [])), whom: new Set(hits.map((e) => e.whom)), struck: hits.some((e) => e.type === 'hit'), drawn: 0 };
        for (const e of hits) if (e.type === 'hit' && e.part !== null) parts.set(e.whom, e.part);
      }
      for (const e of events) {
        if (e.type === 'hit') shake(shakeOf(e.hold, options.shake), e.dir);
        if (e.type === 'roared') shake(4 * options.shake);
        if (e.type === 'bossPhase') shake(6 * options.shake);
        if (e.type === 'thingHit' || e.type === 'thingBroken') shake(1.5 * options.shake);
        if (e.type === 'powerCast') shake(3 * options.shake);
        if (e.type === 'partCame') shake((e.part === 'hollow' ? 2.4 : 5.5) * options.shake);
        if (e.type === 'missileSentBack') shake(2.6 * options.shake, e.dir);
        if (e.type === 'rammed' || e.type === 'partBroken') shake(6 * options.shake);
        if (e.type === 'patchLit') shake(quakeOf(sizeOf(patches.get(e.patch)), options.shake));
      }
      for (const s of pulse.sights) {
        if (s.type === 'tremor') shake(3.2 * s.size * options.shake);
        if (s.type === 'slam') shake(quakeOf(s.size, options.shake));
        if (s.type === 'landed' && s.heavy) shake((fighters.get(state.fighters.find((f) => f.id === s.who)?.def ?? 'elf').bodiless ? 7 : 5) * options.shake);
        if (s.type === 'breath') shake(1.4 * options.shake);
        if (s.type === 'footfall' && s.heavy) shake((fighters.get(state.fighters.find((f) => f.id === s.who)?.def ?? 'elf').strides ? 3.4 : 1.2) * options.shake);
        if (s.type === 'ripped') shake((2.5 + 4 * s.size) * options.shake);
        if (s.type === 'landed' && s.knocked) landed.set(s.who, state.step);
      }

      const swing = Math.cos(age * 1.9);
      camera.shakeX = Math.round(dir * swing * now);
      camera.shakeY = Math.round(Math.sin(age * 2.7 + 0.6) * Math.min(MOST_SHAKE.y, now * 0.6));

      if (blow && state.hold > 0) {
        const side = Math.floor(state.step / 2) % 2 ? 1 : -1;
        for (const id of blow.whom) markOf(marks, id).aside = side * (blow.hold >= 5 ? 2 : 1);
        for (const id of blow.by) if (blow.hold >= 5) markOf(marks, id).aside = -side;
      }
      // One step long, and only for the first frames of a picture that is held still.
      if (blow?.struck && state.step === blow.step && blow.drawn++ < 3 && !options.lessFlashing) for (const id of blow.whom) Object.assign(markOf(marks, id), { flash: true, part: parts.get(id) ?? null });

      for (const [id, since] of landed) {
        const f = state.fighters.find((each) => each.id === id);
        if (!f || (f.action.kind !== 'down' && f.action.kind !== 'dead') || state.step - since > 21) landed.delete(id);
        else markOf(marks, id).up = bounceOf(state.step - since);
      }
    },
    draw() {},
  };
}
