# Dark Revolution: game design

A dark-fantasy beat 'em up for the keyboard, for one or two players. You walk a road from left to right and fight what stands on it, as in the arcade brawlers of the early 90s. The fighting borrows from patient action RPGs: stamina, a dodge roll, enemies that show what they are about to do, and a boss you have to learn.

The design brief came from a young player: an elf you name, a cleric to start, a fast sword, a slow hammer with an axe on its other side, a spear, black-boned skeletons with long knives and swords, and a giant orc with an axe and three skeletons. He likes medieval weapons. So the weapons are the stars of this game.

Everything here is original: names, places, creatures, art and sound. The genre mechanics are shared with many games; nothing is taken from any one of them.

## 1. Pillars

1. **Three weapons, one fighter.** Sword, Twinhead and spear are always on you. Each is the right answer to something and the wrong answer to something else. Swapping in the middle of a combo is the best thing you can do.
2. **Every hit lands.** A hit freezes the frame for a moment, shakes the screen, throws sparks or bone, and makes a sound of its own. If a hit does not feel like one, nothing else matters.
3. **Fair and readable.** Every enemy attack has a wind-up you can see and hear. You lose to something you could have rolled away from.
4. **Two can play.** A second player can join at any time on the same keyboard. Nothing in the game assumes one player.
5. **A child can finish it; an adult can sweat.** Two difficulties from the start, and they change the rules of dying, not only the numbers.
6. **The weapons look right.** Shapes a child who loves medieval weapons would recognise and want to draw: fuller, crossguard, langets, a beard on the axe.

## 2. Fiction

The **Black Marrow** is a curse on the dead. It turns their bones black and stands them up again, and the **Marrow Crown** rules the land with them. Its orc captains take the toll on every road.

You are an elf of the **Dawnward**, an order the Crown outlawed. You light the old **Beacons** one by one. Where a Beacon burns, the people stop paying. That is the revolution. It is also a wheel: when the last Beacon is lit the wheel turns, and the road begins again, harder. Each turn is called a **Revolution**.

Tone: grim, plain, a little grand. No gore: bones scatter, monsters fall, nothing human is hurt on screen. Short sentences a nine-year-old can read aloud.

Vocabulary (use these, consistently):

| Term | Meaning |
|---|---|
| The elf | The hero. The player names him. He looks the same whatever his class |
| Class | What the elf has trained as. It gives a power and a knack, never a different body or different weapons. **Cleric** is the first |
| Twinhead | The slow weapon: a long-hafted head with an axe blade on one side and a hammer face on the other |
| Blackbone | A skeleton of the Black Marrow |
| Bone pile | What a Blackbone falls into. It knits itself back together once unless something stops it (§4.3) |
| Beacon | Checkpoint. Lighting one saves, heals and refills flasks |
| Sparks | What the fallen leave. Score now, currency later. Dropped when you fall |
| Dewflask | A healing drink. Refilled at a Beacon |
| Faith | The Cleric's meter, filled by landing hits |
| Dawnburst | The Cleric's power (§3.6) |
| Stage | One level: a road with a boss at the end |
| Revolution | One full pass through the game. The second pass is the Second Revolution |

Banner lines: a fall **YOU FELL**, a Beacon **BEACON LIT**, sparks recovered **SPARKS RECLAIMED**, a boss **TYRANT FALLEN**, a stage **THE ROAD IS FREE**.

## 3. The fight

### 3.1 The road

- A stage is a road seen from the side. Fighters move along it (x) and across it (z, into the screen), on a belt about a quarter of the screen deep. There is no jumping.
- The screen scrolls right with the players and never back. At an **encounter** the screen locks until everything in it is dealt with, then an arrow says go.
- An attack hits what is in front of it and near its own depth. Lining up in depth is half the skill, for players and for enemies.

### 3.2 What the elf can do

