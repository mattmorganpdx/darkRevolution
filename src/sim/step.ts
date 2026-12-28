import { BUTTONS, NO_INPUT, type InputFrame } from '../core/types';
import { PUSH, ROAD } from '../data/tuning';
import { ruleFor } from './actions';
import { make } from './making';
import { minds } from './ai';
import { tendBeacon } from './beacons';
import { roadFor } from './bounds';
import { command, listen } from './commands';
import { worldOf } from './create';
import { dragOn } from './drag';
import { burnOn, dealHits } from './hits';
import { fly } from './missiles';
import { scorch } from './patches';
import { goRound, stopAtRocks } from './rocks';
import { systems } from './systems';
import { upkeep } from './upkeep';
import type { Fighter, Intent, PlayerSlot, SimEvent, SimState, World } from './types';

/**
 * One step, a sixtieth of a second. Takes what each player holds, by player; one who is missing holds nothing. Changes
 * the state, and gives back what happened.
 */
export function step(state: SimState, inputs: readonly InputFrame[]): SimEvent[] {
  const events: SimEvent[] = [];
  if (state.outcome !== 'playing') return events;
  const world = worldOf(state, events);
  state.step++;

  const wants = new Map<number, Intent>();
  state.players.forEach((slot, player) => {
    if (slot.fighter === null) return;
    const intent = readPlayer(slot, inputs[player] ?? NO_INPUT);
    tendBeacon(world, player, intent);
    wants.set(slot.fighter, intent);
  });
  // A press made while the game holds still counts when it goes on.
  for (const f of state.fighters) if (wants.has(f.id)) listen(f, wants.get(f.id)!);
  if (state.hold > 0) {
    state.hold--;
    return events;
  }

  // Everybody makes up their mind before anybody moves.
  for (const f of state.fighters) if (f.mind) wants.set(f.id, askMind(world, f));
  for (const f of [...state.fighters]) act(world, f, wants.get(f.id) ?? NOTHING);
  for (const f of state.fighters) travel(world, f);
  for (const f of state.fighters) make(world, f);
  dealHits(world);
  fly(world);
  scorch(world);
  burnOn(world);
  for (const system of systems) system(world, events);
  return events;
}

const NOTHING: Intent = { moveX: 0, moveZ: 0, pressed: {}, held: {} };

function readPlayer(slot: PlayerSlot, input: InputFrame): Intent {
  const pressed: Intent['pressed'] = {};
  for (const button of BUTTONS) if (input[button] && !slot.last[button]) pressed[button] = true;
  slot.last = { ...input };
  return { moveX: input.moveX, moveZ: input.moveZ, pressed, held: input };
}

function askMind(world: World, f: Fighter): Intent {
  const { target, remember, ...intent } = minds.get(f.mind!).think({ state: world.state, me: f, difficulty: world.difficulty, rng: world.rng });
  if (target !== undefined) f.target = target;
  if (remember) Object.assign(f.memory, remember);
  const wants = { ...NOTHING, ...intent };
  if (!world.state.things.length) return wants;
  // One who has lost a turn on the way tries the other way round a rock, by turns.
  const goal = (f.turn.lost ?? 0) % 2 ? null : world.state.fighters.find((each) => each.id === f.target);
  return { ...wants, ...goRound(world, f, wants, goal) };
}

function act(world: World, f: Fighter, intent: Intent): void {
  upkeep(world.state, f);
  const before = f.action;
  command(world, f, intent);
  if (f.action === before) before.step++;
  ruleFor(f.action).step(world, f, f.action, intent);
}

function travel(world: World, f: Fighter): void {
  const was = { x: f.x, z: f.z };
  if (f.action.kind === 'move' || f.action.kind === 'aim') {
    const left = dragOn(world, f);
    f.vx *= left;
    f.vz *= left;
  }
  if (f.rooted && !f.dragged) f.vx = f.vz = 0;
  f.x += f.vx;
  f.z = Math.max(0, Math.min(ROAD.depth, f.z + f.vz));
  if (f.y > 0 || f.vy > 0) {
    f.y = Math.max(0, f.y + f.vy);
    f.vy = f.y > 0 ? f.vy - PUSH.gravity : 0;
  }
  const rock = world.state.things.length ? stopAtRocks(world.state, f, was) : null;
  if (rock) ruleFor(f.action).blocked?.(world, f, f.action, rock);
  const [from, to] = roadFor(world, f);
  f.x = Math.max(from, Math.min(to, f.x));
}
