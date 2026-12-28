# Dark Revolution: game design

A dark-fantasy beat 'em up in the browser, for one or two players, at a keyboard, with a gamepad or on a phone. You walk a road from left to right and fight what stands on it, as in the arcade brawlers of the early 90s. The fighting borrows from patient action RPGs: stamina, a dodge roll, enemies that show what they are about to do, and a boss you have to learn.

The design brief came from a young player: an elf you name, a cleric to start, a fast sword, a slow hammer with an axe on its other side, a spear, black-boned skeletons with long knives and swords, and a giant orc with an axe and three skeletons. He likes medieval weapons. So the weapons are the stars of this game.

Everything here is original: names, places, creatures, art and sound. The genre mechanics are shared with many games; nothing is taken from any one of them.

## 1. Pillars

1. **Two hands, one fighter.** One weapon for Hit and one for Big, of three at first and six in the end (§11). Each is the right answer to something and the wrong answer to something else, and another weapon in the other hand. The elf changes between the two in the middle of a blow: quick cuts build, a big blow ends.
2. **Every hit lands.** A hit freezes the frame for a moment, shakes the screen, throws sparks or bone, and makes a sound of its own. If a hit does not feel like one, nothing else matters.
3. **Fair and readable.** Every enemy attack has a wind-up you can see and hear. You lose to something you could have rolled away from.
4. **Two can play.** A second player can join at any time, on the same keyboard or with a gamepad. Nothing in the game assumes one player.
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
| Class | What the elf has trained as: a meter, two spells, a knack and a cost (§11.3), never a different body or different weapons. **Cleric** is the first |
| Twinhead | The slow weapon: a long-hafted head with an axe blade on one side and a hammer face on the other |
| Blackbone | A skeleton of the Black Marrow |
| Bone pile | What a Blackbone falls into. It knits itself back together once unless something stops it (§4.3) |
| Beacon | Checkpoint. Lighting one saves, heals and refills flasks |
| Sparks | What the fallen leave. They temper weapons (§11.2), and are dropped when you fall |
| Rack | Where the two hands are filled: where a stage begins, and by every Beacon that burns |
| Dewflask | A healing drink. Refilled at a Beacon |
| Faith | The Cleric's meter, filled by landing hits |
| Dawnburst | The Cleric's power (§3.6) |
| Stage | One level: a road with a boss at the end |
| Revolution | One full pass through the game. The second pass is the Second Revolution |
| Gift | What a fallen boss leaves: a change for good to one weapon of your choice (§7.2) |

Banner lines: a fall **YOU FELL**, a Beacon **BEACON LIT**, sparks recovered **SPARKS RECLAIMED**, a boss **TYRANT FALLEN**, a stage **THE ROAD IS FREE**.

## 3. The fight

This section tells it with the first pair, the sword in the Hit hand and the Twinhead in the Big hand. Any weapon may be in either (§11.1), and the spear is a weapon of its own: where the lunge and the long thrust are named here, they are what the **spear** does out of a roll and when Hit is held, and the sword has a cut of its own for each.

### 3.1 The road

- A stage is a road seen from the side. Fighters move along it (x) and across it (z, into the screen), on a belt about a quarter of the screen deep. There is no jumping.
- The screen scrolls right with the players and never back. At an **encounter** the screen locks until everything in it is dealt with, then an arrow says go.
- An attack hits what is in front of it and near its own depth. Lining up in depth is half the skill, for players and for enemies.

### 3.2 What the elf can do

Five things, and no more. Played on a desk and on a phone, the first version had seven, and the people playing it said two things: swapping from the sword to the Twinhead felt great, and nothing else about swapping did. So the swap is no longer a button. **The elf changes weapon himself, as part of the blow.** Each button is a weapon.

| Action | What it is |
|---|---|
| Move | Eight directions. Slower across the road than along it |
| **Hit** | The **sword**: a chain of four quick cuts |
| **Big** | The **Twinhead**. Alone, a slow overhead blow. After sword cuts, a **finisher** that comes out at once (§3.4). Costs stamina, the slow one most |
| Roll | A quick dodge in the direction held. Nothing can hurt you for the first half of it. Costs stamina |
| Power | The class power, when its meter is full |
| Flask | Drink a Dewflask. You stand still for a moment |

The **spear** needs no button of its own. It is what the elf does at a distance: **Hit out of a roll** is a spear lunge (if nobody is in front of him, he turns to whoever is behind), and **holding Hit** draws the spear back for a long thrust that goes through everything in a line.

