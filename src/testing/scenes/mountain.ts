// Each part of the way through the beast, as it is walked, and the things that are new in it.
import { NO_INPUT } from '../../core/types';
import { HEART_CHAMBER, insideTheMountain as road } from '../../data/stages/inside-the-mountain';
import { THRONE } from '../../data/fighters/marrow-king';
import { difficulties } from '../../data/difficulties';
import { layPatch, step } from '../../sim';
import { worldOf } from '../../sim/create';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import { crush } from './cinder';
import type { Scene } from './types';

/** The screen at a place on the road, with nobody there but the players. Vents wait until they are told. */
function at(scroll: number, players = 1): TestWorld {
  const w = makeWorld({ stage: road.id, players, difficulty: difficulties.all[0].id });
  Object.assign(w.state.stage, {
    scroll,
    cleared: road.encounters.filter((e) => e.at < scroll).map((e) => e.id),
    lit: road.beacons.filter((b) => b.x < scroll + 240).map((b) => b.id),
    hazards: road.hazards!.map(() => 1e9),
  });
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: scroll + 200 - i * 60, z: 34 - i * 16 }));
  return w;
}
const scene = (id: string, make: () => TestWorld, runs = 0): Scene => ({
  id,
  make() {
    const w = make();
    return { phase: 'stage', state: w.state, events: w.events, runs, waits: 1 };
  },
});
const meet = (w: TestWorld, foes: Array<[def: string, ahead: number, beside: number]>): TestWorld => {
  for (const [def, ahead, beside] of foes) w.put(def, { ahead, beside, mind: null });
  return w;
};
/** An encounter as it is so many steps after it began, with an elf who only stands there and cannot be felled. */
const fight = (id: string, steps: number, players = 1): TestWorld => {
  const w = at(road.encounters.find((e) => e.id === id)!.at, players);
  w.state.fighters.forEach((f) => Object.assign(f, { health: 1e4, maxHealth: 1e4 }));
  return w.run(steps);
};
const lay = (w: TestWorld, patch: string, steps: number): TestWorld => {
  const seen = road.hazards!.filter((h) => h.patch === patch && h.x! > w.state.stage.scroll && h.x! < w.state.stage.scroll + 480);
  seen.forEach((h, i) => (w.run(i ? 40 : 0), layPatch(worldOf(w.state, w.events), patch, { x: h.x!, z: h.z! })));
  return w.run(steps);
};

export const mountain: Scene[] = [
  scene('mountain-1-jaw', () => at(0)),
  scene('mountain-1-bound', () => at(500)),
  scene('mountain-2-throat', () => meet(at(1300, 2), [['emberling', 70, 0], ['marrowbound', 130, 10]])),
  scene('mountain-3-ribs', () => meet(at(2320), [['marrowbound', 110, 6], ['blade', -90, 10]])),
  scene('mountain-4-spine', () => at(3400, 2)),
  scene('mountain-4-fight', () => fight('spine', 260)),
  scene('mountain-5-furnace', () => lay(at(4400), 'vent', 64)),
  scene('mountain-6-chain', () => at(4980)),
  scene('mountain-6-breath', () => lay(at(5080), 'breath', 110)),
  scene('mountain-6-cut', () => {
    const w = at(5040);
    Object.assign(w.elf(), { x: 5150 });
    for (let i = 0; i < 400 && w.state.things.some((t) => t.place === 'first-mouth'); i++) step(w.state, [{ ...NO_INPUT, light: i % 16 < 8 }, NO_INPUT]);
    return w.run(20);
  }),
  scene('mountain-6-fight', () => lay(fight('bellows', 200, 2), 'breath', 100)),
  // For `pnpm speed`: at the bellows, with a mouth and its chain.
  scene('speed-mountain', () => crush(road.encounters.find((e) => e.id === 'bellows')!.at, ['marrowbound', 'blade', 'emberling', 'pikeman', 'knifer'], road)),
  scene('mountain-7-vein', () => fight('vein', 230, 2)),
  scene('mountain-8-heart', () => at(HEART_CHAMBER.from - 60)),
  // As he sits there, and with the walls breathing for him.
  scene('mountain-8-king', () => fight('heart', THRONE.enters + 30)),
  scene('mountain-8-king-pulls', () => {
    const w = fight('heart', THRONE.enters + 4, 2);
    const king = w.state.fighters.find((f) => f.def === 'marrow-king')!;
    Object.assign(king, { mind: null });
    const { from } = HEART_CHAMBER;
    w.state.patches = [];
    layPatch(worldOf(w.state, w.events), 'hall-fire', { x: from + 390, z: 32 });
    return w.run(130);
  }),
];
