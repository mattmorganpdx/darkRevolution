import { stages } from '../data/stages';
import { backdrops } from './backdrop';
import { drawDebug } from './debug';
import { createFighterPainter, drawShadow } from './fighters';
import { createFx } from './fx';
import { VIEW } from '../data/tuning';
import { drawAims } from './props/aims';
import { sleepers } from './props/bound';
import { drawGround } from './props/patches';
import { drawPrompts, standingProps, type Standing } from './props';
import { drawPassing } from './props/sides';
import { drawHiddenBlows } from './props/thumb';
import { drawWays } from './props/ways';
import type { Camera, Ctx, Renderer, RoadFrame } from './types';

/** The light of the place, on everybody and everything on the road. What shines by itself is drawn after it. */
function lightAll(ctx: Ctx, colour: string): void {
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.globalCompositeOperation = 'source-over';
}

export function createRenderer(ctx: Ctx, { debug = false, label = () => '' }: { debug?: boolean; label?: RoadFrame['label'] } = {}): Renderer {
  const camera: Camera = { x: 0, shakeX: 0, shakeY: 0 };
  let fx = createFx();
  let figures = createFighterPainter();
  let time = 0;
  return {
    draw(state, events, options) {
      camera.x = Math.round(state.stage.scroll);
      const frame: RoadFrame = { ctx, state, events, camera, marks: new Map(), time: time++, options, label };
      for (const layer of fx) layer.update?.(frame);
      const { backdrop: behind, colours } = stages.get(state.stage.id);
      const backdrop = backdrops.get(behind);
      backdrop.behind(frame);
      for (const layer of fx) layer.under?.(frame);
      drawGround(frame);
      drawWays(frame);
      drawAims(frame);
      for (const f of state.fighters) drawShadow(frame, f);
      const standing: Standing[] = [...standingProps(frame), ...figures.remains(frame), ...[...sleepers(frame), ...state.fighters].flatMap((f) => figures.standing(frame, f))];
      for (const each of standing.toSorted((a, b) => b.z - a.z)) each.draw();
      if (colours) lightAll(ctx, colours.light);
      for (const layer of fx) layer.draw(frame);
      backdrop.inFront?.(frame);
      drawPassing(frame);
      drawHiddenBlows(frame);
      drawPrompts(frame);
      if (debug) drawDebug(frame);
    },
    reset() {
      fx = createFx();
      figures = createFighterPainter();
    },
  };
}
