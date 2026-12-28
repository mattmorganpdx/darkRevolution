// One of everything that is heard, for the tests and for `pnpm audio-check`. The game does not load this.
import { NO_INPUT } from '../core/types';
import { rngOf } from '../core/rng';
import { bots } from '../bots';
import { FIRST_STAGE, stages } from '../data/stages';
import { attacks } from '../data/attacks';
import { sizeOf, type Matter } from '../data/blows';
import { HARM_KINDS } from '../data/types';
import { step } from '../sim';
import { makeWorld } from '../sim/test-kit';
import type { SimEvent, SimState } from '../sim/types';
import type { Sight } from '../watch';
import { CUES, SIGHTS, type Hearing } from './cues';
import type { Sound } from './notes';
import { impact, swish, warning } from './strikes';
import type { GameEvent } from './types';

const at = { x: 240, y: 20, z: 30 };
const seeded = (seed: number) => rngOf({ rng: seed }).float;

/** Somebody of each kind, by name. */
function crowd() {
  const w = makeWorld();
  const [bone, wood, boss, king] = [w.put('blade'), w.put('dummy'), w.put('grusk'), w.put('marrow-king')];
  return { state: w.state, elf: w.elf().id, bone: bone.id, wood: wood.id, boss: boss.id, king: king.id };
}

/** An event of every type. A new type is a mistake here until it has one. */
export function eventsOfAll(ids: Omit<ReturnType<typeof crowd>, 'state' | 'king'>): { [E in GameEvent['type']]: Extract<GameEvent, { type: E }> } {
  const { elf, bone } = ids;
  return {
    attackStarted: { type: 'attackStarted', who: bone, def: 'blade', attack: 'blade.overhead', weapon: null, windup: 46, at },
    hit: { type: 'hit', who: elf, whom: bone, part: null, attack: 'sword.light1', weapon: 'sword', kind: 'cut', fit: 'plain', harm: 7, hold: 2, knocksDown: false, fells: false, at, dir: 1 },
    guarded: { type: 'guarded', who: elf, whom: bone, attack: 'sword.light1', at, dir: 1 },
    turned: { type: 'turned', who: elf, whom: ids.boss, attack: 'sword.light1', at, dir: 1 },
    partBroken: { type: 'partBroken', who: ids.boss, part: 'foot', at },
    partCame: { type: 'partCame', who: ids.boss, part: 'head', at },
    burned: { type: 'burned', who: bone, harm: 3, at },
    clung: { type: 'clung', who: bone, whom: elf, at },
    nipped: { type: 'nipped', who: bone, whom: elf, harm: 2, at },
    letGo: { type: 'letGo', who: bone, whom: elf, shaken: true, at, dir: 1 },
    missileThrown: { type: 'missileThrown', id: 90, missile: 'arrow', who: bone, at },
    missileEnded: { type: 'missileEnded', id: 90, missile: 'arrow', how: 'rock', at },
    missileLanded: { type: 'missileLanded', id: 90, missile: 'pod', at },
    missileSentBack: { type: 'missileSentBack', id: 90, missile: 'pod', who: elf, whom: ids.boss, at, dir: 1 },
    rooted: { type: 'rooted', who: bone, steps: 80, at },
    patchLaid: { type: 'patchLaid', id: 91, patch: 'skyfire', warns: 66, at },
    patchLit: { type: 'patchLit', id: 91, patch: 'skyfire', at },
    rammed: { type: 'rammed', who: ids.boss, thing: 92, def: 'stone', broken: false, at, dir: 1 },
    chargeSet: { type: 'chargeSet', who: ids.boss, at, dir: 1 },
    thrown: { type: 'thrown', who: ids.boss, at, dir: 1 },
    whistled: { type: 'whistled', who: ids.boss, at },
    mounted: { type: 'mounted', who: ids.boss, at },
    shookFree: { type: 'shookFree', who: ids.boss, at },
    caught: { type: 'caught', who: bone, thing: 92, at, dir: 1 },
    handChanged: { type: 'handChanged', player: 0, hand: 'hit', weapon: 'spear' },
    weaponTempered: { type: 'weaponTempered', player: 0, weapon: 'sword', times: 1 },
    sparksWanted: { type: 'sparksWanted', player: 0 },
    giftGiven: { type: 'giftGiven', player: 0, weapon: 'sword', gift: 'toll' },
    lastBeaconLit: { type: 'lastBeaconLit' },
    wheelTurned: { type: 'wheelTurned', revolution: 2 },
    staggered: { type: 'staggered', who: bone, at },
    knockedDown: { type: 'knockedDown', who: bone, at },
    died: { type: 'died', who: bone, def: 'blade', team: 'crown', by: elf, kind: 'cut', forGood: false, at, dir: 1 },
    becamePile: { type: 'becamePile', who: bone, rises: true, at },
    roseAgain: { type: 'roseAgain', who: bone, at },
    pileDestroyed: { type: 'pileDestroyed', who: bone, dust: false, at },
    rolled: { type: 'rolled', who: elf, at },
    swapped: { type: 'swapped', who: elf, weapon: 'spear' },
    winded: { type: 'winded', who: elf, at },
    finisher: { type: 'finisher', who: elf, attack: 'twinhead.sweep', weapon: 'twinhead', at },
    comboChanged: { type: 'comboChanged', count: 8, player: 0 },
    comboEnded: { type: 'comboEnded', count: 12, player: 0 },
    powerCast: { type: 'powerCast', player: 0, power: 'dawnburst', radius: 90, at },
    flaskDrunk: { type: 'flaskDrunk', player: 0, at },
    pickedUp: { type: 'pickedUp', player: 0, kind: 'sparks', amount: 5, at },
    thingHit: { type: 'thingHit', who: elf, thing: 'barrel', attack: 'sword.light1', weapon: 'sword', at, dir: 1 },
    thingBroken: { type: 'thingBroken', thing: 'barrel', at },
    sparksGained: { type: 'sparksGained', player: 0, amount: 10, at },
    enemyEntered: { type: 'enemyEntered', who: bone, def: 'blade', from: 'ground', at },
    encounterBegan: { type: 'encounterBegan', encounter: 'first', boss: null },
    encounterCleared: { type: 'encounterCleared', encounter: 'first' },
    screenUnlocked: { type: 'screenUnlocked' },
    wentAside: { type: 'wentAside', side: 'hollow', back: false },
    standReached: { type: 'standReached', side: 'hollow', weapon: null, player: 0, at },
    beaconLit: { type: 'beaconLit', beacon: 'square', player: 0, at },
    roarStarted: { type: 'roarStarted', who: ids.boss, windup: 46, at },
    roared: { type: 'roared', who: ids.boss, radius: 170, at },
    bossPhase: { type: 'bossPhase', who: ids.boss, phase: 2, at },
    stageCleared: { type: 'stageCleared', stage: FIRST_STAGE },
    playerFell: { type: 'playerFell', player: 0, at },
    gotUp: { type: 'gotUp', player: 0, left: 2, at },
    raised: { type: 'raised', player: 1, by: 0, at },
    sparksDropped: { type: 'sparksDropped', amount: 40, at },
    sparksReclaimed: { type: 'sparksReclaimed', amount: 40, at },
    sparksLost: { type: 'sparksLost', amount: 40 },
    allFell: { type: 'allFell' },
    returnedToBeacon: { type: 'returnedToBeacon', beacon: null },
    playerJoined: { type: 'playerJoined', player: 1 },
    playerLeft: { type: 'playerLeft', player: 1 },
    menuMoved: { type: 'menuMoved' },
    menuChosen: { type: 'menuChosen' },
    menuBack: { type: 'menuBack' },
    phaseChanged: { type: 'phaseChanged', from: 'title', to: 'name' },
  };
}

