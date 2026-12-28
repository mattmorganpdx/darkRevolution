# Dark Revolution

A dark-fantasy beat 'em up for one or two players, by keyboard, gamepad, or touch on a phone or tablet. Designed with a young player.

**Play it: https://mattmorganpdx.github.io/darkRevolution/**

You are an elf with two hands: one for quick hits, one for big ones. Put a weapon in each. You begin with a sword, a spear and a Twinhead (an axe on one side, a hammer on the other), and three more are hidden off the road. Be a Cleric, a Warden, a Ranger or a Cinderhand. Walk the road, fight what stands on it, light the Beacons, and bring down the five who stand at the ends of it. Each of them leaves a gift for one of your weapons.

![The title](docs/screens/title.png)
![The burned mill](docs/screens/cinder-road-5-mill.png)
![Grusk's axe comes down](docs/screens/grusk-chop.png)

## The five stages

| | | At its end |
|---|---|---|
| ![](docs/screens/cinder-road-3-well.png) | **The Cinder Road.** A burned village at dusk. Knifers, Blades, and bones that get up again | Grusk the Toll-Taker, and his axe |
| ![](docs/screens/moor-5-barrows.png) | **The Barrow Moor.** Night, mist and standing stones. Arrows and long pikes | Varn the Barrow Rider. Nothing hurts him in the saddle: stand before a stone |
| ![](docs/screens/wood-6-deep.png) | **The Thornwood.** A wood grown over an old battlefield. Things that jump on you, things that throw thorns, and stumps that are not stumps | Harrowroot, the Old Oak. Hit his pods back at him |
| ![](docs/screens/shore-5-flats.png) | **The Scorched Shore.** Black sand and red fire. Something very large walks behind the smoke | Skarn, the Walking Mountain. Work the foot that burns |
| ![](docs/screens/mountain-6-fight.png) | **Inside the Mountain.** Down his throat, to a heart that beats | The Marrow King. Cut his reins |

Then the wheel turns, and the road begins again, harder, with your gifts in hand. The game remembers how far you came: **CONTINUE** goes on from the last Beacon, and the title lists the stages you have reached.

## How to play

Walk, and five buttons: **Hit**, **Big**, **Roll**, and now and then a spell or a drink. A child who only ever presses Hit can finish the game on Squire.

| | Player 1, or alone | Player 2, or alone | Gamepad |
|---|---|---|---|
| Move | W A S D | Arrows | Stick or D-pad |
| Hit (the sword) | F | K | X |
| Big (the Twinhead) | G | L | Y |
| Roll | H | ; | A |
| Power (your spells) | T | O | B |
| Drink | Y | P | LT or RT |
| Pause | Esc | Esc | Start |

**On a phone or a tablet:** hold it on its side. The left thumb walks: the stick comes to wherever the thumb lands. On the right are HIT, BIG, ROLL, POWER and DRINK. To end your cuts with a big blow, slide from HIT to BIG. In the menus, touch what you want. On an iPhone, use Share, then *Add to Home Screen*, to play without the browser's bars. A second player needs a gamepad or a keyboard.

![On a phone](docs/screens/phone-notch-hud.png)

Alone, both sets of keys work, and Space rolls too. In the menus: arrows, Enter and Esc.

- **Two players:** choose 2 PLAYERS on the title, or press Enter on the road to bring in a friend. They can leave from the pause.
- **Quick cuts build, a big blow ends.** Hit, Hit, Hit, Big is the hammer slam: it breaks a guard, and bones it breaks stay down. Big after one or two cuts is the axe sweep, for a crowd. Hit again as it lands, and the sword is back.
- **Roll, then Hit** is a dash blow. **Hold Hit** to draw back, and let go for a strong one. With the sword that is a spin, with the spear a long thrust through everybody in a line.
- **Hit and Big are your two hands.** Where a stage begins, and by every Beacon that burns, there is a rack: press Power beside it, and put any weapon in either hand. Each does something else there.
- **Three more weapons lie off the road.** Follow the small light, and walk up into where it goes. What you find is yours in every later game.
- **Sparks** go with you from stage to stage. At a rack they temper a weapon: a little more harm, three times.
- **A flash and a horn** mean that a blow is coming. Roll.
- **What are you?** A **Cleric** heals, a **Warden** stands fast behind stone, a **Ranger** keeps away and shoots, a **Cinderhand** burns things, himself too. Choose with your name, or change at the rack where a stage begins.
- **Power casts what is ready:** a small spell from half a bar, a great one from a full bar. The great one is worth the wait.
- **A fallen friend:** stand beside them and hold Power.
- **A gift** from every boss goes to one weapon, for good.
- **Squire** is for a first game: you get up where you fall, three times. **Knight** sends you back to the Beacon, and your Sparks stay where you fell.

![Two players](docs/screens/cinder-road-1-two.png)

## For whoever works on it

`pnpm install`, then `pnpm dev`. The rest is in [CLAUDE.md](CLAUDE.md).

- Design: [docs/GDD.md](docs/GDD.md)
- Plan: [docs/ROADMAP.md](docs/ROADMAP.md)
- The whole game with a parent and a child: [docs/PLAY_CHECK.md](docs/PLAY_CHECK.md)
