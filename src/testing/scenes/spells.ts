// The classes (GDD §11.3): how each looks, every spell as a film, and the screens where one is chosen.
import { classes } from '../../data/classes';
import type { Hands } from '../../data/types';
import { drawText } from '../../render/font';
import { PALETTE } from '../../render/palette';
import { equip, layPatch, spellOf } from '../../sim';
import { worldOf } from '../../sim/create';
import type { SimEvent } from '../../sim/types';
import { drawElf } from '../../ui/elf';
import { colourOf } from '../../ui/screens/class';
import { showing } from '../../ui/showing';
import { movesOf } from '../../data/weapons';
import { crush } from './cinder';
import { ground } from './gallery';
import { beside, travels } from './hands';
import { film, meet } from './strips';
import type { Scene } from './types';

const press = (_: unknown, now: number) => ({ power: now === 4 });
const casts = (e: SimEvent) => e.type === 'powerCast';

/** In front of three, with so much of the meter. */
const ready = (cls: string, meter: number, foes: Parameters<typeof meet>[0]) => () => {
  const w = meet(foes);
  equip(w.state, 0, { cls });
  w.state.players[0].meter = meter;
  w.elf().health = 40;
  if (meter && !spellOf(w.state, 0)) throw new Error(`Nothing to cast for a ${cls}`);
  return w;
};
const THREE: Parameters<typeof meet>[0] = [['blade', 46, 4], ['knifer', 96, -8], ['blade', 130, 12]];
const CLOSE: Parameters<typeof meet>[0] = [['blade', 40, 4], ['knifer', -40, -8], ['knifer', 60, 12]];

/** Four classes in both players' colours. */
const figures: Scene = {
  id: 'classes',
  make: () => ({ phase: 'title' }),
  paint(ctx) {
    ground(ctx, [118, 246]);
    classes.all.forEach((cls, i) => {
      const x = 62 + i * 118;
      drawText(ctx, cls.name, x, 4, { align: 'center', colour: colourOf(cls) });
      drawElf(ctx, x, 118, { colour: 0, time: 20, cls: cls.id });
      const action = showing(movesOf({ hit: 'sword', big: 'twinhead' }).chain, 35, true);
      drawElf(ctx, x - 14, 246, { colour: 1, time: 20, cls: cls.id, action });
    });
    drawText(ctx, 'player one, player two', 240, 258, { align: 'center', colour: PALETTE.mist });
  },
};

const FIRST: Hands = { hit: 'sword', big: 'twinhead' };
const at = (cls: string) => classes.all.findIndex((c) => c.id === cls);
const chosen = classes.all.map((cls): Scene => ({ id: `class-${cls.id}`, make: () => ({ phase: 'class', presses: Array.from({ length: at(cls.id) }, () => ({ right: true })) }) }));

/** The road under the HUD, with half a meter, or all of it. */
const hud = (cls: string, meter: number): Scene => ({
  id: `hud-${cls}${meter < 100 ? '-half' : ''}`,
  make: () => ({ phase: 'stage', state: ready(cls, meter, THREE)().state }),
});

export const spells: Scene[] = [
  figures,
  ...chosen,
  { id: 'class-second', make: () => ({ phase: 'class', players: 2, presses: [{ right: true }, { confirm: true }, { right: true }, { right: true }] }) },
  {
    id: 'rack-class',
    make: () => {
      const { state } = beside([FIRST]);
      equip(state, 0, { cls: 'ranger' });
      return { phase: 'rack', state, travels: { ...travels([FIRST]), players: travels([FIRST]).players.map((p) => ({ ...p, cls: 'ranger' })) } };
    },
  },
  ...classes.all.slice(1).flatMap(({ id }) => [hud(id, 60), hud(id, 100)]),
  {
    // One Pyre and one Volley after another for twenty seconds, over a crowd: for `pnpm speed`.
    id: 'speed-spells',
    make: () => {
      const { state } = crush(4260, ['blade', 'knifer', 'blade', 'knifer']);
      const { x, z } = state.fighters[0];
      for (const [id, every] of [['pyre', 330], ['volley', 116]] as const) for (let from = 1; from < 1500; from += every) layPatch(worldOf(state, []), id, { x: x + 90, z, by: state.fighters[0] }).warns = from;
      return { phase: 'stage', state };
    },
  },
  film({ id: 'spell-mend', make: ready('cleric', 60, THREE), play: press, from: casts, frames: [0, 4, 8, 13, 19, 26], grid: [2, 3] }),
  film({ id: 'spell-stand', make: ready('warden', 60, CLOSE), play: press, from: casts, frames: [0, 5, 12, 30, 120, 215], grid: [2, 3] }),
  film({ id: 'spell-bulwark', make: ready('warden', 100, CLOSE), play: press, from: casts, frames: [0, 5, 12, 40, 120, 290], grid: [2, 3] }),
  film({ id: 'spell-shot', make: ready('ranger', 60, THREE), play: press, from: casts, frames: [0, 3, 6, 10, 15, 22], grid: [2, 3] }),
  film({ id: 'spell-volley', make: ready('ranger', 100, THREE), play: press, from: casts, frames: [0, 6, 14, 30, 70, 116], grid: [2, 3] }),
  film({ id: 'spell-brand', make: ready('cinderhand', 60, THREE), play: (_, now) => ({ power: now === 4, light: now > 30 && now % 14 === 0 }), from: casts, frames: [0, 6, 14, 30, 52, 74], grid: [2, 3] }),
  film({ id: 'spell-pyre', make: ready('cinderhand', 100, THREE), play: press, from: casts, frames: [0, 6, 16, 40, 160, 310], grid: [2, 3] }),
  film({ id: 'spell-cinders', make: ready('cinderhand', 0, THREE.map(([def, ahead, z]) => [def, ahead, z, 400] as [string, number, number, number])), play: (_, now) => ({ light: now < 40 && now % 13 === 4, heavy: now === 45 }), from: (e) => e.type === 'finisher', frames: [0, 8, 14, 30, 70, 130], grid: [2, 3] }),
];
