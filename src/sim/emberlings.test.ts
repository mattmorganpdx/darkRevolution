import { describe, expect, it } from 'vitest';
import { runFight, runFights } from '../bots/fights';
import { runStage } from '../bots/run';
import { attacks } from '../data/attacks';
import { patches } from '../data/patches';
import { stages } from '../data/stages';
import { ROLL, VIEW } from '../data/tuning';
import { bots } from '../bots';
import { createSim, elfOf, layPatch, returnToBeacon, step } from '.';
import { worldOf } from './create';
import { beginAttack } from './fighter';
import { makeWorld, type TestWorld } from './test-kit';
import type { Fighter, SimEventOf } from './types';

/** An elf that can take anything, on a screen that does not move. */
function standing(setup: Parameters<typeof makeWorld>[0] = {}): TestWorld {
  const w = makeWorld(setup);
  w.state.stage.locked = true;
  for (const f of w.state.fighters) Object.assign(f, { health: 1e6, maxHealth: 1e6 });
  return w;
}
const far = (w: TestWorld, f: Fighter) => Math.abs(f.x - w.elf().x);
const begins = (w: TestWorld, f: Fighter, id: string) => beginAttack(worldOf(w.state, w.events), f, id, 'own');

describe('an Emberling', () => {
  it('bites up close, and spits from afar', () => {
    const w = standing();
    const foe = w.put('emberling', { ahead: 140 });
    const from: Record<string, number[]> = {};
    for (let i = 0; i < 6000; i++) {
      const before = w.count('attackStarted');
      w.run(1);
      if (w.count('attackStarted') > before) (from[w.all('attackStarted').at(-1)!.attack] ??= []).push(far(w, foe));
    }
    expect(Object.keys(from).sort()).toEqual(['emberling.bite', 'emberling.spit']);
    expect(Math.max(...from['emberling.bite'])).toBeLessThan(45);
    expect(Math.min(...from['emberling.spit'])).toBeGreaterThan(80);
    expect(Math.min(from['emberling.bite'].length, from['emberling.spit'].length)).toBeGreaterThan(6);
  });

  it('does not back away for ever from somebody who keeps at its heels', () => {
    const w = standing();
    const foe = w.put('emberling', { ahead: 60, beside: 16, memory: { wish: 1 } });
    // As close as before, whatever it does.
    for (let i = 0; i < 1200 && !w.count('attackStarted'); i++) {
      w.run(1);
      if (!foe.turn.mine) foe.memory.wish = 1;
      // Now on one side of it and now on the other, so that it never comes to the edge of the screen.
      w.elf().x = foe.x + (i % 80 < 40 ? -1 : 1) * 32;
    }
    expect(w.all('attackStarted')[0]?.attack).toBe('emberling.bite');
  });

  it('spits where the elf stood: whoever walks on is not hit, and the road burns there for a while', () => {
    const w = standing();
    const { x } = w.elf();
    begins(w, w.put('emberling', { ahead: 130, mind: null, target: w.elf().id }), 'emberling.spit');
    w.until('missileThrown');
    w.hold({ moveX: -1 }, 60);
    expect(w.count('hit')).toBe(0);
    if (!w.count('patchLaid')) w.until('patchLaid');
    const { at } = w.all('patchLaid')[0];
    expect(Math.abs(at.x - x)).toBeLessThan(12);
    w.run(patches.get('embers').warns + patches.get('embers').lives + 2);
    expect(w.state.patches).toHaveLength(0);
  });

  it('falls soonest to the spear, and last to the hammer', () => {
    const harm = (attack: string) => {
      const w = standing();
      w.put('emberling', { ahead: 30, mind: null });
      return w.strike(attack).until('hit').fit;
    };
    expect(harm('spear.lunge')).toBe('right');
    expect(harm('twinhead.slam')).toBe('wrong');
  });

  it('leaves no bones', () => {
    const w = standing();
    w.put('emberling', { ahead: 30, mind: null, health: 1 });
    w.press({ light: true }).until('died');
    w.run(120);
    expect(w.count('becamePile')).toBe(0);
    expect(w.state.fighters).toHaveLength(1);
  });
});

