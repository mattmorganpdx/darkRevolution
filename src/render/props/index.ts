import { stages } from '../../data/stages';
import { ROAD, VIEW } from '../../data/tuning';
import { coldBeaconAhead, coldBeaconBy, elfOf, isComing } from '../../sim';
import type { RoadFrame } from '../types';
import { project } from '../view';
import { drawBeacon } from './beacon';
import { hangers, tethers } from './bound';
import { chainAcross } from './chain';
import { drawMissile } from './missiles';
import { flamesOf } from './patches';
import { drawFlameOfSparks, drawPickup } from './pickups';
import { drawPrompt, drawRaising } from './prompts';
import { drawSign, readerOf } from './signs';
import { drawThing } from './things';

/** Something that stands on the road, to be drawn in order of depth among the fighters. */
export interface Standing {
  z: number;
  draw(): void;
}

/** Signs, things to break, pickups, Beacons and the flame of dropped Sparks. */
export function standingProps(frame: RoadFrame): Standing[] {
  const { state, camera } = frame;
  const { beacons, signs } = stages.get(state.stage.id);
  const { flame } = state;
  return [
    ...signs.map((sign, i) => ({ z: ROAD.depth + 2, draw: () => drawSign(frame, sign, state.stage.heeded[i]) })),
    ...beacons.map((b) => ({ z: b.z, draw: () => drawBeacon(frame, b, state.stage.lit.includes(b.id)) })),
    ...state.things.flatMap((t) => (t.thing === 'chain' ? chainAcross(frame, t) : [{ z: t.z, draw: () => drawThing(frame, t) }])),
    ...hangers(frame),
    ...tethers(frame),
    ...state.missiles.map((m) => ({ z: m.z, draw: () => drawMissile(frame, m) })),
    ...state.patches.flatMap((p) => flamesOf(frame, p)),
    ...state.pickups.map((p) => ({ z: p.z, draw: () => drawPickup(frame, p) })),
    ...(flame ? [{ z: flame.z, draw: () => drawFlameOfSparks(frame, project(camera, flame.x, 0, flame.z)) }] : []),
  ];
}

/** What is said over the road and not on it: how to light a Beacon, how to raise a partner, how to hurry a boss. Drawn over the fighters. */
export function drawPrompts(frame: RoadFrame): void {
  const { state, camera, label } = frame;
  // As soon as it holds the screen, or somebody is beside it.
  const beacon = coldBeaconAhead(state);
  if (beacon && (state.stage.scroll >= beacon.x - ROAD.lead || state.players.some((_, player) => coldBeaconBy(state, player)))) {
    const { x, y } = project(camera, beacon.x, 0, beacon.z);
    drawPrompt(frame, [{ key: label('light', readerOf(state, beacon.x)) }, 'LIGHT THE BEACON'], x, y - (beacon.small ? 60 : 86));
  }
  if (state.fighters.some(isComing)) drawPrompt(frame, ['HOLD', { key: label('roll', readerOf(state, state.stage.scroll + VIEW.width / 2)) }, 'TO SKIP'], VIEW.width / 2, VIEW.height - 16);
  state.players.forEach((slot, player) => {
    const elf = elfOf(state, player);
    const other = state.players.findIndex((p, i) => i !== player && p.joined && !p.fallen);
    if (slot.fallen && elf && other >= 0) drawRaising(frame, elf, slot.raising, other);
  });
}