| Action | What it is |
|---|---|
| Move | Eight directions. Slower across the road than along it |
| Light attack | The weapon's chain: press again in time to go on to the next hit |
| Heavy attack | The weapon's big move. Costs stamina |
| Roll | A quick dodge in the direction held. Nothing can hurt you for the first half of it. Costs stamina |
| Swap | Next weapon. During an attack, it is a **swap strike** (§3.4) |
| Power | The class power, when its meter is full |
| Flask | Drink a Dewflask. You stand still for a moment |

- **Health** is a bar. **Stamina** is a second bar: it refills quickly when you are not spending it. With none left you cannot roll or use a heavy, and light attacks still work. Nobody is ever stuck.
- Being hit knocks you back. A big hit knocks you down, and you cannot be hit again until you are up.

### 3.3 The three weapons

All three are carried from the start. The one in hand is drawn in the elf's hands; the other two are on his back and hip.

| | Sword | Twinhead | Spear |
|---|---|---|---|
| Speed | Fast | Slow | Medium |
| Reach | Short | Medium | Long |
| Light | Four quick cuts | Two swings of the **axe side**, each a wide arc that hits everything in front | Three thrusts that go through everything in a line |
| Heavy | A lunge that carries you forward through the target | An overhead blow with the **hammer side**: knocks down, shakes the ground a little way around | A low sweep that trips everything near |
| Kind of harm | Cut | Cut (axe), Crush (hammer) | Pierce |
| Best against | One enemy, quickly; getting in and out | Groups; bones; anything with a shield | Keeping something big at a distance; enemies in a row |
| Worst at | Groups, armour | Anything fast when you are alone | Being surrounded |

- **Kinds of harm.** Each enemy takes more from one kind and less from another, and says so: a hit of the right kind makes a different sound and a bigger spark. Blackbones take more from Crush and less from Pierce. Orcs take more from Cut.
- **Poise.** Every enemy has poise. A hit that does not break it does not interrupt them. Heavies and the hammer break poise best. When poise breaks the enemy **staggers** and is open.
- The Twinhead's two sides are the point of it: the same weapon cuts a crowd with one button and breaks one enemy with the other.

### 3.4 The swap strike

- Press Swap while standing or moving and the next weapon is in hand at once.
- Press Swap during an attack, from the moment it could hit, and the elf goes straight into a **swap strike** with the next weapon, with no pause between. Each weapon has its own: the sword comes in with a rising cut, the Twinhead with a spinning axe blow, the spear with a long lunge.
- A swap strike cannot follow a swap strike: Swap pressed during one changes weapon when it ends. So there is always a hit of the chain between two of them.
- A swap strike costs no stamina, gives a little back, hits harder than a light attack, and keeps the combo going. After it, that weapon's light chain goes on from its second hit.
- The **combo** counter goes up with every hit landed and ends after a moment without one, or when you are hit. Each player has their own; Sparks are shared. The longer it is, the more Faith and Sparks each hit gives. So the best way to fight is to keep changing weapons.
- The order is sword, Twinhead, spear, and round again. Solo there is also a key for the other direction.

### 3.5 Dying

| | **Squire** | **Knight** |
|---|---|---|
| For | A first game, a child | Somebody who wants the old rules |
| When health runs out | You get up where you fell, at half health, up to three times between Beacons. After that, back to the last Beacon | Back to the last Beacon |
| Sparks | Kept | Left where you fell, as a small flame on the road. Reach it to take them back. Fall again first and they are gone |
| Bone piles | Stay down, but for a few at the mill, where Dawnburst is learned | Knit back together once (§4.3) |
| Enemies | More of them, with less health and longer wind-ups, and only one attacks at a time | As designed. In the first two fights only one attacks at a time |

