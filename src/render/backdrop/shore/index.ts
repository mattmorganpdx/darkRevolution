import { ROAD, VIEW } from '../../../data/tuning';
import { stages } from '../../../data/stages';
import { tremorNow } from '../../../watch';
import { clamp, smooth } from '../../rig/pose';
import type { RoadFrame } from '../../types';
import { NEAR_Y } from '../../view';
import { drawBeaconLight } from '../cinder';
import { drawSheet, type Sheet } from '../sheet';
import type { Backdrop } from '../types';
import { paintDunes, paintFront, paintRoad, paintRoadside } from './beach';
import { S } from './colours';
import { HORIZON, paintClouds, paintSea, paintSky, paintSmoke, VAST, vastShape } from './sky';

const ID = 'scorched-shore';

interface Painted {
  sky: Sheet[];
  sea: Sheet;
  smoke: Array<{ canvas: HTMLCanvasElement; y: number; speed: number; drift: number }>;
  near: Sheet[];
  front: Sheet;
}

function paint(): Painted {
  const stage = stages.get(ID);
  return {
    sky: [paintSky(), paintClouds(stage.length)],
    sea: paintSea(),
    smoke: [
      { canvas: paintSmoke(5, 100, 0.72, 19), y: 46, speed: 0.04, drift: 0.05 },
      { canvas: paintSmoke(8, 60, 0.95, 12), y: 90, speed: 0.09, drift: 0.11 },
    ],
    near: [paintDunes(stage), paintRoad(stage), paintRoadside(stage)],
    front: paintFront(stage),
  };
}

/** Steps for it to come out of the smoke and to be gone into it again, and how long its walk takes. */
const SHOWS = { in: 70, walks: 100, stays: 150, out: 130 };

/**
 * Now and then something darkens the smoke from behind and takes two steps, and the road shakes with them. It is
 * somewhere else each time, a little larger the farther one has come, and it is never seen well.
 */
function drawVast({ ctx, camera, state }: RoadFrame): void {
  const tremors = stages.get(state.stage.id).tremors;
  if (!tremors) return;
  // It is there a little before its foot comes down.
  const early = tremorNow({ ...state, step: state.step + SHOWS.in });
  if (!early) return;
  const { times, since } = early;
  const walked = smooth(clamp((since - SHOWS.in + 30) / SHOWS.walks));
  const seen = Math.min(clamp(since / SHOWS.in), 1 - clamp((since - SHOWS.in - SHOWS.walks - SHOWS.stays) / SHOWS.out));
  const level = Math.round(seen * VAST.levels);
  if (!level) return;
  const place = 90 + ((times * 137 + 210) % 300);
  const size = Math.min(2, Math.floor((camera.x / tremors.until) * 3));
  const canvas = vastShape(level, Math.round(walked * (VAST.strides - 1)), size);
  ctx.drawImage(canvas, Math.round(place - VAST.width / 2 + walked * 22) + camera.shakeX, HORIZON + 6 - VAST.height + camera.shakeY);
}

function drawSmoke({ ctx, camera, time }: RoadFrame, { canvas, y, speed, drift }: Painted['smoke'][number]): void {
  const from = Math.floor((((time * drift + camera.x * speed) % VIEW.width) + VIEW.width) % VIEW.width);
  for (const x of [-from, VIEW.width - from]) ctx.drawImage(canvas, x + camera.shakeX, y + camera.shakeY);
}

/** The dawn on the water, broken up, brightest under the sun. */
function drawGlitter({ ctx, camera, time }: RoadFrame): void {
  ctx.fillStyle = S.seaLit;
  for (let i = 0; i < 46; i++) {
    const row = (i * 7) % 26;
    const lit = Math.sin(time / 26 + i * 2.7);
    if (lit < 0.1) continue;
    const near = i % 3 ? 132 + (((i * 53) % 60) - 30) * (0.5 + row / 20) : (i * 97) % VIEW.width;
    ctx.fillRect(Math.round(near - lit * (2 + row / 5)) + camera.shakeX, HORIZON + 2 + row + camera.shakeY, Math.max(1, Math.round(lit * (4 + row / 3))), 1);
  }
}

/** The last thin reach of a wave along the far edge of the road: it comes up the sand and slides back. */
function drawSurf({ ctx, camera, time }: RoadFrame): void {
  const reach = Math.sin(time / 74);
  const edge = NEAR_Y - ROAD.depth - 1;
  for (let x = 0; x < VIEW.width; x += 2) {
    const at = x + camera.x;
    const up = Math.sin(at / 47) * 1.6 + Math.sin(at / 19 + time / 60) * 1.1 + reach * 2.4;
    const y = Math.round(edge + up);
    ctx.fillStyle = Math.sin(at / 7.3 + time / 31) > -0.35 ? S.foam : S.foamDim;
    if (Math.sin(at / 61 + 2) + reach * 0.6 > -0.75) ctx.fillRect(x + camera.shakeX, y + camera.shakeY, 2, 1);
    if (reach < 0 && (at >> 1) % 3 === 0) {
      ctx.fillStyle = S.foamDim;
      ctx.fillRect(x + camera.shakeX, y + 3 + camera.shakeY, 1, 1);
    }
  }
}

/** Cinders on the wind, up from the sea. */
function drawCinders({ ctx, camera, time }: RoadFrame): void {
  for (let i = 0; i < 26; i++) {
    const speed = 0.35 + (i % 5) * 0.13;
    const x = (((i * 83 + time * speed - camera.x * (0.5 + (i % 4) * 0.25)) % VIEW.width) + VIEW.width) % VIEW.width;
    const y = (((i * 47 - time * speed * 0.35 + Math.sin(time / 40 + i) * 7) % 220) + 220) % 220;
    ctx.fillStyle = i % 4 ? '#7a5a60' : Math.sin(time / 9 + i) > 0 ? S.ember : '#8c3a26';
    ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
  }
}

export function scorchedShore(): Backdrop {
  // Painted when it is first seen: there is no canvas in Node.
  let painted: Painted | null = null;
  return {
    id: ID,
    behind(frame) {
      painted ??= paint();
      const { ctx, camera } = frame;
      ctx.fillStyle = S.verge;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      for (const each of painted.sky) drawSheet(ctx, each, camera);
      drawSheet(ctx, painted.sea, camera);
      drawGlitter(frame);
      drawVast(frame);
      for (const each of painted.smoke) drawSmoke(frame, each);
      const [dunes, road, roadside] = painted.near;
      drawSheet(ctx, dunes, camera);
      drawSheet(ctx, road, camera);
      drawSurf(frame);
      drawSheet(ctx, roadside, camera);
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
      drawCinders(frame);
      drawSheet(frame.ctx, painted.front, frame.camera);
    },
  };
}
