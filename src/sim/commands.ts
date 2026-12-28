// What each button begins. A command gives back whether it was carried out, or refused for good; if not, the press waits a
// little for its turn.
import type { Button } from '../core/types';
import { fighters } from '../data/fighters';
import { HELD, LENGTHS, PLAYERS, ROLL } from '../data/tuning';
import { movesOf } from '../data/weapons';
import { isFree } from './actions';
import { attackOf } from './attack-clock';
import { drinkers } from './actions/drink';
import { raiseGuard } from './actions/guard';
import { cutWith, finisherOf, hasCut, hasLanded, staminaFor } from './chain';
import { at, begin, beginAttack, isAlive, playerOf } from './fighter';
import { powers } from './powers';
import { spellOf } from './spells';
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

/** Out of a roll there is no time to look: with nobody in front of him, he turns to whoever is behind. */
function seek({ state }: World, f: Fighter): void {
  const near = (way: 1 | -1) => state.fighters.some((e) => e.team !== f.team && isAlive(e) && (e.x - f.x) * way * f.facing > 0 && Math.abs(e.x - f.x) < ROLL.seeks);
  if (!near(1) && near(-1)) f.facing = f.facing === 1 ? -1 : 1;
}

/** Hit: the dash blow out of a roll, and otherwise the next of the chain. Holding it is in `command`. */
const light: Command = (world, f, intent) => {
  if (!f.hands) return false;
  const { chain, back, dash } = movesOf(f.hands);
  const out = f.action.kind === 'roll' && f.action.step >= ROLL.lunges;
  if (!isFree(f) && !hasLanded(f) && !out) return false;
  aim(f, intent);
  if (f.rolled > 0) {
    if (!intent.moveX) seek(world, f);
    f.chain = null;
    cutWith(world, f, dash);
    return true;
  }
  const link = (f.chain?.link ?? 0) % chain.length;
  cutWith(world, f, link === 0 && f.weapon === f.hands.big ? back : chain[link]);
  return true;
};

/** Big: after cuts, a finisher that comes out at once, as soon as the last of them could hit. Otherwise the standing blow, slowly. */
const heavy: Command = (world, f, intent) => {
  if (!f.hands || (!isFree(f) && !hasCut(f))) return false;
  const finisher = finisherOf(f);
  const id = finisher ?? movesOf(f.hands).standing;
  if (!pay(world, f, staminaFor(id))) return true;
  aim(f, intent);
  f.chain = null;
  beginAttack(world, f, id, finisher ? 'finisher' : 'heavy');
  if (finisher) world.emit({ type: 'finisher', who: f.id, attack: id, weapon: f.hands.big, at: at(f) });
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

const power: Command = ({ state }, f) => {
  const player = playerOf(state, f.id);
  if (player < 0 || !isFree(f)) return false;
  const ready = spellOf(state, player);
  if (!ready) return true;
  const { spell: { id }, costs } = ready;
  state.players[player].meter -= costs;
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

const commands: Record<Button, Command> = { light, heavy, roll, power, flask };

/** Keeps the last press, so that one made a little early still counts. */
export function listen(f: Fighter, intent: Intent): void {
  f.holding = intent.held.light ? f.holding + 1 : 0;
  if (intent.pressed.light && f.chain) f.chain.asked++;
  for (const button of Object.keys(commands) as Button[]) if (intent.pressed[button]) f.waiting = { button, steps: Math.max(PLAYERS.patience, attackOf(f)?.def.patience ?? 0) };
}

export function command(world: World, f: Fighter, intent: Intent): void {
  if (intent.attack && f.turn.mine && isFree(f) && fighters.get(f.def).attacks.some((a) => a.id === intent.attack)) {
    if (intent.face) f.facing = intent.face;
    beginAttack(world, f, intent.attack, 'own');
    return;
  }
  if (isFree(f)) raiseGuard(f, intent);
  if (f.hands && !f.waiting && f.holding >= HELD.holds && isFree(f) && f.action.kind !== 'aim') {
    aim(f, intent);
    f.weapon = f.hands.hit;
    begin(f, { kind: 'aim', step: 0, loose: false });
    world.emit({ type: 'swapped', who: f.id, weapon: f.weapon });
  }
  if (!f.waiting) return;
  if (commands[f.waiting.button](world, f, intent)) f.waiting = null;
  // Pressed at any time in a roll, it waits for the end of it.
  else if (f.action.kind !== 'roll' && --f.waiting.steps <= 0) f.waiting = null;
}
