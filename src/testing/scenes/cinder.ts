import { stages } from '../../data/stages';
import { ROAD } from '../../data/tuning';
import { step } from '../../sim';
import { NO_INPUT } from '../../core/types';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Scene } from './types';

/** The screen at a place on the road, with whoever ought to be there and nobody else. */
export function at(scroll: number, players = 1, road = stages.get('cinder-road')): TestWorld {
  const w = makeWorld({ stage: road.id, players, difficulty: 'squire' });
  const { stage } = w.state;
  stage.scroll = scroll;
  stage.cleared = road.encounters.filter((e) => e.at < scroll).map((e) => e.id);
  stage.lit = road.beacons.filter((b) => b.x < scroll).map((b) => b.id);
  w.state.fighters = w.state.fighters.filter((f) => f.team === 'elves' || f.x > scroll);
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: scroll + 190 - i * 50, z: 34 - i * 14 }));
  return w;
}

const road = stages.get('cinder-road');
export const scene = (id: string, make: () => TestWorld): Scene => ({ id, make: () => ({ phase: 'stage', state: make().state }) });

/** For `pnpm speed`: two elves that cannot be felled, in the largest crowd there is, and its encounter still to come. */
export const crush = (scroll: number, foes: string[], on = road): TestWorld => {
  const w = at(scroll, 2, on);
  foes.forEach((def, i) => w.put(def, { ahead: (i % 2 ? 1 : -1) * (40 + i * 18), beside: (i % 3) * 14 - 14, health: 400 }));
  for (const i of [0, 1]) Object.assign(w.elf(i), { health: 1e6, maxHealth: 1e6 });
  for (const slot of w.state.players) slot.meter = 100;
  return w;
};

export const meet = (w: TestWorld, foes: Array<[def: string, ahead: number, beside: number]>): TestWorld => {
  for (const [def, ahead, beside] of foes) w.put(def, { ahead, beside, mind: null });
  return w;
};

/** Each part of the Cinder Road, and what can stand on it. */
export const cinder: Scene[] = [
  scene('road-1-edge', () => at(0)),
  scene('road-1-dummy', () => at(520)),
  scene('road-1-two', () => at(560, 2)),
  // One runs ahead and the other does not follow.
  scene('road-1-apart', () => {
    const w = at(300, 2);
    w.elf(0).x = 300 + 466;
    w.elf(1).x = 300 + 14;
    return w;
  }),
  scene('road-2-houses', () => meet(at(1400), [['knifer', 60, -8], ['knifer', 110, 22], ['knifer', -80, 12]])),
  scene('road-2-lane', () => at(1900)),
  scene('road-3-well', () => meet(at(2430), [['blade', 80, 0]])),
  scene('road-4-cold', () => {
    const w = at(3400);
    w.elf().x = 3615;
    return w;
  }),
  scene('road-4-lit', () => {
    const w = at(3400, 2);
    Object.assign(w.elf(), { x: 3615, z: 34 });
    step(w.state, [{ ...NO_INPUT, light: true }, NO_INPUT]);
    return w;
  }),
  scene('road-5-mill', () => meet(at(4520), [['blade', 70, -10], ['knifer', 120, 20], ['knifer', -70, 6], ['blade', -120, -18]])),
  scene('speed-mill', () => crush(road.encounters.find((e) => e.id === 'mill')!.at, ['blade', 'knifer', 'blade', 'knifer'])),
  scene('speed-gate', () => crush(road.length - 480, ['blade', 'knifer'])),
  scene('road-6-far', () => at(5200)),
  scene('road-6-near', () => at(5900)),
  scene('road-7-gate', () => meet(at(road.length - 480), [['grusk', 110, 0], ['blade', 60, 24], ['blade', 170, -20], ['knifer', -70, 0]])),
  scene('road-raise', () => {
    const w = at(2100, 2);
    w.elf(1).action = { kind: 'dead', step: 60, length: 50 };
    Object.assign(w.elf(1), { x: w.elf().x + 20, z: w.elf().z - 6, health: 0 });
    Object.assign(w.state.players[1], { fallen: true, raising: 0.6 });
    w.state.pickups = (['sparks', 'flask', 'health'] as const).map((kind, i) => ({ id: 900 + i, kind, amount: 1, x: 2350 + i * 24, z: 20 + i * 6 }));
    w.state.flame = { x: 2160, z: ROAD.depth / 2, amount: 40 };
    return w;
  }),
];
