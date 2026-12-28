# Roadmap

Work is tracked as GitHub issues. This file is the map; the issue tracker is the source of truth for status.

`main` deploys to https://mattmorganpdx.github.io/darkRevolution/ and is being played while the game is made. Every merge must leave it playable.

## M1: stage one (the Cinder Road)

The whole of GDD §10. All of it is merged with the playtest pass (#9). Its first players' notes decided M2.

It goes foundation, then features side by side, then a playtest pass.

| Step | Issue | Modules | What |
|---|---|---|---|
| Foundation | Walking skeleton and contracts | all | Toolchain, CI, deploy. The loop, input for two players, the simulation's types, a fighter who can walk, hit and be hit, drawn as boxes on a flat road. Every module exists with its contract |
| Side by side | The elf's fight | `sim/`, `data/weapons`, `data/classes` | Three weapons, chains, heavies, swap strikes, stamina, roll, poise, kinds of harm, combo, Faith and Dawnburst, flasks |
| | Blackbones | `sim/ai`, `data/enemies` | Knifer, Blade, guard, bone piles, taking turns, wind-ups |
| | Figures | `render/` | The rig, the elf with each weapon, Blackbones, the weapons themselves, poses for every attack |
| | The Cinder Road | `sim/stage`, `data/stages`, `render/backdrop` | The stage, encounters and screen locks, things to break, pickups, Beacons, falling and Sparks on both difficulties, the backdrop |
| | Screens and HUD | `ui/`, `core/` | Title, name, class, difficulty, HUD, pause, the fall, results, a second player joining, saving, options |
| Then | Grusk | `sim/`, `data/`, `render/` | The boss, his guard, his two phases, his rig |
| | Hits and sound | `render/fx`, `audio/` | Hitstop, shake, sparks and bone, every sound, the road's music and the boss's |
| | Phones and tablets | Touch controls for one player, every screen by touch, a picture that fits, speed on a phone. Touches input and screens only, so it is built beside the stages |
| Last | Playtest pass | all | Bots and balance on both difficulties, the feel of each weapon, two players, every loose end, the browser run |

## M2: the whole game

GDD §7. Stage one was played and liked; its first player asked for a boss on a horse, a colossus with fire from the sky, a monster to walk inside, and a gift from every boss. Stages land on `main` one at a time and can be played as they do. A stage that is not finished is not offered in the game; `?stage=ID` still reaches it.

What the new stages are built from, and how to use each piece, is in `docs/BUILDING.md`.

| Step | Issue | What |
|---|---|---|
| Foundation | Stages in a row, gifts, and what the new stages stand on | Stage after stage, saving and CONTINUE, the stage list, the gift screen and Grusk's gift, Revolutions. New contracts: things that fly, ground that burns, rocks that stop a fighter, bosses made of parts, a stage that ends by walking out |
| Side by side | The Barrow Moor | Stage two's road, Bowman, Pikeman, backdrop, music |
| | Varn the Barrow Rider | The boss on a horse, the stones, his gift |
| | The Scorched Shore | Stage three's road, Emberlings, the Brute, fire from the sky |
| | Skarn, the Walking Mountain | The colossus, his fall, the walk into his mouth, his gift |
| | Inside the Mountain | Stage four's road, Marrowbound, the furnace |
| | The Marrow King | The last boss, the reins, the ending, his gift |
| | Phones and tablets | Touch controls for one player, every screen by touch, a picture that fits, speed on a phone. Touches input and screens only, so it is built beside the stages |
| Then | The fight on two buttons | The swap is gone: Hit is the sword, Big the Twinhead, and the spear what Hit does out of a roll or when it is held |
| Last | Playtest pass | The whole game by bots and in a browser, both difficulties, one and two players, on a phone, the worth of every gift, the Second Revolution, every loose end |

## M3: two hands, the armoury, the classes, the Thornwood

GDD §11. The whole game was finished and liked; its players missed the spear, wanted more to choose, and asked for a stage of trees.

| Step | Issue | What |
|---|---|---|
| Foundation | Two hands | Any weapon in either hand, the rack, the three weapons in both hands, the class and stage plumbing the rest stands on |
| Side by side | The Thornwood | Stage three's road, Twigling, Briar, Stumpback, backdrop, music |
| | Harrowroot | The tree boss, his pods, his walk, his gift |
| Then | Weapons to find | Fangs, Reaper, Chainstar, the side places, tempering with Sparks |
| | Classes | Warden, Ranger, Cinderhand, lesser and great spells |
| Last | Playtest pass | Every pair of weapons and every class by bots, five stages, both difficulties, one and two players |

All of it is merged with the playtest pass (#44).

## After M3

Wanted, not planned: hidden bosses.
