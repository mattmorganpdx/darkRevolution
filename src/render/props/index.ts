import { stages } from '../../data/stages';
import { ROAD, VIEW } from '../../data/tuning';
import { coldBeaconAhead, coldBeaconBy, elfOf, isComing, rackBy, racksOf } from '../../sim';
import type { RoadFrame } from '../types';
import { project } from '../view';
import { drawBeacon } from './beacon';
import { hangers, hiders, tethers } from './bound';
import { chainAcross } from './chain';
import { drawMissile } from './missiles';
import { flamesOf } from './patches';
import { drawOakWords } from './oak';
import { drawFlameOfSparks, drawPickup } from './pickups';
import { drawPrompt, drawRaising } from './prompts';
import { drawRack } from './rack';
import { rootsHolding } from './roots';
import { lureOf, standsOf } from './sides';
import { drawSign, readerOf } from './signs';
import { wayBy } from '../../watch';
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
    ...racksOf(state).map((r) => ({ z: r.z, draw: () => drawRack(frame, r) })),
    ...state.things.flatMap((t) => (t.thing === 'chain' ? chainAcross(frame, t) : [{ z: t.z, draw: () => drawThing(frame, t) }])),
    ...hangers(frame),
    ...hiders(frame),
    ...standsOf(frame),
    ...lureOf(frame),
    ...tethers(frame),
    ...rootsHolding(frame),
    ...state.missiles.map((m) => ({ z: m.z, draw: () => drawMissile(frame, m) })),
    ...state.patches.flatMap((p) => flamesOf(frame, p)),
    ...state.pickups.map((p) => ({ z: p.z, draw: () => drawPickup(frame, p) })),
    ...(flame ? [{ z: flame.z, draw: () => drawFlameOfSparks(frame, project(camera, flame.x, 0, flame.z)) }] : []),
  ];
}

/** Steps somebody is held before they are told what to press. Who presses it by themselves is not told. */
const SAYS = 24;

/** What is said over the road and not on it: how to light a Beacon, how to raise a partner, how to hurry a boss. Drawn over the fighters. */
export function drawPrompts(frame: RoadFrame): void {
  const { state, camera, label } = frame;
  // As soon as it holds the screen, or somebody is beside it.
  const beacon = coldBeaconAhead(state);
  if (beacon && (state.stage.scroll >= beacon.x - ROAD.lead || state.players.some((_, player) => coldBeaconBy(state, player)))) {
    const { x, y } = project(camera, beacon.x, 0, beacon.z);
    drawPrompt(frame, [{ key: label('light', readerOf(state, beacon.x)) }, 'LIGHT THE BEACON'], x, y - (beacon.small ? 60 : 86));
  }
  // Off the road, the way back is said wherever it is open.
  if (state.stage.side && !state.stage.encounter) drawPrompt(frame, ['THE ROAD'], 40, 150);
  // A way off the road that still hides something is spoken of only to whoever stands before it. The light has shown it to them.
  const way = wayBy(state);
  if (way) {
    const { x, y } = project(camera, way.x, 0, ROAD.depth);
    drawPrompt(frame, [{ key: '↑' }, 'GO IN'], x, y - 92 - (state.step % 40 < 20 ? 2 : 0));
  }
  // One prompt for one rack, whoever stands by it.
  const by = state.players.findIndex((_, player) => rackBy(state, player));
  const rack = by < 0 ? undefined : rackBy(state, by);
  if (rack) {
    const { x, y } = project(camera, rack.x, 0, rack.z);
    drawPrompt(frame, [{ key: label('power', by) }, rack.first ? 'WEAPONS AND CLASS' : 'CHANGE WEAPONS'], x, y - 70);
  }
  if (state.fighters.some(isComing)) drawPrompt(frame, ['HOLD', { key: label('roll', readerOf(state, state.stage.scroll + VIEW.width / 2)) }, 'TO SKIP'], VIEW.width / 2, VIEW.height - 16);
  drawOakWords(frame);
  state.players.forEach((slot, player) => {
    const elf = elfOf(state, player);
    // One that has hold of somebody: what shakes it off is said over them, for as long as it is there.
    if (elf && state.fighters.some((f) => f.action.kind === 'cling' && f.action.to === elf.id && f.action.step > SAYS)) {
      const { x, y } = project(camera, elf.x, elf.y, elf.z);
      drawPrompt(frame, [{ key: label('light', player) }], x, y - 66 - (state.step % 30 < 15 ? 2 : 0));
    }
    const other = state.players.findIndex((p, i) => i !== player && p.joined && !p.fallen);
    if (slot.fallen && elf && other >= 0) drawRaising(frame, elf, slot.raising, other);
  });
}
