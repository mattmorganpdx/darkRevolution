# Building a stage, a boss or a gift

What the game stands on, and how to use each piece. The contracts are in `src/data/types.ts` (tables) and `src/sim/types.ts` (state and events); every one has a scene (`src/testing/scenes/ground.ts`, `?scene=ID&live`, add `&debug` for its boxes) and a test.

## Where to add things

| Thing | Where | Scene |
|---|---|---|
| Something that flies | `src/data/missiles`, its picture in `src/render/props/missiles.ts`. An attack `makes` it, or `throwMissile` | `flying`, `flying-made`, `moor-2-aim` |
| Ground that harms: a patch, a pillar, a ring, a wall of fire | `src/data/patches`, its picture in `src/render/props/patches.ts`. An attack `makes` it, a missile `leaves` it, a stage's `hazards` lay it, or `layPatch` | `patches`, `patches-shock` |
| A rock | `src/data/things` with `solid`, placed in a stage's `things`. Minds and bots go round it by themselves (`src/sim/rocks.ts`) | `rock` |
| Somebody nothing can hurt for now | `Fighter.warded`, set by the fighter's own rules; `FighterDef.warded` to begin so | `warded` |
| A boss made of parts | `FighterDef.parts`, `bodiless`, `bars`; moved with `src/sim/parts.ts` | `parts`, `parts-stamp`, `parts-head` |
| A stage that ends by walking out | `StageDef.exit` | `exit` |
| A figure larger than a rig can be | `src/render/giants`; `FighterDef.rig` names it as it would a rig | `parts` |
| A chain to cut, somebody bound in the wall, a heart that beats | `ThingPlace.id` and `HazardPlace.until`; `FighterDef.bound`; `beat` on a stage's `parts` | `mountain-6-chain`, `mountain-1-bound`, `mountain-8-heart` |
| Something vast far off, whose steps shake the road | `StageDef.tremors`; seen and heard as the sight `tremor` (`src/watch.ts`), and `tremorNow` says where it is in its walk | `shore-1-beach` |
| Somebody who hides as a piece of the scenery | `FighterDef.hides`, `from: 'hidden'` in the spawn | `wood-4-stumps`, `wood-4-wakes` |
| One that jumps on and holds | `AttackDef.clings` | `wood-1-held` |
| Ground that slows | `PatchDef.slows` | `wood-3-thorns` |
| A place off the road | `StageDef.sides` | `wood-4-way`, `wood-hollow` |
| A stage's colours and music | `StageDef.colours`, `music`; `EncounterDef.music` for a boss's own | `stage-barrow-moor` and the other two |
| A boss's gift | `src/data/gifts` | `gift`, `gift-two`, `hud-gift` |
| What a Revolution changes | `src/data/revolutions` | `title-revolution` |
| The way from stage to stage | `src/journey.ts`; the order is `ROAD_OF_STAGES` in `src/data/stages` | `stages`, `title-stages` |

Also in the address: `?revolution=N`, `?gifts=sword:toll,spear:toll`, `?all` (unfinished stages are offered too). With `?start`, `?stage` or any of these, how far one has come is not saved.

`pnpm balance --stage ID`, `--revolution N`, `--gifts sword:toll`, and `--road [--all] [--gifts sword:toll]`, which walks the stages in a row and gives each gift where `--gifts` says. `pnpm e2e journey` plays the end of stage one, its gift, the title, and every unfinished stage by its address.

## A stage

All five are made and offered. One that is not made yet is marked `unfinished`: the game never offers it, `?stage=ID` reaches it. Take `unfinished` out when the stage is done, and the game leads to it. An unfinished stage in between is stepped over, and the last stage of the road turns the wheel all the same.

**A new stage between two others** is a line in `ROAD_OF_STAGES` (`src/data/stages/index.ts`). Saves keep the stages finished by id: for somebody who has gone past its place it is simply not done yet. CONTINUE leads to it, and the later stages stay on the list.

Every boss is made. A stage may still name an enemy that is not: a stand-in in `src/data/fighters/stand-ins.ts` is there until a real fighter with its id is in the list in `src/data/fighters/index.ts`, and then it is gone by itself, so the two merge in either order. A test refuses a finished stage whose boss is a stand-in. When you add the real one, delete its stand-in.

`from: 'gate'` draws the Tollgate's own arch round whoever comes. Bring your boss in another way, or change `src/render/fighters.ts` with it.

## Emberlings

`emberling` and `emberling-brute` (`src/data/fighters`) are ordinary enemies: name them in a wave, `from: 'ground'` to have them come up out of the sand, `'left'` or `'right'` to run in. They take turns like the Blackbones and need nothing of their stage. One Brute at a time is enough. They are flesh: they leave no pile, burn away to cinders where they fall, and take most from Pierce and least from Crush.

A rig that leaves no bones says how far it has gone to dust with `RigDef.gone`. One with no arms can give a pose's arm numbers another meaning, as `src/render/rig/moves/emberlings.ts` does: blending, timing and the gallery go on working.

A backdrop with a sheet that is all dots can be filled at once with `pixelsOf` (`src/render/backdrop/shore/sky.ts`): many times quicker than a box for every pixel.

The last screen of the Scorched Shore is measured from the end of its road (`SKARN` in `src/data/stages/scorched-shore.ts`), so its length can change without touching the boss's fight.

## The Thornwood

`?start&stage=thornwood`. The third of five. Its last screen (`OAK` in `src/data/stages/thornwood.ts`) is flat and empty, and nothing in the backdrop stands before it: Harrowroot does.

