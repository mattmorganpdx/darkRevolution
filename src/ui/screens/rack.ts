import type { InputFrame } from '../../core/types';
import { classes } from '../../data/classes';
import { TEMPER } from '../../data/tuning';
import type { Hands } from '../../data/types';
import { movesOf, weapons } from '../../data/weapons';
import { drawText, measureText } from '../../render/font';
import { drawForged, METALS } from '../../render/forge';
import { PALETTE, PLAYER_COLOURS } from '../../render/palette';
import type { Ctx } from '../../render/types';
import { drawElf } from '../elf';
import { rackBy, temperCost } from '../../sim';
import { drawSpark, drawWeapon, WEAPON_SIZE } from '../icons';
import { backing, drawButton, drawKey, footer, heading, keyWidth, MIDDLE, plate } from '../kit';
import { showing } from '../showing';
import { isTouched, spot } from '../spots';
import type { Game, Screen } from '../types';
import { colourOf } from './class';

/** Steps before anything is heard: the press that opened it is still down. */
const LISTENS = 12;
const PANEL = { y: 46, height: 200 };
/** Weapons side by side in a panel, and rows of them. */
const ACROSS = 3;
/** By touch they are as high as a finger needs. */
const cardFor = (touch: boolean) => (touch ? { height: 26, gap: 3 } : { height: 22, gap: 2 });
/** Steps a mark shines after it has been struck, or the price after there were too few Sparks for it. */
const SHINES = 50;

interface Choosing {
  /** Which of all the weapons there are. */
  picked: number;
  /** What was put in a hand last, to be seen. */
  hand: keyof Hands;
  done: boolean;
  /** The class was changed last, and that is what there are words about. */
  cls: boolean;
  /** Steps since he tempered something, and since he wanted to and could not. */
  struck: number;
  short: number;
  was: InputFrame | null;
}
const HANDS = [['hit', 'light', 'HIT'], ['big', 'heavy', 'BIG']] as const;

/**
 * Weapons and hands (GDD §11.1). Each player looks along the rack with their own keys; Hit puts what they are at in the Hit
 * hand, and Big in the Big hand. The buttons are the hands, here as on the road. The flask's button tempers it, for Sparks
 * (GDD §11.2). Where a stage begins, up and down change the class.
 */
export const rack = (): Screen => {
  let time = 0;
  /** The class can be changed. */
  let first = false;
  let choosing: Choosing[] = [];
  const there = (game: Game) => [0, 1].filter((player) => game.hasPlayer(player));
  const all = () => weapons.all.map((w) => w.id);

  const move = (game: Game, me: Choosing, to: number) => {
    const { length } = all();
    const next = (to + length) % length;
    if (next === me.picked) return;
    me.picked = next;
    me.done = me.cls = false;
    game.emit({ type: 'menuMoved' });
  };
  const change = (game: Game, player: number, by: number) => {
    const { all: kinds } = classes;
    if (!first || kinds.length < 2) return;
    const at = kinds.findIndex((c) => c.id === game.state?.players[player].cls);
    game.beClass(player, kinds[(at + by + kinds.length) % kinds.length].id);
    Object.assign(choosing[player], { cls: true, done: false });
    game.emit({ type: 'menuMoved' });
  };
  const leave = (game: Game) => {
    game.emit({ type: 'menuBack' });
    game.go('stage');
  };

  return {
    phase: 'rack',
    enter(game) {
      time = 0;
      first = [0, 1].some((player) => game.state && rackBy(game.state, player)?.first);
      choosing = [0, 1].map((player) => ({ picked: Math.max(0, all().indexOf(game.handsOf(player).hit)), hand: 'hit', done: false, cls: false, struck: SHINES, short: SHINES, was: null }));
    },
    input(game, menu) {
      const frames = game.held();
      const players = there(game);
      const alone = players.length === 1;
      if (time < LISTENS) {
        for (const player of players) choosing[player].was = frames[player] && { ...frames[player] };
        return;
      }
      for (const player of players) {
        const me = choosing[player];
        const now = frames[player];
        const { was } = me;
        me.was = now ? { ...now } : null;
        if (player === game.toucher) {
          if (menu.pick !== null) move(game, me, menu.pick);
          if (menu.up || menu.down) change(game, player, menu.up ? -1 : 1);
        }
        if (!now) continue;
        const pressed = (button: 'light' | 'heavy' | 'roll' | 'power' | 'flask') => now[button] && !was?.[button];
        if (now.moveX && now.moveX !== was?.moveX) move(game, me, me.picked + now.moveX);
        if (now.moveZ && now.moveZ !== was?.moveZ) change(game, player, -now.moveZ);
        for (const [hand, button] of HANDS) {
          const weapon = all()[me.picked];
          if (!pressed(button) || !game.armoury.includes(weapon)) continue;
          game.hold(player, hand, weapon);
          Object.assign(me, { hand, done: false, cls: false });
        }
        const at = all()[me.picked];
        if (pressed('flask') && game.state && game.armoury.includes(at) && temperCost(game.state, player, at) !== null) {
          const { sparks } = game.state;
          game.temper(player, at);
          Object.assign(me, game.state.sparks < sparks ? { struck: 0 } : { short: 0 }, { done: false, cls: false });
        }
        // What opened it shuts it, and so does Roll. For two, Roll is only that he is ready.
        if (alone && (pressed('power') || pressed('roll'))) return leave(game);
        if (pressed('roll')) {
          me.done = !me.done;
          game.emit({ type: 'menuChosen' });
        }
      }
      if (alone ? menu.confirm || menu.back : players.every((player) => choosing[player].done) || ((menu.back || menu.confirm) && (menu.device === null || typeof menu.device === 'string'))) leave(game);
    },
    update() {
      time++;
      for (const me of choosing) me.struck++, me.short++;
    },
    draw(game, ctx) {
      backing(game, ctx, time);
      heading(ctx, 'THE RACK', 14, { height: 22 });
      // What there is to spend, of all who play.
      drawSpark(ctx, 14, 19);
      drawForged(ctx, String(game.state?.sparks ?? 0), 26, 16, { height: 13, metal: METALS.ember });
      const players = there(game);
      const wide = players.length > 1 ? 228 : 356;
      players.forEach((player, i) => {
        const x = players.length > 1 ? MIDDLE + (i ? 5 : -5 - wide) : MIDDLE - wide / 2;
        drawPanel(game, ctx, player, choosing[player], { x, wide, time, first, alone: players.length === 1 });
      });
      if (isTouched(ctx)) drawButton(ctx, 'GO ON', 372, 10, 96, 28, { confirm: true }, { picked: true });
      else footer(game, ctx, { choose: 'left and right', confirm: 'go on' });
    },
  };
};

