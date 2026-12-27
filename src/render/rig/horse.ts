// Varn's horse. Black to the bone with the Marrow while it is his, with its ribs drawn on it and a cold light in its eyes.
// When he has fallen it shakes that off, and there is a grey horse under it.
//
// It is posed with the same numbers as everybody (`pose.ts`), but they are a horse's: `lean` lifts its front, about its
// hind feet; `nod` lowers its head; `y` is how high its back is; `trail` lifts its mane and its tail; `reach` is how far
// its feet go, `turn` how high; `grip` is how far round it is in its stride, and `hold` 1 at a gallop, 0 at a walk.
import type { Vec } from '../pixels';
import { runsUntil } from '../../sim';
import { beside, bendTo, type Build } from './body';
import { strikeNow, through } from './motion';
import { ink, type Ink, type Plate } from './plate';
import { clamp, pose, smooth, type Pose } from './pose';
import type { Look, RigDef } from './types';

/** Only for what is asked of any figure: its own is below, in pixels. */
const BUILD: Build = { scale: 1, hips: 36, thigh: 18, shin: 18, torso: 40, neck: 20, upper: 15, fore: 17, drop: 0, apart: 4 };

interface Coat {
  coat: Ink;
  far: Ink;
  hoof: Ink;
  mane: Ink;
  muzzle: Ink;
  /** Drawn on it. */
  mark: Ink;
  eye: Ink;
}
const MARROW: Coat = {
  coat: ink('#1d1b26', { light: '#343648', dark: '#121019', rim: '#8ea8b8' }),
  far: ink('#121019', { light: '#1d1c27', dark: '#0b0a10', rim: '#465560' }),
  hoof: ink('#3b444e', { light: '#5b6b78', dark: '#23282f', rim: '#a4c0c8' }),
  mane: ink('#33505a', { light: '#4f7a80', dark: '#1f323a', rim: '#a8e8d4' }),
  muzzle: ink('#2a2935', { light: '#434658', dark: '#1a1822', rim: '#9cb8c4' }),
  mark: ink('#5b6b78'),
  eye: ink('#b9f2cf', { glows: true }),
};
const FREE: Coat = {
  coat: ink('#b8b4b0', { light: '#dedbd4', dark: '#85828a', rim: '#ffffff' }),
  far: ink('#7f7c84', { light: '#96939a', dark: '#5f5c66', rim: '#b8b4b8' }),
  hoof: ink('#5d5048', { light: '#7a6a5e', dark: '#40362f', rim: '#a08c7c' }),
  mane: ink('#f0ebe0', { light: '#ffffff', dark: '#bdb4a6', rim: '#ffffff' }),
  muzzle: ink('#8f8a90', { light: '#aaa5a8', dark: '#6c6870', rim: '#d8d4d4' }),
  mark: ink('#d2cec8'),
  eye: ink('#2a1c18'),
};
const CLOTH = ink('#4a2f56', { light: '#684676', dark: '#30203a', rim: '#9a74a8' });
const HEM = ink('#a8844a', { light: '#d0ac68', dark: '#6c5228', rim: '#f0d8a0' });
const LEATHER = ink('#553a29', { light: '#77543b', dark: '#372418', rim: '#a87a54' });
const FLECK = ink('#15121b', { light: '#2c2936', dark: '#0b0a10', rim: '#4a4658', lined: false });
const DUST = ink('#4c5058', { light: '#666c74', dark: '#34383f', rim: '#848c94' });

const isFree = ({ memory }: Look['fighter']) => (memory.free ?? 0) >= 3;

const STANDS: Partial<Pose> = { reach: 0, turn: 0, hold: 0, grip: 0, trail: 0 };

