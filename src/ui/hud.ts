// Everything over the road while it is played (GDD §8). It listens to what happens and reads the state; it changes neither.
import type { Options } from '../core/types';
import { classes } from '../data/classes';
import { fighters } from '../data/fighters';
import type { Gifts } from '../data/gifts';
import { weapons } from '../data/weapons';
import { COMBO, ROAD, SPELLS, VIEW } from '../data/tuning';
import { drawText, measureText } from '../render/font';
import { drawForged, measureForged, METALS } from '../render/forge';
import { STREAKS } from '../render/fx/shapes';
import { PALETTE } from '../render/palette';
import type { Ctx } from '../render/types';
import { elfOf, isAlive, playerOf, pointsOn, rackBy } from '../sim';
import type { PlayerSlot, SimEvent, SimState } from '../sim/types';
import { createBanners } from './banner';
import { drawFace, drawFlask, drawGetUp, drawSpark, drawWeapon, FACE_SIZE, WEAPON_SIZE } from './icons';
import { drawPrompt, MIDDLE } from './kit';
import { bossOf, getUpsOf, readPlayer } from './readout';
import type { Game } from './types';

const EDGE = 6;
const BARS = { health: 108, stamina: 84, meter: 84 };
/** Steps the arrow shows for, unless the road scrolls on first. */
const JOIN_STEPS = 900;
const WINDED_STEPS = 28;
/** Steps a weapon shines on after a blow with it. */
const LIT_STEPS = 18;
/** Steps without a key touched before it seems that nobody is there. */
const AWAY_STEPS = 600;

/** What a bar showed a moment ago, so that a loss is seen going. */
interface Lag {
  at: number;
  wait: number;
}

export function createHud() {
  const banners = createBanners();
  let time = 0;
  let lags = new Map<string, Lag>();
  /** Steps since each player's combo last grew. */
  let grew: number[] = [];
  /** Steps since each player last wanted stamina they did not have. */
  let winded: number[] = [];
  /** Steps the go arrow has been up. */
  let go: number | null = null;
  /** Steps since each player touched anything. */
  let idle: number[] = [];
  /** Steps each of their weapons still shines, by its id. */
  let lit: Array<Record<string, number>> = [];

  const lagOf = (key: string, now: number) => {
    let lag = lags.get(key);
    if (!lag) lags.set(key, (lag = { at: now, wait: 0 }));
    return lag;
  };
  const follow = (key: string, now: number) => {
    const lag = lagOf(key, now);
    if (now >= lag.at) Object.assign(lag, { at: now, wait: 24 });
    else if (lag.wait > 0) lag.wait--;
    else lag.at = Math.max(now, lag.at - 0.012);
  };

  return {
    /** For a new game. */
    reset() {
      banners.clear();
      lags = new Map();
      grew = [];
      winded = [];
      idle = [];
      lit = [];
      go = null;
      time = 0;
    },
    hear(event: SimEvent, state: SimState) {
      switch (event.type) {
        case 'comboChanged':
          grew[event.player] = 0;
          break;
        case 'winded': {
          const player = playerOf(state, event.who);
          if (player >= 0) winded[player] = 0;
          break;
        }
        case 'beaconLit':
          banners.show('BEACON LIT');
          break;
        case 'sparksReclaimed':
          banners.show('SPARKS RECLAIMED', METALS.ember);
          break;
        case 'standReached':
          if (event.weapon) banners.show(`YOU FOUND THE ${weapons.get(event.weapon).name.toUpperCase()}`, METALS.gold);
          break;
        case 'died':
          if (fighters.get(event.def).boss && fighters.get(event.def).epitaph !== null) banners.show(fighters.get(event.def).epitaph ?? 'TYRANT FALLEN');
          break;
        case 'allFell':
        case 'returnedToBeacon':
          banners.clear();
          go = null;
          break;
        default:
      }
    },
    announce: (text: string) => banners.show(text, METALS.bone),
    /** With every step of the sim. */
    step(state: SimState) {
      time++;
      banners.step();
      grew = state.players.map((_, player) => (grew[player] ?? 99) + 1);
      winded = state.players.map((_, player) => (winded[player] ?? 99) + 1);
      idle = state.players.map(({ last }, player) => (Object.values(last).some(Boolean) ? 0 : (idle[player] ?? 0) + 1));
      go = pointsOn(state) ? (go ?? -1) + 1 : null;
      state.players.forEach((_, player) => {
        const read = readPlayer(state, player);
        if (!read) return;
        follow(`health${player}`, read.health);
        lit[player] = Object.fromEntries(read.weapons.map((id) => [id, id === read.striking ? LIT_STEPS : Math.max(0, (lit[player]?.[id] ?? 0) - 1)]));
      });
      const boss = bossOf(state);
      if (boss) follow(`boss${boss.id}`, boss.health);
    },
    draw(game: Game, ctx: Ctx) {
      const { state, options } = game;
      if (!state) return;
      state.players.forEach((_, player) => drawPlayer(game, ctx, player, { time, lag: lagOf(`health${player}`, 0).at, grew: grew[player] ?? 99, winded: (winded[player] ?? 99) < WINDED_STEPS, idle: idle[player] ?? 0, lit: lit[player] ?? {} }));
      if (!game.hasPlayer(1) && !game.touching && time < JOIN_STEPS) drawPrompt(ctx, ['Player 2:', { key: game.label('join', 1) }], VIEW.width - EDGE, 9, { align: 'right', colour: PALETTE.mist });
      drawMiddle(ctx, state);
      const boss = bossOf(state);
      if (boss) drawBoss(ctx, boss, lagOf(`boss${boss.id}`, boss.health).at);
      if (game.phase !== 'stage') return;
      if (go !== null) drawGo(ctx, go, options, game.toucher === null ? 122 : 76);
      banners.draw(ctx);
    },
  };
}
export type Hud = ReturnType<typeof createHud>;

