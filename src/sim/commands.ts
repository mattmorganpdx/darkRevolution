// What each button begins. A command gives back whether it was carried out; if not, the press waits a little for its turn.
import type { Button } from '../core/types';
import { fighters } from '../data/fighters';
import { PLAYERS } from '../data/tuning';
import { weapons } from '../data/weapons';
import { isFree } from './actions';
import { beginAttack } from './fighter';
import type { Fighter, Intent, World } from './types';

type Command = (world: World, f: Fighter, intent: Intent) => boolean;

/** Turns to where the player is steering, as an attack begins. */
function aim(f: Fighter, intent: Intent): void {
  if (intent.moveX) f.facing = intent.moveX;
}

const light: Command = (world, f, intent) => {
  if (!f.weapon || !isFree(f)) return false;
  const chain = weapons.get(f.weapon).light;
  const link = f.action.kind === 'attack' && f.action.by === 'light' ? (f.action.link + 1) % chain.length : 0;
  aim(f, intent);
  beginAttack(world, f, chain[link].id, 'light', link);
  return true;
};

// PLACEHOLDER: these do nothing yet. The elf's fight (M1) fills them in.
const notYet: Command = () => false;

const commands: Record<Button, Command> = { light, heavy: notYet, roll: notYet, swap: notYet, swapBack: notYet, power: notYet, flask: notYet };

/** Keeps the last press, so that one made a little early still counts. */
export function listen(f: Fighter, intent: Intent): void {
  for (const button of Object.keys(commands) as Button[]) if (intent.pressed[button]) f.waiting = { button, steps: PLAYERS.patience };
}

export function command(world: World, f: Fighter, intent: Intent): void {
  if (intent.attack && isFree(f) && fighters.get(f.def).attacks.some((a) => a.id === intent.attack)) {
    if (intent.face) f.facing = intent.face;
    beginAttack(world, f, intent.attack, 'own');
    return;
  }
  if (!f.waiting) return;
  if (commands[f.waiting.button](world, f, intent) || --f.waiting.steps <= 0) f.waiting = null;
}
