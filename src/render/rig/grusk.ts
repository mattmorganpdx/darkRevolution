// PLACEHOLDER: Grusk (M1) paints the real one. This shows that the same joints and poses carry a body twice as tall and
// far wider: another `Build`, thicker limbs, his own poses for each action.
import { beside, solve, type Build, type Limb } from './body';
import { breathe, keyed, paintTrail, stride, strikeNow, through } from './motion';
import { BONES_HURT, BONES_STAGGER } from './moves/blackbones';
import { DOWN, FALLEN, RISE } from './moves/elf';
import { ink, type Ink, type Plate } from './plate';
import { pose, type Pose } from './pose';
import { strikePose, type Strike } from './timing';
import type { Look, RigEntry } from './types';
import { paintWeapon, twinhead } from './weapons';

const BUILD: Build = { scale: 2, hips: 15.5, thigh: 8, shin: 8, torso: 17, neck: 4.5, upper: 9, fore: 10, drop: 2.5, apart: 10 };
const HIDE = ink('#5c7046', { light: '#768c5a', dark: '#3f4f31', rim: '#a9c07e' });
const HIDE_FAR = ink('#3f4f31', { dark: '#2d3924', rim: '#6d8052' });
const IRON = ink('#4a4650', { light: '#66616e', dark: '#302d36', rim: '#908a9a' });
const LEATHER = ink('#4e3527', { light: '#6b4b37', dark: '#352319', rim: '#8d6549' });
const TUSK = ink('#e8dfc4');
const EYE = ink('#f0a040');
const COIN = ink('#d8a83c', { light: '#f0cc70', dark: '#8f6a20' });

const STANCE: Partial<Pose> = { lean: 12, bend: 12, nod: -12, y: -1, arm: -70, reach: 0.8, aim: 58, both: 1, hold: 11, nearX: -8, farX: 8 };
const CHOP: Strike = {
  wind: [[0.6, { lean: -10, arm: 100, reach: 0.95, aim: 138, hold: -9, x: -3 }], [0.9, { lean: -14, arm: 104, reach: 0.95, aim: 146, hold: -9, x: -4 }]],
  blows: [[[0, { lean: 34, y: -3, arm: -10, reach: 1, aim: -26, hold: -9, x: 3, nearX: -10, farX: 11 }], [1, { lean: 38, y: -4, arm: -16, reach: 1, aim: -28, hold: -9, x: 3, nearX: -10, farX: 11 }]]],
  rest: [[0.5, { lean: 38, y: -4, arm: -16, reach: 1, aim: -28, hold: -9, x: 3, nearX: -10, farX: 11 }]],
};

function poseOf({ fighter: f, time }: Look): Pose {
  const stance = pose(STANCE);
  const { action } = f;
  const now = strikeNow(f);
  if (now) return strikePose(CHOP, now.def, stance, now.at);
  const t = through(f);
  if (action.kind === 'move' || action.kind === 'enter') return stride(stance, action.step / 50, 8, 3);
  if (action.kind === 'hurt') return keyed(BONES_HURT, stance, t);
  if (action.kind === 'stagger') return keyed(BONES_STAGGER, stance, t);
  if (action.kind === 'down') return keyed(DOWN, stance, t);
  if (action.kind === 'rise') return keyed(RISE, stance, t);
  if (action.kind === 'dead' || action.kind === 'pile') return keyed(FALLEN, stance, t);
  return breathe(stance, time);
}

function paint(plate: Plate, p: Pose, { fighter: f }: Look): void {
  const b = solve(BUILD, p);
  if (strikeNow(f)) paintTrail(plate, BUILD, f, CHOP, pose(STANCE), twinhead);
  const arm = ({ root, joint, end }: Limb, c: Ink) => {
    plate.limb(root, joint, 4, 3.2, c);
    plate.limb(joint, end, 3.4, 2.6, LEATHER);
    plate.disc(end, 2.6, c);
  };
  const leg = ({ root, joint, end }: Limb, c: Ink) => {
    plate.limb(root, joint, 4.2, 3.2, c);
    plate.limb(joint, end, 3.2, 2.6, LEATHER);
    plate.polygon([beside(end, 0, -2.6, 1.6), beside(end, 0, 2.4, 1.6), beside(end, 0, 6, -0.6), beside(end, 0, 6, -2), beside(end, 0, -2.8, -2)], LEATHER);
  };
  const s = (x: number, y: number) => beside(b.neck, b.chestTurn, x, y);
  const h = (x: number, y: number) => beside(b.head, b.headTurn, x, y);
  arm(b.farArm, HIDE_FAR);
  leg(b.farLeg, HIDE_FAR);
  leg(b.nearLeg, HIDE);
  plate.polygon([s(-8, 1), s(5, 1), s(9, -5), beside(b.hips, b.hipTurn, 8, 2), beside(b.hips, b.hipTurn, 5, -4), beside(b.hips, b.hipTurn, -5, -4), beside(b.hips, b.hipTurn, -7, 3), s(-9, -6)], HIDE);
  plate.polygon([beside(b.hips, b.hipTurn, -7, 3), beside(b.hips, b.hipTurn, 8, 3), beside(b.hips, b.hipTurn, 6, -7), beside(b.hips, b.hipTurn, -6, -7)], LEATHER);
  // Chains across him, with coins on them.
  plate.inlay(() => plate.line(s(-7, 0), s(7, -11), IRON));
  for (const t of [0.3, 0.55, 0.8]) plate.disc(s(-7 + 14 * t, -11 * t - 1), 1.1, COIN);
  plate.together(() => {
    plate.disc(h(0, 0), 4.2, HIDE);
    plate.polygon([h(-1, -1), h(5.4, -0.6), h(5.4, -4.4), h(0, -5)], HIDE);
  });
  plate.polygon([h(-1, 0), h(-6.4, 3), h(-2.4, -2)], HIDE);
  plate.inlay(() => plate.disc(h(2.8, 0.6), 0.6, EYE));
  plate.polygon([h(4, -3), h(5.4, -3), h(5.2, 0.2)], TUSK);
  paintWeapon(plate, twinhead, b.weapon);
  arm(b.nearArm, HIDE);
  plate.limb(b.nearArm.root, beside(b.nearArm.root, 0, 0, -1), 4.8, 4.4, IRON);
}

export const grusk: RigEntry = { id: 'grusk', build: BUILD, pose: poseOf, paint };
