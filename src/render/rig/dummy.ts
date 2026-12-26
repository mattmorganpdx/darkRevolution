// The straw toll-dummy: a straw man on a post in a toll-collector's hat, with a coin painted on him to hit.
import type { Vec } from '../pixels';
import { beside, type Build } from './body';
import { through } from './motion';
import { ink, type Plate } from './plate';
import { pose, REST, type Pose } from './pose';
import type { Look, RigDef } from './types';

const BUILD: Build = { scale: 1, hips: 16, thigh: 8, shin: 8, torso: 14, neck: 6, upper: 7, fore: 7, drop: 1, apart: 4 };
const WOOD = ink('#6b4a30', { light: '#8a6242', dark: '#472f20', rim: '#b08458' });
const SACK = ink('#a08a5c', { light: '#bca573', dark: '#74623f', rim: '#dcc894' });
const STRAW = ink('#cda94e', { light: '#e6c56c', dark: '#94762f', rim: '#f6e09a' });
const FELT = ink('#4a3a52', { light: '#655070', dark: '#32263a', rim: '#8f78a0' });
const BAND = ink('#8c3230');
const ROPE = ink('#5a4630');
const COIN = ink('#d8a83c', { light: '#f0cc70', dark: '#8f6a20' });
const MARK = ink('#3a2a20');

function poseOf({ fighter: f, time }: Look): Pose {
  const { action } = f;
  // It rocks on its post when it is hit.
  if (action.kind === 'hurt' || action.kind === 'stagger') return pose({ lean: -22 * Math.cos(action.step * 0.7) * (1 - through(f)) });
  if (action.kind === 'dead' || action.kind === 'down') return pose({ lean: -86 * Math.min(1, through(f) * 2) });
  return { ...REST, lean: Math.sin(time / 40) * 0.8 };
}

function paint(plate: Plate, p: Pose): void {
  const at = (x: number, y: number): Vec => beside([0, 2], -p.lean, x, y - 2);
  const shape = (points: Vec[]) => points.map(([x, y]) => at(x, y));
  plate.polygon(shape([[-1.6, 0], [1.6, 0], [1.6, 20], [-1.6, 20]]), WOOD);
  plate.polygon(shape([[-13, 26], [13, 27.4], [13, 30.4], [-13, 29]]), WOOD);
  for (const x of [-13, 13]) plate.polygon(shape([[x - 2, 31], [x + 2, 31], [x + 3.4, 25], [x + 1, 26.4], [x - 0.6, 24], [x - 3, 25.6]]), STRAW);
  // Straw out of the bottom of the sack, the sack, and the rope round it.
  plate.polygon(shape([[-6, 16], [6, 16], [7.6, 10], [4.4, 12], [2.4, 8.6], [0, 11.6], [-2.8, 8.4], [-4.6, 12], [-7.8, 10.4]]), STRAW);
  plate.polygon(shape([[-5.4, 31], [5.4, 31], [7.2, 25], [6.4, 14.4], [-6.4, 14.4], [-7.2, 25]]), SACK);
  plate.inlay(() => {
    plate.line(at(-6.6, 18), at(6.6, 18), ROPE);
    plate.disc(at(0.6, 24.6), 3.6, MARK);
    plate.disc(at(0.6, 24.6), 2.7, COIN);
    plate.line(at(0.6, 25.8), at(0.6, 23.6), MARK);
  });
  plate.polygon(shape([[-3, 31], [3, 31], [5, 34.6], [4.4, 39.4], [0.6, 41.6], [-3.8, 40], [-5, 35]]), SACK);
  plate.inlay(() => {
    plate.line(at(-2.8, 32), at(2.8, 32), ROPE);
    // Two stitched crosses for eyes.
    for (const x of [-0.6, 3]) {
      plate.line(at(x - 0.8, 37.4), at(x + 0.8, 35.8), MARK);
      plate.line(at(x + 0.8, 37.4), at(x - 0.8, 35.8), MARK);
    }
  });
  // A toll-collector's hat: a wide brim, a tall crown leaning back, a band with his badge on it.
  for (const x of [-4.4, 4.6]) plate.polygon(shape([[x - 1.4, 39], [x + 1.4, 39], [x + (x > 0 ? 2 : -2), 34.6]]), STRAW);
  plate.polygon(shape([[-4.2, 39.4], [4.6, 39.4], [3.4, 48.4], [-0.4, 47.2], [-4.8, 49.4]]), FELT);
  plate.inlay(() => plate.polygon(shape([[-5, 42.2], [5, 42.2], [5, 40], [-5, 40]]), BAND));
  plate.polygon(shape([[-9.4, 40.4], [-4, 38.6], [5, 38.6], [10, 40.6], [9.4, 38], [4, 36.8], [-4, 36.8], [-9, 38]]), FELT);
  plate.disc(at(2.4, 42), 1.5, COIN);
}

export const dummy: RigDef = { id: 'dummy', build: BUILD, pose: poseOf, paint: (plate, p) => paint(plate, p) };
