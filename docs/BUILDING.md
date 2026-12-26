# Building a stage, a boss or a gift

What M2 stands on, and how to use each piece. The contracts are in `src/data/types.ts` (tables) and `src/sim/types.ts` (state and events); every one has a scene (`src/testing/scenes/ground.ts`, `?scene=ID&live`, add `&debug` for its boxes) and a test.

## Where to add things

| Thing | Where | Scene |
|---|---|---|
| Something that flies | `src/data/missiles`, its picture in `src/render/props/missiles.ts`. An attack `makes` it, or `throwMissile` | `flying`, `flying-made` |
| Ground that harms: a patch, a pillar, a ring, a wall of fire | `src/data/patches`, its picture in `src/render/props/patches.ts`. An attack `makes` it, a missile `leaves` it, a stage's `hazards` lay it, or `layPatch` | `patches`, `patches-shock` |
| A rock | `src/data/things` with `solid`, placed in a stage's `things`. Minds and bots go round it by themselves (`src/sim/rocks.ts`) | `rock` |
| Somebody nothing can hurt for now | `Fighter.warded`, set by the fighter's own rules; `FighterDef.warded` to begin so | `warded` |
| A boss made of parts | `FighterDef.parts`, `bodiless`, `bars`; moved with `src/sim/parts.ts` | `parts`, `parts-stamp`, `parts-head` |
| A stage that ends by walking out | `StageDef.exit` | `exit` |
| A figure larger than a rig can be | `src/render/giants`; `FighterDef.rig` names it as it would a rig | `parts` |
| A stage's colours and music | `StageDef.colours`, `music`; `EncounterDef.music` for a boss's own | `stage-barrow-moor` and the other two |
| A boss's gift | `src/data/gifts` | `gift`, `gift-two`, `hud-gift` |
| What a Revolution changes | `src/data/revolutions` | `title-revolution` |
| The way from stage to stage | `src/journey.ts`; the order is `ROAD_OF_STAGES` in `src/data/stages` | `stages`, `title-stages` |

Also in the address: `?revolution=N`, `?gifts=sword:toll,spear:toll`, `?all` (unfinished stages are offered too). With `?start`, `?stage` or any of these, how far one has come is not saved.

`pnpm balance --stage ID`, `--revolution N`, `--gifts sword:toll`, and `--road [--all] [--gifts sword:toll]`, which walks the stages in a row and gives each gift where `--gifts` says. `pnpm e2e journey` plays the end of stage one, its gift, the title, and every unfinished stage by its address.

## A stage

The three to come are short stand-ins in `src/data/stages`, marked `unfinished`: the game never offers them, `?stage=ID` reaches them. Take `unfinished` out when the stage is done, and the game leads to it. An unfinished stage in between is stepped over.

A boss is named by fighter id. `varn`, `skarn` and `marrow-king` are stand-ins in `src/data/fighters/stand-ins.ts` until a real fighter with that id is in the list in `src/data/fighters/index.ts`: then the stand-in is gone by itself, so a stage and its boss merge in either order. A test refuses a finished stage whose boss is still a stand-in. When you add the real one, delete its stand-in, and `src/render/rig/stand-in.ts` or `src/render/giants/stand-in.ts` when nobody uses it.

`from: 'gate'` draws the Tollgate's own arch round whoever comes. Bring your boss in another way, or change `src/render/fighters.ts` with it.

## Things that fly

```ts
// In an attack. `spans` may be empty. The pose's blow is the step it lets go.
makes: [{ at: 50, missile: 'arrow', x: 24, y: 30 }]                    // straight ahead
makes: [{ at: 50, missile: 'gob', x: 24, y: 60, aims: 'target' }]      // comes down where the target stands now
// From any rule.
throwMissile(world, 'arrow', { from: { x, y, z }, dir: -1, by: f });
```

It hits whoever is not on its thrower's side, ends on them, on a rock or on the ground, and may leave a patch (`leaves`). Whoever is in the safe half of a roll is through it for good. `clearable` ones are knocked down by an attack that `clears`: all of the Twinhead's. Events: `missileThrown`, `missileEnded`; a hit is an ordinary `hit` whose `attack` is the missile's id (`strikeOf` finds it).

## Ground that harms

```ts
makes: [{ at: 50, patch: 'shock', x: 50, z: -14 }]                     // from the feet
makes: [{ at: 40, patch: 'skyfire', x: 0, aims: 'target' }]            // under the target
layPatch(world, 'crawl', { x, z: 32, dir: 1, by: f });
hazards: [{ patch: 'skyfire', every: 260, between: [1000, 1500] }]     // in a stage: anywhere on the screen
hazards: [{ patch: 'skyfire', every: 200, first: 100, x: 1760, z: 46 }]   // or always in one place
```