`twigling`, `briar` and `stumpback` are ordinary enemies: name them in a wave. They are of wood (`FighterDef.matter`), leave no pile, and take most from Cut and Fire and least from Crush. A Twigling may be `calls`ed from the ground by a boss's attack, as a Blackbone is.

**One that holds on.** `clings` on an attack: whoever it hits is held, walks at `slows` of their speed, and is nipped every so often. It must never trap anybody, so the rules are not in the table but in `src/sim/systems/clinging.ts`: any swing of the held elf shakes it off *whether it hits it or not*, so no new weapon has to think of it; so do a roll and any blow from either player; and it lets go by itself. One holds at a time on Squire, two on Knight.

**One that hides.** It stands at its `x` and `z` from the time the place is seen, drawn by the same hand as the `stump` that is only a thing (`paintStump`). It gets up when a player is `past` it, or is struck (then it staggers), or after `patience` steps when nobody else is left, `long` otherwise. Nothing it does can hurt until it has got up, and then it has all of a wind-up still to go. Put more stumps than Stumpbacks on a road.

**Ground that slows** goes for walking only. A roll is as quick as ever (`src/sim/drag.ts`).

## A place off the road

`StageDef.sides`: a gap at the far edge of the road, one screen beyond the end of it, a fight, and a stand. The rules are in `src/sim/systems/sides.ts`. There are three: the open barrow (Barrow Moor, Fangs), the hollow (Thornwood, Reaper) and the chain forge (Inside the Mountain, Chainstar).

```ts
sides: [{
  id: 'hollow', name: 'The hollow',
  way: { x: 4590, half: 15 },          // clear of every encounter's screen, and a few steps past a Beacon (tests check). Whoever walks on into it for half a second takes everybody along
  hint: 'Past the second Beacon pale caps grow in a line.',   // for the list of stages, once the stage is finished
  lure: '#a8e06a',                     // the colour of the small light that goes in there
  at: LENGTH + 480,                    // the left edge of its screen: beyond the road by a screen or more
  wakes: 190,                          // its fight begins this far in. Until then, and once it is won, the left edge leads back
  encounter: { id: 'hollow', at: LENGTH + 480, bold: 1, waves: [...] },
  stand: { x: 396, z: 54, weapon: 'reaper', leaves: [{ kind: 'sparks', amount: 60 }] },
}]
```

- **How somebody finds it.** The way in is painted by the backdrop, with something on the road that leads to it. Whoever stands before it reads ↑ GO IN over it (`wayBy` in `src/watch.ts`), as long as there is something to find. A small light comes out of it, waits over the road and goes back in, with three small bells (`lureNow` in `src/watch.ts`, `lureOf` in `src/render/props/sides.ts`), for as long as its weapon has not been found. The list of stages has a `?` by a stage that hides one, and says `hint` once that stage is finished.
- **How hard.** `bold: 1` lets one enemy more attack at once than the difficulty allows, but not on Squire; that did more than any number of enemies. With `hard` spawns it is how a fight is made for Knight without touching Squire. Wanted: `learner` on Knight wins about half at the first try, `child` on Squire nearly always.
- **To put a weapon on the stand**, set `stand.weapon` to its id, and give the weapon `hidden: true`. That is all. When somebody walks up to the stand after the fight is won, `standReached` (`{ side, weapon, player }`) is sent, once in a game; the game keeps the weapon for good (`SaveData.found`, for every later game and both players), says so in a banner, and it is on every rack from then on. For somebody who has it already (`SimSetup.found`) the stand is bare. The stand draws whatever `weaponArt` has under that id until then (`LIES` in `src/render/props/sides.ts` puts it in the middle).
- `StageState.side` says that they are in it, `sidesWon` that its fight is done. A fall goes back to the last Beacon on the road; what was dropped there waits beside the way in. It is no part of what has to be done for the stage, and no bot goes there by itself.
- The way in and the place are the backdrop's to draw (`gap` and `paintHollow` in `src/render/backdrop/thorn/wood.ts`, `openBarrow` and `barrow/inside.ts`, `split` and `mountain/forge.ts`); a backdrop asks `sideOf(state.stage, stage)` whether the players are in it.
- `pnpm balance --stage thornwood --side hollow --tries 0` plays its fight. `pnpm e2e hollow` walks in and out by the keys, `pnpm e2e sides` the other two. Scenes `side-open-barrow`, `side-chain-forge` and with `-way`, `-going`, `-fight`, `-won`.

## Easier on Squire, and only there

