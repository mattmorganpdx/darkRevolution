// The controls for touch (GDD §6.1), and what is said to somebody who holds the phone upright. They have a canvas of their
// own over the whole window, so that they can lie beside the picture where there is room.
import type { TouchButton } from '../core/bindings';
import { TOUCH, TOUCH_NAMES } from '../core/bindings';
import type { Point, TouchLayout } from '../core/touch';
import { MOVES, weaponFor } from '../data/weapons';
import { drawText } from '../render/font';
import { drawForged, measureForged, METALS } from '../render/forge';
import { PALETTE } from '../render/palette';
import { TOUCH_COLOURS } from '../render/touch-key';
import type { Ctx } from '../render/types';
import type { SimState } from '../sim/types';
import { drawFlask, drawWeapon, WEAPON_SIZE } from './icons';
import { readPlayer } from './readout';

/** What the buttons show of whoever plays with them. */
export interface Shown {
  /** The weapon a Hit would be with. */
  hit: string;
  /** Big would be a finisher now. */
  ends: boolean;
  /** Whether Power would do anything. */
  power: boolean;
  flasks: number;
}
export function shownOf(state: SimState | null, player: number): Shown | null {
  const read = state && readPlayer(state, player);
  if (!read) return null;
  const { elf, faith, flasks } = read;
  const spear = elf.rolled > 0 || elf.action.kind === 'roll' || elf.action.kind === 'aim';
  // Power raises a friend too, whatever Faith there is.
  const raises = state.players.some((p, i) => i !== player && p.joined && p.fallen);
  return { hit: weaponFor(spear ? MOVES.lunge : MOVES.chain[0])!.id, ends: !!elf.chain, power: faith >= 1 || raises, flasks };
}

export interface ControlsView {
  layout: TouchLayout;
  held: ReadonlySet<string>;
  stick: { middle: Point; at: Point } | null;
  /** Null when the controls are not there. */
  shown: Shown | null;
  /** Held upright. */
  upright: boolean;
}

/** Paints only when something is different: most frames, nothing is. */
export function createControls(ctx: Ctx) {
  let was = '';
  return ({ layout, held, stick, shown, upright }: ControlsView, dot: number): void => {
    const now = JSON.stringify([ctx.canvas.width, ctx.canvas.height, upright, shown, shown && [...held], shown && stick && [stick.middle, stick.at], layout.buttons.pause]);
    if (now === was) return;
    was = now;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    if (upright) return drawTurn(ctx);
    if (!shown) return;
    const at = ({ x, y }: Point): Point => ({ x: Math.round(x / dot), y: Math.round(y / dot) });
    drawStick(ctx, at(stick?.middle ?? layout.rest), stick && at(stick.at), (TOUCH.stick.r * layout.size) / dot);
    for (const [name, place] of Object.entries(layout.buttons) as Array<[TouchButton, Point & { r: number }]>) drawControl(ctx, name, at(place), Math.round(place.r / dot), held.has(name), shown);
  };
}

/** A round of whole pixels. */
function disc(ctx: Ctx, { x, y }: Point, r: number, colour: string): void {
  ctx.fillStyle = colour;
  for (let row = -Math.floor(r); row < r; row++) {
    const half = Math.round(Math.sqrt(Math.max(0, r * r - (row + 0.5) ** 2)));
    ctx.fillRect(x - half, y + row, half * 2, 1);
  }
}
/** Only its edge, `thick` pixels of it. */
function ring(ctx: Ctx, { x, y }: Point, r: number, thick: number, colour: string): void {
  ctx.fillStyle = colour;
  const half = (radius: number, row: number) => Math.round(Math.sqrt(Math.max(0, radius * radius - (row + 0.5) ** 2)));
  for (let row = -Math.floor(r); row < r; row++) {
    const [outer, inner] = [half(r, row), half(r - thick, row)];
    ctx.fillRect(x - outer, y + row, outer - inner, 1);
    ctx.fillRect(x + inner, y + row, outer - inner, 1);
  }
}

function drawStick(ctx: Ctx, middle: Point, thumb: Point | null, r: number): void {
  ctx.globalAlpha = thumb ? 0.35 : 0.22;
  disc(ctx, middle, r, PALETTE.soot);
  ctx.globalAlpha = thumb ? 0.7 : 0.4;
  ring(ctx, middle, r, 2, PALETTE.bone);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (let i = 0; i < 4; i++) {
      const out = Math.round(r) - 5 - i;
      const [w, h] = dx ? [1, i * 2 + 1] : [i * 2 + 1, 1];
      ctx.fillRect(middle.x + dx * out - (w >> 1), middle.y + dy * out - (h >> 1), w, h);
    }
  }
  // The knob goes no further than the edge.
  const [dx, dy] = thumb ? [thumb.x - middle.x, thumb.y - middle.y] : [0, 0];
  const away = Math.hypot(dx, dy);
  const share = away > r ? r / away : 1;
  const knob = { x: Math.round(middle.x + dx * share), y: Math.round(middle.y + dy * share) };
  ctx.globalAlpha = thumb ? 0.8 : 0.35;
  disc(ctx, knob, r * 0.42, PALETTE.ash);
  ring(ctx, knob, r * 0.42, 2, PALETTE.bone);
  ctx.globalAlpha = 1;
}

