// PLACEHOLDER: two legs like towers that go up out of the picture, and a head that comes down. The worked example of a
// giant: the sim's parts say where everything is, and each piece has a depth of its own.
import { ROAD } from '../../data/tuning';
import { partOf } from '../../sim/parts';
import { attackOf } from '../../sim';
import { FLASH } from '../rig/figure';
import { createPlate, ink } from '../rig/plate';
import type { GiantDef, GiantLook, Piece } from './types';

const HIDE = ink('#2c2a35', { light: '#474555', dark: '#1b1922', rim: '#7d8fb8' });
const HIDE_FAR = ink('#1f1d27', { light: '#302e3a', dark: '#131119', rim: '#4d587a' });
const CLAW = ink('#8f98a8', { light: '#c8d2e0', dark: '#565f70', rim: '#eef6ff' });
const EYE = ink('#7ec4ff');
const MAW = ink('#0d1c3a');

/** One plate for all of it: each piece is put together and printed before the next is begun. */
const plate = createPlate();

function leg(look: GiantLook, part: 'near-foot' | 'far-foot', hide: number): Piece {
  const { ctx, fighter: f } = look;
  const now = attackOf(f);
  // The near foot goes up for the stamp and comes down with it.
  const lift = part === 'near-foot' && now && now.at < now.def.windup ? Math.sin(Math.min(1, now.at / (now.def.windup * 0.8)) * Math.PI * 0.5) * 26 : 0;
  return {
    z: f.z + partOf(f, part).z,
    draw() {
      plate.begin(f.facing);
      plate.polygon([[-20, 24 + lift], [18, 24 + lift], [30, 120], [36, 296], [-34, 296], [-24, 120]], hide);
      plate.polygon([[-24, lift], [22, lift], [26, 14 + lift], [14, 34 + lift], [-18, 32 + lift], [-28, 12 + lift]], hide);
      for (const x of [8, 18, 27]) plate.polygon([[x - 5, 12 + lift], [x + 3, 12 + lift], [x + 8, lift]], CLAW);
      const { x, y } = look.at(part);
      plate.print(ctx, x, y, look.flash(part) ? { flat: FLASH } : {});
    },
  };
}

function head(look: GiantLook): Piece[] {
  const { ctx, fighter: f, time } = look;
  const part = partOf(f, 'head');
  if (!part.there) return [];
  return [{
    z: f.z + part.z,
    draw() {
      const breath = Math.round(Math.sin(time / 20) * 2);
      plate.begin(f.facing);
      // The neck goes up and back, out of the picture.
      plate.polygon([[-60, 296], [-120, 296], [-52, 40], [-20, 60]], HIDE_FAR);
      plate.polygon([[-46, 16 + breath], [10, 2], [44, 6], [46, 22], [20, 34 + breath], [6, 62 + breath], [-30, 66 + breath], [-50, 44 + breath]], HIDE);
      plate.polygon([[-10, 14 + breath], [42, 10], [44, 18], [-6, 24 + breath]], MAW);
      for (const x of [6, 18, 30]) plate.polygon([[x, 22 + breath], [x + 6, 22 + breath], [x + 3, 14]], CLAW);
      plate.disc([2, 46 + breath], 4, EYE);
      const { x, y } = look.at('head');
      plate.print(ctx, x, y, look.flash('head') ? { flat: FLASH } : {});
    },
  }];
}

export const standInGiant: GiantDef = {
  id: 'stand-in-giant',
  // The far leg is behind everybody on the road, whatever depth the foot is hit at.
  pieces: (look) => [{ ...leg(look, 'far-foot', HIDE_FAR), z: ROAD.depth + 1 }, leg(look, 'near-foot', HIDE), ...head(look)],
  glint: (look) => look.at('near-foot', 0, 40),
};
