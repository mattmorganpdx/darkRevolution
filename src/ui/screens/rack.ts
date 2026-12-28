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
import { rackBy } from '../../sim';
import { drawWeapon, WEAPON_SIZE } from '../icons';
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
const CARD = { height: 26, gap: 3 };

interface Choosing {
  /** Which of all the weapons there are. */
  picked: number;
  /** What was put in a hand last, to be seen. */
  hand: keyof Hands;
  done: boolean;
  /** The class was changed last, and that is what there are words about. */
  cls: boolean;
  was: InputFrame | null;
}
const HANDS = [['hit', 'light', 'HIT'], ['big', 'heavy', 'BIG']] as const;

/**
 * Weapons and hands (GDD §11.1). Each player looks along the rack with their own keys; Hit puts what they are at in the Hit
 * hand, and Big in the Big hand. The buttons are the hands, here as on the road. Where a stage begins, up and down change the
 * class.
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
      choosing = [0, 1].map((player) => ({ picked: Math.max(0, all().indexOf(game.handsOf(player).hit)), hand: 'hit', done: false, cls: false, was: null }));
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
        const pressed = (button: 'light' | 'heavy' | 'roll' | 'power') => now[button] && !was?.[button];
        if (now.moveX && now.moveX !== was?.moveX) move(game, me, me.picked + now.moveX);
        if (now.moveZ && now.moveZ !== was?.moveZ) change(game, player, -now.moveZ);
        for (const [hand, button] of HANDS) {
          const weapon = all()[me.picked];
          if (!pressed(button) || !game.armoury.includes(weapon)) continue;
          game.hold(player, hand, weapon);
          Object.assign(me, { hand, done: false, cls: false });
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
    },
    draw(game, ctx) {
      backing(game, ctx, time);
      heading(ctx, 'THE RACK', 14, { height: 22 });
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

  drawText(ctx, slot.name, x + 10, y + 7, { colour: PLAYER_COLOURS[player] });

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
    const name = weapons.get(hands[hand]).name;
    drawText(ctx, name, left + 7, top + 23, { colour: PALETTE.bone });
  });

  // All there is to choose from, and a cloth over what is still to be found.
  const card = Math.floor((wide - 16 - CARD.gap * (ACROSS - 1)) / ACROSS);
  const top = y + 110;
  weapons.all.forEach(({ id, name }, i) => {
    const has = game.armoury.includes(id);
    const on = i === me.picked;
    const cx = x + 8 + (i % ACROSS) * (card + CARD.gap);
    const cy = top + Math.floor(i / ACROSS) * (CARD.height + CARD.gap);
    if (touch) spot(ctx, { x: cx, y: cy, width: card, height: CARD.height }, { pick: i });
    plate(ctx, cx, cy, card, CARD.height, on ? PALETTE.ember : '#3a3541', on ? '#2b2330' : '#100d14');
    if (!has) return drawForged(ctx, '?', cx + card / 2, cy + 6, { align: 'center', height: 14, metal: METALS.dull });
    // Alone there is room for the name too.
    drawWeapon(ctx, id, alone ? cx + 6 : Math.round(cx + (card - WEAPON_SIZE.small.width) / 2), cy + (alone ? 7 : 5), 'small', { gifts: game.giftsOf(player)[id] });
    if (alone) drawText(ctx, name, cx + 37, cy + 6, { colour: on ? PALETTE.gold : PALETTE.bone });
    drawTemper(ctx, alone ? cx + 37 : cx + card - 6, cy + 18, game.tempersOf(player)[id] ?? 0, !alone);
  });

  // What the one he looks at would be in each hand, and how to put it there.
  const at = weapons.all[me.picked];
  const foot = top + Math.ceil(weapons.all.length / ACROSS) * (CARD.height + CARD.gap) + 4;
  /** In place of what the weapon would do: what he has just become. */
  const tellClass = (from: number, step: number) => {
    drawText(ctx, `Half: ${cls.spells.lesser.name}. Full: ${cls.spells.great.name}.`, alone ? x + 12 : x + wide / 2, from, { align: alone ? 'left' : 'center', colour: colourOf(cls) });
    if (alone) drawText(ctx, `Costs: ${cls.cost ?? 'nothing.'}`, x + 12, from + step, { colour: PALETTE.bone });
  };
  if (!me.cls && !game.armoury.includes(at.id)) return drawText(ctx, 'Not found yet.', x + wide / 2, foot + 6, { align: 'center', colour: PALETTE.mist });
  if (!alone) {
    if (me.cls) tellClass(foot, 0);
    else drawText(ctx, at.name, x + wide / 2, foot, { align: 'center', colour: PALETTE.gold });
    const [key, word] = [game.label('roll', player), me.done ? 'READY!' : 'when ready'];
    const width = keyWidth(key) + 5 + measureText(word).width;
    const from = Math.round(x + (wide - width) / 2);
    if (touch) return drawButton(ctx, me.done ? 'READY!' : 'READY', x + 50, foot + 14, wide - 100, 26, { hold: 'roll' }, { picked: me.done });
    drawKey(ctx, key, from, foot + 15, me.done);
    return drawText(ctx, word, from + keyWidth(key) + 5, foot + 17, { colour: me.done ? PALETTE.gold : PALETTE.bone });
  }
  if (touch) {
    HANDS.forEach(([hand, button, word], i) => drawButton(ctx, `${word} HAND`, x + 8 + i * (wide / 2 - 4), foot, wide / 2 - 12, 28, { hold: button }, { picked: hands[hand] === at.id }));
    // Under a second row of weapons there is no room for more.
    if (me.cls) tellClass(foot + 32, 12);
    else if (foot + 54 < y + PANEL.height) HANDS.forEach(([hand], i) => drawText(ctx, `${WORDS[hand]}: ${lineOf(at.id, hand)}`, x + 12, foot + 32 + i * 12, { colour: hands[hand] === at.id ? PALETTE.gold : PALETTE.bone }));
    return;
  }
  if (me.cls) return tellClass(foot + 2, 16);
  HANDS.forEach(([hand, button], i) => {
    const line = foot + 2 + i * 16;
    const key = game.label(button, player);
    drawKey(ctx, key, x + 10, line - 2, hands[hand] === at.id);
    drawText(ctx, `${WORDS[hand]}: ${lineOf(at.id, hand)}`, x + 16 + keyWidth(key), line, { colour: hands[hand] === at.id ? PALETTE.gold : PALETTE.bone });
  });
}

/** A mark for each time it has been tempered, and room for the rest. */
function drawTemper(ctx: Ctx, x: number, y: number, times: number, down: boolean): void {
  for (let i = 0; i < TEMPER.length - 1; i++) {
    ctx.fillStyle = i < times ? PALETTE.ember : '#3a3541';
    ctx.fillRect(x + (down ? 0 : i * 7), y - (down ? i * 5 : 0), down ? 3 : 5, 3);
  }
}
