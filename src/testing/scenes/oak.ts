// Harrowroot: asleep before the screen locks, waking, each thing he does, the pods and what is said of them, the moment he
// tears his roots out and walks, and how he sleeps again. And the gift he leaves.
import { attacks } from '../../data/attacks';
import { fighters } from '../../data/fighters';
import { OAK } from '../../data/fighters/harrowroot';
import { patches } from '../../data/patches';
import { stages } from '../../data/stages';
import { throwMissile } from '../../sim';
import { worldOf } from '../../sim/create';
import { beginAttack } from '../../sim/fighter';
import { partOf } from '../../sim/parts';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Fighter } from '../../sim/types';
import type { Scene } from './types';

const wood = stages.get('thornwood');
const last = wood.encounters.at(-1)!;
const def = fighters.get('harrowroot');
const rules = (w: TestWorld) => worldOf(w.state, w.events);

/** Before him, so many steps after the screen has locked. */
export function under(steps: number, players = 1, difficulty = 'knight'): TestWorld {
  const w = makeWorld({ stage: wood.id, beacon: 'oak', difficulty, players });
  w.state.stage.scroll = last.at;
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: last.at + 140 - i * 50, z: 26 - i * 12 }));
  return w.run(steps);
}
export const oakOf = (w: TestWorld): Fighter => w.state.fighters.find((f) => f.def === 'harrowroot')!;
/** Awake, doing only what he is told. `walks` is his second phase. */
export function awake(does: (oak: Fighter, w: TestWorld) => void, { players = 1, walks = false } = {}): TestWorld {
  const w = under(OAK.wakes.steps + 4, players);
  const f = oakOf(w);
  Object.assign(f, { mind: null, target: w.elf().id, action: { kind: 'idle', step: 0 }, ...(walks ? { phase: 2, health: Math.round(f.maxHealth * 0.45) } : {}) });
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: last.at + 140 - i * 60, z: 26 - i * 12, facing: 1, vx: 0, health: 100, action: { kind: 'idle', step: 0 } }));
  w.run(2);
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
const does = (id: string, move: string, runs: number, more: (f: Fighter, w: TestWorld) => void = () => {}, walks = false): Scene =>
  after(id, runs, () => awake((f, w) => {
    more(f, w);
    beginAttack(rules(w), f, move, 'own');
  }, { walks }));
const known = (f: Fighter) => Object.assign(f.memory, { sent: 9, sags: 3, lifts: 3 });
/** A pod that has come down beside the elf. */
const lying = (w: TestWorld, f: Fighter, ahead: number, left: number) => {
  const m = throwMissile(rules(w), 'pod', { from: { x: w.elf().x + ahead, y: 12, z: w.elf().z }, to: { x: w.elf().x + ahead, z: w.elf().z }, by: f });
  Object.assign(m, { vx: 0, vy: 0, vz: 0, y: 10, left });
};
const hitsPod = (health: number, runs: number) => () => {
  const w = awake((f, w) => {
    partOf(f, 'crack').health = health;
    if (health < OAK.pods * OAK.each) f.memory.sent = OAK.pods - health / OAK.each;
    lying(w, f, 26, 90);
  });
  w.press({ light: true }).until('missileSentBack');
  return w.run(runs);
};
const fells = (walks: boolean) => () => awake((f, w) => {
  known(f);
  Object.assign(f, { health: 0, action: { kind: 'dead', step: 0, length: def.falls!.steps } });
  f.parts.forEach((p) => (p.there = false));
  w.events.push({ type: 'died', who: f.id, def: f.def, team: f.team, by: w.elf().id, kind: 'cut', forGood: false, at: { x: f.x, y: 0, z: f.z }, dir: 1 });
}, { walks });
const windup = (id: string) => attacks.get(id).windup;
const { wakes } = OAK;
const { comes } = def.stoops!;
const rips = def.roar!.rips!;

