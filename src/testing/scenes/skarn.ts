// Skarn: a still of each thing he does, and moments of his coming, his fall and the way into his mouth.
import { attacks } from '../../data/attacks';
import { DESCENT } from '../../data/crowd';
import { fighters } from '../../data/fighters';
import { SKARN } from '../../data/fighters/skarn';
import { patches } from '../../data/patches';
import { stages } from '../../data/stages';
import { beginAttack } from '../../sim/fighter';
import { worldOf } from '../../sim/create';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Fighter } from '../../sim/types';
import type { Scene } from './types';

const beach = stages.get('mountain-arena');
const last = beach.encounters.at(-1)!;

/** On the beach so many steps after the screen has locked. */
function under(steps: number, players = 1): TestWorld {
  const w = makeWorld({ stage: beach.id, beacon: 'smoke', difficulty: 'knight', players });
  w.state.stage.scroll = last.at;
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: last.at + 130 - i * 40, z: 30 - i * 12 }));
  return w.run(steps);
}
const skarnOf = (w: TestWorld): Fighter => w.state.fighters.find((f) => f.def === 'skarn')!;
/** Past his entrance, he only standing there. */
function fighting(does: (skarn: Fighter, w: TestWorld) => void, players = 1): TestWorld {
  const w = under(DESCENT.steps + 6, players);
  const f = skarnOf(w);
  Object.assign(f, { mind: null, target: w.elf().id, action: { kind: 'idle', step: 0 } });
  f.parts[0].there = true;
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: last.at + 160 - i * 60, z: 30 - i * 14, facing: 1, vx: 0, action: { kind: 'idle', step: 0 } }));
  w.events.length = 0;
  does(f, w);
  return w;
}
const after = (id: string, runs: number, make: () => TestWorld): Scene => ({
  id,
  make() {
    const w = make();
    return { phase: 'stage', state: w.state, events: w.events, runs, waits: 1 };
  },
});
const does = (id: string, move: string, runs: number, more: (f: Fighter, w: TestWorld) => void = () => {}): Scene =>
  after(id, runs, () => fighting((f, w) => {
    more(f, w);
    beginAttack(worldOf(w.state, w.events), f, move, 'own');
  }));
/** One foot nearly gone, and the elf beside it. */
const giving = (f: Fighter, w: TestWorld) => {
  f.parts[0].health = 1;
  Object.assign(w.elf(), { x: f.x - f.parts[0].x - 60, z: f.z + f.parts[0].z });
};
const fells = (f: Fighter, w: TestWorld) => {
  Object.assign(f, { health: 0, action: { kind: 'dead', step: 0, length: fighters.get('skarn').falls!.steps } });
  f.parts.forEach((p) => (p.there = false));
  w.events.push({ type: 'died', who: f.id, def: f.def, team: f.team, by: w.elf().id, kind: 'cut', forGood: false, at: { x: f.x, y: 0, z: f.z }, dir: 1 });
};
/** On the way in, so far before the exit. */
const walking = (before: number, players = 1) => () => {
  const w = fighting(fells, players);
  const { x } = beach.exit!;
  Object.assign(skarnOf(w).action, { step: 600 });
  Object.assign(w.state.stage, { scroll: Math.min(beach.length - 480, x - before - 230), locked: false, encounter: null, cleared: beach.encounters.map((e) => e.id), quiet: 300 });
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: x - before - i * 34, z: 34 - i * 16 }));
  w.events.length = 0;
  return w;
};
const { comes } = SKARN.stoop;
const at = (id: string) => attacks.get(id).windup;

export const skarn: Scene[] = [
  after('skarn-comes-1', DESCENT.fire + 2, () => under(0)),
  after('skarn-comes-2', DESCENT.near - 14, () => under(0)),
  after('skarn-comes-3', DESCENT.near + 3, () => under(0)),
  after('skarn-comes-4', DESCENT.shouts + 14, () => under(0)),
  after('skarn-stands', 20, () => fighting(() => {})),
  after('skarn-hurt', 20, () => fighting((f) => (f.parts[0].health = 40))),
  does('skarn-stamp', 'skarn.stamp-near', at('skarn.stamp-near') - 12),
  does('skarn-stamp-lands', 'skarn.stamp-near', at('skarn.stamp-near') + 5, (_, w) => Object.assign(w.elf(), { x: last.at + 90 })),
  does('skarn-stamp-far', 'skarn.stamp-far', at('skarn.stamp-far') + 20, (f, w) => {
    f.parts[0].warded = true;
    f.parts[1].warded = false;
    Object.assign(w.elf(), { x: last.at + 90, z: 44 });
  }),
  does('skarn-sweep', 'skarn.sweep', at('skarn.sweep') - 4),
  does('skarn-sweep-lands', 'skarn.sweep', at('skarn.sweep') + patches.get('skarn.tail').warns + 34),
  does('skarn-chase', 'skarn.chase', at('skarn.chase') + patches.get('skarn.fire').warns + 5),
  does('skarn-rows', 'skarn.rows', at('skarn.rows') + patches.get('skarn.fire').warns - 12),
  does('skarn-rows-lands', 'skarn.rows', at('skarn.rows') + patches.get('skarn.fire').warns + 4),
  does('skarn-line', 'skarn.line-1', at('skarn.line-1') + patches.get('skarn.line').warns + 50),
  does('skarn-lines', 'skarn.lines-0', at('skarn.lines-0') + 150, (f) => (f.phase = 2)),
  ...[24, comes + 2, comes + 70].map((steps, i) => after(`skarn-stoops-${i + 1}`, steps, () => {
    const w = fighting(giving);
    w.press({ light: true }).until('partBroken');
    return w;
  })),
  after('skarn-calls', 130, () => fighting((f) => Object.assign(f, { health: f.maxHealth / 2 - 1 }), 2)),
  ...[30, 84, 128, 153, 210, 320].map((steps, i) => after(`skarn-falls-${i + 1}`, steps, () => fighting(fells))),
  after('skarn-mouth-1', 30, walking(330)),
  after('skarn-mouth-2', 30, walking(170, 2)),
  after('skarn-mouth-3', 30, walking(70)),
  after('skarn-speed', 1, () => {
    const w = under(DESCENT.steps, 2);
    for (const i of [0, 1]) Object.assign(w.elf(i), { health: 1e6, maxHealth: 1e6 });
    Object.assign(skarnOf(w), { phase: 2, health: 1e6, maxHealth: 1e6 });
    return w;
  }),
];
