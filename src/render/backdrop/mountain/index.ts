import { stages } from '../../../data/stages';
import { ROAD, VIEW } from '../../../data/tuning';
import type { SidePlace } from '../../../data/types';
import type { SimState } from '../../../sim/types';
import { isWon, sideOf } from '../../../sim';
import { heartNow } from '../../../watch';
import { drawFlame, glow } from '../../light';
import { hangChain } from '../../links';
import type { RoadFrame } from '../../types';
import { NEAR_Y, project } from '../../view';
import { drawSheet, type Sheet } from '../sheet';
import type { Backdrop } from '../types';
import { C } from './colours';
import { paintFloor, paintFront, paintVeins } from './floor';
import { HEARTH, paintForge } from './forge';
import { HEART, paintHeart, SIZES } from './heart';
import { drawMouth, drawNearTeeth } from './mouth';
import { FOOT, GRATE, gratesIn, MOUTH, paintDeep, paintFarRibs, paintNearRibs, paintWall } from './walls';

const ID = 'inside-the-mountain';

interface Painted {
  far: Sheet[];
  wall: Sheet;
  floor: Sheet;
  veins: Sheet;
  front: Sheet;
  hearts: Array<ReturnType<typeof paintHeart>>;
  grates: number[];
}

function paint(): Painted {
  const stage = stages.get(ID);
  return {
    far: [paintDeep(), paintFarRibs(stage), paintNearRibs(stage)],
    wall: paintWall(stage), floor: paintFloor(stage), veins: paintVeins(stage), front: paintFront(stage),
    hearts: SIZES.map(paintHeart), grates: gratesIn(stage),
  };
}

/** How bright the fire in the stone is, 0 to 1: up with each beat, twice, the second time less. */
export function pulseOf(state: SimState): number {
  const beat = heartNow(state);
  if (!beat) return 0;
  const { at, every } = beat;
  const second = at - every * 0.28;
  return Math.max(Math.exp(-at / 13), second >= 0 ? 0.6 * Math.exp(-second / 12) : 0);
}

/** Behind iron bars it never goes out. */
function drawGrates({ ctx, camera, time, options }: RoadFrame, grates: readonly number[]): void {
  for (const at of grates) {
    const { x } = project(camera, at, 0, 0);
    if (x < -40 || x > VIEW.width + 40) continue;
    const foot = FOOT - GRATE.foot + camera.shakeY;
    for (const [dx, high] of [[-11, 26], [0, 38], [11, 28]]) drawFlame(ctx, x + dx, foot, high, time + dx * 7 + at, 'blue');
    glow(ctx, x, foot - 16, 60 + (options.lessFlashing ? 0 : 2 * (Math.floor(time / 8) % 2)), '#4fa0ff', 0.4);
    ctx.fillStyle = C.ironDark;
    for (let dx = -GRATE.half + 4; dx < GRATE.half; dx += 8) ctx.fillRect(x + dx, FOOT - GRATE.top + camera.shakeY, 3, GRATE.top - GRATE.foot);
    ctx.fillRect(x - GRATE.half, FOOT - 36 + camera.shakeY, GRATE.half * 2, 3);
  }
}