`DifficultyDef.mild` is Squire's. `FighterDef.mild` multiplies a fighter's health and wind-ups there once more (a boss's too, with his parts), `StrikeDef.mild` the harm of one attack, missile or patch to a player, `Spawn.hard` leaves somebody out, and `HazardPlace.mild` changes how often a hazard comes and where. A hazard that `spares` falls clear of every player: on an enemy, or on empty road. A mind reads `difficulty.mild`.

So a number made harder for Knight gets a `mild` that takes it back for Squire. `src/bots/fights.test.ts` has a bot that only presses Hit finish every stage there: keep it so.

`Spawn.doomed` is for showing what a patch does: the enemy only stands there, and falls to it.

## The elf's fight

Five buttons (`BUTTONS` in `src/core/types.ts`): `light` is Hit and `heavy` is Big. **The two are hands** (GDD §11.1): `Fighter.hands` is `{ hit, big }`, two different weapon ids, and no rule names a weapon. `movesOf(hands)` in `src/data/weapons` says what each move of the pair is. `Fighter.weapon` is only which of the two he holds this moment; each attack brings its own (`weaponFor`).

| Move | `movesOf(hands)` | Begun by |
|---|---|---|
| The chain | `chain` | Hit |
| The first of it again, after a blow of the other hand | `back` | Hit |
| Dash blow | `dash` | Hit in a roll or just after |
| Held blow | `held`, `draws` | Hit held (the action `aim`), let go |
| Early finisher | `early` | Big after one or two hits |
| Late finisher | `late`, `lateFrom` | Big after three (`LATE`), or after the last of a shorter chain |
| Standing blow | `standing` | Big from standing |

- The rules are in `src/sim/commands.ts`, `src/sim/chain.ts` (what Big would be now: `finisherOf`) and `src/sim/actions/aim.ts`. Times that belong to no weapon are `ROLL` and `HELD` in `src/data/tuning.ts`, and `grace` in the difficulty.
- `AttackDef.returns`: from there a Hit may cut it short, if it struck somebody. Every blow of a Big hand has it.
- `AttackDef.braced`: a hit with no more poise harm than this hurts him in the middle of the blow, but does not stop it. `patience`: for a blow so slow that a press made as it lands would be forgotten.
- A press never waits to see whether it will be held: it is a hit at once.
- In a test: `makeWorld({ players: [{ name: 'A', cls: 'cleric', hands: { hit: 'spear', big: 'sword' } }] })`, or `equip(w.state, 0, { hands })` later. `w.strike('spear.thrust')` begins any attack by its id.
- A sign can teach a move of several buttons: `action: 'finish' | 'dash' | 'held'` (`Lesson`), whatever is in his hands: so name no weapon in its `text`. Keys that follow each other are kept together for each reader.
- Bots: `fighting({ rolls, big, dashes, lesser, misses, baits })` reads the sets of whatever they hold. `learner` does everything but the lesser spell (`mender` does that too), `no-dash`, `no-big` and `only-cuts` less, with the same eyes.
- `pnpm balance --hands spear,twinhead ...` (the Hit hand first), and `--pairs` for every pair on every stage and against its boss at the first try. `pnpm harm` has every weapon in each hand. In the address: `?hands=spear,twinhead`.
- Films: `strip-flow`, `strip-sweep`, `strip-slam`; `strip-HIT-BIG` for every other pair; `strip-dash-WEAPON`, `strip-held-WEAPON`.

## A weapon

A file in `src/data/weapons` and a line in its `index.ts`. It has both sets, always:

```ts
export const spear: WeaponDef = {
  id: 'spear', name: 'Spear',
  about: { hit: 'Long reach. Hits all in line.', big: 'Pushes a crowd. Reaches far.' },   // at the rack: seven short words at most
  hit: { chain: ['spear.jab1', 'spear.jab2', 'spear.jab3'], dash: 'spear.lunge', held: 'spear.thrust', draws: 12 },   // `back` if it has one
  big: { early: 'spear.brush', late: 'spear.vault', standing: 'spear.heavy' },
  attacks: [ ... ],                                                      // all of those, and nothing else
  great: ['spear.thrust', 'spear.brush', 'spear.vault', 'spear.heavy'],  // what a gift's `heavy` changes: the held blow and all of Big
  hidden: true,                                                          // only for one that has to be found
}
```

Then its picture, or a test fails:

| What | Where |
|---|---|
| Its shape in the hand | `weaponArt` in `src/render/rig/weapons.ts` |
| How it is held, walked with and brought out; a pose for each attack; drawn back for the held blow | `STANCES`, `WALKS`, `DRAWS`, `STRIKES`, `AIMS` in `src/render/rig/moves/elf.ts`. A test puts its point in the box as it hits |
| Where it hangs while the other is out | `stowed` in `src/render/rig/elf.ts`; across the back if it says nothing |
| Its small and large picture | `src/ui/icons.ts` |
| Its colour, its swish, its ring | `STREAKS` in `src/render/fx/shapes.ts`, `SWISHES` in `src/audio/strikes.ts`, `STEEL` in `src/audio/cues.ts` |

What the weapons to find brought, for any other to use:

- `whirls: { from, to, stamina, walks }`: a blow that goes round again while Big is held, for so much stamina each time; he may walk meanwhile. Its box is from `from` to `to`. What a gift `makes` is made once, however often it goes round. Draw it with `round` in `moves/elf.ts`, so that the end is the beginning.
- `pulls: 27`: whoever it hits comes to so many px in front of him, and is interrupted; not one who is `steady`.
- `turnsAt: 17`: at that step he turns round if there is somebody behind him and nobody in front. With `passes`, a blow that goes through and ends behind them.
- Many small blows in one attack: a span for each, with a `blow` number of its own. Give all but the last `gives: { knocksDown: false }`, or a gift that knocks down ends it at the first.
- `pair: true` in its `WeaponArt`: there is one in the far hand too (`Pose.offAim`), with a trail of its own.
- The Chainstar's art uses `Pose.edge` as how taut its chain is (0 hangs, 1 is swung), and `long` above 1 lets out more chain.

The rack, the HUD, the gift screen and the touch buttons take it from there. The rack has room for six. A chain costs no stamina and a blow of the Big hand does. Give nothing in a chain but its last hit `knocksDown`: whoever lies there cannot be hit by the next, nor by the finisher. A gift says what it does to such links with `GiftChanges.links`.

Hold it to `pnpm balance --pairs`: `learner` on Knight wins between 35 and 80 fights in a hundred against every boss, with every pair. What moves that most, by what this pass found: `patience` (a press kept for longer than the blow needs comes out after an enemy has drawn back: this was all that was wrong with the Reaper before Varn), how far a dash blow carries, `returns` and `cancelFrom`; harm by far the least. `wrecks` is for feet and reins alone.

**Tempering.** At the rack the flask's button tempers the weapon looked at, for Sparks: `TEMPER_COSTS` for each step, `TEMPER` what it multiplies harm by, both in `tuning.ts`; `temperCost` and `temper` in `src/sim/temper.ts`, `harmOf` in `src/sim/hits.ts` and nowhere else. A tempered hit is counted to a quarter, or the smallest cuts would lose it in the rounding. The Sparks are shared, so a step is for that weapon in the hands of everybody who plays (`PlayerSlot.tempers`, saved in `Traveller.tempers`).

**The purse.** Sparks go on from stage to stage and through the wheel: `Journey.sparks` is what they set out with, and is set at the end of each stage. Everything they carry is in `state.sparks`, so on Knight a fall leaves all of it on the road. What is spent is taken from the journey and from the saved run at once: nobody gets it back by leaving. The results show what this stage gave (`before.sparks`, `SavedRun.brought`). A new game begins with none.

## The rack

`racksOf(state)`: one where the stage begins, one by each Beacon that burns (`RACK` in `tuning.ts`). `rackBy(state, player)` is the one a player stands by, if there is nobody to fight and nobody to raise. There **Power opens it** (`stepSim` in `src/game.ts`): the phase `rack`, `src/ui/screens/rack.ts`. The sim holds still and knows nothing of it; between two steps the game calls `equip(state, player, { hands, cls })`.

At the rack the buttons are the hands: left and right look along it, Hit puts the weapon in the Hit hand, Big in the Big hand, and the flask's button tempers it (`game.temper`). If the other hand holds it they change over. Two choose side by side, and each says when he is ready with Roll. `game.hold(player, hand, weapon)`, `game.handsOf`, `game.tempersOf` and `game.armoury` are there for the screen. Scenes `rack`, `rack-two`, `rack-road`, `rack-beacon`, and `rack-full` and `rack-full-two` with every weapon found (`Moment.found`).

Kept: `Traveller.hands` (null until somebody changes them) and `tempers` in the journey, `SaveData.found` for good. A save without them loads: `handsFrom` gives the first pair for anything that makes no sense.

## A class

A file in `src/data/classes` and a line in its `index.ts`. There are four (`cleric`, `warden`, `ranger`, `cinderhand`), and the first is for whoever has not chosen.

```ts
meter: { name: 'Resolve', full: 100, rule: 'resolve', colours: [...] },   // `colours` for the four rows of its bar; the second is the class's own colour
fills: 'Fills as you hit, and more as you are hit.',          // the class screen
spells: { lesser: { id: 'stand', name: 'Stand', about: '...' }, great: { id: 'bulwark', ... } },   // `heals` for one the HUD speaks of only to the hurt
knack: { id: 'stout', about: '...' },                         // read where it matters: `drinkers` in `actions/drink.ts`, `leaveFire` in `making.ts`
cost: '...',                                                  // in words, or null
body: { health: 1.08, roll: 0.82, refill: 0.75 },             // the numbers of knack and cost: also `speed` and `flask`
```

- **The meter** is `PlayerSlot.meter`, whatever the class calls it. Its rule is a file in `src/sim/meters`: `landed` for each hit on an enemy (`worth` is what the combo makes of it; `hit.weapon` is null for what a spell or a gift threw or laid, a gift's fire or a pod sent back, and that does not fill Resolve; a spell's own hits never come here at all), `taken` for each hit the player takes, `step` once a step. Each gives back how much. `fill(state, player, by)` in `src/sim/spells.ts` for anything else.
- **A spell** is a file in `src/sim/powers` (`PowerRule`): how long he casts, when it goes off, how far it reaches, what it does. `helps` says whether it would do anything now; if not, Power does nothing and costs nothing (`foesInSight` in `powers/foes.ts`). `raises` is for one that raises a fallen friend by itself: any other is not cast beside him. `dusts` turns bone piles to dust. While he casts, nothing hurts him.
- **What a spell leaves** is a missile (`shot`) or a patch (`bulwark`, `volley`, `pyre`, `cinders`), or a number on the elf that runs out: `Fighter.stands` in steps, `Fighter.brands` in hits. Both are read in `src/sim/hits.ts`. Each says `spell: true`: its hits keep a combo going, but count for nothing in it, and pay no Sparks. `PatchDef.shelters` is what is left of any harm to a player who stands in it, `steadies` that nothing stops his blows there, `PatchDef.own` the share of its harm that whoever laid it takes too.
- **Power casts what is ready** (`spellOf`): the great one with a full meter; the lesser with half (`SPELLS.lesser`), which it costs. Beside a rack, with nobody to fight, it opens that instead, but not while anybody's combo still runs (`rackBy`), nor for a press that comes within `CALM` steps of the last (`src/game.ts`): so nobody who casts at the last enemy, or only mashes, finds himself at the rack.
- `bodyOf(state, f, what)` in `src/sim/body.ts` reads `body`.
- **Its look** is `MARKS` in `src/render/rig/elf.ts`: over the cloth, which keeps the player's colour. A spell's moment is in `src/render/fx/spells.ts` and `sprays.ts`, its patch in `src/render/props/spells.ts`, its sound in `SPELLS` and `GROUND` in `src/audio/cues.ts`. Only what `dusts` lights the whole road.
- **Changing it**: up and down at the rack where a stage begins (`game.beClass`). A sign may say `{meter}` and `{great}`: the reader's own.
- **Bots**: `src/bots/spells.ts` says when each spell is worth casting. `learner` waits for the great one, `mender` spends as soon as the lesser would do him good, and the great one should win. `pnpm balance --class warden ...`, `--class warden,ranger --players 2`, and `--classes` for every class on every stage and against its boss. In the address: `?class=warden`.
- Hold it to `--classes`: every class wins between 35 and 80 in a hundred against every boss, as `learner` on Knight, `learner` more than `mender` over all five, and `masher` on Squire finishes with every one.
- Scenes: `classes`, `class-ID`, `class-second`, `hud-ID`, `hud-ID-half`, and a film of every spell, `spell-ID`.

## Things that fly

```ts
// In an attack. `spans` may be empty. The pose's blow is the step it lets go.
makes: [{ at: 50, missile: 'arrow', x: 24, y: 30 }]                    // straight ahead
makes: [{ at: 50, missile: 'gob', x: 24, y: 60, aims: 'target' }]      // comes down where the target stands now
// From any rule.
throwMissile(world, 'arrow', { from: { x, y, z }, dir: -1, by: f });
```

It hits whoever is not on its thrower's side, ends on them, on a rock or on the ground, and may leave a patch (`leaves`). Whoever is in the safe half of a roll is through it for good. `clearable` ones are knocked down by an attack that `clears`: all of the Twinhead's, and every blow of a Big hand. Events: `missileThrown`, `missileEnded`; a hit is an ordinary `hit` whose `attack` is the missile's id (`strikeOf` finds it). Of a boss's parts it finds one that can be hurt before one that cannot.

`shows: true` draws its way on the road while an attack makes it ready, as far as the first rock, and white for the last moment. It is for one that flies level and is not aimed (`src/render/props/aims.ts`). The arrow has it.

## Ground that harms

```ts
makes: [{ at: 50, patch: 'shock', x: 50, z: -14 }]                     // from the feet
makes: [{ at: 40, patch: 'skyfire', x: 0, aims: 'target' }]            // under the target
layPatch(world, 'crawl', { x, z: 32, dir: 1, by: f });
hazards: [{ patch: 'skyfire', every: 260, between: [1000, 1500] }]     // in a stage: anywhere on the screen
hazards: [{ patch: 'skyfire', every: 200, first: 100, x: 1760, z: 46 }]   // or always in one place
```

`warns` steps drawn and harmless (longer on Squire by itself), then `lives` steps of harm. `every` harms again whoever stays; without it, once each. `harms` is `players`, `enemies` or `both`. `grows` and `moves` begin when it is live. `lives: 0` is only a warning: a line that shows where somebody will come. `poiseHarm: 0` burns without interrupting. Whatever a boss's side laid is cleared when he falls.

**There is no jumping.** A ring must be rolled through: keep `(thick + 16) / grows` under the 12 safe steps of a roll. With `passes`, whoever is in the safe half of a roll as it goes over them is through it for good, even if they roll the way it goes: without it, one who rolls away from a ring is caught by it as they come out. A `moves` below 0 goes against the way it was laid, so one attack can send fire from both sides. Nobody is hurt by what they laid themselves.

## Something that hangs on a chain

A thing with an `id`, and hazards that last `until` it is broken. Once it is, they stop for good, and what they had laid goes out at once. It stays broken after a fall.

```ts
things:  [{ thing: 'chain', x: 5180, z: 32, id: 'first-mouth' }]         // right across the road: any z reaches it, three quick cuts break it
hazards: [{ patch: 'breath', every: 236, x: 5320, z: 32, until: 'first-mouth' }]
```

`breath` is a mouth in the wall that breathes blue fire across the road, `vent` a grate in the floor. Both warn for a second and harm everybody, enemies too. A breath need not be stopped: there is time to walk by. The mouths, the grates and the chain up the wall are drawn from the stage's own `things` and `hazards` (`src/render/backdrop/mountain`). `hangChain` in `src/render/links.ts` draws a Marrow chain between any two places; bots that know the game cut one that is near (`cutChain`).

## Somebody in the wall

`FighterDef.bound`, and `from: 'bound'` in the spawn. It stands there in its hole, on its own feet and with its eyes lit, in plain sight from the time the place is seen, chained by the slab on its back, tears itself free when a player is within `wakes` or after `patience` steps, goes no further than its `leash`, and is hauled back when it is felled: no pile. `f.memory.home` is where it hung. Only then is `enemyEntered` sent.

## A heart

`beat` on a stage's `parts`: steps from one heartbeat to the next. `heartNow(state)` in `src/watch.ts` says how far into a beat it is, for light; `heartbeat` is the sight that is heard. It stops when the encounter of the stage's boss is over.

## The heart chamber (stage four's last screen)

`HEART_CHAMBER` in `src/data/stages/inside-the-mountain.ts`: 480 px, the whole depth of the road, no things and no hazards in it (a test checks). The King sits in the middle of it under the heart, and his reins come down at 100, 240 and 380. A boss who is `seated` is drawn asleep on his seat before his screen locks (`sleepers` in `src/render/props/bound.ts`).

## Rocks

`solid: true` in `src/data/things`. `health: null` if no weapon harms it. Nobody walks, rolls or is thrown through one, and things that fly end on it if they are lower than it is; weapons reach past. All are set up again after a fall. Leave 9 px of road on one side of a rock and 48 px between two (a test checks).

An attack with `charges` ends on a rock, and `onRock: 'staggers'` staggers whoever charged. For more than that, read the event in a system of your own:

```ts
for (const e of events) if (e.type === 'rammed' && e.who === horse.id) throwOff(...);   // src/sim/systems/riding.ts
```

`catches: true` on an attack is for a long weapon: once it can hit, a rock anywhere between the hands and the end of its box ends it, sends `caught`, and staggers whoever holds it. The rock is not harmed. The Pikeman's `pikeman.level` is the example.

`ThingPlace.id` names one rock, for a rule that asks for it. The Barrow Moor's ring is `ring-1` to `ring-5`, at `x` 88, 164, 242, 320, 396 from the left of its screen (`RING` in `src/data/stages/barrow-moor.ts`) and `z` 46, 16, 48, 18, 44: between `z` 24 and 38 the road is open from end to end.

**A mind that keeps its distance has to give that up in the end**, or somebody behind a rock is safe for ever and the fight never ends: a Bowman comes close after three arrows, a Pikeman comes in after each time he has lowered his pike. A mind is asked every step, in the middle of its own attack too, so count nothing in `remember` then. One that stands still has to come back onto the screen first: it gets no turn off it.

An action of your own gets `blocked(world, f, action, rock)` in its `ActionRule`, every step a rock stops it. `rams` is how many charges break a rock where the difficulty's `rocksBreak` is set: Knight, not Squire. `Thing.rams` counts them, and the picture cracks.

## Nothing hurts him now

`f.warded = true`. A hit sends `turned`: a clang, no hold, no combo, no Faith. Parts with health of their own can still be hurt. Bots do not strike at him, and only keep out of his way.

## A rider and his horse

Varn is two fighters. `FighterDef.rides` names the horse and `FighterDef.mount` says that something can be ridden; `Fighter.rides` is the id of the horse he sits on, or null. `src/sim/systems/riding.ts` decides what the two of them do next, and the numbers are `RIDING` in `src/data/fighters/varn.ts`. Watch him: `?stage=stone-ring&start`, or `&scene=varn-follows`.

To put him at the end of a stage:

```ts
{ id: 'rider', at: 2520, boss: 'varn', music: 'rider', waves: [{ spawns: [{ fighter: 'varn', from: 'right', z: 32 }] }] }
```

- `from: 'left'` or `'right'`: he brings his horse, and his own entrance. Anything else and he comes on foot.
- He reads the stones from `state.things`: any `solid` thing will do. For his first charge he needs one at least 110 px in front of where he stops, which is 116 px inside his edge. If he can reach none from there, he rides out and shows it on his way back in.
- With no stone left he gets down and stays down, so a fight never stalls.
- The encounter is over when his horse has gone free, about five seconds after he falls.

**A line that is shown first.** An attack with `followsUntil` gets a `Way` in its action (`way.line`, `way.into`, `way.set`): where it will run, round every rock but the one it does not see. `findWay` in `src/sim/ways.ts` works it out for any horse and any stones, `zAt` reads it, and `src/render/props/ways.ts` draws it.

**Bots.** `src/bots/baiting.ts`. A bot's `baits` say for how many charges he goes to stand before a stone (`tries`), how often he is too slow to step off the line (`late`), and how badly he lines up (`sloppy`).

## A boss's phases

Each begins with a roar once his health is down to `below`. **None can be skipped**: until the next has begun nothing takes him below `BOSS.holds` of where it begins (`leastHealth`), and brought so far he gets up from a stagger or a stoop at once. In a test or a scene that fells him by setting `health: 1`, set `phase` to his last too.

## A boss made of parts

```ts
bodiless: true,                      // only his parts can be hit
parts: [
  { id: 'near-foot', x: 50, y: 0, z: -14, size: {...}, health: 160, brings: { part: 'head', steps: 300 } },
  { id: 'head', x: 90, y: 0, z: 0, size: {...}, away: true },   // no health of its own: a hit is a hit on him
],
bars: { poise: ['near-foot', 'far-foot'] },                     // the thin bar shows the feet; left out, his own
```

In the state, `f.parts` has each part's place, health and whether it is `there`. Move one by setting its `x`, `y`, `z`. `bringPart(world, f, id, steps?)`, `takePart(f, id)`, `partOf(f, id)`. A part with no health left goes, and sends `partBroken`; `brings` is all that a head that stoops when a foot is hurt needs. A span with `part: 'near-foot'` strikes from that part. `{ at, patch, x, part: 'near-foot' }` in `makes` lays it from that part. `warded` on a part has a hit on it only ring, while the others can be hurt; the bars and the bots leave it out (`PartState.warded`). `bars.health: ['rein-1', 'rein-2', 'rein-3']` shows the reins while one is there, then his own health.

## Giants

A `GiantDef` gives `pieces`, each with a depth `z` of its own: more than `ROAD.depth` is behind everybody, less than 0 in front. `look.at(part, forward, up, across)` is where a place is on the picture, wherever the sim has the part now, and `look.flash(part)` whether it has just been hit. Draw with a plate of your own (`createPlate`, 420 wide, 300 up from the foot) or straight on the canvas. What is large and does not bend is better painted once and only moved: `art` and `lay` in `src/render/giants/skarn/paint.ts`, with `lean` to slant it. Paint it all while the boss is still coming (`PAINTS`), or the fight stops for it.

## Skarn, and a stage that ends in him

- He comes by himself wherever a stage names him: `FighterDef.comes` stands before the `Spawn`'s own `from`, `x` and `z`, and `above` is his way in (`DESCENT`).
- He fills one screen. Nothing solid may stand on it, and no hazard may fall on it.
- `falls.stays`: he lies there for good, and the road opens only once he is down.
- His mouth is drawn round the stage's `exit`: its teeth are 236 px before it and the dark begins 190 px before it. Set `exit.x` to the last encounter's `at` + 650 and the stage's `length` to `exit.x` + 120, so that his jaw comes down at the edge of the screen the fight was on.
- His music is `skarn`. An encounter with no `music` of its own plays its boss's, by his fighter id, if there is any.
- On a stage with an `exit`, a boss's gift is given as the road opens, and the rest of the road is walked with it.

`?start&stage=mountain-arena` is the end of the beach by itself; `pnpm balance --stage mountain-arena --beacon smoke --tries 0` is the fight. Numbers for his mind and his feet are in `SKARN` (`src/data/fighters/skarn.ts`).

One who is both a giant and a rig, under one name, is drawn as both: the Marrow King is a figure, and his seat and reins are pieces that stay where he sat (`look.place` for a place on the road that is not his).

## Harrowroot, and things that are hit back

To put him at the end of a stage, name him in its last encounter, and that is all: `{ fighter: 'harrowroot', from: 'rooted', z: 64 }`, `boss: 'harrowroot'`. Whatever the spawn says, he stands in the middle of the locked screen, behind the far edge of the road, and is seen there, only an oak, as soon as that screen comes into view. His crown fills the top 60 px of the picture for all of the screen's width and some way past it, his roots the verge from 140 px to the left of the middle to 140 px to the right. Nothing solid may stand on that screen and no hazard fall on it. His music is `harrowroot`, by itself.

`?start&stage=old-oak` is he alone; `pnpm balance --stage old-oak --beacon oak --tries 0` plays him; scenes `oak-*`, `speed-oak`. The numbers for his mind, his feet and his pods are `OAK` in `src/data/fighters/harrowroot.ts`. What comes out of a pod is `OAK.hatch`.

What he stands on, for others to use:

```ts
// A missile that any attack at all sends back at whoever threw it, with room to spare all round. It becomes `pod-back`, and flies at the first
// part of its thrower that can be hurt (or at their middle). `follows`: it drifts after whoever it was thrown at until it is over
// their head. `lies`: it rests on the road for so long, longer on Squire, and then opens. `hatches`: into whom, and how many there may be.
{ id: 'pod', follows: 1.2, returns: 'pod-back', lies: 130, hatches: { fighter: 'twigling', most: 3 }, ... }
```

- Events: `missileSentBack`, `missileLanded`, and `missileEnded` with `how: 'opened'`. `sendBack` in `src/sim/missiles.ts` does it from a rule. Bots find one with `podBy`.
- `stoops` on a fighter is a giant that can be brought down, as Skarn is: which part comes, for how long. A system of its own begins the action `stoop`.
- `from: 'rooted'` for a boss who has stood there all along. `roar.rips` for what tears loose while he shouts, and `strides` for how often a foot comes down.
- What is said over his fight (`src/render/props/oak.ts`) goes by what he keeps in `memory`, each thing only the first time.
- A limb of his is a chain of knots painted in coats, one coat after the other (`limb` in `src/render/giants/harrowroot/limbs.ts`): good for any root, bough or tentacle.

## The Marrow King

Name him in a stage's last encounter, and that is all: `{ fighter: 'marrow-king', from: 'seat', z: 64 }`. Whatever `from` and `x` say, he sits in the middle of the locked screen, behind the far edge of the road. The room has to leave him these places, from the middle of that screen:

| What | Where |
|---|---|
| His seat | 95 px to either side, from the far edge of the road up to the top of the picture. Nothing in front of it |
| The reins | come down to rings in the road at -140, 0 and +140 along it, 24 to 38 across. An old one, which snaps as he wakes, at +202 |
| Fire | the whole depth of the road, from the walls behind it |
| Rocks | none: the floor tilts |

`?stage=throne&start` is he alone; `pnpm balance --stage throne --beacon heart --tries 0` plays him. Scenes `king-*`. His music plays by itself (a track with a boss's own id is his, unless the encounter names another).

What he stands on, for others to use:

```ts
makes: [{ at: 44, calls: 'knifer', from: 'wall', x: 110, z: 50 }]   // somebody comes. Their Sparks are paid once, however many he calls
makes: [{ at: 58, x: 0, knits: 2 }]                                  // the two nearest piles become one Blackbone
makes: [{ at: 40, patch: 'tilt', x: 0, back: true }]                 // a patch laid the other way round
{ id: 'tilt', slides: 1, harm: 0, harms: 'both', ... }               // ground that carries whoever stands on it. Harm 0 harms nobody
```

- Keep `slides` well under the elf's 1.7 a step, and see that whatever is at the low end goes when the slide does.
- `PartDef.matter: 'iron'` and `FighterDef.bones` say what a hit looks and sounds like.
- `roar.raises: false`: his shout calls up no piles.
- `Strike.between`: poses between one blow of an attack and the next, for a weapon that is raised again.
- A strip that burns right across the road is a wall to the bots: they walk out of it, roll if walking is too slow, and do not walk into it (`src/bots/dangers.ts`).

## The ending

`FighterDef.ends`: when that boss falls, the game goes from the gift to the phase `ending` (`src/ui/screens/ending.ts`), and from there to the results, whose GO ON turns the wheel.

## Bosses' last words

`FighterDef.epitaph`: the banner when he falls. Left out it is TYRANT FALLEN, and `null` is none.

## A gift

A file in `src/data/gifts` and a line in its `index.ts`. It is given when the stage of the boss in `from` is finished. It is only a table: what it does to `every` attack of its weapon, and to its great blows, the `heavy`; `on` says otherwise for one weapon. `attackOf` gives the changed attack to every rule and every picture alike.

| Weapon | `every` | `heavy` (`WeaponDef.great`) |
|---|---|---|
| Sword | all it does, in either hand | the fourth cut, the held blow, all of Big |
| Twinhead, spear | the same | the held blow, all of Big |

```ts
// Skyfire (`aflame` draws small flames along the weapon in the hand)
every: { gives: { burns: { harm: 2, every: 20, steps: 120 } } }, heavy: { makes: [{ at: 0, patch: 'blaze', x: 40 }] }
// Crown
every: { gives: { forGood: true, feeds: 12, blesses: 5 } }   // Faith for a felling, and for each hit
// Toll
every: { times: { poiseHarm: 2 }, gives: { breaksGuard: true, wrecks: 1.5 } }       // `wrecks`: more harm to a part with health of its own
// Root
every: { gives: { roots: 60 } }, links: { gives: { roots: 22 } }, heavy: { gives: { roots: 90 } }
// Charge. A cut that knocks down ends the chain: nobody who lies there can be cut. So on the sword only the fourth does.
every: { carries: 40, times: { poiseHarm: 2, harm: 1.2 }, gives: { knocksDown: true, through: true } }
```

In a gift's `makes`, `at` counts from the step the blow lands (0 is that step), so one line does for every attack. `carries` is stopped by the first enemy's body, as any step forward is. `roots: 90` holds whoever is hit to the ground for so many steps (`Fighter.rooted`): somebody small stands there staggered, with no push and no fall, and one who is `steady` only cannot walk. Both take more harm meanwhile (`ROOTED`). `isCharge` in `src/data/gifts` is for the picture and the sound of a blow that carries far. `forGood` holds against a boss too: no roar and no king raises what such a weapon felled. `line` has six words at most, and room for 216 px. `src/data/gifts/gifts.test.ts` plays them all.

## Touch

Touch is a `Device` like the others (`src/core/touch.ts`, `input.ts`); its table is `TOUCH` in `src/core/bindings.ts`. The controls have a canvas of their own over the whole window (`src/ui/controls.ts`).

**A prompt or a sign** needs nothing: `{light}` in a sign, and `game.label('light')` in `drawKey` or `drawPrompt`, come out as the touch button for whoever plays by touch. For your own drawing, call `drawTouchKey` first; it says whether the label was one.

**A screen** made of `choices`, `footer` and `moved` works by touch as it is: `choices` draws plates to touch, and `footer` draws a button for `back`, and one for `confirm` if you name it something other than `choose`. Anything else to touch says so where it is drawn:

```ts
spot(ctx, { x, y, width, height }, { pick: i, confirm: on });   // as if this were pressed; `pick` is an index for `moved`
spot(ctx, box, { hold: 'light' });                              // held for as long as the finger stays: `game.held()`
drawButton(ctx, 'GO ON', x, y, width, height, { confirm: true });
```

`isTouched(ctx)` says whether to draw larger or name no keys. A screen with two `moved` gives `pick: null` to the one that is not meant. Make things 26 px high or more, and keep clear of `FOOT`.

**On the road**, the lower right corner is under a thumb: from about x 340 and y 105 down. Nothing that has to be read belongs there. An enemy who winds up a blow there is pointed at from beside it (`src/render/props/thumb.ts`), on touch only. `src/ui/touch.test.ts` has the HUD's boxes: change them with the HUD.

`pnpm shot fight --phone notch,tablet` takes pictures as on a phone (`PHONES` in `scripts/lib/game.mjs`, or `all`), `pnpm e2e touch` plays by touch, `pnpm speed --slow 4 --phone notch` measures. `pnpm icons` draws the home screen's icons again.

## Speed

`pnpm speed --slow 4 --phone notch` is a phone. It plays the largest fight of every stage (scenes `speed-*` and `skarn-speed`; `--scene` for some of them): 60 frames a second in each is the aim, so 16.7 ms for all of a frame.

- **A figure is painted a pixel at a time**, which is most of the work. `src/render/fighters.ts` keeps each one's last picture (`keepFigure`) and only puts it down again while it is good: `GOOD_FOR` says for how many frames, by what they are doing. Whoever strikes, is struck or is an elf is painted for each step.
- Light (`glow`) is painted once for each size. One that grows does so in steps.

## A horn far off

`StageDef.horns` are places of the screen's left edge; each time one is passed, `watch.ts` sees a `farHorn`. The Barrow Moor's backdrop has somebody stand on the ridge there.

## Difficulty

Rules read `world.difficulty`, which has the Revolution in it already: never `difficulties.get`, or a later Revolution is no harder there. A boss's parts are as tough in every Revolution (`bossParts`), for most gifts do nothing to them.

## A mind that waits

A mind that wants its distance, or a place in line, has to give up on it after a while (`tries` in `EMBERLING`): an elf who is carried along by his own blows can keep anybody from it for ever, and no fight may be able to go on for ever.
