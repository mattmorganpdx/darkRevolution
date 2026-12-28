import type { InputFrame } from '../../core/types';
import type { Gifts } from '../../data/gifts';
import { gifted } from '../../data/gifts/change';
import { patches } from '../../data/patches';
import type { GiftDef, Hands } from '../../data/types';
import { attacks } from '../../data/attacks';
import { weapons } from '../../data/weapons';
import { drawText } from '../../render/font';
import { drawForged, METALS } from '../../render/forge';
import { drawFlame } from '../../render/light';
import { drawRoot } from '../../render/props/roots';
import { PALETTE, PLAYER_COLOURS } from '../../render/palette';
import type { Ctx } from '../../render/types';
import type { Action } from '../../sim/types';
import { drawElf } from '../elf';
import { drawWeapon, WEAPON_SIZE } from '../icons';
import { backing, clamp01, drawButton, drawKey, footer, heading, keyWidth, MIDDLE, plate } from '../kit';
import { showing } from '../showing';
import { isTouched, spot } from '../spots';
import type { Game, Screen } from '../types';

/** Steps before anything is heard: somebody is still hitting. */
const LISTENS = 45;
/** Steps Light is held to give it. It is for good, so a tap is not enough. */
const HOLDS = 45;
/** Steps it is looked at once it is given. */
const RESTS = 80;
const PANEL = { y: 50, height: 194 };

interface Choosing {
  picked: number;
  held: number;
  /** Light has been let go since the last. */
  ready: boolean;
  was: InputFrame | null;
  /** What was given last, to be shown while the other still chooses. */
  given: { gift: GiftDef; weapon: string } | null;
}
const fresh = (): Choosing => ({ picked: 0, held: 0, ready: false, was: null, given: null });

/** Each player gives what the boss has left to one of their weapons, for good, with their own keys. */
export const gift = (): Screen => {
  let time = 0;
  let rested = 0;
  let choosing = [fresh(), fresh()];

  const give = (game: Game, player: number) => {
    const owed = game.owed(player);
    const me = choosing[player];
    const weapon = game.armoury[me.picked];
    if (!owed?.weapons.includes(weapon)) return;
    game.give(player, weapon);
    Object.assign(me, { held: 0, ready: false, given: { gift: owed.gift, weapon } });
    rested = 0;
  };
  /** On to the nearest weapon that can take it. */
  const move = (game: Game, player: number, by: 1 | -1) => {
    const me = choosing[player];
    const can = game.owed(player)?.weapons ?? [];
    const { length } = game.armoury;
    for (let i = 1; i <= length; i++) {
      const to = (me.picked + by * i + length * i) % length;
      if (!can.includes(game.armoury[to])) continue;
      if (to !== me.picked) game.emit({ type: 'menuMoved' });
      me.picked = to;
      me.held = 0;
      return;
    }
  };

  /** The one that was touched, if it can take it. */
  const pickAt = (game: Game, player: number, at: number) => {
    const me = choosing[player];
    if (at === me.picked || !game.owed(player)?.weapons.includes(game.armoury[at])) return;
    game.emit({ type: 'menuMoved' });
    Object.assign(me, { picked: at, held: 0 });
  };

  return {
    phase: 'gift',
    enter(game) {
      time = rested = 0;
      choosing = [fresh(), fresh()];
      choosing.forEach((me, player) => {
        const first = game.owed(player)?.weapons[0];
        if (first) me.picked = game.armoury.indexOf(first);
      });
    },
    input(game, menu) {
      const frames = game.held();
      const alone = !game.hasPlayer(1);
      choosing.forEach((me, player) => {
        const now = frames[player];
        const { was } = me;
        me.was = now ? { ...now } : null;
        if (!now || time < LISTENS || !game.owed(player)) return;
        // One after another, if there are two to give.
        if (me.given && rested < RESTS) return;
        if (menu.pick !== null && player === game.toucher) pickAt(game, player, menu.pick);
        if (now.moveX && now.moveX !== was?.moveX) move(game, player, now.moveX);
        if (!now.light) Object.assign(me, { ready: true, held: 0 });
        else if (me.ready && ++me.held >= HOLDS) give(game, player);
        if (alone && menu.confirm) give(game, player);
      });
      if (time < LISTENS || choosing.some((_, player) => game.owed(player)) || rested < RESTS) return;
      game.leaveGifts();
    },
    update() {
      time++;
      rested++;
    },
    draw(game, ctx) {
      backing(game, ctx, time);
      heading(ctx, 'GIVE IT TO ONE WEAPON', 14);
      const there = [0, 1].filter((player) => game.hasPlayer(player));
      const wide = there.length > 1 ? 224 : 330;
      there.forEach((player, i) => {
        const x = there.length > 1 ? MIDDLE + (i ? 6 : -6 - wide) : MIDDLE - wide / 2;
        drawPanel(game, ctx, player, choosing[player], { x, wide, time, rested });
      });
      // By touch, the panel has all there is to touch.
      if (!isTouched(ctx)) footer(game, ctx, { choose: 'left and right', confirm: there.length > 1 ? null : 'give it' });
    },
  };
};

