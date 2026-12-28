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
import { T } from './colours';
import { FAR, paintFarTrees, paintFront, paintHollow, paintMidTrees, paintMist, paintNearTrees, paintRoad, paintRoadside, paintSky, type Lamp } from './wood';

interface Painted {
  sky: Sheet;
  far: Sheet;
  mid: Sheet;
  near: Sheet;
  road: Sheet;
  roadside: Sheet;
  front: Sheet;
  mist: Sheet[];
  lamps: Lamp[];
}

function paint(): Painted {
  const stage = stages.get('thornwood');
  const { length } = stage;
  const [mid, near, roadside] = [paintMidTrees(length), paintNearTrees(length), paintRoadside(stage)];
  return {
    sky: paintSky(), far: paintFarTrees(length), mid: mid.sheet, near: near.sheet, road: paintRoad(stage), roadside: roadside.sheet, front: paintFront(stage),
    mist: [paintMist(5, 40, 0.5), paintMist(9, 22, 0.3)],
    lamps: [...mid.lamps, ...near.lamps, ...roadside.lamps],
  };
}

/** Mist that drifts by itself, besides going by with the road. */
function drawMist({ ctx, camera, time }: RoadFrame, { canvas }: Sheet, y: number, speed: number, wind: number): void {
  const { width } = canvas;
  const from = ((Math.round(camera.x * speed + time * wind) % width) + width) % width;
  ctx.drawImage(canvas, camera.shakeX - from, y + camera.shakeY);
  if (width - from < VIEW.width) ctx.drawImage(canvas, camera.shakeX - from + width, y + camera.shakeY);
}

/** They swell and sink slowly, each in its own time, as if they breathed. */
function drawLamps({ ctx, camera, time, options }: RoadFrame, lamps: readonly Lamp[]): void {
  for (const [i, { x: at, y, speed, size }] of lamps.entries()) {
    const x = fromSheet(at, speed, camera);
    if (x < -60 || x > VIEW.width + 60) continue;
    const breath = options.lessFlashing ? 0 : Math.round(Math.sin(time / 47 + i * 1.7) * 2);
    glow(ctx, x, y + camera.shakeY, 38 * size + breath * 2, T.lamp, speed < 0.5 ? 0.26 : 0.42);
    if (speed === 1) glow(ctx, x, FAR + 12 + camera.shakeY, 70, T.lampDim, 0.34, 0.28);
  }
}

/** Off the road. The light comes down on the stand, and more of it once the place is won. */
function drawHollow(frame: RoadFrame, side: SidePlace, { canvas, lamps }: ReturnType<typeof paintHollow>): void {
  const { ctx, camera, state, time, options } = frame;
  ctx.drawImage(canvas, camera.shakeX, camera.shakeY);
  drawLamps(frame, lamps);
  const [x, y] = [side.stand.x + camera.shakeX, NEAR_Y - side.stand.z + camera.shakeY];
  const won = isWon(state.stage, side);
  const breath = options.lessFlashing ? 0 : Math.round(Math.sin(time / 60) * 2);
  glow(ctx, x, y - 36, 80 + breath * 8, T.shaft, won ? 0.42 : 0.24, 1.5);
  glow(ctx, x, y, 72, T.shaft, won ? 0.4 : 0.22, 0.32);
}

export function thornwood(): Backdrop {
  // Painted when it is first seen: there is no canvas in Node.
  let painted: Painted | null = null;
  const hollows = new Map<string, ReturnType<typeof paintHollow>>();
  const place = ({ state }: RoadFrame) => sideOf(state.stage, stages.get(state.stage.id));
  return {
    id: 'thornwood',
    behind(frame) {
      painted ??= paint();
      const { ctx, camera } = frame;
      const side = place(frame);
      if (side) {
        let hollow = hollows.get(side.id);
        if (!hollow) hollows.set(side.id, (hollow = paintHollow(side.stand)));
        return drawHollow(frame, side, hollow);
      }
      ctx.fillStyle = T.verge;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      for (const each of [painted.sky, painted.far, painted.mid]) drawSheet(ctx, each, camera);
      drawMist(frame, painted.mist[0], 138, 0.35, 0.05);
      drawSheet(ctx, painted.near, camera);
      drawMist(frame, painted.mist[0], 164, 0.75, 0.09);
      drawSheet(ctx, painted.road, camera);
      drawSheet(ctx, painted.roadside, camera);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VIEW.width, NEAR_Y + ROAD.margin);
      ctx.clip();
      drawLamps(frame, painted.lamps);
      drawBeaconLight(frame, false);
      ctx.restore();
    },
    inFront(frame) {
      if (!painted || place(frame)) return;
      drawBeaconLight(frame, true);
      // Only about the feet, and thin: nothing on the road is to be hidden by it.
      drawMist(frame, painted.mist[1], NEAR_Y - 12, 1.2, 0.2);
      drawSheet(frame.ctx, painted.front, frame.camera);
    },
  };
}