interface BarLook {
  /** From the top row down. */
  rows: readonly string[];
  back?: string;
  lag?: number;
  flip: boolean;
}
/** A bar as tall as it has rows, in a dark frame. Flipped, it empties towards the right. */
function bar(ctx: Ctx, x: number, y: number, width: number, part: number, { rows, back = '#262129', lag = 0, flip }: BarLook): void {
  ctx.fillStyle = PALETTE.soot;
  ctx.fillRect(x - 1, y - 1, width + 2, rows.length + 2);
  const fill = (share: number, colour: string, row: number, tall = 1) => {
    const long = Math.ceil(width * share);
    ctx.fillStyle = colour;
    if (long > 0) ctx.fillRect(flip ? x + width - long : x, y + row, long, tall);
  };
  fill(1, back, 0, rows.length);
  if (lag > part) fill(lag, PALETTE.bone, 0, rows.length);
  rows.forEach((colour, row) => fill(part, colour, row));
}

const HEALTH = [['#8fd68a', '#5fae66', '#4f8a5b', '#4f8a5b', '#3b6b48', '#2f5a3c'], ['#f0a080', '#d06a4a', '#b0503a', '#b0503a', '#8d3d30', '#6d2d26']];
const LOW = ['#ff9a86', '#e05548', '#c03c3e', '#a8323a', '#a8323a', '#7c2030'];
const STAMINA = ['#e8e0a0', '#b9a94e', '#8d7f36'];
/** Of a class's meter, unless it has colours of its own. */
const METER = ['#fff3c8', '#f0d596', '#d2a558', '#9c6d3a'];