- **Health** is a bar. **Stamina** is a second bar: it refills quickly when you are not spending it. With none left you cannot roll or use Big, and Hit still works. Nobody is ever stuck.
- Being hit knocks you back. A big hit knocks you down, and you cannot be hit again until you are up. An enemy is down for less time, and is open again as soon as he begins to get up: the cuts after a slam find him.

### 3.3 The three weapons

All three are carried all the time, and all three are seen: the one in use is in the elf's hands and the others on his back and hip, and he changes between them in the middle of a blow with no pause. The HUD shows the three, with their gifts, and lights each as it is used.

| | Sword | Twinhead | Spear |
|---|---|---|---|
| How | Hit | Big | Hit out of a roll; hold Hit |
| What it is for | Speed. Starting everything | Weight. Ending everything | Reach. Getting in, and holding a line |
| Moves | Four quick cuts | Standing: the **hammer** overhead. As a finisher: the **axe** sweep or the **hammer** slam (§3.4) | The lunge out of a roll; the long thrust |
| Kind of harm | Cut | Cut (axe), Crush (hammer) | Pierce |
| Best against | One enemy, quickly | Groups (axe); bones, guards and poise (hammer) | Something far away; enemies in a row; anything you should not stand next to |

- **Kinds of harm.** Each enemy takes more from one kind and less from another, and says so: a hit of the right kind makes a different sound and a bigger spark. Blackbones take more from Crush and less from Pierce. Orcs take more from Cut.
- **Poise.** Every enemy has poise. A hit that does not break it does not interrupt them. The hammer breaks poise best. When poise breaks the enemy **staggers** and is open.
- The Twinhead's two sides are the point of it: the same button cuts a crowd early in the chain and breaks one enemy at the end of it.

### 3.4 The chain and the finisher

This is the heart of the fight: **quick cuts build, a big blow ends.** It is the best move of the first version, on the button where the hand already wanted it.

- **Hit, Hit, Hit, Hit** is the sword chain.
- **Big after one or two cuts** is the **axe sweep**: the Twinhead comes all the way round and hits everything about him. For crowds.
- **Big after three or four cuts** is the **hammer slam**: straight down on one enemy, breaks a guard, knocks down, shakes the ground a little way around. For one thing that must fall.
- A finisher comes out with almost no wind-up, because the cuts were its wind-up. **Big from standing** is the same hammer with a long wind-up: strong, slow, and a risk.
- **Hit after a finisher lands** brings the sword back at once, with a rising cut that comes in after whoever was thrown back, and the chain begins again. A finisher that misses keeps him longer. So a fight is cuts, a blow, cuts, a blow, and a player who mashes only Hit still fights well and one who learns where to put Big fights much better.
- **The spear joins the chain at both ends.** A lunge out of a roll counts as the first cut, so roll, Hit, Hit, Big is one flowing thing. The long thrust (hold Hit) can be let go at any time the elf is free: the press itself is a cut, at once, and if Hit is still held when that is over the spear is drawn back. He can walk slowly, turn and roll meanwhile. It counts as a cut too.
- The **combo** counter goes up with every hit landed and ends after a moment without one, or when you are hit. Each player has their own; Sparks are shared. The longer it is, the more Faith and Sparks each hit gives. A chain that used all three weapons is worth most.
- Nothing here needs a fast hand. The gap in which a press still counts is generous, more so on Squire, and Big pressed a little early waits for the cut to land. Three quick presses of Hit and then Big are the slam, even if the third cut had no time to come out.

### 3.5 Dying

| | **Squire** | **Knight** |
|---|---|---|
| For | A first game, a child | Somebody who wants the old rules |
| When health runs out | You get up where you fell, at half health, up to three times between Beacons. After that, back to the last Beacon | Back to the last Beacon |
| Sparks | Kept | Left where you fell, as a small flame on the road. Reach it to take them back. Fall again first and they are gone |
| Bone piles | Stay down, but for a few at the mill, where Dawnburst is learned | Knit back together once (§4.3) |
| Enemies | More of them on the first roads, with less health and longer wind-ups, and only one attacks at a time. The hardest of them hit less hard, and from the burning beach on fewer come | As designed. In the first two fights only one attacks at a time |

- Going back to a Beacon resets the enemies after it. Each leaves its Sparks once: beaten again, it has none left to give.
- **What Squire promises:** a child who only ever presses Hit gets to the end of every stage. Going back to a Beacon once or twice on the way is fine.
- **Two players** meet larger crowds. A boss has 1.8 times his health and poise; if the second player comes or goes in the middle of the fight, what he has left changes in proportion.
- **Two players.** One who has fallen stays down with a ring filling over them. The other can stand beside them and hold Power to raise them at half health, and a Dawnburst nearby raises them at once. If both are down it is a fall, as above. The Squire's three get-ups are shared.