describe('an Emberling Brute', () => {
  const breath = attacks.get('emberling-brute.breath');

  /** Its breath, with the elf so far in front and so far aside, rolling into it so many steps early. */
  function breathed({ ahead, beside = 0, roll = 0, early = 4 }: { ahead: number; beside?: number; roll?: 0 | 1; early?: number }): number {
    const hitAt = (breath.spans.find((s) => s.box.x1 > ahead - 8) ?? breath.spans[0]).from;
    const w = standing();
    const { x, z } = w.elf();
    const foe = w.put('emberling-brute', { x: x + ahead, z: z + beside, facing: -1, mind: null });
    begins(w, foe, breath.id);
    w.run(hitAt - early);
    if (roll) w.hold({ roll: true, moveX: roll }, 1);
    w.run(40);
    return w.all('hit').filter((h) => h.attack === breath.id).length;
  }

  it('breathes along the road as far as the boxes say', () => {
    for (const ahead of [40, 90, 150, 190]) expect(breathed({ ahead }), `at ${ahead}`).toBe(1);
    expect(breathed({ ahead: 230 })).toBe(0);
  });

  it('can be rolled through, early or late, and walked round', () => {
    for (const ahead of [60, 90, 120, 150, 180]) for (const early of [2, 4, 6]) expect(breathed({ ahead, roll: 1, early }), `at ${ahead}, ${early} early`).toBe(0);
    expect(breathed({ ahead: 100, beside: 20 })).toBe(0);
  });

  it('has nothing that hits one place for longer than a roll is safe', () => {
    for (const id of ['emberling.bite', 'emberling-brute.tail']) for (const { from, to } of attacks.get(id).spans) expect(to - from).toBeLessThan(ROLL.safe - 4);
    for (const { from, to } of breath.spans) expect(to - from).toBeLessThanOrEqual(ROLL.safe / 2);
  });

  it('never breathes three times running, and uses its tail on whoever stays close', () => {
    const w = standing();
    w.put('emberling-brute', { ahead: 180 });
    w.run(9000);
    const made = w.all('attackStarted').map((e) => e.attack.split('.')[1]);
    expect(made).toContain('tail');
    expect(made).toContain('breath');
    expect(made.join(' ')).not.toContain('breath breath breath');
  });
});

describe('fire from the sky', () => {
  it('fells whoever is under it, whatever side they are on', () => {
    const w = standing();
    const foe = w.put('emberling', { ahead: 120, mind: null, health: 20 });
    layPatch(worldOf(w.state, w.events), 'skyfire', { x: foe.x, z: foe.z });
    expect(w.until('died')).toMatchObject({ who: foe.id, kind: 'fire' });
  });

  it('gives time enough to walk out of it, on either difficulty', () => {
    for (const difficulty of ['squire', 'knight']) {
      const w = standing({ difficulty });
      const { x, z } = w.elf();
      layPatch(worldOf(w.state, w.events), 'skyfire', { x, z });
      // Half a second to see it.
      w.run(30).hold({ moveX: -1 }, 60);
      expect(w.count('hit')).toBe(0);
    }
  });
});

describe('the Scorched Shore', () => {
  const road = stages.get('scorched-shore');
  const last = road.encounters.at(-1)!;

  it('leaves its last screen flat and clear, and lets no fire of its own fall there', () => {
    expect(last.boss).toBe('skarn');
    for (const t of [...road.things, ...road.signs]) expect(t.x).toBeLessThan(last.at);
    for (const h of road.hazards!) expect(h.between![1]).toBeLessThan(last.at - VIEW.width / 2);
    expect(road.exit!.x).toBeGreaterThan(last.at + VIEW.width);
  });

  it('brings blue fire only from its middle on, and first where nobody has to fight', () => {
    const first = road.hazards![0];
    const lesson = road.encounters.find((e) => e.id === 'lesson')!;
    expect(lesson.at).toBeGreaterThan(road.length / 2);
    expect(lesson.at).toBeLessThan(first.between![0]);
    expect(first.between![0]).toBeGreaterThan(road.length / 2);
    for (const e of road.encounters) expect(e.at < first.between![0] || e.at > first.between![1]).toBe(true);
  });

  it('is won by every sort of player on Squire, and is nobody’s for the mashing on Knight', { timeout: 60_000 }, () => {
    const players = [{ name: 'BOT', cls: 'cleric' }];
    for (const bot of ['child', 'learner', 'careful']) expect(runStage({ stage: road.id, difficulty: 'squire', seed: 3, players }, bot, { tries: 5 }).end, bot).toBe('cleared');
    expect(runStage({ stage: road.id, difficulty: 'knight', seed: 3, players }, 'masher', { tries: 2 }).end).toBe('fallen');
  });
});