function poseOf({ fighter: f, time }: Look): Pose {
  const { action, memory } = f;
  const grip = memory.gait ?? 0;
  const { rears = 0 } = memory;
  const breath = Math.sin(time / 26);
  const still = pose(STANDS, { nod: breath * 2 + 4, trail: Math.sin(time / 40) * 5, lean: rears * 30, turn: rears, y: breath > 0.4 ? -0.5 : 0 });
  switch (action.kind) {
    case 'trot':
    case 'move':
    case 'enter': {
      const walks = action.kind === 'trot' && action.pace < 1;
      return pose(STANDS, { reach: walks ? 9 : 13, turn: walks ? 0.35 : 0.7, grip: grip * (walks ? 1.4 : 1), nod: 2 + Math.sin(grip * Math.PI * 4) * 4, trail: walks ? 6 : 16, y: Math.abs(Math.sin(grip * Math.PI * 2)) * 2 });
    }
    case 'attack': {
      const { def, at } = strikeNow(f)!;
      if (at < def.windup) return { ...still, nod: 16 + Math.sin(at / 5) * 5, trail: 8 };
      const over = runsUntil(def);
      const beat = Math.sin(grip * Math.PI * 2);
      if (at < over) return pose(STANDS, { hold: 1, reach: 22, turn: 1, grip, lean: beat * 5, nod: 20 - beat * 8, trail: 48 + beat * 8, y: beat * 2.6 });
      // Stops dead on its haunches, goes up, and comes down shaking its head.
      const t = clamp((at - over) / (def.steps - over));
      const up = Math.sin(clamp((t - 0.12) / 0.6) * Math.PI);
      const skids = clamp(1 - t / 0.14);
      return pose(STANDS, { lean: up * 38 - skids * 6, turn: up, nod: skids * -20 + Math.sin(at / 3) * 8 * clamp((t - 0.6) * 4), trail: up * 20, y: -skids * 4 });
    }
    case 'shakes': {
      const t = through(f);
      const by = Math.sin(clamp(t * 1.1) * Math.PI);
      return pose(STANDS, { nod: 26 * by + Math.sin(action.step * 1.15) * 13 * by, trail: Math.sin(action.step * 1.3) * 34 * by, x: Math.sin(action.step * 1.9) * 1.6 * by, y: -1.5 * by });
    }
    default:
      return still;
  }
}

/** Where a foot is in its stride: forward of its place, and up. */
function foot(at: number, reach: number, high: number): Vec {
  const t = ((at % 1) + 1) % 1;
  if (t < 0.45) return [reach * (1 - (2 * t) / 0.45), 0];
  const s = (t - 0.45) / 0.55;
  return [reach * (-1 + 2 * smooth(s)), Math.sin(s * Math.PI) * high];
}

