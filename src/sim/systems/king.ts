import { KING, THRONE } from '../../data/fighters/marrow-king';
import { fighters } from '../../data/fighters';
import { LENGTHS, ROAD, VIEW } from '../../data/tuning';
import { begin, elfOf, fighterOf, isAlive } from '../fighter';
import { layPatch } from '../patches';
import type { Fighter, World } from '../types';
import type { System } from '.';

/** On his seat, where nothing reaches him, and not on his way down from it. */
export const isSeated = (f: Fighter): boolean => !!fighters.get(f.def).seated && f.warded && f.action.kind !== 'drop';

/** The Marrow King's own rules: his seat holds him while a rein is whole, a rein that is cut lets go of what it was doing, and at a third of his health the heart burns. */
export const king: System = (world, events) => {
  const { state } = world;
  for (const event of [...events]) {
    if (event.type === 'partBroken') letGo(fighterOf(state, event.who), event.part);
    if (event.type === 'bossPhase' && event.phase === 3) burn(world, fighterOf(state, event.who));
  }
  for (const f of state.fighters) {
    if (!fighters.get(f.def).seated || !isAlive(f)) continue;
    if (isSeated(f)) {
      Object.assign(f, { y: THRONE.y, vy: 0, z: ROAD.depth });
      f.memory.seat = f.x;
      if (f.action.kind !== 'enter' && !f.parts.some((p) => p.there)) begin(f, { kind: 'drop', step: 0, length: THRONE.hangs + THRONE.leaps + 1 });
    } else if (f.phase === 3) rain(world, f);
  }
};

/** The rein in his hands is cut while he pulls it: it comes to nothing. */
function letGo(f: Fighter | undefined, rein: string): void {
  if (!f || !fighters.get(f.def).seated || f.action.kind !== 'attack') return;
  const { attack } = f.action;
  if (KING.pulls.find((p) => p.rein === rein)?.attacks.includes(attack)) begin(f, { kind: 'hurt', step: 0, length: LENGTHS.hurt * 2 });
}

function burn(world: World, f: Fighter | undefined): void {
  if (!f || !fighters.get(f.def).seated) return;
  const middle = world.state.stage.scroll + VIEW.width / 2;
  for (const side of [-1, 1]) layPatch(world, KING.heart.patch, { x: middle + side * KING.heart.x, z: ROAD.depth / 2, by: f });
}

/** Drops of the burning heart, under one player and then another. As much rarer on Squire as he rests longer there. */
function rain(world: World, f: Fighter): void {
  const { drop, every } = KING.heart;
  f.memory.rain = (f.memory.rain ?? every) - 1;
  if (f.memory.rain > 0) return;
  f.memory.rain = every * Math.min(3, world.difficulty.bossRest);
  const under = world.state.players.flatMap((_, player) => elfOf(world.state, player) ?? []).filter(isAlive);
  if (!under.length) return;
  const { x, z } = world.rng.pick(under);
  layPatch(world, drop, { x, z, by: f });
}