- Going back to a Beacon resets the enemies after it. Each leaves its Sparks once: beaten again, it has none left to give.
- **Two players** meet larger crowds. A boss has 1.8 times his health and poise; if the second player comes or goes in the middle of the fight, what he has left changes in proportion.
- **Two players.** One who has fallen stays down with a ring filling over them. The other can stand beside them and hold Power to raise them at half health, and a Dawnburst nearby raises them at once. If both are down it is a fall, as above. The Squire's three get-ups are shared.

### 3.6 The class: Cleric

A class is a power, a meter that feeds it, and a knack. The elf's body and weapons do not change.

- **Faith** fills as hits land, faster in a long combo.
- **Dawnburst** (Power, with a full meter): a ring of light around the elf. It heals every player in it by a third, raises a fallen one, staggers every enemy in it (a boss loses half his poise instead), and turns every bone pile in it to dust. For a few seconds after, the elf's weapons glow and do more harm to the dead.
- **Knack:** a Dewflask drunk by a Cleric also heals the other player a little, if they are near.

Other classes come later (§7). The class screen shows the Cleric and three places that say so.

## 4. What you fight

### 4.1 Rules for every enemy

- **A wind-up for every attack**: a pose, a flash on the weapon, and a sound, long enough to roll. Longer on Squire.
- **They take turns.** At most two enemies may be attacking a player at one time (one on Squire). The rest hold their ground, circle, and wait.
- **They come from somewhere**: up out of the ground, down from a wall, in from either side of the screen. Never out of thin air beside a player.
- They never attack a player who is down, and they leave the screen's edge alone so nobody is hit from off it.

### 4.2 Blackbones

Skeletons with bones as black as coal and a dim light where the eyes were. Their weapons are long and thin and clean.

| | Looks like | Does | Teaches |
|---|---|---|---|
| **Knifer** | Hunched and quick, a long knife in each hand | Darts in from across the road, two fast cuts, hops back out. Low health, low poise | Roll, or hit first. The sword is quick enough; the Twinhead is not, unless you swing early |
| **Blade** | Upright, a long sword held in both hands, a scrap of old cloak | Walks you down. A slow overhead cut that hits hard, and a thrust with reach. Sometimes holds its sword across itself and **guards**: cuts and thrusts from the front do little | Crush breaks the guard. Or get behind it |

### 4.3 Bone piles

A Blackbone that falls becomes a pile of black bones. On Knight, after about four seconds the pile knits back into a Blackbone with half its health, once. Any hit on the pile stops that. So does a Dawnburst. A Blackbone felled by the hammer side never gets up at all: the bones are broken.

This is why a Cleric, and why a hammer.

### 4.4 The boss of stage one: Grusk the Toll-Taker

A giant orc, twice the elf's height, in a toll-collector's chains and coin strings, with an axe as long as he is. He stands at the gate at the end of the road with **three Blackbones** of his guard.

- **The entrance.** The gate goes up on a black shape with one lit eye. He walks out into the light and shouts, and his name comes up. Under four seconds; holding Roll for half a second hurries it, and a roll by habit does not.
- **The guard.** Three Blackbones (two Blades and a Knifer) fight beside him from the start. When they fall he pays no mind, until the second phase. They take turns with each other and not with him: he attacks by his own clock, and while he winds up or strikes they hold back, so there is never more than one attack to read when it is his. When he falls, they fall with him.
- **His moves**, each with a long, clear wind-up: a wide sweep (roll through it, or be out of reach: the spear is), an overhead chop that sticks in the ground for a moment (he is open), a shoulder charge along the road (step across it; never twice running), and a stamp that knocks down anybody close.
- **Poise.** Hits wear his poise down. When it breaks he drops to a knee for a few seconds. That is when to spend everything: he takes half as much again.
- **Second phase**, at half health: he roars, and the three get up again from their piles, however they fell. He is faster and adds a second sweep to the first. Dawnburst on the piles before the roar means fewer of them.
- Orcs take more from Cut. His guard takes more from Crush. The fight asks for all three weapons.

## 5. Stage one: the Cinder Road

