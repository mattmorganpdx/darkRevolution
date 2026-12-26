// Grusk: a still of each move, and moments of the fight at the gate as the game plays it.
import { attacks } from '../../data/attacks';
import { ENTRANCE } from '../../data/crowd';
import { fighters } from '../../data/fighters';
import { stages } from '../../data/stages';
import { beginAttack } from '../../sim/fighter';
import { worldOf } from '../../sim/create';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Action, Fighter } from '../../sim/types';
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

const still = (id: string, w: () => TestWorld, tail = 1): Scene => ({
  id,
  make() {
    const world = w();
    return { phase: 'stage', state: world.state, events: world.events.slice(-tail) };
  },
});

const bossOf = (w: TestWorld): Fighter => w.state.fighters.find((f) => f.def === 'grusk')!;

/** Past his entrance, with his guard round the elf, and he in the middle of something. */
function fighting(ahead: number, action: (grusk: Fighter, w: TestWorld) => void, more = 0): TestWorld {
  const w = atGate(ENTRANCE.opens + ENTRANCE.walks + ENTRANCE.stands + 70);
  const grusk = bossOf(w);
  Object.assign(w.elf(), { x: gate.at + 190, z: 26, facing: 1, vx: 0, health: w.elf().maxHealth, action: { kind: 'idle', step: 0 } });
  Object.assign(grusk, { x: gate.at + 190 + ahead, z: 30, facing: -1, vx: 0 });
  const places = [[-90, 46], [110 + ahead, 10], [-60, 8]];
  w.state.fighters.filter((f) => f.team === 'crown' && f !== grusk).forEach((f, i) => Object.assign(f, { x: gate.at + 190 + places[i][0], z: places[i][1], y: 0, facing: places[i][0] < 0 ? 1 : -1, action: { kind: 'idle', step: 0 }, turn: { mine: false, left: 999 } }));
  action(grusk, w);
  return w.run(more);
}

const strikes = (id: string, ahead: number, at: (windup: number) => number, phase = 1) =>
  fighting(ahead, (f, w) => {
    f.phase = phase;
    beginAttack(worldOf(w.state, w.events), f, id, 'own');
    if (f.action.kind === 'attack') f.action.step = at(f.action.windup);
  });

const winding = (windup: number) => Math.round(windup * 0.8);
const landing = (windup: number) => windup + 1;

const doing = (action: Action, ahead = 70, more: Partial<Fighter> = {}) => fighting(ahead, (f) => Object.assign(f, { action, ...more }));

/** His guard fell the moment he did. */
const falling = (step: number) =>
  fighting(118, (f, w) => {
    Object.assign(f, { action: { kind: 'dead', step, length: 600 }, health: 0 });
    for (const other of w.state.fighters) if (other.team === 'crown' && other !== f) other.action = { kind: 'pile', step, length: 300, rises: false };
  });

export const grusk: Scene[] = [
  still('grusk-gate-1', () => atGate(34)),
  still('grusk-gate-2', () => atGate(ENTRANCE.opens + 28)),
  still('grusk-gate-3', () => atGate(ENTRANCE.opens + ENTRANCE.walks + ENTRANCE.shouts + 8), 40),
  ...(['sweep', 'chop', 'charge', 'stamp'] as const).flatMap((move) => {
    const [id, ahead] = [`grusk.${move}`, { sweep: 58, chop: 74, charge: 130, stamp: 40 }[move]];
    return [still(`grusk-${move}`, () => strikes(id, ahead, winding)), still(`grusk-${move}-lands`, () => strikes(id, move === 'charge' ? 60 : ahead, move === 'charge' ? (n) => n + 14 : landing))];
  }),
  still('grusk-sweeps', () => strikes('grusk.sweeps', 58, (n) => n + attacks.get('grusk.sweeps').spans[1].from - attacks.get('grusk.sweeps').windup + 1, 2)),
  still('grusk-kneels', () => doing({ kind: 'stagger', step: 70, length: 190 }, 50)),
  still('grusk-roars', () => {
    const { roar } = fighters.get('grusk');
    return doing({ kind: 'roar', step: roar!.at + 8, length: roar!.steps }, 70, { phase: 2 });
  }),
  ...[8, 60, 98, 128, 240].map((step, i) => still(`grusk-falls-${i + 1}`, () => falling(step))),
];