function drawControl(ctx: Ctx, name: TouchButton, at: Point, r: number, held: boolean, shown: Shown): void {
  if (name === 'pause') {
    ctx.globalAlpha = 0.6;
    disc(ctx, at, r, PALETTE.soot);
    ctx.fillStyle = PALETTE.bone;
    for (const x of [-4, 1]) ctx.fillRect(at.x + x, at.y - 5, 3, 10);
    ctx.globalAlpha = 1;
    return;
  }
  const useful = name === 'power' ? shown.power : name === 'flask' ? shown.flasks > 0 : true;
  // Those two shine when they can be used, for they often cannot, and Big when there are cuts for it to end.
  const shines = name === 'heavy' ? shown.ends : useful && (name === 'power' || name === 'flask');
  const [face, foot] = TOUCH_COLOURS[name]!;
  ctx.globalAlpha = held ? 0.75 : 0.45;
  disc(ctx, at, r, held ? foot : PALETTE.soot);
  if (shines && !held) {
    ctx.globalAlpha = 0.35;
    disc(ctx, at, r - 2, foot);
  }
  ctx.globalAlpha = useful ? (held ? 1 : 0.8) : 0.5;
  ring(ctx, at, r, held || name === 'light' || (name === 'heavy' && shines) ? 3 : 2, useful ? face : PALETTE.ash);
  ctx.globalAlpha = useful ? 0.95 : 0.5;
  const weapon = (id: string, size: 'large' | 'small', y: number) => drawWeapon(ctx, id, at.x - (WEAPON_SIZE[size].width >> 1), y - (WEAPON_SIZE[size].height >> 1), size);
  // The longest words need the widest part of the smallest buttons.
  const word = at.y + Math.round(r * 0.18);
  const picture = at.y - Math.round(r * 0.3);
  switch (name) {
    case 'light': weapon(shown.hit, r >= 25 ? 'large' : 'small', picture); break;
    case 'heavy': weapon(weaponFor(MOVES.hammer)!.id, r >= 25 ? 'large' : 'small', picture); break;
    case 'roll': {
      // An arrow that goes round.
      ctx.fillStyle = face;
      for (const [x, y, w, h] of [[-3, -5, 6, 2], [-5, -3, 2, 5], [-3, 2, 6, 2], [3, -3, 2, 2], [1, -1, 6, 1], [2, 0, 4, 1], [3, 1, 2, 1]]) ctx.fillRect(at.x + x, picture + y, w, h);
      break;
    }
    case 'power': {
      ctx.fillStyle = face;
      ctx.fillRect(at.x - 2, picture - 2, 4, 4);
      for (const [x, y, w, h] of [[-1, -7, 2, 3], [-1, 4, 2, 3], [-7, -1, 3, 2], [4, -1, 3, 2], [-5, -5, 2, 2], [3, -5, 2, 2], [-5, 3, 2, 2], [3, 3, 2, 2]]) ctx.fillRect(at.x + x, picture + y, w, h);
      break;
    }
    case 'flask': {
      for (let i = 0; i < Math.max(1, shown.flasks); i++) drawFlask(ctx, at.x - Math.round((Math.max(1, shown.flasks) * 7 - 1) / 2) + i * 7, picture - 4, shown.flasks > 0);
      break;
    }
  }
  drawText(ctx, TOUCH_NAMES[name], at.x, word, { align: 'center', colour: useful ? face : PALETTE.mist, shadow: PALETTE.soot });
  ctx.globalAlpha = 1;
}

/** Upright, there is only this: a phone that has been turned, and the words. */
function drawTurn(ctx: Ctx): void {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = PALETTE.soot;
  ctx.fillRect(0, 0, width, height);
  const middle = width >> 1;
  const y = Math.round(height * 0.36);
  const phone = (w: number, h: number, edge: string, face: string) => {
    ctx.fillStyle = edge;
    ctx.fillRect(middle - (w >> 1), y - (h >> 1), w, h);
    ctx.fillStyle = face;
    ctx.fillRect(middle - (w >> 1) + 3, y - (h >> 1) + 3, w - 6, h - 6);
  };
  phone(44, 82, '#3a3541', PALETTE.soot);
  phone(82, 44, PALETTE.gold, '#2b1f2f');
  ctx.fillStyle = PALETTE.ember;
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) ctx.fillRect(middle + side * 52 - 6 + i, y - side * 26 - (side > 0 ? 6 - i : i), 13 - i * 2, 1);
  const fit = (text: string, most: number) => Math.min(most, Math.floor((most * (width - 24)) / measureForged(text, { height: most })));
  drawForged(ctx, 'TURN YOUR PHONE', middle, y + 66, { align: 'center', height: fit('TURN YOUR PHONE', 26), metal: METALS.gold });
  drawText(ctx, 'The road is wide. Hold it on its side.', middle, y + 104, { align: 'center', colour: PALETTE.bone });
}
