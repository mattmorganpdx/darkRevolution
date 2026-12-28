// The places off the road, but for the hollow (`thornwood.ts`): the way in, the place, its fight, and its stand once that is won.
import { stages } from '../../data/stages';
import { ROAD } from '../../data/tuning';
import { goAside } from '../../sim/systems/sides';
import { worldOf } from '../../sim/create';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Scene } from './types';

function placesOf(stage: string, foes: ReadonlyArray<readonly [def: string, x: number, z: number]>): Scene[] {
  const road = stages.get(stage);
  return (road.sides ?? []).flatMap((side) => {
    const by = (players = 1): TestWorld => {
      const w = makeWorld({ stage, players, difficulty: 'squire' });
      const { stage: now } = w.state;
      now.scroll = side.way.x - 240;
      now.cleared = road.encounters.filter((e) => e.at < now.scroll).map((e) => e.id);
      now.lit = road.beacons.filter((b) => b.x < side.way.x).map((b) => b.id);
      w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: side.way.x - 130 - i * 40, z: 20 + i * 12 }));
      return w;
    };
    const scene = (id: string, change: (w: TestWorld) => void, players = 1): Scene => ({
      id: `side-${side.id}${id}`,
      make() {
        const w = by(players);
        change(w);
        w.events.length = 0;
        return { phase: 'stage', state: w.state, events: [] };
      },
    });
    const inside = (id: string, change: (w: TestWorld) => void, players = 1) => scene(id, (w) => {
      goAside(worldOf(w.state, w.events), side);
      w.state.stage.side!.step = 60;
      change(w);
    }, players);
    return [
      // The small light is half way back to where it came from.
      scene('-way', (w) => (w.run(1), void (w.state.step = 165))),
      scene('-found', (w) => (Object.assign(w.elf(), { x: side.way.x - 12, z: ROAD.depth - 18 }), w.run(1), void (w.state.step = 165))),
      scene('-going', (w) => (Object.assign(w.elf(), { x: side.way.x, z: ROAD.depth }), void (w.state.stage.leaving = 14))),
      inside('', () => {}),
      inside('-fight', (w) => {
        [0, 1].forEach((i) => Object.assign(w.elf(i), { x: side.at + 210 - i * 60 }));
        w.state.stage.locked = true;
        for (const [def, x, z] of foes) w.put(def, { x: side.at + x, z, facing: x < 200 ? 1 : -1, mind: null });
      }, 2),
      inside('-won', (w) => {
        Object.assign(w.elf(), { x: side.at + 350, z: 34 });
        w.state.stage.sidesWon = [side.id];
      }),
    ];
  });
}

export const sides: Scene[] = [
  ...placesOf('barrow-moor', [['blade', 320, 40], ['pikeman', 400, 22], ['knifer', 80, 44]]),
  ...placesOf('inside-the-mountain', [['emberling', 330, 20], ['blade', 280, 44], ['emberling', 90, 14]]),
];
