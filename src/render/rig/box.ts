import { attackOf } from '../../sim';
import { PALETTE, PLAYER_COLOURS } from '../palette';
import type { Part, RigEntry } from './types';

const REACH: Record<string, number> = { sword: 34, twinhead: 44, spear: 62 };

/** PLACEHOLDER: a box the size it can be hit in, a line for the weapon and a mark for the way it faces. Figures (M1) paints the real ones. */
export function boxRig(id: string, colour: string, reach = 0): RigEntry {
  return {
    id,
    look(fighter, def, { colour: player }) {
      const { width, height } = def.size;
      const now = attackOf(fighter);
      const { kind } = fighter.action;
      const lying = kind === 'dead' || kind === 'down' || kind === 'pile';
      const [w, h] = lying ? [height, width / 2] : [width, height];
      const fill = kind === 'hurt' ? PALETTE.bone : player === null ? colour : PLAYER_COLOURS[player];
      const long = fighter.weapon ? REACH[fighter.weapon] : reach;
      const winding = !!now && now.at < now.def.windup;
      const angle = !now ? 60 : winding ? 60 + (70 * now.at) / now.def.windup : now.at < now.def.spans.at(-1)!.to ? 0 : 30;
      const parts: Part[] = [
        { joint: 'body', shape: 'polygon', colour: fill, points: [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]] },
        { joint: 'body', shape: 'polygon', colour: PALETTE.soot, points: [[w / 2 - 4, h - 10], [w / 2, h - 10], [w / 2, h - 6], [w / 2 - 4, h - 6]] },
      ];
      if (long && !lying) parts.push({ joint: 'hand', shape: 'line', colour: winding ? PALETTE.ember : PALETTE.steel, from: [0, 0], to: [long, 0], thick: 2 });
      return { rig: { joints: [{ name: 'body', parent: null, at: [0, 0] }, { name: 'hand', parent: 'body', at: [w / 4, h * 0.55] }], parts }, pose: { angles: { hand: angle } } };
    },
  };
}
