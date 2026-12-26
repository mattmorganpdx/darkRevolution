import { attacks } from '../data/attacks';
import { fighters } from '../data/fighters';
import { PLAYERS } from '../data/tuning';
import type { Action, Fighter, Point, Side, SimState, Team, World } from './types';

/** Puts a new fighter on the road. It is in `state.fighters` when this returns. */
export function addFighter(world: Pick<World, 'state' | 'difficulty'>, def: string, team: Team, place: Partial<Point> & { facing?: Side }): Fighter {
  const { state, difficulty } = world;
  const from = fighters.get(def);
  const health = team === 'crown' ? Math.round(from.health * difficulty.enemyHealth) : from.health;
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
    poise: from.poise,
    action: { kind: 'idle', step: 0 },
    weapon: from.weapons[0] ?? null,
    waiting: null,
    mind: from.mind,
    target: null,
    memory: {},
    hasRisen: false,
  };
  state.fighters.push(fighter);
  return fighter;
}

/** Drops what the fighter was doing for something else. */
export function begin(f: Fighter, action: Action): void {
  f.action = action;
}

export const idle = (f: Fighter): void => begin(f, { kind: 'idle', step: 0 });

export function beginAttack(world: World, f: Fighter, id: string, by: Extract<Action, { kind: 'attack' }>['by'], link = 0): void {
  const def = attacks.get(id);
  const windup = f.team === 'crown' ? Math.round(def.windup * world.difficulty.enemyWindup) : def.windup;
  begin(f, { kind: 'attack', step: 0, attack: id, by, link, windup, struck: [] });
  world.emit({ type: 'attackStarted', who: f.id, def: f.def, attack: id, weapon: f.weapon, windup, at: at(f) });
}

/** A copy of where a fighter is, for events. */
export const at = ({ x, y, z }: Point): Point => ({ x, y, z });

export const fighterOf = (state: SimState, id: number | null): Fighter | undefined => (id === null ? undefined : state.fighters.find((f) => f.id === id));

/** The elf of a player, if they are playing. */
export const elfOf = (state: SimState, player: number): Fighter | undefined => fighterOf(state, state.players[player]?.fighter ?? null);

/** Which player a fighter is, or -1. */
export const playerOf = (state: SimState, id: number | null): number => (id === null ? -1 : state.players.findIndex((p) => p.fighter === id));

export const isAlive = (f: Fighter): boolean => f.action.kind !== 'dead' && f.action.kind !== 'pile';