describe('on Squire', () => {
  /** What lands, and on whom, in the parts where the blue fire falls. */
  function pillars(difficulty: string, bot: string) {
    const state = createSim({ stage: 'scorched-shore', difficulty, seed: 5, beacon: 'wreck', players: [{ name: 'BOT', cls: 'cleric' }] });
    const laid: Array<{ far: number; scroll: number }> = [];
    let first: SimEventOf<'hit'> | null = null;
    while (state.step < 40_000 && state.stage.encounter?.id !== 'mountain') {
      if (state.outcome === 'fallen') returnToBeacon(state);
      for (const e of step(state, [bots.get(bot).play(state, 0, 5)])) {
        if (e.type === 'patchLaid' && e.patch === 'skyfire') laid.push({ far: Math.abs(e.at.x - elfOf(state, 0)!.x), scroll: state.stage.scroll });
        if (e.type === 'hit' && e.attack === 'skyfire') first ??= e;
      }
    }
    return { laid, first, state };
  }

  it('shows the first pillar on an Emberling, in plain view, on either difficulty', () => {
    for (const difficulty of ['squire', 'knight']) for (const bot of ['finisher', 'child']) {
      const { laid, first, state } = pillars(difficulty, bot);
      expect(laid[0].far).toBeGreaterThan(110);
      expect(first).toMatchObject({ fells: true });
      expect(first!.whom).not.toBe(state.players[0].fighter);
    }
  });

  it('lets most of the pillars fall away from the player', () => {
    const { laid } = pillars('squire', 'child');
    const fighting = laid.filter(({ scroll }) => scroll > 4200);
    expect(fighting.length).toBeGreaterThan(8);
    expect(fighting.filter(({ far }) => far < 30).length).toBeLessThan(fighting.length / 2);
  });

  it('has a weaker Brute, slower to breathe, than Knight', () => {
    const [squire, knight] = ['squire', 'knight'].map((difficulty) => {
      const w = makeWorld({ difficulty });
      const f = w.put('emberling-brute', { mind: null });
      begins(w, f, 'emberling-brute.breath');
      return { health: f.maxHealth, windup: w.all('attackStarted')[0].windup };
    });
    expect(squire.health).toBeLessThan(knight.health * 0.6);
    expect(squire.windup).toBeGreaterThan(knight.windup * 1.5);
  });

  it('is finished even by mashing one button', { timeout: 60_000 }, () => {
    const ends = [1, 2, 3].flatMap((seed) => ['masher', 'hammerer'].map((bot) => runStage({ stage: 'scorched-shore', difficulty: 'squire', seed, players: [{ name: 'BOT', cls: 'cleric' }] }, bot, { tries: 5 }).end));
    expect(ends.filter((end) => end === 'cleared').length).toBeGreaterThanOrEqual(5);
  });
});

describe('fights with them', () => {
  const setup = { seed: 1, difficulty: 'knight' };

  it('go to whoever rolls, and not to whoever only mashes', { timeout: 60_000 }, () => {
    const foes = ['emberling-brute', 'emberling', 'emberling'];
    expect(runFights({ ...setup, foes, bot: 'learner' }, 12).won).toBeGreaterThanOrEqual(11);
    expect(runFights({ ...setup, foes, bot: 'masher' }, 12).won).toBeLessThan(3);
  });

  it('never have more of them attacking one player than the difficulty lets', () => {
    for (const [difficulty, most] of [['squire', 1], ['knight', 2]] as const) {
      runFight({ foes: ['emberling', 'emberling', 'emberling', 'emberling'], difficulty, seed: 4, bot: 'child', watch: (state) => expect(state.fighters.filter((f) => f.team === 'crown' && f.action.kind === 'attack').length).toBeLessThanOrEqual(most) });
    }
  });
});
