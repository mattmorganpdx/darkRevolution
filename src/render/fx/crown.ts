// The Marrow Crown, once the King has fallen: off his head, down onto the floor, and along it to the feet of the nearest elf.
import { elfOf, isAlive } from '../../sim';
import { fighters } from '../../data/fighters';
import { FALL } from '../rig/moves/marrow-king';
import { createPlate } from '../rig/plate';
import { paintCrown } from '../rig/marrow-king';
import { beside } from '../rig/body';
import { glow } from '../light';
import type { Layer } from '../types';
import { project } from '../view';
import type { Pulse } from './pulse';

/** Steps after his fall begins at which it is on the floor, and those it rolls for. */
const DROPS = 34;
const ROLLS = 96;
/** How high it is as it leaves him, and how far from the elf's feet it stops. */
const HIGH = 92;
const SHORT = 20;
/** Half its height, lying on its rim: it rolls about this. */
const RIM = 9;

export function createCrown(pulse: Pulse): Layer {
  let crown: { from: { x: number; z: number }; to: { x: number; z: number }; age: number } | null = null;
  const plate = createPlate();
  return {
    update({ events, state }) {
      if (crown) crown.age += pulse.steps;
      for (const e of events) {
        if (e.type === 'returnedToBeacon') crown = null;
        if (e.type !== 'died' || !fighters.get(e.def).ends) continue;
        const elves = state.players.flatMap((_, player) => elfOf(state, player) ?? []).filter(isAlive).sort((a, b) => Math.abs(a.x - e.at.x) - Math.abs(b.x - e.at.x));
        const near = elves[0] ?? { x: e.at.x + 80, z: e.at.z };
        const side = near.x < e.at.x ? -1 : 1;
        crown = { from: { x: e.at.x, z: e.at.z }, to: { x: near.x - side * SHORT, z: Math.max(4, near.z - 6) }, age: 0 };
      }
    },
    draw({ ctx, camera, time }) {
      if (!crown || crown.age < FALL.crown - 14) return;
      const falls = Math.min(1, (crown.age - FALL.crown + 14) / (DROPS - FALL.crown + 14));
      const rolls = Math.min(1, Math.max(0, (crown.age - DROPS) / ROLLS));
      const gone = 1 - (1 - rolls) ** 2;
      const x = crown.from.x + (crown.to.x - crown.from.x) * (0.12 * falls + 0.88 * gone);
      const z = crown.from.z + (crown.to.z - crown.from.z) * gone;
      const hop = rolls > 0 && rolls < 0.3 ? Math.sin((rolls / 0.3) * Math.PI) * 12 : rolls >= 0.3 && rolls < 0.46 ? Math.sin(((rolls - 0.3) / 0.16) * Math.PI) * 4 : 0;
      const y = HIGH * (1 - falls ** 2) + hop;
      const way = Math.sign(crown.to.x - crown.from.x) || 1;
      // Rolls as far as it goes, wobbles, and settles upright.
      const rests = rolls >= 1 ? Math.min(1, (crown.age - DROPS - ROLLS) / 16) : 0;
      const turn = way * -(falls * 80 + gone * 720 - 80 * rests);
      const at = project(camera, x, y, z);
      glow(ctx, at.x, at.y - RIM, 26, '#f0d596', 0.3 + 0.1 * Math.sin(time / 11));
      plate.begin(1, 2);
      paintCrown(plate, (u, v) => {
        const [px, py] = beside([0, 0], turn, u, v - 3);
        return [px, py + 5 - 1.2 * rests];
      });
      plate.print(ctx, at.x, at.y);
    },
  };
}