export const soundOf = (event: GameEvent, hearing: Hearing) => (CUES[event.type] as ((e: GameEvent, h: Hearing) => Sound | null) | null)?.(event, hearing) ?? null;

/** Everything by name, as it sounds. */
export function samples(): Array<{ name: string; sound: Sound }> {
  const { state, ...ids } = crowd();
  const luck = seeded(5);
  const hearing: Hearing = { luck, state };
  const all = eventsOfAll(ids);
  // The rider's have luck of their own, so that they do not change how all those after them come out.
  const riders: Hearing = { luck: seeded(6), state };
  const RIDERS: ReadonlyArray<GameEvent['type']> = ['chargeSet', 'thrown', 'whistled', 'mounted', 'shookFree'];
  // Nor do those of the wood.
  const wood: Hearing = { luck: seeded(8), state };
  const WOOD: ReadonlyArray<GameEvent['type']> = ['clung', 'nipped', 'letGo', 'wentAside', 'standReached'];
  const list: Array<{ name: string; sound: Sound | null }> = Object.values(all).map((event) => ({ name: event.type, sound: soundOf(event, RIDERS.includes(event.type) ? riders : WOOD.includes(event.type) ? wood : hearing) }));
  const add = (name: string, event: GameEvent) => list.push({ name, sound: soundOf(event, hearing) });

  const addRider = (name: string, event: GameEvent) => list.push({ name, sound: soundOf(event, riders) });

  add('hit, on the elf', { ...all.hit, whom: ids.elf, hold: 5 });
  add('died, crushed', { ...all.died, kind: 'crush', forGood: true });
  add('died, the boss', { ...all.died, who: ids.boss, def: 'grusk' });
  add('staggered, the boss', { ...all.staggered, who: ids.boss });
  add('encounterBegan, the boss', { ...all.encounterBegan, boss: 'grusk' });
  add('pileDestroyed, dust', { ...all.pileDestroyed, dust: true });
  add('enemyEntered, wall', { ...all.enemyEntered, from: 'wall' });
  add('thingBroken, cart', { ...all.thingBroken, thing: 'cart' });
  add('pickedUp, flask', { ...all.pickedUp, kind: 'flask' });
  add('pickedUp, health', { ...all.pickedUp, kind: 'health' });
  add('powerCast, mend', { ...all.powerCast, power: 'mend', radius: 24 });
  for (const weapon of ['sword', 'twinhead']) add(`swapped, ${weapon}`, { ...all.swapped, weapon });

  add('missileThrown, gob', { ...all.missileThrown, missile: 'gob' });
  for (const patch of ['embers', 'shock', 'crawl']) add(`patchLit, ${patch}`, { ...all.patchLit, patch });
  addRider('attackStarted, a charge', { ...all.attackStarted, def: 'varn-horse', attack: 'varn-horse.charge', windup: 92 });
  addRider('died, the rider', { ...all.died, who: ids.boss, def: 'varn' });
  add('rammed, broken', { ...all.rammed, broken: true });

  add('partBroken, a rein', { ...all.partBroken, who: ids.king, part: 'rein-fire' });
  add('hit, a rein', { ...all.hit, whom: ids.king, part: 'rein-fire', fit: 'right' });
  add('attackStarted, a rein', { ...all.attackStarted, who: ids.king, def: 'marrow-king', attack: 'king.breath-left', windup: 34 });
  add('died, the King', { ...all.died, who: ids.king, def: 'marrow-king' });
  add('enemyEntered, seat', { ...all.enemyEntered, who: ids.king, def: 'marrow-king', from: 'seat' });
  for (const patch of ['hall-fire', 'tilt', 'grate', 'bone-ring', 'heart-drop']) add(`patchLit, ${patch}`, { ...all.patchLit, patch });
  add('attackStarted, a bow', { ...all.attackStarted, def: 'bowman', attack: 'bowman.loose', windup: 64 });
  add('attackStarted, a pike', { ...all.attackStarted, def: 'pikeman', attack: 'pikeman.level', windup: 42 });

  const holds = { cut: 2, crush: 10, pierce: 3, fire: 3 };
  // Each with the same luck: a plain one is measured against the right one, and that must not hang on what came before.
  for (const on of ['bone', 'flesh', 'wood', 'iron'] satisfies Matter[]) for (const kind of HARM_KINDS) for (const fit of ['plain', 'right'] as const) {
    list.push({ name: `impact ${kind} ${on} ${fit}`, sound: impact({ kind, on, fit, hold: Math.round(holds[kind] * (fit === 'right' ? 1.3 : 1)), luck: seeded(5) }) });
  }
  for (const id of ['knifer.cuts', 'blade.thrust', 'blade.overhead', 'marrowbound.lash', 'marrowbound.round', 'grusk.chop']) list.push({ name: `warning ${id}`, sound: warning(sizeOf(attacks.get(id)), attacks.get(id).windup / 60, 1) });
  for (const weapon of ['sword', 'twinhead', 'spear']) list.push({ name: `swish ${weapon}`, sound: swish(weapon, 0.3, luck) });
  for (const [name, size] of [['small', 0.4], ['great', 1]] as const) list.push({ name: `swish enemy ${name}`, sound: swish(null, size, luck) });

  const seen = { who: ids.bone, team: 'crown' as const, at };
  const sights: Array<[string, Sight]> = [
    ['slam', { ...seen, type: 'slam', size: 1, dir: 1 }],
    ['footfall, elf', { ...seen, team: 'elves', type: 'footfall', heavy: false }],
    ['footfall, bone', { ...seen, type: 'footfall', heavy: false }],
    ['footfall, giant', { ...seen, type: 'footfall', heavy: true }],
    ['hoof, trot', { ...seen, type: 'hoof', hard: false }],
    ['hoof, gallop', { ...seen, type: 'hoof', hard: true }],
    ['landed', { ...seen, type: 'landed', heavy: false, knocked: true }],
    ['breath', { ...seen, type: 'breath', near: 0.7 }],
    ['heart', { ...seen, type: 'heart', near: 0.7 }],
    ['farHorn', { type: 'farHorn', at }],
    ['lured', { type: 'lured', at }],
    ['stirred', { ...seen, type: 'stirred', near: 0.8 }],
  ];
  for (const [name, sight] of sights) list.push({ name, sound: (SIGHTS[sight.type] as (s: Sight, h: Hearing) => Sound | null)(sight, sight.type === 'hoof' ? riders : hearing) });
  // Last, so that the luck of all the others stays as it was.
  const mountain = makeWorld().put('skarn');
  const beside: Hearing = { luck, state: { ...state, fighters: [...state.fighters, { ...mountain, id: 900 }] } };
  const his = { ...at, x: 300 };
  for (const [name, event] of Object.entries({
    comes: { ...all.enemyEntered, def: 'skarn', from: 'above' }, shouts: { ...all.roared, who: 900 }, 'gives way': { ...all.partBroken, who: 900 }, 'comes down': { ...all.partCame, who: 900 },
    turns: { ...all.bossPhase, who: 900 }, falls: { ...all.died, who: 900, def: 'skarn' },
  } satisfies Record<string, GameEvent>)) list.push({ name: `skarn ${name}`, sound: soundOf({ ...event, at: his } as GameEvent, beside) });
  for (const patch of ['skarn.fire', 'skarn.line', 'skarn.shock', 'skarn.tail', 'blaze']) add(`patchLit, ${patch}`, { ...all.patchLit, patch });
  list.push({ name: 'landed, skarn', sound: (SIGHTS.landed as (s: Sight, h: Hearing) => Sound | null)({ ...seen, who: 900, type: 'landed', heavy: true, knocked: false }, beside) });
  // After all the rest, which are measured against each other and share one run of luck.
  add('enemyEntered, bound', { ...all.enemyEntered, def: 'marrowbound', from: 'bound' });
  add('died, marrowbound', { ...all.died, def: 'marrowbound' });
  add('thingHit, chain', { ...all.thingHit, thing: 'chain' });
  add('thingBroken, chain', { ...all.thingBroken, thing: 'chain' });
  for (const patch of ['vent', 'breath']) add(`patchLit, ${patch}`, { ...all.patchLit, patch });
  const bound = makeWorld();
  const lash = attacks.get('marrowbound.lash');
  list.push({ name: 'swish chain', sound: (SIGHTS.swing as (s: Sight, h: Hearing) => Sound | null)({ type: 'swing', who: bound.put('marrowbound').id, team: 'crown', at, attack: lash, weapon: null, size: sizeOf(lash), dir: 1 }, { luck, state: bound.state }) });
  list.push({ name: 'heartbeat', sound: (SIGHTS.heartbeat as (s: Sight, h: Hearing) => Sound | null)({ type: 'heartbeat', who: null, at }, hearing) });
  // Last, for they share their luck with all that come after them.
  const beast = { ...all.attackStarted, def: 'emberling', attack: 'emberling.spit', windup: 48 };
  add('attackStarted, emberling', beast);
  add('attackStarted, brute', { ...beast, def: 'emberling-brute', attack: 'emberling-brute.breath', windup: 60 });
  add('died, emberling', { ...all.died, def: 'emberling' });
  add('died, brute', { ...all.died, def: 'emberling-brute' });
  add('enemyEntered, emberling', { ...all.enemyEntered, def: 'emberling' });
  add('thingBroken, glass', { ...all.thingBroken, thing: 'glass' });
  for (const [name, sight] of [
    ['swing, bite', { ...seen, type: 'swing', attack: attacks.get('emberling.bite'), weapon: null, size: 0.5, dir: 1 }],
    ['swing, breath', { ...seen, type: 'swing', attack: attacks.get('emberling-brute.breath'), weapon: null, size: 0.9, dir: 1 }],
    ['tremor', { type: 'tremor', size: 1, at }],
  ] satisfies Array<[string, Sight]>) list.push({ name, sound: (SIGHTS[sight.type] as (s: Sight, h: Hearing) => Sound | null)(sight, hearing) });
  // And so do these.
  const timber = { ...all.attackStarted, def: 'stumpback', attack: 'stumpback.slam', windup: 64 };
  add('attackStarted, stumpback', timber);
  add('attackStarted, twigling', { ...timber, def: 'twigling', attack: 'twigling.leap', windup: 38 });
  for (const def of ['twigling', 'briar', 'stumpback']) add(`died, ${def}`, { ...all.died, def });
  add('enemyEntered, stumpback', { ...all.enemyEntered, def: 'stumpback', from: 'hidden' });
  add('missileThrown, thorn', { ...all.missileThrown, missile: 'thorn' });
  add('patchLit, thorns', { ...all.patchLit, patch: 'thorns' });
  // The spells of the classes, with luck of their own too.
  const spells: Hearing = { luck: seeded(9), state };
  const addSpell = (name: string, event: GameEvent) => list.push({ name, sound: soundOf(event, spells) });
  for (const power of ['stand', 'bulwark', 'shot', 'volley', 'brand', 'pyre']) addSpell(`powerCast, ${power}`, { ...all.powerCast, power });
  addSpell('missileThrown, shot', { ...all.missileThrown, missile: 'shot' });
  for (const patch of ['bulwark', 'volley', 'pyre', 'cinders']) addSpell(`patchLit, ${patch}`, { ...all.patchLit, patch });

  const stands = makeWorld().put('harrowroot');
  const under: Hearing = { luck: seeded(9), state: { ...state, fighters: [...state.fighters, { ...stands, id: 901 }] } };
  for (const [name, event] of Object.entries({
    wakes: { ...all.enemyEntered, who: 901, def: 'harrowroot', from: 'rooted' }, shouts: { ...all.roared, who: 901 }, 'is torn at': { ...all.roarStarted, who: 901, windup: 176 }, 'gets up': { ...all.bossPhase, who: 901 },
    sags: { ...all.partBroken, who: 901, part: 'crack' }, opens: { ...all.partCame, who: 901, part: 'hollow' }, sleeps: { ...all.died, who: 901, def: 'harrowroot' },
    'shakes his crown': { ...all.attackStarted, who: 901, def: 'harrowroot', attack: 'harrowroot.pods', windup: 40 }, 'lets down a bough': { ...all.attackStarted, who: 901, def: 'harrowroot', attack: 'harrowroot.branch-left', windup: 24 },
    'throws a pod': { ...all.missileThrown, missile: 'pod' }, 'gets a pod back': { ...all.missileSentBack, whom: 901 },
  } satisfies Record<string, GameEvent>)) list.push({ name: `harrowroot ${name}`, sound: soundOf(event as GameEvent, under) });
  add('missileEnded, a pod opens', { ...all.missileEnded, missile: 'pod', how: 'opened' });
  for (const patch of ['harrowroot.root', 'harrowroot.bough']) add(`patchLit, ${patch}`, { ...all.patchLit, patch });
  for (const size of [0.6, 1]) list.push({ name: `ripped ${size}`, sound: (SIGHTS.ripped as (s: Sight, h: Hearing) => Sound | null)({ ...seen, type: 'ripped', size }, under) });
  return list.flatMap(({ name, sound }) => (sound ? [{ name, sound }] : []));
}