`warns` steps drawn and harmless (longer on Squire by itself), then `lives` steps of harm. `every` harms again whoever stays; without it, once each. `harms` is `players`, `enemies` or `both`. `grows` and `moves` begin when it is live. `lives: 0` is only a warning: a line that shows where somebody will come. `poiseHarm: 0` burns without interrupting. Whatever a boss's side laid is cleared when he falls.

**There is no jumping.** A ring must be rolled through: keep `(thick + 16) / grows` under the 12 safe steps of a roll.

## Rocks

`solid: true` in `src/data/things`. `health: null` if no weapon harms it. Nobody walks, rolls or is thrown through one, and things that fly end on it if they are lower than it is; weapons reach past. All are set up again after a fall. Leave 9 px of road on one side of a rock and 48 px between two (a test checks).

An attack with `charges` ends on a rock, and `onRock: 'staggers'` staggers whoever charged. For more than that, read the event in a system of your own:

```ts
for (const e of events) if (e.type === 'rammed' && fighterOf(world.state, e.who)?.def === 'varn') throwRider(...);
```

An action of your own gets `blocked(world, f, action, rock)` in its `ActionRule`, every step a rock stops it. `rams` is how many charges break a rock where the difficulty's `rocksBreak` is set: Knight, not Squire. `Thing.rams` counts them, and the picture cracks.

## Nothing hurts him now

`f.warded = true`. A hit sends `turned`: a clang, no hold, no combo, no Faith. Parts with health of their own can still be hurt. Bots do not strike at him, and only keep out of his way: a bot that baits him is for his own issue.

## A boss made of parts

```ts
bodiless: true,                      // only his parts can be hit
parts: [
  { id: 'near-foot', x: 50, y: 0, z: -14, size: {...}, health: 160, brings: { part: 'head', steps: 300 } },
  { id: 'head', x: 90, y: 0, z: 0, size: {...}, away: true },   // no health of its own: a hit is a hit on him
],
bars: { poise: ['near-foot', 'far-foot'] },                     // the thin bar shows the feet; left out, his own
```

In the state, `f.parts` has each part's place, health and whether it is `there`. Move one by setting its `x`, `y`, `z`. `bringPart(world, f, id, steps?)`, `takePart(f, id)`, `partOf(f, id)`. A part with no health left goes, and sends `partBroken`; `brings` is all that a head that stoops when a foot is hurt needs. A span with `part: 'near-foot'` strikes from that part. `bars.health: ['rein-1', 'rein-2', 'rein-3']` shows the reins while one is there, then his own health.

## Giants

A `GiantDef` gives `pieces`, each with a depth `z` of its own: more than `ROAD.depth` is behind everybody, less than 0 in front. `look.at(part, forward, up, across)` is where a place is on the picture, wherever the sim has the part now, and `look.flash(part)` whether it has just been hit. Draw with a plate of your own (`createPlate`, 420 wide, 300 up from the foot) or straight on the canvas.

## Bosses' last words

`FighterDef.epitaph`: the banner when he falls. Left out it is TYRANT FALLEN, and `null` is none.

## A gift

A file in `src/data/gifts` and a line in its `index.ts`. It is given when the stage of the boss in `from` is finished. It is only a table: what it does to `every` attack of its weapon, to the `heavy`, and to the first attack `afterRoll`; `on` says otherwise for one weapon. `attackOf` gives the changed attack to every rule and every picture alike.

```ts
// Charge
afterRoll: { carries: 40, times: { harm: 1.4, poiseHarm: 3 }, gives: { knocksDown: true, through: true } }
// Skyfire: `blaze` is a patch to add, that `moves` and `harms: 'enemies'`
every: { gives: { burns: { harm: 2, every: 20, steps: 120 } } }, heavy: { makes: [{ at: 24, patch: 'blaze', x: 40 }] }
// Crown
every: { gives: { forGood: true, feeds: 8 } }
```

`src/data/gifts/gifts.test.ts` plays all three. A heavy that `makes` something needs its `at` by weapon (`on`): their wind-ups are 18, 36 and 24 steps. `line` has six words at most, and room for 216 px.

## Difficulty

Rules read `world.difficulty`, which has the Revolution in it already: never `difficulties.get`, or a later Revolution is no harder there.
