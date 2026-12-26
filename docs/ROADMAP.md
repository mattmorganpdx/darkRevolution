# Roadmap

Work is tracked as GitHub issues. This file is the map; the issue tracker is the source of truth for status.

`main` deploys to https://mattmorganpdx.github.io/darkRevolution/ and is being played while the game is made. Every merge must leave it playable.

## M1: stage one (the Cinder Road)

The whole of GDD §10. All of it is merged with the playtest pass (#9). Now the build stops, and the first player says what he thinks. What he says decides M2.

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
| Last | Playtest pass | all | Bots and balance on both difficulties, the feel of each weapon, two players, every loose end, the browser run |

## After M1

Not planned yet, on purpose (GDD §7). Known to be wanted: more stages and weapons, more classes, something to spend Sparks on, further Revolutions, hidden and optional bosses.