/** The mouths in the wall, and the chains that hold them open. With its chain cut one is dark, and smokes. */
function drawMouths({ ctx, camera, state, time }: RoadFrame): void {
  for (const { patch, x: at, until } of stages.get(state.stage.id).hazards ?? []) {
    if (patch !== 'breath' || at === undefined) continue;
    const { x } = project(camera, at, 0, 0);
    if (x < -240 || x > VIEW.width + 240) continue;
    const y = FOOT + camera.shakeY;
    const middle = y - (MOUTH.top + MOUTH.foot) / 2;
    const chain = state.things.find((t) => t.place === until);
    const breath = state.patches.find((p) => p.patch === 'breath' && p.x === at);
    const place = stages.get(state.stage.id).things.find((t) => t.id === until)!;
    const eye = project(camera, place.x, 34, ROAD.depth);
    const lip = x + (place.x < at ? -1 : 1) * (MOUTH.width / 2 + 4);
    if (chain) {
      // It draws breath: the fire in it grows until it comes.
      const draws = breath ? Math.min(1, breath.step / breath.warns) : 0;
      glow(ctx, x, middle, 34 + 22 * draws, '#4fa0ff', 0.4 + 0.5 * draws);
      for (const dx of [-14, 0, 14]) drawFlame(ctx, x + dx, y - MOUTH.foot - 2, 12 + 26 * draws + (dx ? 0 : 6), time + dx * 5, 'blue');
      hangChain(ctx, [eye.x, eye.y], [(eye.x + lip) / 2, y - 100], 0, 2);
      hangChain(ctx, [(eye.x + lip) / 2, y - 100], [lip, y - 74], 0, 2);
      ctx.fillStyle = C.iron;
      ctx.fillRect(Math.round((eye.x + lip) / 2) - 5, y - 105, 10, 10);
      continue;
    }
    // Shut.
    ctx.fillStyle = C.rib;
    ctx.fillRect(x - MOUTH.width / 2 + 2, y - MOUTH.top + 14, MOUTH.width - 4, MOUTH.top - MOUTH.foot - 14);
    ctx.fillStyle = C.ribDark;
    for (let row = 0; row < 4; row++) ctx.fillRect(x - MOUTH.width / 2 + 3, y - MOUTH.top + 26 + row * 13, MOUTH.width - 6, 2);
    ctx.fillStyle = C.black;
    ctx.fillRect(x - MOUTH.width / 2 + 2, Math.round(middle) + 4, MOUTH.width - 4, 3);
    hangChain(ctx, [lip, y - 74], [lip - 4, y - 34], 0, 2);
    hangChain(ctx, [eye.x, eye.y - 40], [eye.x + 3, eye.y - 6], 0, 2);
    ctx.fillStyle = '#5d5763';
    for (let i = 0; i < 6; i++) {
      const life = (time * 0.6 + i * 23) % 130;
      ctx.fillRect(Math.round(x + Math.sin(life / 14 + i) * 5 + (i - 3) * 5), Math.round(middle - life * 0.6), life < 60 ? 3 : 2, 2);
    }
  }
}

function drawHeart({ ctx, camera, options }: RoadFrame, hearts: Painted['hearts'], pulse: number): void {
  const { x } = project(camera, HEART.x, 0, 0);
  if (x > VIEW.width + 420) return;
  // It is seen by its light first.
  glow(ctx, x, HEART.y + camera.shakeY, 220, C.ember, 0.24 + 0.2 * pulse);
  if (x > VIEW.width + HEART.half) return;
  const { stone, cracks } = hearts[Math.round(pulse * (hearts.length - 1))];
  ctx.drawImage(stone, x - HEART.half, camera.shakeY);
  ctx.globalAlpha = options.lessFlashing ? 0.7 : 0.45 + 0.55 * pulse;
  ctx.drawImage(cracks, x - HEART.half, camera.shakeY);
  ctx.globalAlpha = 1;
  glow(ctx, x, HEART.y + camera.shakeY, 92, C.ember, 0.22 + 0.4 * pulse);
}

/** Sparks out of the cracks, in front of everything but barely there. */
function drawSparks({ ctx, camera, time }: RoadFrame): void {
  for (let i = 0; i < 20; i++) {
    const life = (time * (0.35 + (i % 4) * 0.12) + i * 47) % 220;
    const x = (((i * 131 - camera.x * (0.7 + (i % 3) * 0.25) + Math.sin(life / 22 + i) * 9) % VIEW.width) + VIEW.width) % VIEW.width;
    ctx.fillStyle = life < 60 ? C.emberHot : life < 140 ? C.ember : C.emberDim;
    ctx.fillRect(Math.round(x), Math.round(NEAR_Y - 20 - life * 0.95), 1, 1);
  }
}

