// Ground that harms. An attack `makes` a patch, a missile `leaves` one, the stage's `hazards` lay them, or any rule does
// with `layPatch`. It warns first, and is drawn but harmless; then it is live; then it is gone.
import { patches } from '../data/patches';
import type { PatchDef, PatchShape } from '../data/types';
import { isOpen } from './actions';
import { roadFor } from './bounds';
import { hurtBox, placeUnder, type WorldBox } from './boxes';
import { fighterOf } from './fighter';
import { awayFrom, deal } from './hits';
import { stopAtRocks } from './rocks';
import type { Fighter, Patch, Side, SimState, World } from './types';

export function layPatch({ state, difficulty, emit }: World, id: string, { x, z, dir = 1, by = null }: { x: number; z: number; dir?: Side; by?: Fighter | null }): Patch {
  const def = patches.get(id);
  const warns = Math.round(def.warns * (def.harms === 'enemies' ? 1 : Math.max(1, difficulty.enemyWindup)));
  const patch: Patch = { id: state.nextId++, patch: id, x, z, dir, by: by?.id ?? null, step: 0, warns, struck: [] };
  state.patches.push(patch);
  emit({ type: 'patchLaid', id: patch.id, patch: id, warns, at: { x, y: 0, z } });
  return patch;
}

export const livesNow = (p: Pick<Patch, 'patch' | 'step' | 'warns'>): boolean => p.step >= p.warns && p.step < p.warns + patches.get(p.patch).lives;

/** The shape of a patch as it has grown so far. For the rule and for the picture. */
export function sizeNow({ patch, step, warns }: Pick<Patch, 'patch' | 'step' | 'warns'>): PatchShape {
  const { shape, grows = 0 } = patches.get(patch);
  const by = grows * Math.max(0, step - warns);
  return shape.is === 'strip' ? { ...shape, width: shape.width + 2 * by } : { ...shape, radius: shape.radius + by };
}

/** Whether a patch, as it is now, is under a box that stands on the road. */
export function isUnder(p: Patch, box: WorldBox): boolean {
  const shape = sizeNow(p);
  const [dx0, dx1, dz0, dz1] = [box.x0 - p.x, box.x1 - p.x, box.z0 - p.z, box.z1 - p.z];
  if (shape.is === 'strip') return dx0 < shape.width / 2 && dx1 > -shape.width / 2 && dz0 < shape.depth / 2 && dz1 > -shape.depth / 2;
  const nearest = Math.hypot(Math.max(dx0, -dx1, 0), Math.max(dz0, -dz1, 0));
  if (nearest >= shape.radius) return false;
  const farthest = Math.hypot(Math.max(Math.abs(dx0), Math.abs(dx1)), Math.max(Math.abs(dz0), Math.abs(dz1)));
  return shape.is === 'spot' || farthest > shape.radius - shape.thick;
}

const harms = (def: Pick<PatchDef, 'harms'>, f: Pick<Fighter, 'team'>): boolean => def.harms === 'both' || (def.harms === 'players') === (f.team === 'elves');

/** The shelters somebody stands in now. */
const over = (state: SimState, f: Fighter): PatchDef[] =>
  state.patches.flatMap((p) => {
    const def = patches.get(p.patch);
    return def.shelters !== undefined && livesNow(p) && !harms(def, f) && isUnder(p, hurtBox(f)) ? [def] : [];
  });
/** What is left of any harm to somebody where they stand: less in the shelter of a ring of shields. */
export const shelterOf = (state: SimState, f: Fighter): number => Math.min(1, ...over(state, f).map((def) => def.shelters!));
/** Whether nothing can stop a blow of theirs there. */
export const steadiedBy = (state: SimState, f: Fighter): boolean => over(state, f).some((def) => def.steadies);

/** A foot this far off the ground is not on it. */
const LOW = 12;

/** A floor that tilts takes everybody along who stands on it, but never off the road they may be on. */
function carry(world: World, p: Patch, f: Fighter, by: number): void {
  if (f.warded || f.y > 0 || f.action.kind === 'enter' || !isUnder(p, hurtBox(f))) return;
  const [from, to] = roadFor(world, f);
  const was = { x: f.x, z: f.z };
  f.x = Math.max(from, Math.min(to, f.x + by));
  if (world.state.things.length) stopAtRocks(world.state, f, was);
}

/** Moves every patch on a step, and harms whoever stands on a live one. */
export function scorch(world: World): void {
  const { state, difficulty, emit } = world;
  // Kept apart from the list, for a patch may be laid by what comes of another.
  for (const p of [...state.patches]) {
    const def = patches.get(p.patch);
    if (p.step === p.warns && def.lives > 0) emit({ type: 'patchLit', id: p.id, patch: p.patch, at: { x: p.x, y: 0, z: p.z } });
    if (livesNow(p)) {
      p.x += p.dir * (def.moves ?? 0);
      if (def.slides) for (const f of state.fighters) carry(world, p, f, p.dir * def.slides);
      if (def.harm > 0) for (const whom of state.fighters) {
        // Nobody is burned by what is their own, unless it says so.
        const own = p.by === whom.id;
        if (own ? !def.own : !harms(def, whom)) continue;
        // Nor does it fell a child.
        if (own && difficulty.mild && whom.health <= def.harm * def.own!) continue;
        const rolls = whom.action.kind === 'roll' && !isOpen(whom);
        if ((!isOpen(whom) && !rolls) || whom.warded || whom.action.kind === 'pile') continue;
        const last = p.struck.find((s) => s.id === whom.id);
        if (last && (def.every === undefined || p.step - last.at < def.every)) continue;
        const place = placeUnder(whom, (box) => box.y0 < LOW && isUnder(p, box));
        if (!place) continue;
        // Rolled through, one that `passes` is over for them, even if they roll the way it goes.
        if (rolls) {
          if (def.passes) p.struck.push({ id: whom.id, at: p.step });
          continue;
        }
        if (last) last.at = p.step;
        else p.struck.push({ id: whom.id, at: p.step });
        deal(world, { by: fighterOf(state, p.by) ?? null, whom, part: place.part, def: own ? { ...def, harm: def.harm * def.own!, poiseHarm: 0 } : def, weapon: null, box: place.box, dir: def.moves ? ((def.moves > 0 ? p.dir : -p.dir) as Side) : awayFrom(p.x, whom, p.dir) });
      }
    }
    p.step++;
  }
  state.patches = state.patches.filter((p) => p.step <= p.warns + patches.get(p.patch).lives);
}
