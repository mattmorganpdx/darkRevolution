import { OAK } from '../../data/fighters/harrowroot';
import { fighters } from '../../data/fighters';
import { missiles } from '../../data/missiles';
import { VIEW } from '../../data/tuning';
import { attackOf } from '../attack-clock';
import { at, begin, fighterOf, isAlive, isHeld } from '../fighter';
import { sendBack } from '../missiles';
import { bringPart, partOf, takePart } from '../parts';
import type { Fighter, PartState, World } from '../types';
import type { System } from '.';

const { stamp, pods, each, hatch } = OAK;
const { stoops } = fighters.get('harrowroot');
const FEET = Object.keys(OAK.feet);
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/**
 * Harrowroot, the Old Oak (GDD §11.4): the crack that his pods wear open, the hollow that can be hurt, and his feet.
 * `memory.sent` is how many pods have been sent back at him, `memory.sags` how often he has sagged, and `memory.lifts` how
 * often he has lifted a foot: the words over him go by these.
 */
export const harrowroot: System = (world, events) => {
  const { state } = world;
  for (const event of [...events]) {
    if (event.type === 'powerCast' && event.power === 'dawnburst') {
      // A Dawnburst is a blow like any other to a pod.
      const by = fighterOf(state, state.players[event.player]?.fighter ?? null);
      if (by) for (const m of state.missiles) if (m.team !== by.team && missiles.get(m.missile).returns && Math.hypot(m.x - event.at.x, m.z - event.at.z) <= event.radius) sendBack(world, m, by);
    }
    if (event.type === 'hit' && event.part === 'crack') Object.assign(fighterOf(state, event.whom)!.memory, { reel: OAK.reels });
    if (event.type === 'missileSentBack') count(fighterOf(state, event.whom), 'sent');
    if (event.type !== 'partBroken' && event.type !== 'bossPhase' && event.type !== 'died') continue;
    const f = fighterOf(state, event.who);
    if (f?.def !== 'harrowroot') continue;
    if (event.type === 'partBroken') sag(world, f);
    else if (event.type === 'bossPhase') for (const id of FEET) partOf(f, id).there = true;
    else sleep(world, f);
  }
  for (const f of state.fighters) if (f.def === 'harrowroot' && isAlive(f)) tend(world, f);
};

function count(f: Fighter | undefined, what: 'sent' | 'sags' | 'lifts'): void {
  if (f?.def === 'harrowroot') f.memory[what] = (f.memory[what] ?? 0) + 1;
}

/** The foot he stamps with now, if he does. */
export const stampingFoot = (f: Fighter): PartState | null =>
  f.action.kind === 'attack' && f.action.attack.startsWith('harrowroot.stamp') ? partOf(f, f.action.attack.endsWith('left') ? 'left-foot' : 'right-foot') : null;

function tend(world: World, f: Fighter): void {
  if (f.memory.reel) f.memory.reel--;
  // As many pods as it says, however tough the difficulty makes him, and whoever joins.
  const crack = partOf(f, 'crack');
  if (crack.maxHealth !== pods * each) {
    crack.health = Math.ceil(((crack.health ?? 0) / crack.maxHealth) * pods - 0.01) * each;
    crack.maxHealth = pods * each;
  }
  const { action } = f;
  if (action.kind === 'stoop') {
    // Half of him is gone: up he comes at once, and tears his roots out.
    if (isHeld(f)) action.step = Math.max(action.step, action.length - stoops!.goes - 1);
    if (action.step >= action.length - 1) Object.assign(crack, { there: true, health: crack.maxHealth });
    return;
  }
  const foot = stampingFoot(f);
  if (foot) return lift(world, f, foot);
  if (partOf(f, 'hollow').there) takePart(f, 'hollow');
  if (f.phase < 2) return;
  for (const id of FEET) {
    const each = partOf(f, id);
    const home = fighters.get(f.def).parts!.find((p) => p.id === id)!;
    each.there = true;
    // Back under him, a little with every step.
    each.x += clamp(f.facing * home.x - each.x, -2, 2);
    each.z += clamp(home.z - each.z, -1, 1);
  }
}

/** Up goes the foot, after whoever he is after, and the hollow is open for as long as he stands on the other. */
function lift(world: World, f: Fighter, foot: PartState): void {
  const { state } = world;
  const { def, at: now } = attackOf(f)!;
  const hollow = partOf(f, 'hollow');
  const open = now >= stamp.up && now < def.windup + stamp.stays;
  if (open && !hollow.there) {
    bringPart(world, f, 'hollow');
    count(f, 'lifts');
  } else if (!open && hollow.there) takePart(f, 'hollow');
  // There again in time to strike.
  foot.there = now < stamp.up || now >= def.windup - 1;
  const target = fighterOf(state, f.target);
  if (now < stamp.up || now >= def.windup - stamp.locks || !target) return;
  const { scroll } = state.stage;
  const x = f.facing * (clamp(target.x, scroll + stamp.inside, scroll + VIEW.width - stamp.inside) - f.x);
  const z = clamp(target.z, ...stamp.lane) - f.z;
  foot.x += clamp(x - foot.x, -stamp.follows, stamp.follows);
  foot.z += clamp(z - foot.z, -stamp.follows / 2, stamp.follows / 2);
}

/** The third pod: he sags, the hollow gapes, and all that he has set going stops. This has been earned. */
function sag({ state }: World, f: Fighter): void {
  if (!isAlive(f)) return;
  state.patches = state.patches.filter((p) => p.by !== f.id);
  for (const id of FEET) partOf(f, id).there = f.phase > 1;
  takePart(f, 'hollow');
  count(f, 'sags');
  const { comes, lies, goes, friend } = stoops!;
  const friends = state.players.filter((p) => p.joined).length - 1;
  begin(f, { kind: 'stoop', step: 0, length: comes + lies + friend * friends + goes });
}

/** The light goes out of him, and out of all that came of him. */
function sleep(world: World, f: Fighter): void {
  const { state, emit } = world;
  for (const p of f.parts) p.there = false;
  for (const one of state.fighters) {
    if (one.def !== hatch.fighter || !isAlive(one)) continue;
    one.health = 0;
    begin(one, { kind: 'dead', step: 0, length: 50 });
    emit({ type: 'died', who: one.id, def: one.def, team: one.team, by: null, kind: 'crush', forGood: true, at: at(one), dir: 1 });
  }
}
