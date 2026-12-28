import { attacks } from '../data/attacks';
import { BOSS } from '../data/crowd';
import { fighters } from '../data/fighters';
import { windupOf } from '../data/revolutions';
import { LENGTHS, PLAYERS } from '../data/tuning';
import type { AttackDef, PartDef } from '../data/types';
import { weaponFor } from '../data/weapons';
import type { Action, Fighter, PartState, Point, Side, SimState, Team, World } from './types';

/** Puts a new fighter on the road. It is in `state.fighters` when this returns. */
export function addFighter(world: Pick<World, 'state' | 'difficulty'>, def: string, team: Team, place: Partial<Point> & { facing?: Side }): Fighter {
  const { state, difficulty } = world;
  const from = fighters.get(def);
  const tough = (from.boss ? difficulty.bossHealth * bossShare(state) : difficulty.enemyHealth) * ((difficulty.mild && from.mild?.health) || 1);
  const health = team === 'crown' ? Math.round(from.health * tough) : from.health;
  const fighter: Fighter = {
    id: state.nextId++,
    def,
    team,
    x: place.x ?? 0, y: place.y ?? 0, z: place.z ?? 0,
    vx: 0, vy: 0, vz: 0,
    facing: place.facing ?? 1,
    health,
    maxHealth: health,
    stamina: PLAYERS.stamina,
    rest: 0,
    poise: from.poise,
    shaken: 0,
    action: { kind: 'idle', step: 0 },
    weapon: from.weapons[0] ?? null,
    hands: from.weapons.length ? { hit: from.weapons[0], big: from.weapons[1] } : null,
    chain: null,
    glow: 0,
    stands: 0,
    brands: 0,
    rolled: 0,
    holding: 0,
    warded: from.warded ?? false,
    rides: null,
    parts: (from.parts ?? []).map((p) => partOf(p, team === 'crown' ? tough * (difficulty.bossParts ?? 1) : 1)),
    burn: null,
    waiting: null,
    mind: from.mind,
    target: null,
    turn: { mine: false, left: 0 },
    memory: {},
    hasRisen: false,
    phase: 1,
    spawn: null,
  };
  state.fighters.push(fighter);
  return fighter;
}

const partOf = ({ id, x, y, z, health, away, warded }: PartDef, tough: number): PartState => {
  const own = health === undefined ? 0 : Math.round(health * tough);
  return { id, x, y, z, there: !away, health: own || null, maxHealth: own, left: null, ...(warded ? { warded } : {}) };
};

/** How many times its own health a boss has against as many as are playing. */
export const bossShare = (state: SimState): number => 1 + BOSS.perPlayer * Math.max(0, state.players.filter((p) => p.joined).length - 1);

/** After somebody has joined or left: a boss has as much more or less health as if they had been there or not, in proportion to what it has left. */
export function resizeBosses(state: SimState, before: number): void {
  const times = bossShare(state) / before;
  for (const f of state.fighters) {
    if (!fighters.get(f.def).boss || f.health <= 0) continue;
    f.maxHealth = Math.round(f.maxHealth * times);
    f.health = Math.max(1, Math.round(f.health * times));
    for (const p of f.parts) {
      p.maxHealth = Math.round(p.maxHealth * times);
      if (p.health) p.health = Math.max(1, Math.round(p.health * times));
    }
  }
}

/** Drops what the fighter was doing for something else. */
export function begin(f: Fighter, action: Action): void {
  f.action = action;
}

export const idle = (f: Fighter): void => begin(f, { kind: 'idle', step: 0 });

const EVEN = { speed: 1, windup: 1, rest: 1 };
/** What a boss's phase makes of its speed, its wind-ups and its rest. 1 for everybody else. */
export const paceOf = (f: Fighter): typeof EVEN => fighters.get(f.def).phases?.[f.phase - 2] ?? EVEN;

/** What a boss's health cannot fall below while a phase of its own is still to come (`BOSS.holds`). 0 for everybody else. */
export function leastHealth(f: Fighter): number {
  const { boss, phases } = fighters.get(f.def);
  const next = boss ? phases?.[f.phase - 1] : undefined;
  return next ? Math.max(1, Math.ceil(f.maxHealth * next.below * BOSS.holds)) : 0;
}
/** Has been brought down as far as he can be before his next phase. */
export const isHeld = (f: Fighter): boolean => f.health > 0 && f.health <= leastHealth(f);

/** No Revolution makes it shorter than can be read; a boss's own later phases may. */
const windupFor = ({ difficulty, state }: World, def: AttackDef, f: Fighter): number => {
  const steps = def.windup * paceOf(f).windup * ((difficulty.mild && fighters.get(f.def).mild?.windup) || 1);
  return state.revolution > 1 ? windupOf(steps, difficulty.enemyWindup) : Math.round(steps * difficulty.enemyWindup);
};

export function beginAttack(world: World, f: Fighter, id: string, by: Extract<Action, { kind: 'attack' }>['by'], link = 0): void {
  const def = attacks.get(id);
  const windup = f.team === 'crown' ? windupFor(world, def, f) : def.windup;
  begin(f, { kind: 'attack', step: 0, attack: id, by, link, windup, struck: [] });
  const weapon = weaponFor(id)?.id;
  if (weapon && weapon !== f.weapon) {
    f.weapon = weapon;
    world.emit({ type: 'swapped', who: f.id, weapon });
  }
  const gifts = f.weapon ? world.state.players[playerOf(world.state, f.id)]?.gifts[f.weapon] : undefined;
  if (gifts?.length) Object.assign(f.action, { gifts: [...gifts] });
  f.rolled = 0;
  world.emit({ type: 'attackStarted', who: f.id, def: f.def, attack: id, weapon: f.weapon, windup, at: at(f) });
}

/** Its poise is broken: it is open for a while, and then has all its poise again. Those that never stagger flinch. */
export function stagger(world: World, f: Fighter): void {
  const def = fighters.get(f.def);
  const length = def.staggers ?? LENGTHS.stagger;
  f.poise = def.poise;
  if (length === 0) return begin(f, { kind: 'hurt', step: 0, length: LENGTHS.hurt });
  begin(f, { kind: 'stagger', step: 0, length });
  world.emit({ type: 'staggered', who: f.id, at: at(f) });
}

export const heal = (f: Fighter, share: number): void => void (f.health = Math.min(f.maxHealth, f.health + Math.round(f.maxHealth * share)));

/** A copy of where a fighter is, for events. */
export const at = ({ x, y, z }: Point): Point => ({ x, y, z });

export const fighterOf = (state: SimState, id: number | null): Fighter | undefined => (id === null ? undefined : state.fighters.find((f) => f.id === id));

/** The elf of a player, if they are playing. */
export const elfOf = (state: SimState, player: number): Fighter | undefined => fighterOf(state, state.players[player]?.fighter ?? null);

/** Which player a fighter is, or -1. */
export const playerOf = (state: SimState, id: number | null): number => (id === null ? -1 : state.players.findIndex((p) => p.fighter === id));

export const isAlive = (f: Fighter): boolean => f.action.kind !== 'dead' && f.action.kind !== 'pile';
