import type { RackPlace } from '../../sim';
import type { RoadFrame } from '../types';
import { project } from '../view';

const WOOD = { mid: '#6a4a38', light: '#8f6a4c', dark: '#33221d', line: '#17121a' };
const METAL = { light: '#e4edf3', mid: '#a9b6c2', dark: '#5d6b7c', brass: '#c99b45', grip: '#4a2f22' };

/** A rack of weapons at the far side of the road: two posts, two rails, and one of each kind leaning on them. */
export function drawRack({ ctx, camera }: Pick<RoadFrame, 'ctx' | 'camera'>, { x: at, z }: RackPlace): void {
  const { x, y } = project(camera, at, 0, z);
  if (x < -40 || x > 520) return;
  const rect = (dx: number, up: number, width: number, height: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x + dx, y - up, width, height);
  };
  rect(-22, 1, 44, 3, 'rgba(0, 0, 0, 0.45)');
  for (const dx of [-20, 17]) {
    rect(dx - 1, 33, 5, 34, WOOD.line);
    rect(dx, 32, 3, 32, WOOD.mid);
    rect(dx, 32, 1, 32, WOOD.light);
    rect(dx - 2, 2, 7, 3, WOOD.dark);
  }
  const rail = (up: number) => {
    rect(-22, up + 1, 44, 5, WOOD.line);
    rect(-21, up, 42, 3, WOOD.mid);
    rect(-21, up, 42, 1, WOOD.light);
  };
  rail(10);
  // A sword, point down; an axe; a spear.
  rect(-13, 34, 3, 4, METAL.grip);
  rect(-16, 30, 9, 2, METAL.brass);
  rect(-13, 28, 3, 22, METAL.mid);
  rect(-13, 28, 1, 22, METAL.light);
  rect(-1, 40, 2, 38, WOOD.light);
  rect(1, 40, 6, 10, METAL.mid);
  rect(6, 42, 2, 14, METAL.light);
  rect(-5, 38, 4, 6, METAL.dark);
  rect(11, 46, 2, 44, WOOD.light);
  rect(10, 54, 4, 9, METAL.mid);
  rect(11, 57, 2, 12, METAL.light);
  rail(24);
}
