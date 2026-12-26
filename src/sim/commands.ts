// What each button begins. A command gives back whether it was carried out, or refused for good; if not, the press waits a
// little for its turn.
import type { Button } from '../core/types';
import { classes } from '../data/classes';
import { fighters } from '../data/fighters';
import { LENGTHS, PLAYERS, ROLL, STAMINA } from '../data/tuning';
import { weapons } from '../data/weapons';
import { isFree } from './actions';
import { drinkers } from './actions/drink';
import { raiseGuard } from './actions/guard';
import { attackOf } from './attack-clock';
import { at, begin, beginAttack, idle, playerOf } from './fighter';
import { powers } from './powers';
import type { Fighter, Intent, World } from './types';
import { spend } from './upkeep';

type Command = (world: World, f: Fighter, intent: Intent) => boolean;

/** Turns to where the player is steering, as an attack begins. */
function aim(f: Fighter, intent: Intent): void {
  if (intent.moveX) f.facing = intent.moveX;
}

/** Spends stamina, or tells the player there is none. */
function pay({ emit }: World, f: Fighter, cost: number): boolean {
  if (spend(f, cost)) return true;
  emit({ type: 'winded', who: f.id, at: at(f) });
  return false;
}

const light: Command = (world, f, intent) => {
  if (!f.weapon || !isFree(f)) return false;
  const { light: chain } = weapons.get(f.weapon);
  const link = (f.chain?.link ?? 0) % chain.length;
  aim(f, intent);
  beginAttack(world, f, chain[link].id, 'light', link);
  f.chain = { link: link + 1, left: PLAYERS.grace };
  return true;
};

const heavy: Command = (world, f, intent) => {
  if (!f.weapon || !isFree(f)) return false;
  const { id, stamina } = weapons.get(f.weapon).heavy;
  if (!pay(world, f, stamina)) return true;
  aim(f, intent);
  f.chain = null;
  beginAttack(world, f, id, 'heavy');
  return true;
};

const roll: Command = (world, f, intent) => {
  if (!isFree(f)) return false;
  if (!pay(world, f, ROLL.stamina)) return true;
  aim(f, intent);
  const still = !intent.moveX && !intent.moveZ;
  begin(f, { kind: 'roll', step: 0, length: ROLL.steps, dirX: still ? f.facing : intent.moveX, dirZ: intent.moveZ });
  world.emit({ type: 'rolled', who: f.id, at: at(f) });
  return true;
};

/**
 * GDD §3.4. From the moment a light or a heavy could hit, it cuts it short with a swap strike. During a swap strike it
 * waits for the end of the blow and then only changes weapons: a swap strike has to be earned by another attack.
 */
const swapBy = (way: 1 | -1): Command => (world, f, intent) => {
  const carried = fighters.get(f.def).weapons;
  if (!f.weapon || carried.length < 2) return false;
  const next = carried[(carried.indexOf(f.weapon) + way + carried.length) % carried.length];
  const now = attackOf(f);
  const strikes = f.action.kind === 'attack' && f.action.by !== 'swap';
  if (strikes ? now!.at < now!.def.windup : !isFree(f)) return false;

  f.weapon = next;
  f.chain = null;
  world.emit({ type: 'swapped', who: f.id, weapon: next });
  if (!strikes) {
    if (now) idle(f);
    return true;
  }
  aim(f, intent);
  f.stamina = Math.min(PLAYERS.stamina, f.stamina + STAMINA.swapStrike);
  f.chain = { link: 1, left: PLAYERS.grace };
  world.emit({ type: 'swapStrike', who: f.id, weapon: next, at: at(f) });
  beginAttack(world, f, weapons.get(next).swapStrike.id, 'swap');
  return true;
};

const power: Command = ({ state }, f) => {
  const slot = state.players[playerOf(state, f.id)];
  if (!slot || !isFree(f)) return false;
  const { meter, power: { id } } = classes.get(slot.cls);
  if (slot.faith < meter.full) return true;
  slot.faith = 0;
  begin(f, { kind: 'cast', step: 0, length: powers.get(id).steps, power: id });
  return true;
};

const flask: Command = ({ state }, f) => {
  const player = playerOf(state, f.id);
  if (player < 0 || !isFree(f)) return false;
  // Not wasted on somebody who is well.
  const helps = drinkers(state, player).some(({ elf }) => elf.health < elf.maxHealth);
  if (state.players[player].flasks > 0 && helps) begin(f, { kind: 'drink', step: 0, length: LENGTHS.drink });
  return true;
};

const commands: Record<Button, Command> = { light, heavy, roll, swap: swapBy(1), swapBack: swapBy(-1), power, flask };

/** Keeps the last press, so that one made a little early still counts. */
export function listen(f: Fighter, intent: Intent): void {
  for (const button of Object.keys(commands) as Button[]) if (intent.pressed[button]) f.waiting = { button, steps: PLAYERS.patience };
}

export function command(world: World, f: Fighter, intent: Intent): void {
  if (intent.attack && f.turn.mine && isFree(f) && fighters.get(f.def).attacks.some((a) => a.id === intent.attack)) {
    if (intent.face) f.facing = intent.face;
    beginAttack(world, f, intent.attack, 'own');
    return;
  }
  if (isFree(f)) raiseGuard(f, intent);
  if (!f.waiting) return;
  if (commands[f.waiting.button](world, f, intent) || --f.waiting.steps <= 0) f.waiting = null;
}
