import { fighters } from '../../data/fighters';
import { bodyOf } from '../body';
import { begin, idle as stand, paceOf } from '../fighter';
import type { Fighter, Intent, World } from '../types';
import type { ActionRule } from './types';

function walk({ state }: World, f: Fighter, __: unknown, intent: Intent): void {
  const { along, across } = fighters.get(f.def).speed;
  const speed = paceOf(f).speed * bodyOf(state, f, 'speed');
  f.vx = intent.moveX * along * speed;
  f.vz = intent.moveZ * across * speed;
  if (intent.face ?? intent.moveX) f.facing = (intent.face ?? intent.moveX) as 1 | -1;
  const moving = intent.moveX !== 0 || intent.moveZ !== 0;
  if (moving && f.action.kind !== 'move') begin(f, { kind: 'move', step: 0 });
  else if (!moving && f.action.kind !== 'idle') stand(f);
}

export const idle: ActionRule<'idle'> = { kind: 'idle', step: walk, open: () => true, free: () => true };
export const move: ActionRule<'move'> = { kind: 'move', step: walk, open: () => true, free: () => true };
