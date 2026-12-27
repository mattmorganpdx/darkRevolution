// What the later stages stand on, each at work in the yard: things that fly, ground that harms, rocks, parts, a ward, an
// exit. The worked examples for whoever builds with them; `?scene=ID&live` lets one go on.
import { stages } from '../../data/stages';
import { layPatch, throwMissile } from '../../sim';
import { worldOf } from '../../sim/create';
import { beginAttack } from '../../sim/fighter';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Fighter } from '../../sim/types';
import type { Scene } from './types';

/** The game as it is so many steps after `make` has set it up. */
const after = (id: string, runs: number, make: () => TestWorld): Scene => ({
  id,
  make() {
    const w = make();
    return { phase: 'stage', state: w.state, events: w.events, runs, waits: 1 };
  },
});
const rules = (w: TestWorld) => worldOf(w.state, w.events);
const stone = (w: TestWorld, x: number, z: number) => w.state.things.push({ id: w.state.nextId++, thing: 'stone', x, z, health: null, holds: null });
const attack = (w: TestWorld, f: Fighter, id: string) => beginAttack(rules(w), f, id, 'own');

/** The last screen of the shore, wherever its road ends, with all before it done. */
const last = () => {
  const { encounters, beacons } = stages.get('scorched-shore');
  const { at, id } = encounters.at(-1)!;
  return { at, id, done: { lit: beacons.map((b) => b.id), cleared: encounters.slice(0, -1).map((e) => e.id), hazards: (stages.get('scorched-shore').hazards ?? []).map(() => 1e9) } };
};

/** The elf at the left of the giant, on a screen that stays where it is. */
function giant(): { w: TestWorld; f: Fighter } {
  const w = makeWorld({ stage: 'mountain-arena', beacon: 'smoke' });
  Object.assign(w.state.stage, { scroll: 410, locked: true, encounter: { id: 'mountain', wave: 0, step: 999, come: 1, knit: 0 } });
  Object.assign(w.elf(), { x: 530, z: 24 });
  return { w, f: w.put('skarn', { x: 750, z: 32, facing: -1, mind: null }) };
}

export const ground: Scene[] = [
  // Two arrows, one of them about to end on a stone, and a gob on its way to where he stands.
  after('flying', 14, () => {
    const w = makeWorld();
    const { x, z } = w.elf();
    stone(w, x + 90, 50);
    w.put('dummy', { x: x + 230, z: 32, mind: null });
    throwMissile(rules(w), 'arrow', { from: { x: x + 190, y: 28, z: 50 }, dir: -1 });
    throwMissile(rules(w), 'arrow', { from: { x: x + 210, y: 28, z: 14 }, dir: -1 });
    throwMissile(rules(w), 'gob', { from: { x: x + 160, y: 50, z: 32 }, to: { x, z } });
    return w;
  }),
  after('flying-made', 62, () => {
    const w = makeWorld();
    attack(w, w.put('varn', { ahead: 170, mind: null, target: w.elf().id }), 'varn.lance');
    return w;
  }),
  // Everything that burns or breaks out of the road, one still warning.
  after('patches', 74, () => {
    const w = makeWorld();
    const { x } = w.elf();
    Object.assign(w.elf(), { x: x - 60, z: 32 });
    layPatch(rules(w), 'embers', { x: x + 10, z: 44 });
    layPatch(rules(w), 'skyfire', { x: x + 80, z: 30 });
    layPatch(rules(w), 'crawl', { x: x + 290, z: 32, dir: -1 });
    w.run(24);
    layPatch(rules(w), 'skyfire', { x: x + 150, z: 24 });
    return w;
  }),
  after('patches-shock', 16, () => {
    const w = makeWorld();
    layPatch(rules(w), 'shock', { x: w.elf().x + 110, z: 32 });
    return w;
  }),
  // He charges, and there is a stone in the way.
  after('rock', 74, () => {
    const w = makeWorld();
    const { x } = w.elf();
    Object.assign(w.elf(), { x: x - 40, z: 8 });
    stone(w, x + 20, 32);
    stone(w, x + 220, 46);
    attack(w, w.put('grusk', { x: x + 150, z: 32, mind: null }), 'grusk.charge');
    return w;
  }),
  // A blow that does nothing.
  after('warded', 2, () => {
    const w = makeWorld();
    w.put('varn', { ahead: 36, mind: null, warded: true });
    w.press({ light: true }).until('turned');
    w.events.splice(0, w.events.length, ...w.events.slice(-1));
    return w;
  }),
  after('parts', 1, () => giant().w),
  after('parts-stamp', 72, () => {
    const { w, f } = giant();
    attack(w, f, 'skarn.stamp-near');
    return w;
  }),
  after('parts-head', 60, () => {
    const { w, f } = giant();
    f.parts[0].health = 1;
    Object.assign(w.elf(), { x: 640, z: 18 });
    w.press({ light: true }).until('partBroken');
    return w;
  }),
  // The boss has fallen, and the road goes on to where it ends.
  after('exit', 30, () => {
    const w = makeWorld({ stage: 'scorched-shore', players: 2, beacon: 'smoke' });
    const { at, id, done } = last();
    Object.assign(w.state.stage, { scroll: at + 10, ...done, cleared: [...done.cleared, id] });
    w.state.players.forEach((_, i) => Object.assign(w.elf(i), { x: at + 240 - i * 50, z: 40 - i * 16 }));
    return w;
  }),
  ...(['barrow-moor', 'inside-the-mountain'] as const).map((id) =>
    after(`stage-${id}`, 1, () => {
      const w = makeWorld({ stage: id });
      Object.assign(w.state.stage, { scroll: 1000, lit: stages.get(id).beacons.slice(0, 1).map((b) => b.id), cleared: [stages.get(id).encounters[0].id], hazards: (stages.get(id).hazards ?? []).map(() => 1e9) });
      Object.assign(w.elf(), { x: 1230, z: 30 });
      w.put('knifer', { ahead: 60, mind: null });
      w.put('blade', { ahead: -70, beside: 14, mind: null });
      return w;
    }),
  ),
];
