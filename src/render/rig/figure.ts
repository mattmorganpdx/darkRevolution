import { drawLine, fillPolygon, type Vec } from '../pixels';
import type { Ctx } from '../types';
import type { Figure } from './types';

interface Placed {
  x: number;
  y: number;
  turn: number;
}

/** Where every joint of a figure is, from its feet, and how far it is turned in all. */
export function placeJoints({ rig, pose }: Figure): Map<string, Placed> {
  const placed = new Map<string, Placed>();
  for (const { name, parent, at } of rig.joints) {
    const from = parent === null ? { x: pose.x ?? 0, y: pose.y ?? 0, turn: 0 } : placed.get(parent);
    if (!from) throw new Error(`Joint "${name}" comes before its parent "${parent}"`);
    const [x, y] = turned(from, at);
    placed.set(name, { x, y, turn: from.turn + (pose.angles[name] ?? 0) });
  }
  return placed;
}

const turned = ({ x, y, turn }: Placed, [px, py]: Vec): Vec => {
  const angle = (turn * Math.PI) / 180;
  return [x + px * Math.cos(angle) - py * Math.sin(angle), y + px * Math.sin(angle) + py * Math.cos(angle)];
};

/** Draws a figure with its feet at a place on the picture. */
export function drawFigure(ctx: Ctx, figure: Figure, x: number, y: number, facing: -1 | 1): void {
  const joints = placeJoints(figure);
  for (const part of figure.rig.parts) {
    const joint = joints.get(part.joint);
    if (!joint) throw new Error(`No joint "${part.joint}"`);
    const onPicture = (p: Vec): Vec => {
      const [px, py] = turned(joint, p);
      return [x + facing * px, y - py];
    };
    if (part.shape === 'line') drawLine(ctx, onPicture(part.from), onPicture(part.to), part.colour, part.thick);
    else fillPolygon(ctx, part.points.map(onPicture), part.colour);
  }
}