### 3.6 The class: Cleric

A class is a power, a meter that feeds it, and a knack. The elf's body and weapons do not change.

- **Faith** fills as hits land, faster in a long combo.
- **Dawnburst** (Power, with a full meter): a ring of light around the elf. It heals every player in it by a third, raises a fallen one, staggers every enemy in it (a boss loses half his poise instead), and turns every bone pile in it to dust. For a few seconds after, the elf's weapons glow and do more harm to the dead.
- **Knack:** a Dewflask drunk by a Cleric also heals the other player a little, if they are near.

The other three classes are in §11.3.

## 4. What you fight

### 4.1 Rules for every enemy

- **A wind-up for every attack**: a pose, a flash on the weapon, and a sound, long enough to roll. Longer on Squire.
- **They take turns.** At most two enemies may be attacking a player at one time (one on Squire). The rest hold their ground, circle, and wait. One who cannot get to a player in his turn lets another try.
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
- Orcs take more from Cut. His guard takes more from Crush. The fight has a use for all three weapons, and can be won without the spear.

## 5. Stage one: the Cinder Road

A road through a village the Crown burned, at dusk, ending at a toll gate. About eight minutes for a first-time player, five for a good one.

| Part | What happens |
|---|---|
| **The edge of the wood** | Nothing to fight. A sign for each: move, roll, Hit, the big finish (Hit, Hit, Hit, Big), the lunge (roll, Hit). A straw toll-dummy to try them on, which shows the combo counter. The long thrust has its sign before the well |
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
| Hit (hold it for the long thrust) | F | K | X |
| Big | G | L | Y |
| Roll | H | ; | A |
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

### 6.1 Touch

The game is also played on a phone or tablet, by one player, in landscape. A stick appears under the left thumb. Under the right thumb are Hit and Big, with Roll, Power and Flask around them. Touch is one more device: the same input frames, the same rules. A second player can still join by keyboard or gamepad.

- **The stick** comes to wherever the left thumb lands, and follows a thumb that goes far. Walking straight is easier than walking aslant.
- **The buttons** are HIT (the largest), BIG, ROLL, POWER and DRINK. BIG is up and left of HIT, where a thumb that straightens goes by itself, and a thumb that slides from one to another presses it: cuts and the blow that ends them are one movement. ROLL is in the corner. POWER and DRINK shine when they can be used, and BIG while there are cuts for it to end. HIT shows the spear when that is what it would be.
- They lie at the lower corners, clear of the notch, the home bar and the HUD, and in the dark beside the picture where there is any.
- **The picture** is in whole steps if they fill seven eighths of the room there is. If not, it fills the room, still with hard pixels, some a dot wider than others. On a tablet the room left over is under it, for the thumbs.
- Held upright, the game stops and asks to be turned.

## 7. The whole game

Stage one was played and liked. The first player then asked for four things, and they shape the rest: a boss on a horse who must be led into a rock, a colossal fire-lizard seen only as legs with blue fire falling from the sky, a monster whose mouth you walk into, and a gift from every boss for one weapon. All four are in. Every name and shape below is our own (see the rule on original content): the colossus is not any monster from a film.

### 7.1 The stages

These four, and the Thornwood between the second and the third (§11.4). So there are five, and where this section says stage three or four, it is the fourth or the fifth on the road.

| # | Stage | Place | New enemies | Boss |
|---|---|---|---|---|
| 1 | The Cinder Road | Burned village at dusk | Knifer, Blade | **Grusk the Toll-Taker** |
| 2 | The Barrow Moor | Moor of standing stones, night, mist | Bowman, Pikeman | **Varn the Barrow Rider** |
| 3 | The Scorched Shore | Black beach and glass dunes, red dawn | Emberling, Emberling Brute | **Skarn, the Walking Mountain** |
| 4 | Inside the Mountain | Skarn's throat, ribs and heart | Marrowbound, with Emberlings and Blackbones | **The Marrow King** |

A stage is five to eight minutes for a careful player on Knight. Each has three Beacons, the last one at the boss. Finishing a stage saves; the title offers **CONTINUE** and a stage list of the stages reached.

After the last stage the wheel turns: the **Second Revolution** begins at stage one with every gift kept, enemies with more health and harm and shorter wind-ups never below what a person can read, and more of them. A boss's feet and reins stay as they were. With the gifts of the first in hand it is still the harder of the two, on every stage. The title shows which Revolution you are on. Revolutions go on without end; each is a little harder than the last, up to the fifth.