/** Where a Beacon burns it is warm, and the red of the place gives way. */
function drawBeacons({ ctx, camera, state, time, options }: RoadFrame, over: boolean): void {
  for (const b of stages.get(state.stage.id).beacons) {
    if (!state.stage.lit.includes(b.id)) continue;
    const { x, y } = project(camera, b.x, 0, b.z);
    if (x < -160 || x > VIEW.width + 160) continue;
    const size = (b.small ? 0.65 : 1) * (options.lessFlashing ? 1 : 1 + 0.03 * Math.sin(time / 9));
    glow(ctx, x, y - (b.small ? 34 : 60), 150 * size, '#f0b468', over ? 0.14 : 0.5);
    if (!over) glow(ctx, x, y + 8, 170 * size, '#d08a50', 0.5, 0.3);
  }
}

/** Off the road, in the forge. The fire is nearly out; it is the Chainstar that has the light, and more of it once the place is won. */
function drawForge(frame: RoadFrame, side: SidePlace, picture: HTMLCanvasElement): void {
  const { ctx, camera, state, time, options } = frame;
  ctx.drawImage(picture, camera.shakeX, camera.shakeY);
  const flicker = options.lessFlashing ? 0 : 3 * (Math.floor(time / 9) % 2);
  for (const [dx, high] of [[-14, 12], [0, 17], [13, 11]]) drawFlame(ctx, HEARTH.x + dx + camera.shakeX, FOOT - 12 + camera.shakeY, high, time + dx * 7, 'ember');
  glow(ctx, HEARTH.x + camera.shakeX, HEARTH.y + camera.shakeY, 96 + flicker, C.ember, 0.42);
  glow(ctx, HEARTH.x + camera.shakeX, FOOT + 14 + camera.shakeY, 120, C.ember, 0.34, 0.3);
  const [x, y] = [side.stand.x + camera.shakeX, NEAR_Y - side.stand.z + camera.shakeY];
  const won = isWon(state.stage, side);
  glow(ctx, x, y - 40, 74, C.emberHot, won ? 0.44 : 0.24, 1.3);
  glow(ctx, x, y, 72, C.emberHot, won ? 0.4 : 0.2, 0.32);
}

export function insideTheMountain(): Backdrop {
  // Painted when it is first seen: there is no canvas in Node.
  let painted: Painted | null = null;
  let forge: HTMLCanvasElement | null = null;
  const place = ({ state }: RoadFrame) => sideOf(state.stage, stages.get(state.stage.id));
  return {
    id: ID,
    behind(frame) {
      painted ??= paint();
      const side = place(frame);
      if (side) return drawForge(frame, side, (forge ??= paintForge(side)));
      const { ctx, camera, state, options } = frame;
      const pulse = options.lessFlashing ? 0.35 : pulseOf(state);
      ctx.fillStyle = C.black;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      for (const each of painted.far) drawSheet(ctx, each, camera);
      glow(ctx, VIEW.width / 2, FOOT - 20 + camera.shakeY, 260, '#7a2416', 0.25 + 0.35 * pulse, 0.5);
      drawHeart(frame, painted.hearts, pulse);
      drawMouth(frame);
      drawSheet(ctx, painted.wall, camera);
      drawSheet(ctx, painted.floor, camera);
      ctx.globalAlpha = 0.3 + 0.7 * pulse;
      drawSheet(ctx, painted.veins, camera);
      ctx.globalAlpha = 1;
      drawGrates(frame, painted.grates);
      drawMouths(frame);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VIEW.width, NEAR_Y + ROAD.margin);
      ctx.clip();
      drawBeacons(frame, false);
      ctx.restore();
    },
    inFront(frame) {
      if (place(frame)) return drawSparks(frame);
      if (!painted) return;
      drawBeacons(frame, true);
      drawSparks(frame);
      drawNearTeeth(frame);
      drawSheet(frame.ctx, painted.front, frame.camera);
    },
  };
}