function paint(plate: Plate, p: Pose, look: Look): void {
  const { fighter: f, time, lessFlashing } = look;
  const { action } = f;
  const c = isFree(f) ? FREE : MARROW;
  const back = p.y;
  // About where its hind feet are.
  const lift = (v: Vec): Vec => {
    if (!p.lean) return [v[0] + p.x, v[1] + back];
    const [x, y] = beside([-26, 8], p.lean, v[0] + 26, v[1] - 8);
    return [x + p.x, y + back];
  };
  const gallop = p.hold > 0.5;
  const high = 3 + 13 * p.turn;
  // Which foot follows which: in pairs across at a trot, the hind ones together and then the fore at a gallop.
  const lag = gallop ? { nearHind: 0, farHind: 0.12, nearFore: 0.5, farFore: 0.62 } : { nearHind: 0, farHind: 0.5, nearFore: 0.5, farFore: 0 };
  const leg = (root: Vec, at: number, hind: boolean, ink: Ink, wide: number) => {
    const r = lift(root);
    const [dx, up] = p.reach > 1 ? foot(p.grip + at, p.reach, p.reach > 10 ? high : 5) : [0, 0];
    // Off the ground when it rears: the fore feet are drawn up before it.
    const rear = clamp(p.lean / 30);
    const to: Vec = hind || rear < 0.05 ? [root[0] + dx + p.x + (hind ? -3 - rear * 2 : 1), 3 + up] : [r[0] + 10 + Math.sin(time / 4 + at * 6) * 4 * rear, 3 + (r[1] - 16 - 3) * rear + up];
    const limb = hind ? bendTo(r, to, 17, 18, -1) : bendTo(r, to, 14.5, 16.5, 1);
    plate.limb(limb.root, limb.joint, wide, wide * 0.5, ink);
    plate.limb(limb.joint, limb.end, wide * 0.46, wide * 0.38, ink);
    plate.disc(limb.joint, wide * 0.52, ink);
    const [hx, hy] = limb.end;
    const tip = clamp((hy - 4) * 5, 0, 55);
    const h = (x: number, y: number) => beside([hx, hy], -tip, x, y);
    // A tuft over each hoof.
    plate.polygon([h(-3.4, 2.6), h(1.4, 3), h(3, 0.4), h(-3.6, 0)], ink === c.far ? c.far : c.mane);
    plate.polygon([h(-2.2, 0.8), h(2.4, 0.8), h(3.8, -3), h(-2.6, -3)], c.hoof);
  };

  // The tail, in three locks that follow one another.
  const root = lift([-32, 45]);
  const lock = (k: number, thick: number) => {
    let at = root;
    let angle = 238 - p.trail * 1.1 + k * 7 + Math.sin(time / 14 + k) * 4;
    for (let i = 0; i < 4; i++) {
      const next = beside(at, angle, 7.4, 0);
      plate.limb(at, next, thick * (1 - i * 0.16), thick * (0.84 - i * 0.2), c.mane);
      at = next;
      angle += 9 - p.trail * 0.12;
    }
  };

  leg([-22, 37], lag.farHind, true, c.far, 6);
  leg([18, 34], lag.farFore, false, c.far, 5);
  plate.together(() => [0, 1, 2].forEach((k) => lock(k, 3)));

  // Neck and head.
  const wither = lift([15, 45]);
  const turn = 50 - p.nod * 1.2 + p.lean * 0.4;
  const n = (x: number, y: number) => beside(wither, turn, x, y);
  const poll = n(25, 2);
  const face = turn - 78 + p.nod * 0.35;
  const h = (x: number, y: number) => beside(poll, face, x, y);

  const b = (x: number, y: number) => lift([x, y]);
  plate.together(() => {
    plate.limb(b(-23, 38), b(-12, 38.5), 11, 10, c.coat);
    plate.limb(b(-12, 38.5), b(14, 37.5), 10, 10.6, c.coat);
    plate.polygon([b(8, 47), n(2, 5.6), n(14, 5.4), n(25, 5), n(26, -4), n(14, -7.6), n(4, -11), b(22, 32)], c.coat);
  });
  plate.inlay(() => {
    if (isFree(f)) {
      // Dapples.
      for (const [x, y, r] of [[-26, 42, 2], [-20, 37, 2.4], [-25, 33, 1.8], [-14, 42, 1.8], [-13, 34, 2], [-5, 38, 1.7], [15, 40, 1.9], [12, 33, 1.7]]) plate.disc(b(x, y), r, c.mark);
      return;
    }
    // Its ribs, its hip and its shoulder, as if they were painted on.
    for (let i = 0; i < 5; i++) {
      const x = 9 - i * 5;
      plate.line(b(x, 45), b(x - 2.4, 38), c.mark);
      plate.line(b(x - 2.4, 38), b(x - 0.4, 31), c.mark);
    }
    plate.line(b(-27, 44), b(-20, 38), c.mark, 2);
    plate.line(b(18, 43), b(16, 34), c.mark, 2);
    for (let u = 3; u < 24; u += 5) plate.disc(n(u, 1.4), 1.1, c.mark);
  });

  leg([-24, 36], lag.nearHind, true, c.coat, 7.6);
  leg([16, 33], lag.nearFore, false, c.coat, 6);

  // The mane streams from the crest of the neck.
  const blow = 14 + p.trail * 0.9;
  for (let i = 0; i < 6; i++) {
    const at = n(4 + i * 4, 5.2);
    const s = (x: number, y: number) => beside(at, 180 - blow * 0.3 + 34 + Math.sin(time / 7 + i) * (4 + p.trail * 0.1) - i * 3, x, y);
    plate.polygon([s(-2, 2.6), s(5, 3), s(12 + (i % 2) * 3, 0), s(6, -2), s(-2, -2.4)], c.mane);
  }
  // The head: long, and square at the end.
  plate.polygon([h(-2, 3), h(-5.4, 9.4), h(0.6, 5.4)], c.coat);
  plate.polygon([h(-3, 4), h(4, 5), h(12, 2.8), h(19, 1.6), h(20.4, -1.6), h(18.6, -4.4), h(12, -4.4), h(6, -7.4), h(0, -8), h(-4, -4)], c.coat);
  plate.polygon([h(13.4, 2.6), h(19, 1.6), h(20.4, -1.6), h(18.6, -4.4), h(13, -4.4)], c.muzzle);
  plate.inlay(() => {
    plate.disc(h(18.4, -0.2), 0.8, c.far);
    plate.line(h(14, -2.8), h(19, -3), c.far);
    if (!isFree(f)) {
      plate.line(h(6, 2.6), h(13, 1), c.mark);
      plate.line(h(2, -5.4), h(9, -4), c.mark);
    }
  });
  const hot = action.kind === 'attack' && !lessFlashing && time % 8 < 4;
  plate.inlay(() => plate.disc(h(4.6, 1), isFree(f) ? 1.3 : hot ? 2.2 : 1.8, c.eye));
  plate.polygon([h(-3.4, 3.4), h(-4.6, 10.4), h(0.4, 5)], c.coat);
  // A forelock.
  plate.polygon([h(-3, 5), h(1, 6), h(6.4, 4.4), h(3, 3.4), h(-1, 3.4)], c.mane);

  if (!isFree(f)) {
    // Bridle and reins, the cloth of a dead house, and a saddle on it.
    plate.line(h(11, 3), h(11.6, -4.6), HEM, 1);
    plate.line(h(-1, 4), h(1, -7.4), HEM, 1);
    plate.line(h(11.6, -3), b(4, 47), LEATHER, 1);
    const flap = Math.sin(time / 9) * 1.4 - p.trail * 0.12;
    plate.polygon([b(8, 48.4), b(-15, 48.8), b(-18 + flap, 32), b(-14 + flap, 34), b(-11 + flap, 28), b(-6 + flap, 33), b(-2 + flap, 27), b(3 + flap, 32), b(8 + flap, 29)], CLOTH);
    plate.inlay(() => plate.line(b(-15, 45.8), b(8, 45.4), HEM, 1));
    plate.polygon([b(5, 53), b(7.4, 51), b(6, 47), b(-11, 47), b(-14, 53.4), b(-10, 50.4), b(0, 49.4)], LEATHER);
  }
  // What it shakes off flies in black flakes.
  if (action.kind === 'shakes' && action.step > 14) {
    for (let i = 0; i < 30; i++) {
      const t = ((action.step * 0.045 + i * 0.137) % 1) * clamp((action.length - action.step) / 16);
      if (t <= 0.02) continue;
      const a = ((i * 47) % 360) * (Math.PI / 180);
      plate.disc([Math.cos(a) * (20 + t * 34), 40 + Math.sin(a) * (12 + t * 26) - t * t * 22], 1.9 * (1 - t) + 0.4, FLECK);
    }
  }
  // Clods from under it.
  if (gallop) for (let i = 0; i < 7; i++) {
    const t = (p.grip * 2 + i / 7) % 1;
    plate.disc([-26 - t * 26 - (i % 3) * 4, 2 + Math.sin(t * Math.PI) * (6 + ((i * 5) % 7))], 2.2 * (1 - t) + 0.4, DUST);
  }
}

export const horse: RigDef = { id: 'varn-horse', build: BUILD, glint: 0, pose: poseOf, paint };
