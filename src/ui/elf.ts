// The elf as he is on the road, standing in a menu.
import type { Hands } from '../data/types';
import type { Gifts } from '../data/gifts';
import { FIRST_STAGE } from '../data/stages';
import { difficulties } from '../data/difficulties';
import { classes } from '../data/classes';
import { fighters } from '../data/fighters';
import { drawFigure } from '../render/rig/figure';
import { rigs } from '../render/rig';
import type { Ctx } from '../render/types';
import { createSim } from '../sim';
import type { Fighter } from '../sim/types';

let standing: Fighter | null = null;

/** Feet at `x`, `y`. `scale` is whole. */
export function drawElf(ctx: Ctx, x: number, y: number, { colour, time, scale = 2, facing = 1, weapon, hands, action, gifts, cls }: { colour: number; time: number; scale?: number; facing?: -1 | 1; weapon?: string; hands?: Hands; action?: Fighter['action']; gifts?: Gifts; /** Class id. */ cls?: string }): void {
  standing ??= createSim({ stage: FIRST_STAGE, difficulty: difficulties.all[0].id, seed: 1, players: [{ name: '', cls: classes.all[0].id }] }).fighters[0];
  const def = fighters.get(standing.def);
  const elf: Fighter = { ...standing, facing, hands: hands ?? standing.hands, weapon: weapon ?? hands?.hit ?? standing.weapon, action: action ?? { kind: 'idle', step: time } };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  drawFigure(ctx, rigs.get(def.rig).look(elf, def, { time, colour, cls, gifts, lessFlashing: true }), 0, 0, facing);
  ctx.restore();
}
