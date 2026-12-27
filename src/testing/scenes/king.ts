// The Marrow King: his entrance, each rein pulled and cut, each move on the floor, the burning heart and his fall, as the
// game plays them on his own small stage; and pages of his figure.
import { attacks } from '../../data/attacks';
import { KING, THRONE } from '../../data/fighters/marrow-king';
import { fighters } from '../../data/fighters';
import { stages } from '../../data/stages';
import { worldOf } from '../../sim/create';
import { addFighter, beginAttack } from '../../sim/fighter';
import { layPatch } from '../../sim';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Fighter } from '../../sim/types';
import type { Scene } from './types';

const def = fighters.get('marrow-king');
const [seat] = stages.get('throne').encounters;
const rules = (w: TestWorld) => worldOf(w.state, w.events);

const after = (id: string, runs: number, make: () => TestWorld): Scene => ({
  id,
  make() {
    const w = make();
    return { phase: 'stage', state: w.state, events: w.events, runs, waits: 1 };
  },
});

/** Before the seat, so many steps after the screen has locked. */
export function atSeat(steps: number, players = 1): TestWorld {
  const w = makeWorld({ stage: 'throne', beacon: 'heart', players });
  Object.assign(w.state.stage, { scroll: seat.at });
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: seat.at + 200 - i * 70, z: 26 + i * 22 }));
  return w.run(steps);
}

/** On his seat and awake, about to do nothing by himself. */
export function seated(change: (king: Fighter, w: TestWorld) => void, players = 1): TestWorld {
  const w = atSeat(THRONE.enters + 4, players);
  const king = w.state.fighters.find((f) => f.def === 'marrow-king')!;
  Object.assign(king, { mind: null, action: { kind: 'idle', step: 0 } });
  w.state.patches = [];
  Object.assign(w.elf(), { x: seat.at + 200, z: 26, facing: 1, vx: 0, health: 100, action: { kind: 'idle', step: 0 } });
  w.events.length = 0;
  change(king, w);
  return w;
}
/** Down on the floor, `ahead` of the elf. */
export const floored = (ahead: number, change: (king: Fighter, w: TestWorld) => void, phase = 2): TestWorld =>
  seated((king, w) => {
    for (const p of king.parts) Object.assign(p, { there: false, health: 0 });
    Object.assign(king, { x: w.elf().x + ahead, y: 0, vy: 0, z: 28, facing: -1, warded: false, phase, health: king.maxHealth * (phase > 2 ? 0.3 : 0.8) });
    if (phase > 2) for (const side of [-1, 1]) layPatch(rules(w), KING.heart.patch, { x: seat.at + 240 + side * KING.heart.x, z: 32 }).step = 200;
    change(king, w);
  });
const pulls = (id: string, attack: string, from: number, more: (king: Fighter, w: TestWorld) => void = () => {}): Scene =>
  after(id, attacks.get(attack).windup + from, () => seated((king, w) => (more(king, w), beginAttack(rules(w), king, attack, 'own'))));
const strikes = (id: string, attack: string, ahead: number, from: number, phase = 2): Scene => {
  const { windup } = attacks.get(attack);
  return after(id, windup + from, () => floored(ahead, (king, w) => (beginAttack(rules(w), king, attack, 'own'), Object.assign(king.action, { windup })), phase));
};
const cut = (king: Fighter, ...ids: string[]) => {
  for (const p of king.parts) if (ids.includes(p.id)) Object.assign(p, { there: false, health: 0 });
};
const pile = (w: TestWorld, x: number, z: number) => Object.assign(addFighter(rules(w), 'blade', 'crown', { x: seat.at + x, z }), { health: 0, action: { kind: 'pile', step: 90, length: 300, rises: false } });

export const king: Scene[] = [
  after('king-wakes-1', THRONE.wakes + 14, () => atSeat(0)),
  after('king-wakes-2', THRONE.snaps - 12, () => atSeat(0)),
  after('king-wakes-3', THRONE.snaps + 6, () => atSeat(0)),
  after('king-wakes-4', THRONE.shouts + 8, () => atSeat(0)),
  after('king-reins', 20, () => seated(() => {}, 2)),
  pulls('king-tilt', 'king.tilt-left', 30),
  pulls('king-tilts', 'king.tilt-left', 100),
  pulls('king-breath', 'king.breath-right', 40),
  pulls('king-breathes', 'king.breath-right', 90),
  pulls('king-breathes-sides', 'king.breath-sides', 90),
  pulls('king-calls', 'king.call-two', 46),
  // One cut already, and the next nearly through.
  after('king-cut', 12, () => seated((f, w) => {
    cut(f, 'rein-floor');
    Object.assign(f.parts.find((p) => p.id === 'rein-bones')!, { health: 30 });
    Object.assign(w.elf(), { x: f.x - 34, z: 26, weapon: 'sword' });
    w.press({ light: true });
  })),
  ...[20, 56, 84].map((steps, i) => after(`king-drops-${i + 1}`, steps, () => seated((f) => cut(f, 'rein-floor', 'rein-bones', 'rein-fire')))),
  strikes('king-chain', 'king.chain', 66, -8),
  strikes('king-chain-1', 'king.chain', 66, 3),
  strikes('king-chain-2', 'king.chain', 66, 39),
  strikes('king-chain-raised', 'king.chain', 66, 82),
  strikes('king-chain-3', 'king.chain', 66, 99),
  strikes('king-thrust', 'king.thrust', 96, -8),
  strikes('king-thrust-lands', 'king.thrust', 96, 3),
  strikes('king-ring', 'king.ring', 100, -8),
  strikes('king-ring-lands', 'king.ring', 100, 22),
  after('king-knits', attacks.get('king.knit').windup + 14, () => floored(90, (f, w) => {
    pile(w, 330, 44);
    pile(w, 400, 14);
    beginAttack(rules(w), f, 'king.knit', 'own');
  })),
  after('king-burns', def.roar!.at + 120, () => floored(90, (f) => Object.assign(f, { health: f.maxHealth * 0.3, phase: 2 }))),
  // For `pnpm speed`: the heart burns, and there are two of them.
  after('speed-king', 1, () => {
    const w = floored(120, () => {}, 3);
    w.put('blade', { ahead: -60, health: 9000 });
    w.put('knifer', { ahead: 90, health: 9000 });
    for (const f of w.state.fighters) Object.assign(f, { health: f.def === 'marrow-king' ? 3e5 : 1e6, maxHealth: 1e6, mind: f.def === 'marrow-king' ? 'marrow-king' : f.mind });
    return w;
  }),
  ...[12, 40, 80, 112, 190].map((steps, i) => after(`king-falls-${i + 1}`, steps, () => floored(120, (f, w) => {
    Object.assign(f, { health: 0, action: { kind: 'dead', step: 0, length: 600 } });
    w.state.patches = [];
    w.events.push({ type: 'died', who: f.id, def: f.def, team: f.team, by: w.elf().id, kind: 'cut', forGood: false, at: { x: f.x, y: 0, z: f.z }, dir: 1 });
  }, 3))),
];