Hidden and optional bosses are still wanted. More classes, and something to buy with Sparks, came with §11.

### 7.2 Gifts

When a boss falls, each player chooses **one of his weapons** to take that boss's **gift**. It is for good: it is saved, and it carries through every Revolution. A weapon can hold more than one gift. A gift can be given once per Revolution; beating the same boss in a later Revolution lets you give his gift to a second weapon. Once every weapon he has holds it, he gives none.

The choosing screen shows his weapons, what the gift will do in six words or fewer, and the weapon moving with it. A weapon with a gift shows it on the blade in the HUD and in the hand.

| Boss | Gift | What it does |
|---|---|---|
| Grusk | **Toll** | The weapon hits like a debt collector: more poise harm, it breaks any guard, and a colossus's foot or a king's rein gives way sooner |
| Varn | **Charge** | The weapon's blows carry you forward, and knock small enemies down |
| Skarn | **Skyfire** | The weapon burns blue: every hit leaves a burn that harms for two seconds, and its great blows send a blue flame along the ground (the fourth cut; anything done with Big; the long thrust) |
| Harrowroot | **Root** | Big blows hold what they hit to the ground (§11.4) |
| The Marrow King | **Crown** | Enemies felled by this weapon never rise from their piles. Every hit gives more Faith, and each felling a lot of it |

Gifts must change how the weapon is used, not just a number. Bots must show each one is worth having on each weapon, and that no weapon with every gift makes the other two pointless.

### 7.3 Stage two: the Barrow Moor

Standing stones, barrows, a hanging lantern road, mist low on the ground. Colder colours than the Cinder Road: blue-grey, with green lantern light.

- **Bowman.** A Blackbone with a longbow. Keeps away, draws for a long readable beat with a line on the ground, looses one arrow along the road. A roll passes through it; a Twinhead swing can knock it down. He runs when you close, and falls to anything.
- **Pikeman.** A Blackbone with a long pike and a round helm. Holds it level: walk into the point and you are pushed back. He out-reaches the spear from the front, turns slowly, and is open from the side and behind. Teaches moving across the road (z).
- The stones matter all through the stage: arrows stop on them, and a pike catches on them. The player has used stones as cover before he meets Varn.

**Varn the Barrow Rider.** A knight in old Blackbone mail on a black-boned horse, with a lance. While he rides **nothing hurts him**.

1. He rides off the screen, a horn sounds, and a line shows where he will come. He charges the length of the arena.
2. Stand in front of a standing stone and get out of the way at the last moment. He hits the stone, the horse stops dead and he is **thrown**. This is the only way to hurt him, and a sign-in-the-world shows it the first time: his first charge, before the fight proper, breaks a stone that is nobody's fault.
3. Thrown, he lies stunned, then fights on foot with the lance (thrust, sweep, a short hop back) for a while. Then he whistles, the horse comes, and he mounts again.
4. At half health the horse also charges on its own while he is on foot, and he throws his lance from the saddle before a charge.

A stone that is hit cracks. On Squire the stones never break and the line is shown for longer. On Knight a stone breaks on its second hit; there are five, and a lost fight sets them up again. The horse is not hurt and does not fall; at the end it shakes off the Marrow and walks away.

### 7.4 Stage three: the Scorched Shore

A black beach under a red dawn. Sand burned to glass, wrecked boats, huge footprints full of sea water. From the first screen the ground sometimes shakes and something vast moves behind the smoke; no one says what.

- **Emberling.** A fire-lizard the height of the elf's chest, on two legs, with back spines that glow before it acts. It bites up close and spits a gob of **red fire** that leaves a small patch burning on the road for a few seconds. Weak to pierce, resists crush.
- **Emberling Brute.** Twice the size, slow, with a tail sweep and a long breath of red fire across the road that must be rolled through or walked around in z. One at a time, as a set-piece.
- **Fire from the sky.** From the middle of the stage a circle sometimes glows blue on the road and a pillar of blue fire falls on it from off the top of the screen. Nothing explains it. It harms enemies too.

**Skarn, the Walking Mountain.** At the end the smoke parts and two legs like towers stand on the beach, with a tail behind. The rest of him is above the screen. He is the thing that has been dropping the blue fire.

