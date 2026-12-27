// How he falls, and the mouth he leaves open on the sand. The road goes on into it: the stage's `exit` is in his throat.
import { fighters } from '../../../data/fighters';
import { stages } from '../../../data/stages';
import { ROAD, VIEW } from '../../../data/tuning';
import { partOf } from '../../../sim/parts';
import { dithered, type Vec } from '../../pixels';
import { glow } from '../../light';
import type { Ctx } from '../../types';
import { LIES } from '../../../watch';
import { NEAR_Y, project } from '../../view';
import type { GiantLook, Piece } from '../types';
import { chain } from './common';
import { headArt } from './head';
import { legArt } from './leg';
import { art, clamp01, columns, lay, lumps, noise, stoneAt, type Art, type Slab } from './paint';

/** How far the tip of his jaw is before the exit, and from where on it grows dark round them. */
export const MAW = { mouth: 236, dark: 190 };
const REACH = [320, 300, 270, 14] as const;

/** Bottom edge of the upper lip, at so far from the exit. */
const lip = (x: number): number => 172 - 26 * clamp01((x + 236) / 330) ** 1.4 + 14 * Math.max(0, 1 - Math.abs(x + 200) / 46);

function gravestone(slab: Slab, x: number, foot: number, wide: number, high: number, dim: number): void {
  const shape: Vec[] = [[x - wide / 2, foot], [x - wide / 2 + 1, foot + high * 0.72], [x - wide * 0.2, foot + high], [x + wide * 0.24, foot + high * 0.96], [x + wide / 2, foot + high * 0.64], [x + wide / 2, foot]];
  const shades = ['#1b151a', '#3a3034', '#64574f', '#948670', '#c6b998'];
  slab.fill(shape, (px, py) => {
    const t = (px - x) / (wide / 2);
    const tone = 2.6 + t * 1.3 + (noise(px, py, 4) - 0.5) * 0.9 - (Math.abs(t + 0.35) < 0.07 ? 1.2 : 0) - dim;
    return Math.abs(t) > 0.9 ? '#0b070b' : shades[Math.max(0, Math.min(4, Math.round(tone)))];
  });
}

/** All of the mouth that is behind whoever walks in. Its point is the exit, on the near edge of the road. */
function mouth(): Art {
  return art('mouth', REACH, (slab) => {
    const { mouth: long } = MAW;
    const inside = ['#050306', '#0e060b', '#1d0b12', '#30121a', '#481c22', '#6a2e2c'];
    // The far cheek and the roof, going back into the dark.
    slab.fill([[-long + 30, 60], [-long + 46, 84], [-long + 50, 118], [-long + 36, 150], [-long + 14, 176], [300, 176], [300, 60]], (x, y) => {
      if (y > lip(x) + 4) return null;
      const deep = clamp01((x + long) / 300);
      const rib = Math.sin((x + (y - 110) ** 2 / 90) / 11);
      const tone = 4.1 - deep * 5 + rib * 0.9 * (1 - deep) + (lumps(x, y, 9, 3) - 0.5) * 1.5 + (y > 140 ? 0.5 : 0);
      return inside[Math.max(0, Math.min(5, Math.round(tone)))];
    });
    // Teeth along the far side, hanging and standing.
    for (let x = -196; x < 60; x += 24) gravestone(slab, x + 9, lip(x) + 4, 15, -(24 + ((x * 7) & 7)), 1.1 + clamp01((x + 190) / 200) * 2.4);
    for (let x = -206; x < 60; x += 22) gravestone(slab, x, 62, 15, 19 + ((x * 5) & 7), 0.8 + clamp01((x + 190) / 200) * 2.6);
    // What was sand is his tongue: the road goes on over it.
    slab.fill([[-long - 6, 0], [-long + 10, 30], [-long + 18, 66], [300, 66], [300, -14], [-long + 2, -14]], (x, y) => {
      const deep = clamp01((x + long) / 280);
      const wave = Math.sin((x - Math.abs(y - 32) * 0.7) / 9);
      const seam = Math.abs(y - 32 + Math.sin(x / 30) * 2) < 1.4 ? -1.4 : 0;
      const tone = 3.9 - deep * 4.1 + wave * 0.55 + seam + (noise(x, y, 8) - 0.5) * 0.7 - (y > 60 ? 1 : 0);
      return inside[Math.max(0, Math.min(5, Math.round(tone)))];
    });
    // The rest of the head above it, higher than the picture.
    const is = columns(17, -330, 320, [13, 24], [22, 60]);
    slab.fill([[-long + 12, 158], [-long - 12, 176], [-long - 18, 202], [-long + 2, 226], [-long + 34, 240], [-long + 66, 272], [300, 272], [300, 120]], (x, y) => {
      if (y < lip(x)) return null;
      const edge = y - lip(x);
      if (edge < 3) return edge < 1 ? '#0b070b' : '#7a4a48';
      const lean = x + y * 0.35;
      return stoneAt(is.at(lean, y), x, y, clamp01(0.62 - (x + long) / 700 + (y - 180) / 420) * (edge < 12 ? 0.7 : 1), 17);
    });
    // Teeth along the near side hang over the way in.
    for (let x = -204; x < 120; x += 31) gravestone(slab, x, lip(x) + 3, 21, -(33 + ((x * 3) & 7)), clamp01((x + 120) / 200) * 2.6);
    // The eye is shut.
    slab.line([-96, 226], [-84, 221], '#050409', 3);
    slab.line([-84, 221], [-62, 222], '#050409', 3);
    slab.line([-98, 231], [-62, 227], '#7d6e78', 2);
    slab.edge();
  });
}

