import { registry } from '../core/registry';
import { elfOf } from '../sim';
import { careful } from './careful';
import { child } from './child';
import { pastRocks } from './dangers';
import { aimAt, foesOf } from './errands';
import { hammerer } from './hammerer';
import { learner } from './learner';
import { masher } from './masher';
import { juggler, onlySpear, onlySword, onlyTwinhead } from './single';
import { swapper } from './swapper';
import type { BotEntry } from './types';

/** Nobody who can see walks on against a rock: not even a child. */
const seesRocks = (bot: BotEntry): BotEntry => ({
  ...bot,
  play(state, player, seed) {
    const input = bot.play(state, player, seed);
    const me = elfOf(state, player);
    if (!me || !state.things.length || (!input.moveX && !input.moveZ)) return input;
    const foes = foesOf(state).map((f) => aimAt(me, f));
    return pastRocks(state, me, input, foes.length ? foes.reduce((a, b) => (Math.abs(b.x - me.x) < Math.abs(a.x - me.x) ? b : a)) : null);
  },
});

export const bots = registry<BotEntry>('bot', [masher, child, hammerer, careful, swapper, juggler, learner, onlySword, onlyTwinhead, onlySpear].map(seesRocks));