- **What he does:** a stamp (a shadow grows, then a thin, quick shock ring to roll through; there is no jumping), a tail sweep along the road, pillars of blue fire called down in patterns, and a line of blue fire that walks along the beach.
- **How he is hurt:** his claws. Harm enough to a foot and he **stoops**: his great head comes down into the picture for a few seconds, and the head is where his health is. Then he rises, and the other foot must be worked.
- **At half health** Emberlings come out of the surf, and the fire falls faster.
- **When he falls** he comes down along the beach with his jaw open on the sand. The banner does not say TYRANT FALLEN. The road goes on into his mouth, and the player walks in. That walk is the end of the stage.

He is about nine times the elf's height. Only legs, tail, and now and then the head are ever drawn.

### 7.5 Stage four: Inside the Mountain

The throat, a hall of ribs, the furnace, the heart. Red and black, lit from the walls, with a slow heartbeat under the music. Black Marrow chains run through everything: this beast did not come here by itself.

- **Marrowbound.** A Blackbone grown into the wall by black chains, which go into the slab on its back. It lies in wait there on its own feet with its eyes lit: one of the enemy, and nobody's prisoner. It pulls free when you come near, but its chains only let it go so far. It swings a length of chain with long reach and a slow wind-up, down in a line, or all round itself if you are close. While the chain lies on the ground it is open. Felled, it is pulled back into the wall, where it is harmless.
- Emberlings and all four Blackbones, in harder mixes.
- **The furnace.** Vents in the floor breathe blue fire in a steady pattern. Mouths in the wall breathe it right across the road, each held open by a black chain over the floor: cut the chain and the mouth shuts. The first is met alone, the second in a fight. That is what the King will ask.

**The Marrow King.** In the heart sits a crowned Blackbone on a seat of chains, working the beast with reins of black chain. He is the real boss, and the Crown the fiction has named from the start.

- **On the seat:** he pulls reins. One rein makes the walls breathe blue fire across part of the room; another drops the floor into a tilt that slides everyone one way; another calls Blackbones out of the walls. Each rein is a chain that can be cut where it crosses the floor. Cut all three and he must come down.
- **On the floor:** a tall, thin king with a two-handed sword and the Crown. Fast for his size: a three-cut chain, a thrust, a ring of rising bone, and he pulls piles together into a Blackbone to fight for him.
- **At a third of his health** the heart catches fire and the room starts to fall in: fewer safe places, and he no longer waits.
- **When he falls** the Crown rolls to the elf's feet. The banner says **THE CROWN IS BROKEN**, the beast lies still, the last Beacon is lit on the shore outside, and the wheel turns.

### 7.6 Rules for all of it

- **No boss's phase is ever skipped.** However many strike at him at once, and whatever gifts they hold, he cannot be brought far below the place where his next phase begins until it has begun. Brought that low while he kneels, he gets up at once.
- Every boss is beaten by doing a thing, not by wearing down a bar: break a guard, use a stone, work a foot, cut a rein. The thing is shown in the world before it is asked for.
- Each stage teaches its boss on the road: stones before Varn, fire from the sky before Skarn, chains before the King.
- Squire stays a game a child finishes: longer warnings, one attacker at a time, get-ups. Knight stays a game a grown-up must learn.
- Two players: every boss scales as Grusk does, and every boss's "thing" works with two (either player may bait the charge, work a foot, cut a rein).
- Banner lines: Varn gives TYRANT FALLEN. Skarn gives none, as said above. Stage four gives **THE CROWN IS BROKEN**, and a new Revolution gives **THE WHEEL TURNS**.

## 8. Presentation

- **Picture.** 2D, drawn in code. Rendered at 480×270 and scaled up with hard pixels, in whole steps where the window allows (§6.1), so it looks like an arcade board. No smoothing.
- **Figures** are jointed rigs: a body of parts posed by keyframes, drawn as flat dark shapes with a rim of light from the sky behind and one or two colours each. The elf is about 44 pixels tall, a Blackbone the same, Grusk about 90. Told apart by outline first.
  - The elf: long ears, a hooded half-cloak, green and tarnished silver; player two wears rust red.
  - Weapons are drawn larger than life and in brighter metal than anything else on screen.
