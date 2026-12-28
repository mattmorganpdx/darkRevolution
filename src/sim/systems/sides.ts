import { ROAD } from '../../data/tuning';
import type { SidePlace, StageDef } from '../../data/types';
import { at, elfOf, isAlive } from '../fighter';
import type { Fighter, SimState, World } from '../types';
import type { System } from '.';

export const SIDES = {
  /** Steps somebody has to walk on into a way before everybody is through it: nobody goes by accident. */
  walks: 26,
  /** How near the far edge of the road they have to be. */
  edge: 2,
  /** Where they come in, from the left of the screen, and how far apart. And how far from the far edge they come out again. */
  comesIn: 46,
  apart: 22,
  comesOut: 12,
  /** How near one has to be to a stand, along the road and across it. */
  near: { x: 26, z: 22 },
};

/** The side place the players are in, if they are in one. */
export const sideOf = ({ side }: SimState['stage'], { sides }: Pick<StageDef, 'sides'>): SidePlace | undefined => (side ? sides?.find((s) => s.id === side.id) : undefined);
export const isWon = ({ sidesWon }: SimState['stage'], { id }: SidePlace): boolean => !!sidesWon?.includes(id);

/** All that is fought on a stage, off the road too: to find an encounter by its id. */
export const encounterNow = ({ state, stage }: Pick<World, 'state' | 'stage'>) => {
  const id = state.stage.encounter?.id;
  return id === undefined ? undefined : (stage.encounters.find((e) => e.id === id) ?? stage.sides?.find((s) => s.encounter.id === id)?.encounter);
};

const elvesOf = (state: SimState): Array<{ player: number; elf: Fighter }> => state.players.flatMap((_, player) => {
  const elf = elfOf(state, player);
  return elf && isAlive(elf) ? [{ player, elf }] : [];
});

/** Whether anybody has gone far enough in for its fight to begin. */
export const wakesNow = ({ state }: Pick<World, 'state'>, { at: from, wakes }: SidePlace): boolean => elvesOf(state).some(({ elf }) => elf.x >= from + wakes);

/** Everybody goes through together, a fallen one too. What was in the air and on the ground stays behind. */
function move(state: SimState, scroll: number, x: number, z: number): void {
  Object.assign(state.stage, { scroll, leaving: 0 });
  state.missiles = [];
  state.patches = [];
  state.players.forEach((_, player) => {
    const elf = elfOf(state, player);
    if (elf) Object.assign(elf, { x: x + player * SIDES.apart, z: Math.max(0, z - player * 10), vx: 0, vz: 0 });
  });
}

export function goAside({ state, emit }: Pick<World, 'state' | 'emit'>, side: SidePlace): void {
  state.stage.side = { id: side.id, step: 0, scroll: state.stage.scroll };
  move(state, side.at, side.at + SIDES.comesIn, ROAD.depth / 2);
  emit({ type: 'wentAside', side: side.id, back: false });
}

function goBack({ state, emit }: World, side: SidePlace): void {
  const { scroll } = state.stage.side!;
  state.stage.side = null;
  move(state, scroll, side.way.x, ROAD.depth - SIDES.comesOut);
  emit({ type: 'wentAside', side: side.id, back: true });
}

/** Places off the road (`SidePlace`): the way in, the way back, and the stand. The fight itself is an encounter like any other. */
export const sides: System = (world, events) => {
  const { state, stage, emit } = world;
  if (!stage.sides?.length) return;
  const road = state.stage;
  const here = sideOf(road, stage);
  const elves = elvesOf(state);
  const goes = (through: ((world: World) => void) | null) => {
    road.leaving = through ? (road.leaving ?? 0) + 1 : Math.max(0, (road.leaving ?? 0) - 2);
    if (through && road.leaving >= SIDES.walks) through(world);
  };

  if (!here) {
    const way = road.locked ? undefined : stage.sides.find(({ way: { x, half } }) => elves.some(({ player, elf }) => Math.abs(elf.x - x) <= half && elf.z >= ROAD.depth - SIDES.edge && state.players[player].last.moveZ > 0));
    return goes(way ? (w) => goAside(w, way) : null);
  }
  road.side!.step++;
  const { stand } = here;
  if (events.some((e) => e.type === 'encounterCleared' && e.encounter === here.encounter.id)) {
    stand.leaves.forEach(({ kind, amount }, i) => state.pickups.push({ id: state.nextId++, kind, amount, x: here.at + stand.x + (i - (stand.leaves.length - 1) / 2) * 20, z: Math.max(4, stand.z - 26) }));
  }
  if (isWon(road, here) && !road.standsReached?.includes(here.id)) {
    const by = elves.find(({ elf }) => Math.abs(elf.x - here.at - stand.x) <= SIDES.near.x && Math.abs(elf.z - stand.z) <= SIDES.near.z);
    if (by) {
      road.standsReached = [...(road.standsReached ?? []), here.id];
      emit({ type: 'standReached', side: here.id, weapon: stand.weapon, player: by.player, at: at({ x: here.at + stand.x, y: 0, z: stand.z }) });
    }
  }
  goes(!road.encounter && elves.some(({ player, elf }) => elf.x <= road.scroll + ROAD.margin + 1 && state.players[player].last.moveX < 0) ? (w) => goBack(w, here) : null);
};
