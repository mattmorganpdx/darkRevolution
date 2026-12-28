// What is said over Harrowroot's fight, each thing only the first time: hit the pod; that is why it flew back, and so many
// more; hit the light. Whoever hits a pod by chance is told afterwards what they have done.
import { fighters } from '../../data/fighters';
import { OAK } from '../../data/fighters/harrowroot';
import { missiles } from '../../data/missiles';
import { ROAD, VIEW } from '../../data/tuning';
import { isComing } from '../../sim';
import type { Fighter, SimState } from '../../sim/types';
import type { RoadFrame } from '../types';
import { project } from '../view';
import { drawPrompt } from './prompts';
import { readerOf } from './signs';

/** Clear of the corner that is under a thumb, for whoever plays by touch, and of both edges. */
const inside = (x: number) => Math.max(92, Math.min(VIEW.width - 130, x));

export function drawOakWords(frame: RoadFrame): void {
  const oak = frame.state.fighters.find((f) => f.def === 'harrowroot' && f.action.kind !== 'dead' && !isComing(f));
  if (!oak) return;
  const { state, camera, label } = frame;
  const { sent = 0, sags = 0, lifts = 0 } = oak.memory;
  const over = (parts: Parameters<typeof drawPrompt>[1]) => drawPrompt(frame, parts, inside(project(camera, oak.x, 0, 0).x), 58);
  // A finger's button has the word on it already.
  const hit = (x: number, what: string) => {
    const key = label('light', readerOf(state, x));
    return [{ key }, key === 'HIT' ? what : `HIT ${what}`];
  };
  if (!sent) {
    const pod = state.missiles.find((m) => m.team === oak.team && missiles.get(m.missile).returns && (m.left !== undefined || (m.vy < 0 && m.y < 90)));
    if (!pod) return;
    const { x } = project(camera, pod.x, 0, pod.z);
    return drawPrompt(frame, hit(pod.x, 'THE POD BACK'), inside(x), project(camera, 0, 0, ROAD.depth / 2).y - 78);
  }
  if (!sags) return leftOf(oak, state) > 0 ? over([`THE POD FLIES BACK! ${leftOf(oak, state)} MORE`]) : undefined;
  if (sags === 1 && oak.action.kind === 'stoop' && oak.action.step < oak.action.length - fighters.get(oak.def).stoops!.goes) return over(hit(oak.x, 'THE GREEN LIGHT'));
  if (lifts === 1 && oak.parts.some((p) => p.id === 'hollow' && p.there)) over(['HE LIFTS A FOOT!', ...hit(oak.x, 'THE LIGHT')]);
}

/** Pods until he sags. One that is on its way has done it already. */
const leftOf = (oak: Fighter, { missiles: flying }: Readonly<SimState>): number =>
  Math.round((oak.parts.find((p) => p.id === 'crack')?.health ?? 0) / OAK.each) - flying.filter((m) => m.missile === 'pod-back').length;