- **Palette.** Soot, ash grey and bone, a dusk sky from deep violet to a band of orange, ember orange for fire, pale gold for anything holy, a cold green-white for the eyes of the dead.
- **The road** has layers that scroll at different speeds: sky, far hills and the Crown's tower, burned houses, the road, and things in front of it.
- **Hits.** A few frames of freeze, a shake scaled to the blow, sparks for metal, splinters of black bone for the dead, dust for the ground. Numbers are not shown.
- **HUD.** Top left: the elf's name, health, stamina, Faith, flasks, and the three weapons, always in the same places: each lights as it is used, and is underlined while it is part of the combo. Each has their own combo beside it. Top right the same for player two. Top centre: Sparks. Bottom: the boss's name and bar. Banners across the middle.
- **Sound** is synthesized in the browser: a swish for each weapon, a different impact for each kind of harm and a brighter one for the right kind, bone clatter, a low horn for a wind-up, a bell and choir for Dawnburst. Music: slow, low and modal on the road, drums and a horn line for the boss. Silent until the first key.
- **Screens:** title, name your elf, class, difficulty, the stage, pause (with the controls), the fall, the gift, results, the stage list, the ending.
- **Options**: sound volumes, screen shake, flashing reduced. More later.

## 9. Technology

- TypeScript, Vite, Canvas 2D, Web Audio, Vitest. No runtime dependencies. No downloaded art or audio.
- **The simulation is pure and deterministic** (`src/sim`): a fixed 60 steps a second, no DOM, no clock, seeded randomness. Each step takes one input frame per player and gives back events. State is plain JSON.
- **Everything seen and heard reads that state and those events** (`src/render`, `src/ui`, `src/audio`) and never changes it. Hitstop and shake are presentation: the simulation does not know of them, except that it can be told to hold for a number of steps.
- **Content is data** (`src/data`): weapons and their attacks frame by frame, enemies, classes, stages and their encounters. Numbers to tune live in tables.
- **What an attack hits is data, not drawing.** An attack is a list of steps with boxes in x, y and z. The rig's poses are made to match the boxes, not the other way round.
- **Enemies and bots give the same input frames a player does**, so a bot can play a whole stage in Node. `pnpm balance` does, thousands of times, with bots that play like a child mashing one button, like a careful adult, and like somebody who never uses Big or the spear.
- **Units.** One unit is one pixel of the 480×270 picture. x is along the road to the right, z across it away from the viewer, y up from the ground. Time is counted in steps.
- **Module map** (`src/`):

| Module | Owns |
|---|---|
| `core/` | Loop, input from keys and pads, seeded randomness, event bus, the game's phases, saving, options |
| `sim/` | Fighters, attacks, hits, stamina, poise, the combo, the chain and its finishers, enemies' minds, encounters, the stage's rules, dying |
| `data/` | Weapons, enemies, classes, stages, tuning |
| `render/` | The rig and its poses, weapons, backdrops, effects, the camera |
| `ui/` | Title and menus, the HUD, banners, pause, results |
| `audio/` | Effects and music |
| `bots/` | Players made of code, for balance and for tests |

- **Saved** in `localStorage`, versioned: names, class, difficulty, gifts, the Revolution, the stages reached, the last Beacon, Sparks, best results, options.
- **Deployed** to GitHub Pages from `main`. The build at that address is being played while the game is made: `main` must always be playable.
- **Budgets:** 60 frames a second on an ordinary laptop, and on a phone's processor, four times slower, in the largest fight of every stage (`pnpm speed --slow 4 --phone notch`); under 900 kB of JavaScript, which the build enforces; no network after the page has loaded.

## 10. What "stage one is done" means

1. Title, name, class, difficulty, stage, results and play again, without a reload.
2. The three weapons each feel different in the hand, and cuts that end in a big blow feel better than cuts alone.
3. Knifers, Blades and bone piles each ask for something different.
4. Grusk and his three can be beaten on Squire by a child in a few tries, and on Knight by an adult in a few more.
5. A second player can join and leave.
6. Beacons, falling and Sparks work on both difficulties.
7. There is sound for every hit and music for the road and the boss.
8. A bot that mashes one button does not finish on Knight; a bot that rolls and ends its cuts with Big does. A bot that plays like a child (`child`) finishes on Squire, and a bot with only the sword does worse than one with the Twinhead too, and that one worse than one with all three.

## 11. M3: two hands, the armoury, the classes, the Thornwood

The whole game was finished on Squire by a young player with a gamepad, on a couch, and liked. Two things were said after. The two buttons are right, but the spear was missed: it had become something the sword does. And there is room for more to choose: weapons to find, classes, spells, trade-offs. The young player asked for a stage of tree enemies with a tree boss. Where this section and an earlier one disagree, this one wins.

### 11.1 Two hands

The buttons do not change: **Hit** and **Big**. What changes is that they are **hands**, not weapons.