const WORDS = { hit: 'Hit hand', big: 'Big hand' };
/** What fits the hand it was put in last. */
const lineOf = (weapon: string, hand: keyof Hands) => weapons.get(weapon).about[hand];

function drawPanel(game: Game, ctx: Ctx, player: number, me: Choosing, { x, wide, time, first, alone }: { x: number; wide: number; time: number; first: boolean; alone: boolean }): void {
  const slot = game.state?.players[player];
  if (!slot) return;
  const touch = isTouched(ctx) && player === game.toucher;
  const { y } = PANEL;
  const hands = game.handsOf(player);
  plate(ctx, x, y, wide, PANEL.height, me.done ? PALETTE.gold : PLAYER_COLOURS[player]);

  // His class, and where a stage begins, how to change it.
  const cls = classes.get(slot.cls);
  const right = x + wide - 10;
  drawText(ctx, cls.name, right, y + 7, { align: 'right', colour: PALETTE.gold });
  if (first && classes.all.length > 1) {
    const from = right - measureText(cls.name).width - 24;
    drawText(ctx, '↑↓', from, y + 7, { colour: PALETTE.bone });
    if (touch) for (const [way, dy] of [['up', -6], ['down', 12]] as const) spot(ctx, { x: from - 8, y: y + dy, width: right - from + 14, height: 16 }, { [way]: true });
  }

  // He himself, with the pair, doing what the hand he chose for last does.
  const figure = alone ? 116 : 76;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 2, y + 3, figure, 103);
  ctx.clip();
  const moves = movesOf(hands);
  drawElf(ctx, Math.round(x + figure / 2 - (alone ? 14 : 12)), y + 102, { colour: slot.colour, time, hands, gifts: game.giftsOf(player), action: showing(me.hand === 'hit' ? moves.chain : [moves.early, moves.late], time, me.hand === 'hit'), scale: alone ? 2 : 1, cls: slot.cls });
  ctx.restore();

  // Something tall on his back may reach as high as this.
  drawText(ctx, slot.name, x + 10, y + 7, { colour: PLAYER_COLOURS[player], shadow: PALETTE.soot });

  // The two hands.
  const left = x + figure + 6;
  HANDS.forEach(([hand, button, word], i) => {
    const top = y + 21 + i * 43;
    const width = x + wide - 8 - left;
    const on = me.hand === hand;
    if (touch) spot(ctx, { x: left, y: top, width, height: 39 }, { hold: button });
    plate(ctx, left, top, width, 38, on ? PALETTE.gold : '#4a4153', on ? '#211b26' : '#100d14');
    const key = game.label(button, player);
    if (touch) drawText(ctx, word, left + 7, top + 6, { colour: PALETTE.gold });
    else drawText(ctx, word, left + 11 + drawKey(ctx, key, left + 6, top + 4, on), top + 6, { colour: PALETTE.gold });
    drawWeapon(ctx, hands[hand], left + width - WEAPON_SIZE.large.width - 6, top + 2, 'large', { gifts: game.giftsOf(player)[hands[hand]] });
    if (!(touch && alone)) return drawText(ctx, weapons.get(hands[hand]).name, left + 7, top + 23, { colour: PALETTE.bone });
    // By touch there is no room at the foot to say what a weapon does. So it is said here, of the one he looks at, before it is in either hand.
    const looks = weapons.all[me.picked];
    const { id, name } = game.armoury.includes(looks.id) ? looks : weapons.get(hands[hand]);
    drawText(ctx, weapons.get(hands[hand]).name, left + 13 + measureText(word).width, top + 6, { colour: PALETTE.bone });
    const here = id === hands[hand];
    drawText(ctx, `${here ? '' : `${name}: `}${lineOf(id, hand)}`, left + 7, top + 25, { colour: here ? PALETTE.bone : PALETTE.gold });
  });

  // All there is to choose from, and a cloth over what is still to be found.
  const CARD = cardFor(touch);
  const card = Math.floor((wide - 16 - CARD.gap * (ACROSS - 1)) / ACROSS);
  const top = y + 110;
  weapons.all.forEach(({ id, name }, i) => {
    const has = game.armoury.includes(id);
    const on = i === me.picked;
    const cx = x + 8 + (i % ACROSS) * (card + CARD.gap);
    const cy = top + Math.floor(i / ACROSS) * (CARD.height + CARD.gap);
    if (touch) spot(ctx, { x: cx, y: cy, width: card, height: CARD.height }, { pick: i });
    plate(ctx, cx, cy, card, CARD.height, on ? PALETTE.ember : '#3a3541', on ? '#2b2330' : '#100d14');
    if (!has) return drawForged(ctx, '?', cx + card / 2, cy + (CARD.height - 14) / 2, { align: 'center', height: 14, metal: METALS.dull });
    // Alone there is room for the name too.
    drawWeapon(ctx, id, alone ? cx + 6 : Math.round(cx + (card - WEAPON_SIZE.small.width) / 2), cy + (CARD.height - WEAPON_SIZE.small.height) / 2, 'small', { gifts: game.giftsOf(player)[id] });
    if (alone) drawText(ctx, name, cx + 37, cy + (touch ? 6 : 4), { colour: on ? PALETTE.gold : PALETTE.bone });
    drawTemper(ctx, alone ? cx + 37 : cx + card - 6, cy + CARD.height - (touch ? 8 : alone ? 7 : 6), game.tempersOf(player)[id] ?? 0, !alone, on && me.struck < SHINES && me.struck % 8 < 5);
  });

  // What the one he looks at would be in each hand, and how to put it there.
  const at = weapons.all[me.picked];
  const foot = top + Math.ceil(weapons.all.length / ACROSS) * (CARD.height + CARD.gap) + (touch ? 1 : 3);
  const cost = game.state && temperCost(game.state, player, at.id);
  const can = cost !== null && game.state!.sparks >= cost;
  // White for a moment when there is too little, for that is where to look.
  const price = me.short < SHINES && me.short % 12 < 6 ? PALETTE.ember : can ? PALETTE.gold : PALETTE.mist;
  /** In place of what the weapon would do: what he has just become. */
  const tellClass = (from: number, step: number) => {
    drawText(ctx, `Half: ${cls.spells.lesser.name}. Full: ${cls.spells.great.name}.`, alone ? x + 12 : x + wide / 2, from, { align: alone ? 'left' : 'center', colour: colourOf(cls) });
    if (alone) drawText(ctx, `Costs: ${cls.cost ?? 'nothing.'}`, x + 12, from + step, { colour: PALETTE.bone });
  };
  if (!me.cls && !game.armoury.includes(at.id)) return drawText(ctx, 'Not found yet.', x + wide / 2, foot + 6, { align: 'center', colour: PALETTE.mist });
  if (!alone) {
    if (me.cls) tellClass(foot, 0);
    else if (!touch) drawText(ctx, at.name, x + wide / 2, foot, { align: 'center', colour: PALETTE.gold });
    if (!touch && !me.cls) {
      if (cost === null) drawText(ctx, 'Tempered to the full', x + wide / 2, foot + 13, { align: 'center', colour: PALETTE.mist });
      else drawPrice(ctx, game.label('flask', player), 'Temper', cost, x + wide / 2, foot + 13, price, me.struck < 6);
    }
    const [key, word] = [game.label('roll', player), me.done ? 'READY!' : 'when ready'];
    const width = keyWidth(key) + 5 + measureText(word).width;
    const from = Math.round(x + (wide - width) / 2);
    if (touch && me.cls) return drawButton(ctx, me.done ? 'READY!' : 'READY', x + 50, foot + 10, wide - 100, 18, { hold: 'roll' }, { picked: me.done });
    if (touch) {
      if (cost !== null) drawButton(ctx, `TEMPER ${cost}`, x + 8, foot, wide - 94, 26, { hold: 'flask' }, { picked: can });
      return drawButton(ctx, me.done ? 'READY!' : 'READY', x + wide - 82, foot, 74, 26, { hold: 'roll' }, { picked: me.done });
    }
    drawKey(ctx, key, from, foot + 25, me.done);
    return drawText(ctx, word, from + keyWidth(key) + 5, foot + 27, { colour: me.done ? PALETTE.gold : PALETTE.bone });
  }
  if (touch) {
    // There is room for one or the other. The hands above can be touched all the same.
    if (me.cls) return tellClass(foot + 2, 14);
    const third = Math.floor((wide - 16 - 8) / 3);
    HANDS.forEach(([hand, button, word], i) => drawButton(ctx, `${word} HAND`, x + 8 + i * (third + 4), foot, third, 28, { hold: button }, { picked: hands[hand] === at.id }));
    drawButton(ctx, cost === null ? 'FULL' : `TEMPER ${cost}`, x + 8 + 2 * (third + 4), foot, third, 28, { hold: 'flask' }, { picked: can });
    return;
  }
  if (me.cls) return tellClass(foot + 2, 14);
  HANDS.forEach(([hand, button], i) => {
    const line = foot + i * 13;
    const key = game.label(button, player);
    drawKey(ctx, key, x + 10, line - 2, hands[hand] === at.id);
    drawText(ctx, `${WORDS[hand]}: ${lineOf(at.id, hand)}`, x + 16 + keyWidth(key), line, { colour: hands[hand] === at.id ? PALETTE.gold : PALETTE.bone });
  });
  const key = game.label('flask', player);
  const line = foot + 26;
  if (cost === null) return drawText(ctx, 'Tempered to the full.', x + 16 + keyWidth(key), line, { colour: PALETTE.mist });
  drawKey(ctx, key, x + 10, line - 2, me.struck < 6);
  const words = 'Temper it. More harm, for';
  drawText(ctx, words, x + 16 + keyWidth(key), line, { colour: can ? PALETTE.bone : PALETTE.mist });
  const after = x + 16 + keyWidth(key) + measureText(words).width + 6;
  drawSpark(ctx, after, line);
  drawText(ctx, String(cost), after + 10, line, { colour: price });
}

/** A key, a word, and so many Sparks, about a middle. */
function drawPrice(ctx: Ctx, key: string, word: string, cost: number, middle: number, y: number, colour: string, down: boolean): void {
  const width = keyWidth(key) + 5 + measureText(word).width + 5 + 9 + measureText(String(cost)).width;
  let x = Math.round(middle - width / 2);
  drawKey(ctx, key, x, y - 2, down);
  x += keyWidth(key) + 5;
  drawText(ctx, word, x, y, { colour });
  x += measureText(word).width + 5;
  drawSpark(ctx, x, y);
  drawText(ctx, String(cost), x + 9, y, { colour });
}

/** A mark for each time it has been tempered, and room for the rest. The last shines, if it has only just been struck. */
function drawTemper(ctx: Ctx, x: number, y: number, times: number, down: boolean, shines: boolean): void {
  for (let i = 0; i < TEMPER.length - 1; i++) {
    ctx.fillStyle = shines && i === times - 1 ? '#ffffff' : i < times ? PALETTE.ember : '#3a3541';
    ctx.fillRect(x + (down ? 0 : i * 7), y - (down ? i * 5 : 0), down ? 3 : 5, 3);
  }
}