/** The teeth nearest to the viewer, before whoever walks behind them. */
function nearTeeth(): Art {
  return art('near teeth', [260, 300, 40, 16], (slab) => {
    slab.fill([[-MAW.mouth - 4, -14], [-MAW.mouth + 4, -3], [300, -3], [300, -14]], (_, y) => (y > -6 ? '#4a2026' : '#160a10'));
    for (let x = -222; x < 220; x += 30) gravestone(slab, x, -12, 20, x < -210 ? 34 : 20 + ((x * 5) & 7), clamp01((x + 90) / 170) * 3);
    slab.edge(null);
  });
}

export const paintsOfMouth = [mouth, nearTeeth];

const DUST = { sizes: 12, levels: 6 };
const COLOURS = ['#a58478', '#d8b8a6'] as const;
/** Dust, in rounds of dots, `thick` from 0 to 1. Each size and thickness is painted once: a cloud is thousands of dots. */
function cloud(ctx: Ctx, x: number, y: number, radius: number, thick: number, colour: 0 | 1): void {
  const level = Math.min(DUST.levels, Math.ceil(thick * DUST.levels));
  const r = Math.max(1, Math.round(radius / DUST.sizes)) * DUST.sizes;
  if (level <= 0) return;
  lay(ctx, art(`cloud ${r} ${level} ${colour}`, [r, r, r, r], (slab) => {
    for (let v = -r; v < r; v += 2) for (let u = -r; u < r; u += 2) {
      const share = (level / DUST.levels) * 1.7 * (1 - (u * u + v * v) / (r * r));
      if (share > 0 && dithered((u + r) >> 1, (v + r) >> 1, share)) for (const [i, k] of [[0, 0], [1, 0], [0, 1], [1, 1]]) slab.dot(u + i, v + k, COLOURS[colour]);
    }
  }), x, y);
}

/** Everything goes dark round them as the last of them comes near to the exit. 0 to 1. */
export const darkOf = (exit: number, xs: readonly number[]): number => (xs.length ? clamp01((Math.min(...xs) - exit + MAW.dark) / MAW.dark) : 0);