- The elf carries **two weapons**: one in the **Hit hand**, one in the **Big hand**. Any weapon may go in either. The first game starts with the sword in the Hit hand and the Twinhead in the Big hand, and a player who never opens the rack plays the game as it was.
- **Every weapon is two weapons.** In the Hit hand it gives a **chain**, a **dash blow** (Hit out of a roll) and a **held blow** (hold Hit). In the Big hand it gives an **early finisher** (after one or two hits), a **late finisher** (after three or more) and a slow **standing blow**. The rule of §3.4 holds for every pair: quick hits build, a big blow ends, Hit after a finisher that lands brings the Hit hand back at once.
- The lunge out of a roll and the long thrust belong to the **spear** again. The sword gets a dash blow and a held blow of its own.
- The three first weapons, in each hand:

| | In the Hit hand | In the Big hand |
|---|---|---|
| Sword | Four quick cuts. Dash: a cut that goes through. Held: a spinning cut | Early: a wide rising cut. Late: a straight cleave that knocks down. The lightest Big hand: least stamina, least poise broken |
| Twinhead | Two heavy swings, axe then hammer, slow and strong; they do not get interrupted by small hits. Dash: a shoulder and a chop. Held: the hammer wound up | As it is now: axe sweep, hammer slam |
| Spear | Three thrusts with reach. Dash: the lunge. Held: the long thrust through a line | Early: a wide sweep of the shaft that pushes a crowd back. Late: a vault thrust that pins one enemy from far away |

