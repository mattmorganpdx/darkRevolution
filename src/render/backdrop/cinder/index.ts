import { ROAD, VIEW } from '../../../data/tuning';
import { stages } from '../../../data/stages';
import { drawFlame, glow } from '../../light';
import { isInGate, NEAR_Y, project } from '../../view';
import type { RoadFrame } from '../../types';
import { drawSheet, fromSheet, type Sheet } from '../sheet';
import type { Backdrop } from '../types';
import { C } from './colours';
import { drawBars, drawThrough, GATE, paintGate, placeGate } from './gate';
import { paintFront, paintRoad, paintRoadside } from './road';
import { paintClouds, paintFarHills, paintNearHills, paintSky } from './sky';
import { paintFarVillage, paintHouses, type Fire } from './village';

interface Painted {
  far: Sheet[];
  houses: Sheet;
  fires: Fire[];
  road: Sheet;
  roadside: Sheet;
  front: Sheet;
  gates: Map<number, HTMLCanvasElement>;
}

function paint(): Painted {
  const stage = stages.get('cinder-road');
  const { sheet: houses, fires } = paintHouses(stage);
  return {
    far: [paintSky(), paintClouds(stage.length), paintFarHills(stage.length), paintNearHills(stage.length), paintFarVillage(stage)],
    houses, fires,
    road: paintRoad(stage),
    roadside: paintRoadside(stage),
    front: paintFront(stage),
    gates: new Map(),
  };
}

/** The fires that still burn behind the road: they flicker, and embers rise from them. */
function drawFires({ ctx, camera, time, options }: RoadFrame, fires: readonly Fire[]): void {
  for (const [i, fire] of fires.entries()) {
    const x = fromSheet(fire.x, fire.speed, camera);
    if (x < -40 || x > VIEW.width + 40) continue;
    const y = fire.y + camera.shakeY;
    const flicker = options.lessFlashing ? 0 : Math.floor(time / 7 + i * 3) % 3;
    glow(ctx, x, y, 34 * fire.size ** 0.5 + flicker * 2, C.ember, 0.55);
    for (let n = 0; n < 3 * fire.size; n++) {
      const life = (time * (0.5 + (n % 3) * 0.12) + n * 61 + i * 37) % 150;
      const drift = Math.sin(life / 17 + n * 2 + i) * 5 + life * 0.12;
      ctx.fillStyle = life < 40 ? C.emberHot : life < 95 ? C.ember : C.emberDim;
      if (life < 135) ctx.fillRect(Math.round(x + drift + (n % 3) * 3 - 3), Math.round(y - life * 0.75), 1, 1);
    }
  }
}

/** Ash in the air, in front of everything but barely there. */
function drawAsh({ ctx, camera, time }: RoadFrame): void {
  ctx.fillStyle = '#7d6f7b';
  for (let i = 0; i < 22; i++) {
    const speed = 0.2 + (i % 5) * 0.09;
    const x = (((i * 97 - time * speed - camera.x * (0.6 + (i % 4) * 0.25)) % VIEW.width) + VIEW.width) % VIEW.width;
    const y = (i * 53 + time * speed * 0.55 + Math.sin(time / 50 + i) * 6) % (NEAR_Y - 20);
    ctx.fillRect(Math.floor(x), Math.floor(Math.max(0, y)), 1, 1);
  }
}

function drawGate(frame: RoadFrame, gates: Painted['gates']): void {
  const { ctx, camera, time } = frame;
  const stage = stages.get(frame.state.stage.id);
  const from = stage.parts.find((p) => p.id === 'toll-road')!.from - 260;
  const to = stage.length - VIEW.width;
  if (camera.x < from) return;
  const { s, x, foot } = placeGate(Math.min(1, (camera.x - from) / (to - from)));
  if (!gates.has(s)) gates.set(s, paintGate(s));
  const canvas = gates.get(s)!;
  const [cx, bottom] = [x + camera.shakeX, foot + camera.shakeY];
  ctx.drawImage(canvas, cx - Math.round(canvas.width / 2), bottom - canvas.height);
  // It opens for whoever holds it, and stays open.
  const last = stage.encounters.at(-1)!;
  const { encounter, cleared } = frame.state.stage;
  if (s === 1 && (encounter?.id === last.id || cleared.includes(last.id))) {
    drawThrough(ctx, cx, bottom);
    // While he is behind them, the bars are drawn over him (`src/render/fighters.ts`).
    if (!frame.state.fighters.some(isInGate)) drawBars(ctx, cx, bottom, 1);
  }
  for (const side of [-1, 1]) {
    const [fx, fy] = [cx + Math.round(side * 46 * s), bottom - Math.round((GATE.height - 100) * s)];
    glow(ctx, fx, fy - 5 * s, 62 * s, C.ember, 0.6);
    drawFlame(ctx, fx, fy, 14 * s, time + side * 9, 'ember');
  }
}

/** Where a Beacon burns, the road around it is warm. */
export function drawBeaconLight({ ctx, camera, state, time, options }: RoadFrame, over: boolean): void {
  for (const b of stages.get(state.stage.id).beacons) {
    if (!state.stage.lit.includes(b.id)) continue;
    const { x, y } = project(camera, b.x, 0, b.z);
    if (x < -160 || x > VIEW.width + 160) continue;
    const size = (b.small ? 0.65 : 1) * (options.lessFlashing ? 1 : 1 + 0.03 * Math.sin(time / 9) + 0.02 * Math.sin(time / 4));
    if (over) glow(ctx, x, y - (b.small ? 34 : 60), 150 * size, C.ember, 0.16);
    else {
      glow(ctx, x, y - (b.small ? 34 : 60), 140 * size, C.ember, 0.6);
      glow(ctx, x, y + 8, 170 * size, '#d08a50', 0.55, 0.3);
    }
  }
}

export function cinderRoad(): Backdrop {
  // Painted when it is first seen: there is no canvas in Node.
  let painted: Painted | null = null;
  return {
    id: 'cinder-road',
    behind(frame) {
      painted ??= paint();
      const { ctx, camera } = frame;
      ctx.fillStyle = C.verge;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      for (const each of painted.far) drawSheet(ctx, each, camera);
      drawSheet(ctx, painted.houses, camera);
      drawFires(frame, painted.fires);
      drawGate(frame, painted.gates);
      drawSheet(ctx, painted.road, camera);
      drawSheet(ctx, painted.roadside, camera);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VIEW.width, NEAR_Y + ROAD.margin);
      ctx.clip();
      drawBeaconLight(frame, false);
      ctx.restore();
    },
    inFront(frame) {
      if (!painted) return;
      drawBeaconLight(frame, true);
      drawAsh(frame);
      drawSheet(frame.ctx, painted.front, frame.camera);
    },
  };
}