/** Two elves against nine Blackbones and Grusk, step by step, nobody ever falling for long. The second phase is halfway. */
export function* mayhem(seconds: number): Generator<{ t: number; state: SimState; events: SimEvent[] }> {
  const w = makeWorld({ stage: FIRST_STAGE, players: 2, difficulty: 'knight', seed: 3 });
  const { state } = w;
  const road = stages.get(FIRST_STAGE);
  const last = road.encounters.find((e) => e.boss)!;
  Object.assign(state.stage, { scroll: last.at, locked: true, cleared: road.encounters.filter((e) => e !== last).map((e) => e.id), lit: road.beacons.map((b) => b.id) });
  state.stage.encounter = { id: last.id, wave: last.waves.length - 1, step: 9999, come: 99, knit: 0 };
  state.fighters = state.fighters.filter((f) => f.team === 'elves');
  [0, 1].forEach((i) => Object.assign(w.elf(i), { x: last.at + 200 + i * 60, z: 20 + i * 24 }));
  for (let i = 0; i < 9; i++) w.put(i % 2 ? 'blade' : 'knifer', { ahead: (i % 2 ? 1 : -1) * (30 + i * 12), beside: (i % 4) * 9 - 10 });
  const boss = w.put('grusk', { ahead: 90 });
  for (let i = 0; i < seconds * 60; i++) {
    state.players.forEach((slot, player) => {
      w.elf(player).health = w.elf(player).maxHealth;
      if (i % 400 === player * 200 + 100) slot.meter = 100;
    });
    boss.health = boss.maxHealth;
    const events = step(state, state.players.map((slot, player) => ({ ...NO_INPUT, ...bots.get(player ? 'hammerer' : 'finisher').play(state, player), power: slot.meter >= 100 })));
    if (i === seconds * 30) events.push({ type: 'bossPhase', who: boss.id, phase: 2, at: { x: boss.x, y: boss.y, z: boss.z } });
    yield { t: 0.1 + i / 60, state, events };
  }
}