- A chain shorter than three hits (the Twinhead's) gives its late finisher after its last hit.
- **The rack.** At the start of a stage and at every Beacon a player may open the rack: every weapon he has, and the two hands. Standing beside it, with nobody to fight, **Power** opens it; there Hit puts a weapon in the Hit hand and Big in the Big hand. It takes a few seconds, the fight waits, and with two players each has his own. Gifts stay with the weapon.
- The elf is drawn with both weapons, and the HUD shows the two hands.
- A chain that used both hands is worth most. No pair may be useless and none may be the only answer: the pass at the end plays every pair.

### 11.2 Weapons to find

Three more weapons lie off the road. Each is in a **side place**: a way in that is easy to miss, a hard fight that can be left alone, and the weapon on a stand at the end of it. Found once, it is kept for good, in every later game. The stage list shows which stages still hide one.

A place that is missed is still fair. Its way in is a few steps past a Beacon, so that a fall there costs little. Something on the road leads to it: flat stones, pale caps, dropped links of chain. A small light comes out, waits, and goes back in, until the weapon has been found; and whoever stands before the way is told that he can GO IN. And once the stage is finished, the stage list says in a line where to look.

| Weapon | Where | In the Hit hand | In the Big hand |
|---|---|---|---|
| **Fangs** (two long knives) | Barrow Moor | Six very fast cuts with little reach; the dash goes through and behind | A flurry, then a leaping stab; little poise broken, a long combo |
| **Reaper** (a war scythe) | The Thornwood | Three wide slow sweeps that hit everything in front. Best on a crowd, worst on a rider | A full circle; a pull that drags far enemies in |
| **Chainstar** (a flail) | Inside the Mountain | Odd timing: the star lands a beat after the press, behind a guard | A whirl that keeps going while Big is held, eating stamina; a far overhead throw |

**Tempering.** At the rack, Sparks temper a weapon: three steps, each a little more harm, each dearer. It is the first thing Sparks buy, and on Knight it is why going back for a fallen flame matters.

- The steps cost 1000, 2400 and 5000 Sparks. A first game on Squire pays for about two before the last stage. Nobody needs them.
- Sparks are carried from stage to stage, and through the wheel. All of them are in hand on the road: on Knight a fall leaves all of them where one fell.
- They are shared, so a step tempers that weapon for both who play.

### 11.3 Classes

Four, chosen with the name and changeable at the start of any stage. The elf is the same elf. A class is a meter, **two spells**, a knack, and a cost.

- **Power casts what is ready.** With a full meter, the **great spell**. With half or more, the **lesser spell**, for half the meter. Someone who presses Power whenever it lights gets many small spells; someone who waits gets the great one.

| Class | Meter fills | Lesser spell | Great spell | Knack | Cost |
|---|---|---|---|---|---|
| **Cleric** | Faith: hits landed | Mend: heals him a little, less than half of what a Dawnburst does | Dawnburst (§3.6) | Flasks also heal a friend | None. The class for a first game |
| **Warden** | Resolve: hits landed, and more for hits taken | Stand: for a moment nothing staggers him and enemies turn on him | Bulwark: a ring of stone shields; players inside take half harm and nothing stops their blows, and enemies touching it are thrown back | More health | Rolls shorter, stamina fills slower |
| **Ranger** | Focus: hits, more for those from far off and dash blows, and a little by itself in a fight. A hit taken costs some | Shot: one arrow, through all in its way | Volley: arrows fall on a long stretch of road, and nobody under them can strike | Rolls further, moves faster | Less health |
| **Cinderhand** | Heat: hits landed; it cools when he stops, but a full one stays | Brand: his next few hits burn | Pyre: a wall of fire along the road that stays and burns (Fire) | Finishers leave a little fire | Flasks heal less; his own Pyre burns him too |

- **The great one is worth the wait**, for every class. `mender`, who spends half a meter as soon as it is of any use, does worse over the five bosses than `learner`, who waits: by sixteen points in a hundred for a Ranger, by five to seven for the others.
- **Nothing is spent for nothing.** With nobody in sight an attacking spell is not cast, and somebody who holds Power beside a fallen friend raises him and casts nothing, unless it is a Dawnburst.
- **Squire is mild to the Cinderhand.** His own fire takes a point at a time there, and never the last. The small fires of his finishers never burn him, on any difficulty.
- **The player's colour stays his.** The cloak is green or rust whatever he is; a class is what he wears over it: a Warden's great shoulder of blue steel, a Ranger's hood, hide and quiver, a Cinderhand's coal-black mail and burning hand.
- Skarn, who is full of fire, takes little from it. Harrowroot's hollow takes more, but it is seldom open, and that is no easy fight for a Cinderhand.

### 11.4 Stage three: the Thornwood

It lies between the Barrow Moor and the Scorched Shore: the stages are now five, and the Shore and the Mountain are four and five. A wood grown over an old battlefield, black trunks, green lamps of rot, bones in the roots.

- **Enemies**, of wood, which takes more from Cut and from Fire and less from Crush:
  - **Twigling**: small, quick, in packs. Jumps on and holds; shaken off by any hit or a roll.
  - **Briar**: keeps away, throws thorns, and lays thorn patches that slow and prick.
  - **Stumpback**: stands in the scenery as a stump until someone is past it. Slow, heavy, hits hard, falls slowly. After the first one every stump is looked at twice, and most are stumps.
- Blackbones are here too, held up by the roots.
- The side place with the Reaper is here.

**The boss: Harrowroot, the Old Oak.** He fills the back of the screen and at first he does not move.

- His bark cannot be hurt. A blow on it clangs and says so.
- He attacks with **roots** that break out of the ground where a player stands (the ground cracks first), with a **bough** that comes down out of his crown and is dragged along one half of the road, and with **seed pods** he throws. Before the screen locks he is only an oak at the end of the road.
- **A pod that is hit flies back.** Three in the crack in his bark and he sags: the hollow in his trunk opens down to the ground and the green light in it can be hurt, for a while. A pod comes down slowly before whoever it was thrown at, wherever they go, lies there, and only then opens into a Twigling. A child mashing Hit near a pod sends it back, and is told afterwards what has happened: THE POD FLIES BACK! 2 MORE. A Dawnburst sends back every pod in it.
- **At half health he tears his roots out of the ground and walks.** Slowly, the whole screen shaking, on a low mat of many thin roots that creep one after another. A foot is a clod of the wood's floor that some of them still hold: no knees, and nothing like a hand. Now the hollow is open whenever he lifts a foot to stamp, and the pods still come.
- Nothing in him is any tree from a book or a film: no face in the bark, no arms that are arms. He is an oak with a hole in it and something green alive inside.
- **When he falls** nobody has felled him. The light goes up out of him, he puts his roots back in the ground where he stands, the black goes out of his bark, and he is an oak. The banner says **THE OAK SLEEPS**.
- **Gift: Root.** On the weapon that has it, a finisher (or the held blow, in the Hit hand) holds what it hits to the ground for a moment: not thrown back, not knocked down, open to the next cut, and hurt more by it. The dash blow and the last hit of a chain do it for less long, and the hits before that for a moment. A boss is only kept from walking, and hurt more too.

### 11.5 Rules

- Squire's promise holds: a child pressing only Hit, with the first two weapons and the Cleric, finishes all five stages. Nothing new has to be found, chosen or understood.
- A game saved before this still loads. Its stages, gifts and Sparks are kept, and the Thornwood is simply not done yet: CONTINUE goes on from the last Beacon, then to the Thornwood, and only then does the wheel turn.
- **No pair and no class is a trap, and none the only answer.** `learner` on Knight, at the first try, wins about 35 to 80 fights in a hundred against every boss with every pair and with every class.
- Still wanted, not planned: bosses that are hidden.
