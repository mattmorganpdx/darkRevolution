// Grusk: a still of each move, and moments of the fight at the gate as the game plays it.
import { attacks } from '../../data/attacks';
import { ENTRANCE } from '../../data/crowd';
import { fighters } from '../../data/fighters';
import { stages } from '../../data/stages';
import { beginAttack } from '../../sim/fighter';
import { worldOf } from '../../sim/create';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Fighter } from '../../sim/types';
import type { Scene } from './types';

const road = stages.get('cinder-road');
const gate = road.encounters.at(-1)!;

/** The elf before the gate, so many steps after the screen has locked. */
function atGate(steps: number, players = 1): TestWorld {
  const w = makeWorld({ stage: road.id, beacon: 'gate', difficulty: 'knight', players });
  Object.assign(w.state.stage, { scroll: gate.at });
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: gate.at + 150 - i * 44, z: 30 - i * 12 }));
  return w.run(steps);
}

/** The game as it is after so many steps from there. */
const after = (id: string, steps: number, make: () => TestWorld): Scene => ({
  id,
  make() {
    const w = make();
    return { phase: 'stage', state: w.state, events: w.events, runs: steps, waits: 1 };
  },
});

/** Past his entrance, with his guard round the elf and only standing there, and he in the middle of something. */
function fighting(ahead: number, action: (grusk: Fighter, w: TestWorld) => void): TestWorld {
  const w = atGate(ENTRANCE.opens + ENTRANCE.walks + ENTRANCE.stands + 70);
  const grusk = w.state.fighters.find((f) => f.def === 'grusk')!;
  Object.assign(w.elf(), { x: gate.at + 190, z: 26, facing: 1, vx: 0, health: w.elf().maxHealth, action: { kind: 'idle', step: 0 } });
  Object.assign(grusk, { x: gate.at + 190 + ahead, z: 30, facing: -1, vx: 0 });
  const places = [[-90, 46], [110 + ahead, 10], [-60, 8]];
  w.state.fighters.filter((f) => f.team === 'crown' && f !== grusk).forEach((f, i) => Object.assign(f, { x: gate.at + 190 + places[i][0], z: places[i][1], y: 0, facing: places[i][0] < 0 ? 1 : -1, action: { kind: 'idle', step: 0 }, mind: null }));
  w.events.length = 0;
  action(grusk, w);
  return w;
}

/** One of his moves, so many steps after it can first hit; before, if less than 0. */
const strikes = (id: string, move: string, ahead: number, from: number, phase = 1): Scene => {
  const { windup } = attacks.get(move);
  return after(id, windup + from, () =>
    fighting(ahead, (f, w) => {
      f.phase = phase;
      beginAttack(worldOf(w.state, w.events), f, move, 'own');
      // On Knight's own time, whatever the phase.
      if (f.action.kind === 'attack') f.action.windup = windup;
    }),
  );
};

const bones = (w: TestWorld, step: number) => {
  for (const f of w.state.fighters) if (fighters.get(f.def).leavesPile) Object.assign(f, { health: 0, action: { kind: 'pile', step, length: 300, rises: false } });
};

const { roar } = fighters.get('grusk');

export const grusk: Scene[] = [
  after('grusk-gate-1', 34, () => atGate(0)),
  after('grusk-gate-2', ENTRANCE.opens + 28, () => atGate(0)),
  after('grusk-gate-3', ENTRANCE.opens + ENTRANCE.walks + ENTRANCE.shouts + 9, () => atGate(0)),
  strikes('grusk-sweep', 'grusk.sweep', 58, -10),
  strikes('grusk-sweep-lands', 'grusk.sweep', 58, 3),
  strikes('grusk-chop', 'grusk.chop', 74, -12),
  strikes('grusk-chop-lands', 'grusk.chop', 74, 5),
  strikes('grusk-charge', 'grusk.charge', 130, -12),
  strikes('grusk-charge-lands', 'grusk.charge', 130, 20),
  strikes('grusk-stamp', 'grusk.stamp', 40, -8),
  strikes('grusk-stamp-lands', 'grusk.stamp', 40, 5),
  strikes('grusk-sweeps', 'grusk.sweeps', 58, attacks.get('grusk.sweeps').spans[1].from - attacks.get('grusk.sweeps').windup + 1, 2),
  after('grusk-kneels', 60, () => fighting(50, (f) => void (f.action = { kind: 'stagger', step: 10, length: 190 }))),
  // His health is down to half, and his guard lies there.
  after('grusk-roars', roar!.at + 12, () =>
    fighting(60, (f, w) => {
      f.health = Math.floor(f.maxHealth / 2);
      bones(w, 100);
    }),
  ),
  ...[20, 60, 98, 128, 200].map((steps, i) =>
    after(`grusk-falls-${i + 1}`, steps, () =>
      fighting(118, (f, w) => {
        Object.assign(f, { health: 0, action: { kind: 'dead', step: 0, length: 600 } });
        bones(w, 0);
        w.events.push({ type: 'died', who: f.id, def: f.def, team: f.team, by: w.elf().id, kind: 'cut', forGood: false, at: { x: f.x, y: 0, z: f.z }, dir: 1 });
      }),
    ),
  ),
];