export const oak: Scene[] = [
  after('oak-asleep', 1, () => {
    const w = under(0);
    w.state.stage.scroll = last.at - 120;
    w.elf().x = last.at + 60;
    return w;
  }),
  ...[wakes.stirs + 20, wakes.lights + 10, wakes.shouts + 8].map((steps, i) => after(`oak-wakes-${i + 1}`, steps, () => under(0))),
  after('oak-stands', 20, () => awake(known)),
  does('oak-shakes', 'harrowroot.pods', windup('harrowroot.pods') - 5, known),
  does('oak-throws', 'harrowroot.pods', windup('harrowroot.pods') + 76),
  after('oak-pod-lies', 8, () => awake((f, w) => lying(w, f, 34, 60))),
  after('oak-pod-back-1', 1, hitsPod(90, 5)),
  after('oak-pod-back-2', 1, hitsPod(90, 15)),
  after('oak-pod-lands', 1, hitsPod(60, 38)),
  after('oak-pod-opens', 12, () => awake((f, w) => (known(f), lying(w, f, 70, 1)))),
  does('oak-roots', 'harrowroot.roots', windup('harrowroot.roots') + 48, known),
  // Out from under it just in time.
  after('oak-roots-up', 1, () => {
    const w = awake((f, w) => (known(f), beginAttack(rules(w), f, 'harrowroot.roots', 'own')));
    return w.run(windup('harrowroot.roots') + 6).hold({ moveX: 1 }, patches.get('harrowroot.root').warns);
  }),
  does('oak-branch', 'harrowroot.branch-left', 78, known),
  does('oak-branch-sweeps', 'harrowroot.branch-left', 24 + OAK.bough + 20, known),
  after('oak-sags-1', 1, hitsPod(30, 44)),
  after('oak-sags-2', 1, hitsPod(30, 30 + comes + 60)),
  after('oak-hurt', 1, () => {
    const w = hitsPod(30, 30 + comes + 40)();
    known(oakOf(w));
    Object.assign(w.elf(), { x: oakOf(w).x - 34, z: 40 });
    w.events.length = 0;
    w.press({ light: true }).until('hit');
    return w;
  }),
  ...[rips[0] + 5, rips[2] + 6, rips[4] - 4, rips[4] + 10, def.roar!.at + 34].map((steps, i) => after(`oak-tears-${i + 1}`, steps, () => awake((f) => {
    known(f);
    f.health = Math.floor(f.maxHealth * 0.5) - 1;
  }))),
  after('oak-walks', 90, () => awake((f, w) => {
    known(f);
    f.mind = 'harrowroot';
    f.turn = { mine: false, left: 1e4 };
    w.elf().x = last.at + 90;
  }, { walks: true })),
  does('oak-stamp', 'harrowroot.stamp-left', windup('harrowroot.stamp-left') - 22, (f) => Object.assign(f.memory, { sent: 9, sags: 3 }), true),
  does('oak-stamp-lands', 'harrowroot.stamp-left', windup('harrowroot.stamp-left') + 5, (f, w) => (known(f), Object.assign(w.elf(), { x: last.at + 90, health: 1e4 })), true),
  after('oak-two', 30, () => awake((f, w) => {
    known(f);
    lying(w, f, 60, 100);
    lying(w, f, -40, 30);
  }, { players: 2 })),
  ...[16, 60, 110, 230].map((steps, i) => after(`oak-sleeps-${i + 1}`, steps, fells(true))),
  after('oak-sleeps-phase-1', 230, fells(false)),
  // Root, at work on somebody.
  after('root-holds', 24, () => {
    const w = makeWorld({ players: [{ name: 'A', cls: 'cleric', gifts: { twinhead: ['root'] } }] });
    w.put('blade', { ahead: 30, mind: null, health: 500 });
    w.put('emberling', { ahead: 72, beside: 4, mind: null, health: 500 });
    w.strike('twinhead.slam').until('rooted');
    w.elf().x -= 36;
    return w;
  }),
  // For `pnpm speed`: he walks, pods come, and there are two of them and what has come out of the last.
  after('speed-oak', 1, () => {
    const w = awake((f) => {
      known(f);
      Object.assign(f, { mind: 'harrowroot', health: 3e5, maxHealth: 5e5 });
    }, { players: 2, walks: true });
    for (const ahead of [-60, 60, 110, 170]) w.put(OAK.hatch.fighter, { ahead, health: 9000 });
    for (const i of [0, 1]) Object.assign(w.elf(i), { health: 1e6, maxHealth: 1e6 });
    return w;
  }),
];
