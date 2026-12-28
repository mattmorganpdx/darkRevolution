// What flies when something happens: a line for each kind of thing.
import { patches } from '../../data/patches';
import { attacks } from '../../data/attacks';
import { matterOf, sizeOf } from '../../data/blows';
import { fighters } from '../../data/fighters';
import type { Point, Side, SimEvent, SimState } from '../../sim/types';
import type { Sight } from '../../watch';
import type { Layer } from '../types';
import type { BitKind, Bits } from './bits';
import { between, type Pulse } from './pulse';

interface Spray {
  kind: BitKind;
  count: number;
  /** Pixels a step. */
  speed: readonly [number, number];
  /** Degrees up from the way it goes, and to either side of that. */
  up?: number;
  spread?: number;
  life?: readonly [number, number];
  size?: readonly [number, number];
  /** How far from the place they begin. */
  wide?: number;
}

export function createSprays(pulse: Pulse, bits: Bits): Layer {
  const { luck } = pulse;
  const spray = (at: Point, dir: number, { kind, count, speed, up = 30, spread = 50, life = [14, 28], size = [1, 2], wide = 2 }: Spray) => {
    for (let i = 0; i < Math.round(count); i++) {
      const angle = ((up + between(luck, -spread, spread)) * Math.PI) / 180;
      const fast = between(luck, ...speed);
      bits.add({
        kind,
        x: at.x + between(luck, -wide, wide),
        y: Math.max(0, at.y + between(luck, -wide, wide)),
        z: at.z,
        vx: Math.cos(angle) * fast * (dir || 1),
        vy: Math.sin(angle) * fast,
        vz: between(luck, -0.35, 0.35) * Math.min(1.5, fast),
        life: between(luck, ...life),
        size: between(luck, ...size),
      });
    }
  };
  /** Dust thrown to both sides along the road. */
  const puff = (at: Point, count: number, speed: number, size: readonly [number, number]) => {
    for (const side of [-1, 1]) spray({ ...at, y: 0 }, side, { kind: 'dust', count: count / 2, speed: [speed * 0.3, speed], up: 8, spread: 10, life: [16, 32], size, wide: 4 });
  };
  const rise = (at: Point, kind: BitKind, count: number, wide: number, high = 36) => {
    for (let i = 0; i < count; i++) spray({ x: at.x + between(luck, -wide, wide), y: between(luck, 0, high), z: at.z }, 1, { kind, count: 1, speed: [0.3, 0.9], up: 90, spread: 25, life: [28, 60], size: [1, 2], wide: 0 });
  };
  const bones = (at: Point, dir: Side, count: number, speed: number) => {
    spray(at, dir, { kind: 'bone', count, speed: [speed * 0.4, speed], up: 42, spread: 55, life: [34, 62], size: [1.4, 3.4], wide: 5 });
  };

  const hear = (e: SimEvent, state: SimState) => {
    const madeOf = (who: number, part: string | null = null) => {
      const f = state.fighters.find((each) => each.id === who);
      return f ? matterOf(fighters.get(f.def), part) : 'bone';
    };
    switch (e.type) {
      case 'hit': {
        const more = (e.fit === 'right' ? 1.7 : e.fit === 'wrong' ? 0.5 : 1) * (0.7 + e.hold / 9);
        const elf = state.fighters.find((f) => f.id === e.whom)?.team === 'elves';
        const holy = !!state.fighters.find((f) => f.id === e.who)?.glow;
        spray(e.at, e.dir, { kind: holy ? 'mote' : 'spark', count: (elf ? 7 : 10) * more, speed: [1.6, 3 + e.hold * 0.32], up: 18, spread: 48, life: [9, 20 + e.hold], size: [1, 1.4 + e.hold / 10] });
        // A few go back over whoever struck.
        spray(e.at, -e.dir, { kind: 'spark', count: 2 * more, speed: [1, 2.6], up: 40, spread: 30, life: [8, 16] });
        const made = madeOf(e.whom, e.part);
        if (made === 'bone') bones(e.at, e.dir, 3.5 * more, 2.4 + e.hold * 0.12);
        if (made === 'wood') {
          spray(e.at, e.dir, { kind: 'straw', count: 7 * more, speed: [0.8, 2.6], up: 45, spread: 60, life: [30, 56], size: [1.5, 3], wide: 5 });
          spray(e.at, e.dir, { kind: 'wood', count: 1.5 * more, speed: [1, 2.6], life: [30, 50], size: [1.2, 2.2] });
        }
        // Out of his crown, all over the picture.
        if (e.part === 'crack') for (let i = 0; i < 40; i++) spray({ x: e.at.x + between(luck, -200, 200), y: between(luck, 130, 200), z: between(luck, 0, 64) }, 1, { kind: 'leaf', count: 1, speed: [0.2, 1.6], up: 90, spread: 90, life: [60, 130], size: [1.2, 2.6], wide: 0 });
        if (made === 'iron') spray({ ...e.at, y: e.at.y + 8 }, 1, { kind: 'spark', count: 7 * more, speed: [1, 3.4], up: 90, spread: 60, life: [14, 30], size: [1, 1.8] });
        if (made === 'flesh') spray({ ...e.at, y: e.at.y }, e.dir, { kind: 'dust', count: 2 * more, speed: [0.4, 1.4], life: [12, 22], size: [2, 3.5] });
        break;
      }
      case 'guarded':
        spray(e.at, e.dir === 1 ? -1 : 1, { kind: 'spark', count: 14, speed: [1.6, 4.2], up: 35, spread: 55, life: [10, 24], size: [1, 1.8] });
        break;
      case 'turned':
        spray(e.at, e.dir === 1 ? -1 : 1, { kind: 'spark', count: 6, speed: [1.2, 3], up: 40, spread: 50, life: [8, 16] });
        break;
      case 'burned':
        rise(e.at, 'ember', 5, 7, 30);
        break;
      case 'powerCast':
        if (e.power === 'mend') rise(e.at, 'mote', 16, 11);
        if (e.power === 'stand' || e.power === 'bulwark') for (const side of [-1, 1]) spray({ ...e.at, y: 0 }, side, { kind: 'dirt', count: e.power === 'stand' ? 7 : 16, speed: [1, 3], up: 62, spread: 26, life: [24, 46], size: [1.2, 3], wide: 12 });
        if (e.power === 'shot' || e.power === 'volley') rise(e.at, 'cold', 8, 12);
        if (e.power === 'brand' || e.power === 'pyre') rise(e.at, 'ember', e.power === 'brand' ? 18 : 30, 14, 44);
        break;
      case 'missileLanded':
        puff(e.at, 10, 1.6, [2, 4]);
        break;
      case 'missileSentBack':
        spray(e.at, e.dir, { kind: 'cold', count: 16, speed: [1.5, 5], up: 40, spread: 40, life: [16, 34], size: [1.2, 2.4] });
        spray(e.at, e.dir === 1 ? -1 : 1, { kind: 'wood', count: 8, speed: [1, 3], up: 50, spread: 50, life: [22, 40], size: [1.4, 2.8] });
        spray(e.at, e.dir, { kind: 'spark', count: 14, speed: [2, 5], up: 40, spread: 50, life: [10, 22], size: [1, 2] });
        break;
      case 'rooted':
        for (const side of [-1, 1]) spray({ ...e.at, y: 0 }, side, { kind: 'dirt', count: 8, speed: [1, 2.8], up: 70, spread: 20, life: [20, 40], size: [1, 2.2], wide: 8 });
        break;
      case 'missileEnded':
        if (e.how === 'opened') for (const side of [-1, 1]) {
          spray(e.at, side, { kind: 'wood', count: 9, speed: [1, 3.2], up: 60, spread: 40, life: [26, 50], size: [1.6, 3] });
          spray(e.at, side, { kind: 'cold', count: 8, speed: [0.6, 2.2], up: 60, spread: 50, life: [20, 40] });
        }
        else if (e.how !== 'hit') spray(e.at, luck.chance(0.5) ? 1 : -1, { kind: e.missile === 'gob' ? 'ember' : 'wood', count: 5, speed: [0.8, 2.2], up: 70, spread: 60, life: [16, 30] });
        break;
      case 'patchLit':
        if (patches.get(e.patch).kind === 'fire') rise(e.at, 'ember', 8, 12, 20);
        else puff(e.at, 16, 2.6, [2, 4]);
        break;
      case 'caught':
        spray(e.at, -e.dir, { kind: 'spark', count: 12, speed: [1.4, 3.6], up: 40, spread: 60, life: [10, 24] });
        spray(e.at, -e.dir, { kind: 'dirt', count: 6, speed: [0.8, 2.2], up: 50, spread: 50, life: [20, 40], size: [1, 2.4] });
        break;
      case 'rammed':
        spray(e.at, -e.dir, { kind: 'dirt', count: e.broken ? 40 : 18, speed: [1, 4], up: 50, spread: 50, life: [26, 56], size: [1.4, e.broken ? 5 : 3], wide: 8 });
        puff({ ...e.at, y: 0 }, 16, 2.4, [2.5, 5]);
        break;
      case 'thrown':
        spray({ ...e.at, y: e.at.y + 30 }, e.dir, { kind: 'spark', count: 16, speed: [1.4, 4], up: 50, spread: 60, life: [14, 34] });
        break;
      case 'chargeSet':
        // Seen from the edge of the screen it is about to come over.
        puff({ ...e.at, x: Math.max(state.stage.scroll + 4, Math.min(state.stage.scroll + 476, e.at.x)) }, 14, 2.4, [2, 4.5]);
        break;
      case 'mounted':
        puff(e.at, 8, 1.4, [2, 3.5]);
        break;
      case 'shookFree':
        for (const side of [-1, 1]) spray({ ...e.at, y: 44 }, side, { kind: 'bone', count: 16, speed: [1, 4], up: 40, spread: 60, life: [30, 60], size: [1.4, 3.2], wide: 22 });
        rise(e.at, 'mote', 34, 34, 60);
        break;
      case 'partBroken':
        spray(e.at, 1, { kind: 'spark', count: 24, speed: [1.5, 4.5], up: 90, spread: 80, life: [14, 34] });
        puff(e.at, 12, 2, [2.5, 5]);
        break;
      case 'partCame':
        if (e.part === 'hollow') {
          for (const side of [-1, 1]) spray({ ...e.at, y: 30 }, side, { kind: 'wood', count: 10, speed: [1, 3.4], up: 40, spread: 50, life: [24, 46], size: [1.4, 3], wide: 16 });
          rise(e.at, 'cold', 22, 26, 60);
          break;
        }
        puff({ ...e.at, y: 0 }, 34, 4, [3, 6.5]);
        for (const side of [-1, 1]) spray({ ...e.at, y: 0 }, side, { kind: 'dirt', count: 18, speed: [1.5, 4.5], up: 55, spread: 30, life: [26, 56], size: [1.4, 3.6], wide: 40 });
        break;
      case 'died':
        if (madeOf(e.who) === 'bone') bones({ ...e.at, y: e.at.y + 24 }, e.dir, e.kind === 'crush' ? 20 : 12, e.kind === 'crush' ? 4 : 3);
        else puff(e.at, 10, 1.6, [2.5, 4.5]);
        if (madeOf(e.who) === 'wood') spray({ ...e.at, y: e.at.y + 14 }, e.dir, { kind: 'wood', count: 16, speed: [0.8, 3], up: 55, spread: 60, life: [30, 60], size: [1.4, 3.4], wide: 8 });
        break;
      case 'clung':
      case 'letGo':
        spray(e.at, 1, { kind: 'straw', count: e.type === 'clung' ? 6 : 10, speed: [0.8, 2.4], up: 80, spread: 80, life: [20, 40], size: [1, 2.2] });
        break;
      case 'nipped':
        spray(e.at, 1, { kind: 'spark', count: 4, speed: [0.8, 2], up: 70, spread: 80, life: [8, 14] });
        break;
      case 'becamePile':
        puff(e.at, 5, 1, [1.5, 3]);
        break;
      case 'roseAgain':
        puff(e.at, 6, 1.2, [1.5, 3]);
        rise(e.at, 'cold', 14, 12);
        break;
      case 'pileDestroyed':
        if (e.dust) rise(e.at, 'mote', 16, 14, 14);
        else for (const side of [-1, 1] as const) bones({ ...e.at, y: 6 }, side, 7, 3);
        break;
      case 'staggered':
        spray({ ...e.at, y: e.at.y + 34 }, 1, { kind: 'spark', count: 9, speed: [1, 2.6], up: 90, spread: 80, life: [10, 20] });
        break;
      case 'rolled':
        puff(e.at, 5, 1.3, [1.5, 3]);
        break;
      case 'enemyEntered':
        if (e.from === 'ground') for (const side of [-1, 1]) spray({ ...e.at, y: 0 }, side, { kind: 'dirt', count: 9, speed: [1.2, 3.2], up: 68, spread: 20, life: [26, 46], size: [1, 2.4], wide: 8 });
        if (e.from === 'ground') puff(e.at, 8, 1.4, [2, 4]);
        // Earth and leaves, off what was a stump a moment ago.
        if (e.from === 'hidden') for (const side of [-1, 1]) {
          spray({ ...e.at, y: 4 }, side, { kind: 'dirt', count: 16, speed: [1, 3.4], up: 62, spread: 24, life: [28, 54], size: [1.2, 3.2], wide: 14 });
          spray({ ...e.at, y: 16 }, side, { kind: 'straw', count: 8, speed: [0.6, 2], up: 60, spread: 40, life: [40, 70], size: [1.2, 2.4], wide: 12 });
        }
        if (e.from === 'hidden') puff(e.at, 16, 2, [2, 4.5]);
        // Bits of the wall.
        if (e.from === 'bound') for (const side of [-1, 1]) spray({ ...e.at, x: e.at.x + side * 14, y: 74 }, side, { kind: 'dirt', count: 10, speed: [0.4, 1.8], up: 20, spread: 60, life: [34, 60], size: [1.4, 3.4], wide: 10 });
        break;
      case 'thingHit':
        if (e.thing === 'chain') {
          spray(e.at, e.dir, { kind: 'spark', count: 12, speed: [1.4, 3.8], up: 40, spread: 60, life: [10, 24] });
          break;
        }
        spray(e.at, e.dir, { kind: 'wood', count: 4 + 12 * sizeOf(attacks.get(e.attack)), speed: [1, 3], up: 40, spread: 50, life: [28, 50], size: [1.4, 3] });
        break;
      case 'thingBroken': {
        if (e.thing === 'chain') {
          for (let z = 4; z < 64; z += 12) spray({ x: e.at.x, y: 8, z }, z % 24 ? 1 : -1, { kind: 'spark', count: 9, speed: [1, 4], up: 70, spread: 70, life: [16, 40], size: [1, 2.2], wide: 5 });
          break;
        }
        const count = e.thing === 'cart' || e.thing === 'skiff' ? 34 : 16;
        spray({ ...e.at, y: 12 }, 1, { kind: e.thing === 'stone' ? 'dirt' : 'wood', count, speed: [1, 3.6], up: 90, spread: 75, life: [36, 70], size: [2, 5], wide: count / 3 });
        puff(e.at, 10, 1.5, [2, 4]);
        break;
      }
      case 'flaskDrunk':
        rise(e.at, 'cold', 16, 10);
        break;
      case 'pickedUp':
        if (e.kind !== 'sparks') rise(e.at, e.kind === 'flask' ? 'cold' : 'ember', 9, 7, 16);
        break;
      case 'gotUp':
      case 'raised':
        rise(e.at, 'mote', 24, 16);
        break;
      case 'beaconLit':
        spray({ ...e.at, y: 58 }, 1, { kind: 'mote', count: 44, speed: [0.8, 4], up: 90, spread: 85, life: [40, 90], size: [1, 2.4], wide: 6 });
        spray({ ...e.at, y: 58 }, 1, { kind: 'ember', count: 26, speed: [0.6, 3], up: 90, spread: 60, life: [50, 110], size: [1, 2.4], wide: 6 });
        break;
      case 'roared':
        puff(e.at, 14, 3, [2.5, 4.5]);
        break;
      case 'bossPhase':
        for (let i = 0; i < 26; i++) spray({ x: state.stage.scroll + between(luck, 0, 480), y: between(luck, 60, 190), z: between(luck, 0, 64) }, 1, { kind: 'dirt', count: 1, speed: [0, 0.6], up: -90, life: [40, 70], size: [1, 2] });
        puff(e.at, 16, 3.4, [3, 5]);
        break;
      default:
    }
  };
  const see = (s: Sight) => {
    switch (s.type) {
      case 'slam': {
        const { size } = s;
        puff(s.at, 6 + 18 * size, 1 + 3 * size, [2, 2.5 + 4 * size]);
        for (const side of [-1, 1]) spray(s.at, side, { kind: 'dirt', count: 16 * size, speed: [1, 2 + 3 * size], up: 62, spread: 26, life: [24, 48], size: [1, 1 + 2 * size], wide: 8 });
        break;
      }
      case 'ripped':
        puff(s.at, 18 + 20 * s.size, 3, [3, 6]);
        for (const side of [-1, 1]) spray(s.at, side, { kind: 'dirt', count: 24 * s.size + 6, speed: [1.5, 3 + 3 * s.size], up: 66, spread: 24, life: [30, 66], size: [1.4, 4.4], wide: 24 });
        break;
      case 'footfall':
        if (s.heavy) puff(s.at, 6, 1.2, [2, 3.5]);
        else spray({ ...s.at, y: 0 }, luck.chance(0.5) ? 1 : -1, { kind: 'dust', count: 1, speed: [0.1, 0.5], up: 15, life: [10, 18], size: [1, 1.8] });
        break;
      case 'hoof':
        puff(s.at, s.hard ? 5 : 2, s.hard ? 2 : 0.8, [1.5, s.hard ? 4 : 2.6]);
        break;
      case 'landed':
        puff(s.at, s.heavy ? 18 : 9, s.heavy ? 2.6 : 1.7, [2, s.heavy ? 5 : 3.5]);
        break;
      case 'tremor':
        // Grit jumps on the road.
        for (let i = 0; i < 14 * s.size; i++) spray({ x: s.at.x + between(luck, -230, 230), y: 0, z: between(luck, 0, 64) }, 1, { kind: 'dirt', count: 1, speed: [0.5, 1.5], up: 90, spread: 20, life: [10, 20], size: [1, 1.6], wide: 0 });
        break;
      case 'stirred':
        bones({ ...s.at, y: 6 }, luck.chance(0.5) ? 1 : -1, 1 + 2 * s.near, 1.4);
        spray({ ...s.at, y: 4 }, 1, { kind: 'cold', count: 2 + 3 * s.near, speed: [0.3, 1], up: 90, spread: 30, life: [18, 34], wide: 8 });
        break;
      default:
    }
  };

  return {
    update({ events, state }) {
      for (const e of events) hear(e, state);
      for (const s of pulse.sights) see(s);
      if (!pulse.steps) return;
      for (const f of state.fighters) {
        const beat = (every: number) => (state.step + f.id * 5) % every < pulse.steps;
        if (f.action.kind === 'roll' && beat(4)) puff({ x: f.x, y: 0, z: f.z }, 2, 0.6, [1.5, 2.6]);
        // What a Dawnburst leaves on the weapons.
        if (f.brands > 0 && beat(6)) rise({ x: f.x + f.facing * 14, y: 10, z: f.z }, 'ember', 1, 14, 34);
        if (f.glow > 0 && beat(7)) rise({ x: f.x + f.facing * 14, y: 0, z: f.z }, 'mote', 1, 14, 44);
      }
    },
    draw() {},
  };
}
