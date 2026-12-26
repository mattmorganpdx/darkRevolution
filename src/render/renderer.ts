import { stages } from '../data/stages';
import { backdrops } from './backdrop';
import { drawDebug } from './debug';
import { createFighterPainter, drawShadow } from './fighters';
import { createFx } from './fx';
import { drawPrompts, standingProps, type Standing } from './props';
import type { Camera, Ctx, Renderer, RoadFrame } from './types';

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
      const backdrop = backdrops.get(stages.get(state.stage.id).backdrop);
      backdrop.behind(frame);
      for (const layer of fx) layer.under?.(frame);
      for (const f of state.fighters) drawShadow(frame, f);
      const standing: Standing[] = [...standingProps(frame), ...figures.remains(frame), ...state.fighters.map((f) => ({ z: f.z, draw: () => figures.draw(frame, f) }))];
      for (const each of standing.toSorted((a, b) => b.z - a.z)) each.draw();
      for (const layer of fx) layer.draw(frame);
      backdrop.inFront?.(frame);
      drawPrompts(frame);
      if (debug) drawDebug(frame);
    },
    reset() {
      fx = createFx();
      figures = createFighterPainter();
    },
  };
}