function drawPlayer(game: Game, ctx: Ctx, player: number, { time, lag, grew, winded, idle, lit }: { time: number; lag: number; grew: number; winded: boolean; idle: number; lit: Readonly<Record<string, number>> }): void {
  const { state, options } = game;
  const read = readPlayer(state!, player);
  if (!read) return;
  const { slot } = read;
  const flip = player === 1;
  /** Places are from the outer edge of the screen, for things `width` wide. */
  const from = (x: number, width: number) => (flip ? VIEW.width - EDGE - x - width : EDGE + x);
  const blink = options.lessFlashing || Math.floor(time / 10) % 2 === 0;

  drawFace(ctx, slot.colour, from(0, FACE_SIZE), 5, flip, slot.fallen);
  const inner = FACE_SIZE + 4;
  drawText(ctx, slot.name, flip ? VIEW.width - EDGE - inner : EDGE + inner, 5, { align: flip ? 'right' : 'left', colour: slot.fallen ? PALETTE.mist : PALETTE.bone, shadow: PALETTE.soot });

  const low = read.health > 0 && read.health <= 0.3;
  bar(ctx, from(inner, BARS.health), 14, BARS.health, read.health, { rows: low && blink ? LOW : HEALTH[slot.colour], lag, flip });
  bar(ctx, from(inner, BARS.stamina), 23, BARS.stamina, read.stamina, { rows: STAMINA, back: winded && (options.lessFlashing || Math.floor(time / 4) % 2 === 0) ? '#e05548' : undefined, flip });
  const full = read.meter >= 1;
  bar(ctx, from(inner, BARS.meter), 29, BARS.meter, read.meter, { rows: full && blink ? ['#ffffff', '#ffffff', '#fff3c8', '#f0d596'] : (classes.get(slot.cls).meter.colours ?? METER), back: '#2b2320', flip });
  // A notch where there is enough for the lesser spell.
  ctx.fillStyle = PALETTE.soot;
  ctx.fillRect(from(inner + Math.round(BARS.meter * SPELLS.lesser), 1), 29, 1, 4);
  for (let i = 0; i < Math.max(3, read.flasks); i++) drawFlask(ctx, from(inner + BARS.stamina + 4 + i * 7, 6), 24, i < read.flasks);

  drawWeapons(ctx, read.weapons, { gifts: read.gifts, lit, combo: read.combo, both: read.both, flip, from });

  // One thing at a time to press, the most pressing first.
  const other = state!.players.findIndex((p, i) => i !== player && p.joined && p.fallen);
  // Beside a rack Power is for that. What is good for more than a wound is spoken of as soon as there is half a meter, but quietly: the great one may be worth the wait.
  const spell = read.spell && !rackBy(state!, player) ? read.spell : null;
  const small = spell?.is === 'lesser' && !spell.spell.heals;
  const prompt =
    slot.fallen ? null
    : player === 1 && idle > AWAY_STEPS ? ['Gone?', { key: game.label('pause', player) }, 'then PLAYER 2 LEAVES']
    : holdsBack(state!, player) ? ['Your friend waits. Go right!']
    : other >= 0 ? ['Stand by your friend. Hold', { key: game.label('power', player) }]
    : low && read.flasks > 0 ? ['Drink', { key: game.label('flask', player) }]
    : spell && (full || low || small) ? [{ key: game.label('power', player) }, `${spell.spell.name}${small ? '' : '!'}`]
    : null;
  const quiet = small && !!spell && prompt?.at(-1) === spell.spell.name;
  if (prompt) drawPrompt(ctx, prompt, flip ? VIEW.width - EDGE : EDGE, 62, { align: flip ? 'right' : 'left', colour: quiet ? PALETTE.mist : PALETTE.gold, lit: !quiet && blink });

  if (game.phase === 'stage') drawCombo(ctx, read.combo, read.both, grew, flip, options, time);
}

/** Whether the road cannot scroll on because this player is at its left edge, and the other at its right. */
function holdsBack(state: SimState, player: number): boolean {
  const [me, other] = [elfOf(state, player), elfOf(state, 1 - player)];
  return !state.stage.locked && !!me && !!other && isAlive(other) && other.x - me.x > VIEW.width - 2 * ROAD.margin - 12;
}

/** The two hands, the Hit hand first. Each lights as he strikes with it, and stays marked while it is part of the combo. */
function drawWeapons(ctx: Ctx, weapons: readonly string[], { gifts, lit, combo, both, flip, from }: { gifts: Gifts; lit: Readonly<Record<string, number>>; combo: PlayerSlot['combo']; both: boolean; flip: boolean; from: (x: number, width: number) => number }): void {
  const { width, height } = WEAPON_SIZE.small;
  const [wide, high, top] = [width + 34, height + 7, 37];
  const all = combo.count > 0 && both;
  weapons.forEach((weapon, i) => {
    const shines = (lit[weapon] ?? 0) / LIT_STEPS;
    const x = from((flip ? weapons.length - 1 - i : i) * (wide + 3), wide);
    ctx.fillStyle = 'rgba(11, 9, 13, 0.72)';
    ctx.fillRect(x, top, wide, high);
    if (shines > 0) {
      ctx.globalAlpha = 0.6 * shines;
      ctx.fillStyle = STREAKS[weapon]?.[0] ?? PALETTE.ash;
      ctx.fillRect(x, top, wide, high);
      ctx.globalAlpha = 1;
    }
    const used = combo.count > 0 && combo.used?.includes(weapon);
    ctx.fillStyle = all ? PALETTE.ember : used ? PALETTE.gold : '#3a3541';
    ctx.fillRect(x, top + high - 2, wide, 2);
    drawText(ctx, i ? 'BIG' : 'HIT', x + 5, top + 5, { colour: used ? PALETTE.gold : PALETTE.mist });
    // A step up as it strikes.
    drawWeapon(ctx, weapon, x + 28, top + (shines > 0.7 ? 1 : 2), 'small', { gifts: gifts[weapon] });
  });
}