A road through a village the Crown burned, at dusk, ending at a toll gate. About eight minutes for a first-time player, five for a good one.

| Part | What happens |
|---|---|
| **The edge of the wood** | Nothing to fight. A sign per action: move, attack, the other attack, roll. A straw toll-dummy to hit, which shows the combo counter and the swap strike |
| **First houses** | Knifers, two at a time, then three (more on Squire, and for two players, here and in every part but the first Blade). Barrels and crates to break, with Sparks and a flask in them |
| **The well** | Blades for the first time: one alone, so its guard can be learned, then two with a Knifer |
| **The Beacon** | A cold Beacon in the village square. Stand by it and press Light to kindle it: that is the checkpoint |
| **The burned mill** | The big fight: waves from both sides, mixed, and piles that get up again. The place to learn Dawnburst |
| **The toll road** | A short walk with nothing on it but the gate getting bigger. Coins nailed to posts. A second, small Beacon just before the gate |
| **The Tollgate** | Grusk and his three |

After the boss: **THE ROAD IS FREE**, a results card (time, falls, best combo, Sparks, most-used weapon), and for now, "The road goes on." with the choice to play again on either difficulty.

## 6. Controls

Keyboard first. A gamepad also works for either player.

| Action | Left-hand set (player 1) | Right-hand set (player 2) | Gamepad |
|---|---|---|---|
| Move | WASD | Arrows | Stick or D-pad |
| Light | F | K | X |
| Heavy | G | L | Y |
| Roll | H | ; | A |
| Swap | R (Q goes back) | I (U goes back) | RB (LB goes back) |
| Power | T | O | B |
| Flask | Y | P | LT or RT |
| Pause | Esc | Esc | Start |
| Confirm, back (menus) | Enter, Esc | | A, B |

- **A key never changes its meaning.** Alone, both sets work, and Space also rolls, so either hand position is right. When a second player joins, the right-hand set is theirs.
- **Two players.** The title offers 1 PLAYER and 2 PLAYERS. With two, each names their own elf, and each presses a button on what they will play with: the left-hand keys, the right-hand keys, or a gamepad. One on the keys and one on a single gamepad is allowed.
- **Joining on the road.** Enter, or a button on a gamepad nobody is using, brings a second elf in at once under a default name, in a different colour. Nothing stops for it. They can leave from the pause screen.
- Every prompt on screen shows the key for whoever is reading it. With two playing, the signs show both, each in its elf's colour.
- If one player holds the road back, or has not touched a key for ten seconds, the screen says so and how to go on alone.
- Some keyboards cannot report many keys held at once. The two sets are kept apart for that and for elbow room; rebinding comes in a later milestone.

## 7. What comes after stage one

Not designed yet, on purpose: stage one is played first, and what its first player says decides what comes next. What is already known to be wanted: more stages and more kinds of medieval weapon, more classes for the same elf, something to spend Sparks on, further Revolutions that are harder, and bosses that are hidden or optional. Stage one is built so that each of these has somewhere to go: weapons, enemies, classes and stages are data, and Sparks are already counted.

## 8. Presentation

- **Picture.** 2D, drawn in code. Rendered at 480×270 and scaled up in whole steps with hard pixels, so it looks like an arcade board. No smoothing.
- **Figures** are jointed rigs: a body of parts posed by keyframes, drawn as flat dark shapes with a rim of light from the sky behind and one or two colours each. The elf is about 44 pixels tall, a Blackbone the same, Grusk about 90. Told apart by outline first.
  - The elf: long ears, a hooded half-cloak, green and tarnished silver; player two wears rust red.
  - Weapons are drawn larger than life and in brighter metal than anything else on screen.