function drawPanel(game: Game, ctx: Ctx, player: number, me: Choosing, { x, wide, time, rested }: { x: number; wide: number; time: number; rested: number }): void {
  const owed = game.owed(player);
  // What was just given stays a while, before anything else that is owed.
  const shows = me.given && (!owed || rested < RESTS) ? me.given : owed ? { gift: owed.gift, weapon: game.armoury[me.picked] } : null;
  const touch = isTouched(ctx) && player === game.toucher;
  const y = PANEL.y - (touch ? 8 : 0);
  const height = PANEL.height + (touch ? 26 : 0);
  const middle = x + wide / 2;
  const name = (game.state?.players ?? game.draft.players)[player]?.name ?? '';
  plate(ctx, x, y, wide, height, PLAYER_COLOURS[player]);
  if (!shows) return drawText(ctx, `${name} waits.`, middle, y + 90, { align: 'center', colour: PALETTE.mist });
  const done = shows === me.given;
  drawForged(ctx, shows.gift.name.toUpperCase(), middle, y + 9, { align: 'center', height: 18, metal: METALS.ember });
  drawText(ctx, shows.gift.line, middle, y + 33, { align: 'center', colour: PALETTE.bone });

  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 2, y + 44, wide - 4, 92);
  ctx.clip();
  const hands = game.handsOf(player);
  const { moves, chained } = shown(shows.weapon, hands);
  const action = showing(moves, time, chained);
  const held: Gifts = structuredClone(game.giftsOf(player));
  if (!done) (held[shows.weapon] ??= []).push(shows.gift.id);
  for (const r of done ? [66, 52, 38] : [48, 36, 24]) halo(ctx, Math.round(middle), y + 92, r, shows.gift.colour);
  drawElf(ctx, Math.round(middle - 20), y + 132, { colour: game.state?.players[player]?.colour ?? player, time, hands, weapon: shows.weapon, gifts: held, action, scale: 2, cls: game.state?.players[player]?.cls ?? game.draft.players[player]?.cls });
  drawThrown(ctx, Math.round(middle - 20), y + 132, held[shows.weapon] ?? [], action, time);
  ctx.restore();
  ctx.fillStyle = PALETTE.ash;
  ctx.fillRect(x + 12, y + 136, wide - 24, 1);

  // All of his, side by side.
  const many = game.armoury.length;
  const slot = Math.min(100, (wide - 16) / many);
  const size = slot - 8 < WEAPON_SIZE.large.width ? 'small' : 'large';
  game.armoury.forEach((weapon, i) => {
    const left = Math.round(middle + (i - (many - 1) / 2) * slot - slot / 2);
    const can = done || !!owed?.weapons.includes(weapon);
    const on = weapon === shows.weapon;
    if (touch) spot(ctx, { x: left + 2, y: y + 140, width: slot - 4, height: 34 }, { pick: i });
    plate(ctx, left + 4, y + 143, slot - 8, 28, on ? shows.gift.colour : '#3a3541', on ? '#2b2330' : '#100d14');
    drawWeapon(ctx, weapon, Math.round(left + (slot - WEAPON_SIZE[size].width) / 2), y + (size === 'large' ? 147 : 151), size, { dull: !can || (done && !on), gifts: on ? held[weapon] : game.giftsOf(player)[weapon] });
  });
  const said = weapons.get(shows.weapon).name;
  if (done) return drawText(ctx, `The ${said} holds it now.`, middle, y + 178, { align: 'center', colour: shows.gift.colour });
  // Held down, the words fill up.
  if (touch) {
    const text = `HOLD: ${said.toUpperCase()}`;
    const width = Math.min(wide - 24, 190);
    drawButton(ctx, text, Math.round(middle - width / 2), y + 178, width, 30, { hold: 'light' }, { picked: true });
  }
  const key = game.label('light', player);
  const words = `for the ${said}`;
  const long = 26 + keyWidth(key) + 4 + words.length * 6;
  const from = Math.round(middle - long / 2);
  if (!touch) {
    drawText(ctx, 'Hold', from, y + 178, { colour: PALETTE.bone });
    drawKey(ctx, key, from + 26, y + 176, me.held > 0);
    drawText(ctx, words, from + 30 + keyWidth(key), y + 178, { colour: PALETTE.bone });
  }
  ctx.fillStyle = shows.gift.colour;
  ctx.fillRect(x + 6, y + height - 5, Math.round((wide - 12) * clamp01(me.held / HOLDS)), 3);
}

/** What a great blow leaves on the ground, if one of the weapon's gifts makes it: fire that runs, or roots. */
function drawThrown(ctx: Ctx, x: number, y: number, held: readonly string[], action: Action, time: number): void {
  if (action.kind !== 'attack') return;
  const def = gifted(attacks.get(action.attack), held);
  // Roots, where the blow lands.
  const since = action.step - def.windup;
  if (def.roots && since >= 0) for (const [dx, to, high] of [[92, 58, 46], [40, 74, 34], [66, 98, 26]]) drawRoot(ctx, x + dx, y - 2, x + to, high, Math.min(1, (since + 1) / 6, (def.steps - action.step) / 8));
  for (const made of def.makes ?? []) {
    if (!('patch' in made) || action.step < made.at) continue;
    const { moves = 0, lives, kind } = patches.get(made.patch);
    const since = action.step - made.at;
    if (kind !== 'fire' || since > lives) continue;
    for (const [back, high] of [[44, 14], [24, 26], [0, 42]]) drawFlame(ctx, x + 2 * (made.x + moves * since) - back, y - 2, high * Math.min(1, (lives - since) / 10), time + back, 'blue');
  }
}

/** Light behind him, in the gift's colour. */
function halo(ctx: Ctx, x: number, y: number, r: number, colour: string): void {
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = colour;
  for (let dy = -r; dy < r; dy += 2) {
    const half = Math.round(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(x - half, y + dy, half * 2, 2);
  }
  ctx.globalAlpha = 1;
}

/** What a weapon is seen doing: what it does in the hand that holds it, or a little of each. */
function shown(weapon: string, hands: Readonly<Hands>): { moves: readonly string[]; chained: boolean } {
  const { hit, big } = weapons.get(weapon);
  if (weapon === hands.hit) return { moves: hit.chain, chained: true };
  return { moves: weapon === hands.big ? [big.early, big.late] : [hit.dash, hit.held, big.late], chained: false };
}