function drawCombo(ctx: Ctx, combo: PlayerSlot['combo'], both: boolean, grew: number, flip: boolean, options: Readonly<Options>, time: number): void {
  if (combo.count < 2) return;
  const heat = Math.min(1, combo.count / 30);
  const pop = Math.max(0, 1 - grew / 8);
  const height = Math.round(18 + 14 * heat + 6 * pop);
  // Both hands in it are worth as much as that many more hits.
  const worth = combo.count + (both ? COMBO.bothHands : 0);
  const metal = worth >= 20 ? METALS.ember : worth >= 8 ? METALS.gold : METALS.bone;
  // It trembles for a moment after each hit, more as it climbs.
  const shake = grew < 12 ? options.shake * (0.5 + 2.5 * heat) : 0;
  const dx = Math.round(Math.sin(time * 2.3) * shake);
  const dy = Math.round(Math.cos(time * 3.1) * shake);
  const text = String(combo.count);
  const width = measureForged(text, { height });
  const y = 80;
  const x = (flip ? VIEW.width - EDGE - 4 - width - 34 : EDGE + 4) + dx;
  drawForged(ctx, text, x, y + dy, { height, metal });
  drawForged(ctx, 'HITS', x + width + 5, y + dy + height - 10, { height: 10, metal });
  const long = Math.round((width + 34) * Math.min(1, combo.left / COMBO.lasts));
  ctx.fillStyle = PALETTE.soot;
  ctx.fillRect(x - 1, y + height + 4, long + 2, 4);
  ctx.fillStyle = metal.face[1];
  ctx.fillRect(x, y + height + 5, long, 2);
}

/** Sparks, and the get-ups left. */
function drawMiddle(ctx: Ctx, state: SimState): void {
  const text = String(state.sparks);
  const width = 11 + measureForged(text);
  const x = Math.round(MIDDLE - width / 2);
  drawSpark(ctx, x, 9);
  drawForged(ctx, text, x + 11, 5, { metal: METALS.ember });
  const ups = getUpsOf(state);
  if (!ups) return;
  const label = 'Get-ups';
  const wide = measureText(label).width + 4 + ups.of * 7;
  const left = Math.round(MIDDLE - wide / 2);
  drawText(ctx, label, left, 25, { colour: PALETTE.bone, shadow: PALETTE.soot });
  for (let i = 0; i < ups.of; i++) drawGetUp(ctx, left + measureText(label).width + 5 + i * 7, 24, i < ups.left);
}

function drawBoss(ctx: Ctx, boss: { name: string; health: number; poise: number }, lag: number): void {
  const width = 300;
  const x = MIDDLE - width / 2;
  drawForged(ctx, boss.name, MIDDLE, 241, { align: 'center', height: 12 });
  bar(ctx, x, 257, width, boss.health, { rows: ['#e07a5a', '#c03c3e', '#a8323a', '#7c2030', '#541626'], lag, flip: false });
  bar(ctx, x, 264, width, boss.poise, { rows: ['#e6edf2', '#8f9aa8'], flip: false });
}

/** `y` is higher where the controls on the screen have its place. */
function drawGo(ctx: Ctx, step: number, options: Readonly<Options>, y: number): void {
  if (!options.lessFlashing && Math.floor(step / 16) % 3 === 2) return;
  const x = VIEW.width - 46 + Math.round(Math.sin(step / 9) * 3);
  drawForged(ctx, 'GO', x - 6, y, { height: 22, align: 'right', metal: METALS.gold });
  for (const [colour, grow] of [[PALETTE.soot, 2], [PALETTE.ember, 0], [PALETTE.gold, -2]] as const) {
    ctx.fillStyle = colour;
    ctx.fillRect(x - grow, y + 7 - grow, 16 + grow, 8 + grow * 2);
    for (let i = -grow; i < 14 + grow; i++) {
      const half = 12 + grow - Math.max(0, i);
      if (half > 0) ctx.fillRect(x + 16 + i, y + 11 - half, 1, half * 2);
    }
  }
}