- **Palette.** Soot, ash grey and bone, a dusk sky from deep violet to a band of orange, ember orange for fire, pale gold for anything holy, a cold green-white for the eyes of the dead.
- **The road** has layers that scroll at different speeds: sky, far hills and the Crown's tower, burned houses, the road, and things in front of it.
- **Hits.** A few frames of freeze, a shake scaled to the blow, sparks for metal, splinters of black bone for the dead, dust for the ground. Numbers are not shown.
- **HUD.** Top left: the elf's name, health, stamina, Faith, flasks, and the three weapons with the one in hand large. Each has their own combo beside it. Top right the same for player two. Top centre: Sparks. Bottom: the boss's name and bar. Banners across the middle.
- **Sound** is synthesized in the browser: a swish for each weapon, a different impact for each kind of harm and a brighter one for the right kind, bone clatter, a low horn for a wind-up, a bell and choir for Dawnburst. Music: slow, low and modal on the road, drums and a horn line for the boss. Silent until the first key.
- **Screens:** title, name your elf, class, difficulty, the stage, pause (with the controls), the fall, results.
- **Options** for stage one: sound volumes, screen shake, flashing reduced. More later.

## 9. Technology

- TypeScript, Vite, Canvas 2D, Web Audio, Vitest. No runtime dependencies. No downloaded art or audio.
- **The simulation is pure and deterministic** (`src/sim`): a fixed 60 steps a second, no DOM, no clock, seeded randomness. Each step takes one input frame per player and gives back events. State is plain JSON.
- **Everything seen and heard reads that state and those events** (`src/render`, `src/ui`, `src/audio`) and never changes it. Hitstop and shake are presentation: the simulation does not know of them, except that it can be told to hold for a number of steps.
- **Content is data** (`src/data`): weapons and their attacks frame by frame, enemies, classes, stages and their encounters. Numbers to tune live in tables.
- **What an attack hits is data, not drawing.** An attack is a list of steps with boxes in x, y and z. The rig's poses are made to match the boxes, not the other way round.
- **Enemies and bots give the same input frames a player does**, so a bot can play a whole stage in Node. `pnpm balance` does, thousands of times, with bots that play like a child mashing one button, like a careful adult, and like somebody who never swaps.
- **Units.** One unit is one pixel of the 480×270 picture. x is along the road to the right, z across it away from the viewer, y up from the ground. Time is counted in steps.
- **Module map** (`src/`):

| Module | Owns |
|---|---|
| `core/` | Loop, input from keys and pads, seeded randomness, event bus, the game's phases, saving, options |
| `sim/` | Fighters, attacks, hits, stamina, poise, the combo, swap strikes, enemies' minds, encounters, the stage's rules, dying |
| `data/` | Weapons, enemies, classes, stages, tuning |
| `render/` | The rig and its poses, weapons, backdrops, effects, the camera |
| `ui/` | Title and menus, the HUD, banners, pause, results |
| `audio/` | Effects and music |
| `bots/` | Players made of code, for balance and for tests |

- **Saved** in `localStorage`, versioned: names, class, difficulty, the last Beacon, Sparks, best results, options.
- **Deployed** to GitHub Pages from `main`. The build at that address is being played while the game is made: `main` must always be playable.
- **Budgets:** 60 frames a second on an ordinary laptop; under 400 kB of JavaScript, which the build enforces; no network after the page has loaded.

## 10. What "stage one is done" means

1. Title, name, class, difficulty, stage, results and play again, without a reload.
2. The three weapons each feel different in the hand, and a swap strike feels better than not swapping.
3. Knifers, Blades and bone piles each ask for something different.
4. Grusk and his three can be beaten on Squire by a child in a few tries, and on Knight by an adult in a few more.
5. A second player can join and leave on the same keyboard.
6. Beacons, falling and Sparks work on both difficulties.
7. There is sound for every hit and music for the road and the boss.
8. A bot that mashes one button does not finish on Knight; a bot that swaps and rolls does. A bot that plays like a child (`child`) finishes on Squire, and a bot with one weapon does worse than one with three.
