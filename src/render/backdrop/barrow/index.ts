import { stages } from '../../../data/stages';
import { ROAD, VIEW } from '../../../data/tuning';
import type { SidePlace } from '../../../data/types';
import { isWon, sideOf } from '../../../sim';
import { glow } from '../../light';
import type { RoadFrame } from '../../types';
import { NEAR_Y } from '../../view';
import { drawBeaconLight } from '../cinder';
import { drawSheet, fromSheet, type Sheet } from '../sheet';
import type { Backdrop } from '../types';
import { M } from './colours';
import { paintInside } from './inside';
import { paintFront, paintMist, paintMoor, paintRoad, paintRoadside, type Light } from './moor';
import { paintClouds, paintFarHills, paintRider, paintRidge, paintSky, RIDGE } from './sky';

interface Painted {
  far: Sheet[];
  /** Nearer each time. */
  riders: HTMLCanvasElement[];
  ridge: Sheet;
  moor: Sheet;
  road: Sheet;
  roadside: Sheet;
  front: Sheet;
  mist: Sheet[];
  lights: Light[];
}

function paint(): Painted {
  const stage = stages.get('barrow-moor');
  const { length } = stage;
  const [moor, roadside] = [paintMoor(stage), paintRoadside(stage)];
  return {
    far: [paintSky(), paintClouds(length), paintFarHills(length)],
    riders: [0.5, 0.72].map(paintRider),
    ridge: paintRidge(length),
    moor: moor.sheet,
    road: paintRoad(stage),
    roadside: roadside.sheet,
    front: paintFront(stage),
    mist: [paintMist(5, 34, 0.5), paintMist(9, 22, 0.34)],
    lights: [...moor.lights, ...roadside.lights],
  };
}

/** Where the horn is heard he stands on the ridge, looking down. He comes up from behind it as the screen passes, and goes down again. */
const SEEN = { from: -30, to: 330, rises: 50 };
function drawRider({ ctx, camera, state, time }: RoadFrame, riders: readonly HTMLCanvasElement[]): void {
  for (const [i, at] of (stages.get(state.stage.id).horns ?? []).entries()) {
    const rider = riders[Math.min(i, riders.length - 1)];
    const by = camera.x - at;
    if (by <= SEEN.from || by >= SEEN.to) continue;
    const up = Math.min(1, (by - SEEN.from) / SEEN.rises, (SEEN.to - by) / SEEN.rises);
    const x = 330 - Math.round(by * RIDGE.speed) + camera.shakeX;
    // His horse's hooves are just behind the top of the ridge.
    const y = RIDGE.y + 36 - Math.round(up * rider.height) + (Math.sin(time / 40) > 0.6 ? 1 : 0) + camera.shakeY;
    ctx.drawImage(rider, x, y);
  }
}

/** Mist that drifts by itself, besides going by with the road. */
function drawMist({ ctx, camera, time }: RoadFrame, { canvas }: Sheet, y: number, speed: number, wind: number): void {
  const { width } = canvas;
  const from = (((Math.round(camera.x * speed + time * wind) % width) + width) % width);
  ctx.drawImage(canvas, camera.shakeX - from, y + camera.shakeY);
  if (width - from < VIEW.width) ctx.drawImage(canvas, camera.shakeX - from + width, y + camera.shakeY);
}

function drawLights({ ctx, camera, time, options }: RoadFrame, lights: readonly Light[]): void {
  for (const [i, { x: at, y, speed, size }] of lights.entries()) {
    const x = fromSheet(at, speed, camera);
    if (x < -60 || x > VIEW.width + 60) continue;
    const flicker = options.lessFlashing ? 0 : Math.round(Math.sin(time / 13 + i * 2) + Math.sin(time / 5 + i));
    glow(ctx, x, y + camera.shakeY, 40 * size + flicker * 2, M.lantern, 0.5);
    // What it throws on the road.
    if (speed === 1) glow(ctx, x, NEAR_Y - ROAD.depth + 12 + camera.shakeY, 76, M.lanternDim, 0.34, 0.28);
  }
}

/** Off the road, in the barrow. The moon comes down on the stand, and more of it once the place is won. */
function drawInside(frame: RoadFrame, side: SidePlace, picture: HTMLCanvasElement): void {
  const { ctx, camera, state } = frame;
  ctx.drawImage(picture, camera.shakeX, camera.shakeY);
  const [x, y] = [side.stand.x + camera.shakeX, NEAR_Y - side.stand.z + camera.shakeY];
  const won = isWon(state.stage, side);
  glow(ctx, x, y - 44, 84, M.moonDim, won ? 0.42 : 0.24, 1.5);
  glow(ctx, x, y, 74, M.moonDim, won ? 0.42 : 0.24, 0.32);
}

export function barrowMoor(): Backdrop {
  // Painted when it is first seen: there is no canvas in Node.
  let painted: Painted | null = null;
  let inside: HTMLCanvasElement | null = null;
  const place = ({ state }: RoadFrame) => sideOf(state.stage, stages.get(state.stage.id));
  return {
    id: 'barrow-moor',
    behind(frame) {
      const side = place(frame);
      if (side) return drawInside(frame, side, (inside ??= paintInside(side.stand)));
      painted ??= paint();
      const { ctx, camera } = frame;
      ctx.fillStyle = M.verge;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      for (const each of painted.far) drawSheet(ctx, each, camera);
      drawRider(frame, painted.riders);
      drawSheet(ctx, painted.ridge, camera);
      drawMist(frame, painted.mist[1], 122, 0.3, 0.05);
      drawSheet(ctx, painted.moor, camera);
      drawMist(frame, painted.mist[0], 164, 0.75, 0.12);
      drawSheet(ctx, painted.road, camera);
      drawSheet(ctx, painted.roadside, camera);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VIEW.width, NEAR_Y + ROAD.margin);
      ctx.clip();
      drawLights(frame, painted.lights);
      drawBeaconLight(frame, false);
      ctx.restore();
    },
    inFront(frame) {
      if (!painted || place(frame)) return;
      drawBeaconLight(frame, true);
      // Only about the feet, and thin: nothing on the road is to be hidden by it.
      drawMist(frame, painted.mist[1], NEAR_Y - 14, 1.2, 0.25);
      drawSheet(frame.ctx, painted.front, frame.camera);
    },
  };
}