export function fallen(look: GiantLook): Piece[] {
  const { ctx, fighter: f, time, camera, elves, stage } = look;
  const [knees, down] = fighters.get(f.def).falls!.lands;
  const { step } = f.action;
  const pieces: Piece[] = [];
  const exit = stages.get(stage).exit?.x ?? f.x + 330;

  if (step < down + 10) {
    // His head goes up with a last cry, his knees give, and all of him comes over.
    const sink = step < knees ? 0 : 34 * clamp01((step - knees + 4) / 8);
    const topples = clamp01((step - knees - 14) / (down - knees - 14)) ** 2;
    for (const foot of ['far-foot', 'near-foot'] as const) {
      const at = look.at(foot);
      pieces.push({
        z: foot === 'far-foot' ? ROAD.depth + 1 : f.z + partOf(f, foot).z,
        draw() {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, VIEW.width, at.y + 3);
          ctx.clip();
          const shake = Math.round(Math.sin(time * 1.7 + (foot === 'far-foot' ? 1 : 0)) * (1.5 + topples * 2));
          lay(ctx, legArt(foot, step < knees && step % 8 < 5 ? 3 : null), at.x + shake, at.y + Math.round(sink + topples * 60), { lean: (high) => (high * high) / 300 * (0.12 + topples * 1.5) });
          ctx.restore();
        },
      });
    }
    if (step < 56) {
      const at = look.at('head');
      const flip = f.memory.looks === 1;
      pieces.push({ z: ROAD.depth + 0.9, draw: () => lay(ctx, headArt(22), at.x, at.y - Math.round(310 * clamp01(step / 56) ** 1.7), { flip }) });
    }
    // The shadow of the rest of him.
    if (step > knees) {
      const t = clamp01((step - knees) / (down - knees));
      pieces.push({ z: -40, draw() {
        ctx.fillStyle = `rgba(4, 2, 8, ${(0.6 * t * t).toFixed(3)})`;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        const low = Math.round(-60 + 420 * t ** 3);
        for (let i = 0; i * 12 < VIEW.width; i++) {
          const x = i * 12;
          const edge = low + Math.round(lumps(x, 0, 30, 5) * 50 - (VIEW.width - x) * 0.95);
          if (edge <= 0) continue;
          ctx.fillStyle = noise(i, 6) > 0.5 ? '#0b0910' : '#110e17';
          ctx.fillRect(x, 0, 12, edge);
          ctx.fillStyle = '#201c29';
          ctx.fillRect(x + 9, 0, 3, edge);
          ctx.fillStyle = '#584e5c';
          ctx.fillRect(x, edge - 2, 12, 2);
        }
      } });
    }
  }

  if (step >= down) {
    const { x } = project(camera, exit, 0, 0);
    const y = NEAR_Y + camera.shakeY;
    if (x - REACH[0] < VIEW.width) {
      const beat = heartAt(step);
      pieces.push({ z: ROAD.depth + 3, draw() {
        lay(ctx, mouth(), x, y);
        // Something far down in him is red, and beats.
        glow(ctx, x + 110, y - 78, 130, '#c03028', 0.16 + 0.3 * beat);
        // The chains that he was driven with go on down there, and are still tight.
        chain(ctx, { x: x - 246, y: y - 196 }, { x: x - 262, y: y - 40 }, -6);
        chain(ctx, { x: x - 150, y: y - 150 }, { x: x + 170, y: y - 96 }, 0);
        chain(ctx, { x: x - 40, y: y - 146 }, { x: x + 170, y: y - 88 }, 0);
      } });
      pieces.push({ z: -6, draw: () => lay(ctx, nearTeeth(), x, y) });
      const dark = darkOf(exit, elves.map((e) => e.x));
      pieces.push({ z: -30, draw() {
        // The throat swallows what light there is.
        for (let dx = -70; dx < 300; dx += 10) {
          if (x + dx > VIEW.width) break;
          ctx.fillStyle = `rgba(3, 1, 5, ${(0.92 * clamp01((dx + 70) / 150)).toFixed(3)})`;
          ctx.fillRect(x + dx, 0, 10, VIEW.height);
        }
        if (dark > 0) {
          ctx.fillStyle = `rgba(3, 1, 5, ${(0.88 * dark ** 1.4).toFixed(3)})`;
          ctx.fillRect(0, 0, VIEW.width, VIEW.height);
          glow(ctx, x + 90, y - 78, 110, '#c03028', dark * (0.1 + 0.4 * beat));
        }
      } });
    }
    // The dust of it, over all the beach.
    const since = step - down;
    if (since < 100) {
      const thick = since < 6 ? 0.95 : 0.9 * (1 - since / 100);
      pieces.push({ z: -45, draw() {
        for (let i = 0; i < 22; i++) {
          const r = Math.round(26 + 24 * noise(i, 1) + since * 0.45);
          cloud(ctx, Math.round(i * 24 - 14 + (noise(i, 2) - 0.6) * since * 1.4), Math.round(238 - noise(i, 3) * 70 - since * 0.4), r, thick * (0.6 + 0.5 * noise(i, 4)), i % 3 ? 0 : 1);
        }
      } });
    }
  }
  return pieces;
}

/** A slow heart, two beats and a rest, 0 to 1. */
export function heartAt(step: number): number {
  const t = (step % LIES.heart) / LIES.heart;
  return Math.max(0, 1 - Math.abs(t - 0.1) * 11, 0.7 - Math.abs(t - 0.3) * 8);
}
