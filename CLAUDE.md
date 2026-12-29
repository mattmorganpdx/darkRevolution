# Dark Revolution

A dark-fantasy beat 'em up in the browser, for keyboard, gamepad and touch, one or two players. Read `docs/GDD.md` (design; §11 wins where it disagrees with an earlier section) and `docs/ROADMAP.md` (milestones) before changing anything. `docs/BUILDING.md` says what stages, bosses, weapons, classes and gifts are built from and how to use each piece.

## Commands

- `pnpm dev`: dev server
- `pnpm check`: typecheck, tests, build, download budget. Must pass before a PR.
- `pnpm test`: vitest only
- `pnpm shot`: pictures of every scene in `src/testing/scenes`, into `shots/`. `pnpm shot fight --debug`, or `--query 'start&seed=3' --keys KeyD --seconds 4`
- `?scene=gallery` in the dev server: every figure and animation, step by step, with hit boxes. Its keys are at the top of `src/testing/scenes/gallery.ts`
- `pnpm e2e`: the built game played by keyboard in headless Chrome. `whole-squire`, `whole-knight`, `whole-squire-two` and `whole-knight-two` go from the title to the results and round again, and leave a picture of every screen, part and fight in `shots/whole/`. `whole-classes` does it with each class. `saga-keys`, `saga-touch` and `saga-two` play every stage from the title to the wheel (keyboard, touch, two players); they are long and not in CI
- `pnpm balance`: bots play the stage in Node. `--bot`, `--stage`, `--difficulty`, `--players`, `--games`, `--seed`, `--tries`. `--foes knifer,blade` plays one fight on an empty screen instead. `--beacon gate --tries 0` plays the boss alone. `--bot learner+child` is a bot for each player. `--table` prints every bot, both difficulties and one and two players as Markdown (ten minutes at 200 games; name some with `--bot a,b`). `--hands spear,twinhead` (Hit hand first) and `--pairs` choose weapons, `--class` and `--classes` the class, `--side ID` plays a place off the road, `--revolution N` and `--gifts sword:toll` set the turn of the wheel and gifts, `--road` walks the stages in a row
- `pnpm speed`: how long a frame takes in the largest fights. `--slow 4` for a processor four times slower, `--phone notch` for a phone's picture. Measure on a quiet machine
- `pnpm icons`: draws the phone home-screen icons into `public/`, from the game's own picture of the elf
- `pnpm audio-check`: renders every sound, the music and a fight of twelve in headless Chrome, and fails if anything clips, is silent, or is lost under the music. `--only swish`, `--wav DIR` to listen
- `pnpm shot strip-hammer`: a blow as frames of a film. All of them are in `src/testing/scenes/strips.ts`
- `pnpm harm`: how long each attack takes, and the harm a second of each weapon and bot against straw dummies

Switches in the address (`src/core/flags.ts`), in the dev server and the built game: `?stage=ID`, `?seed=N`, `?difficulty=ID`, `?players=2`, `?start` (past the menus), `?debug` (hit and hurt boxes), `?scene=ID` (a named state, held still; `&live` lets it go on), `?probe` (`window.darkRevolution()` gives a copy of the state), `?hands=spear,twinhead`, `?class=ID`, `?gifts=sword:toll`, `?revolution=N`, `?all` (unfinished stages are offered too). With `?start`, `?stage` or any of the last five, how far one has come is not saved.

## Where to add things

Each is a file, and a line in the `index.ts` beside it:

| Thing | Where |
|---|---|
| Weapon, enemy, class, stage | `src/data/weapons`, `fighters`, `classes`, `stages`. Attacks are found through their weapon or fighter |
| What a fighter does in an action (roll, guard, pile) | `src/sim/actions`. What a button begins is in `src/sim/commands.ts` |
| A class: its meter, lesser and great spell, knack and cost | `src/data/classes`; what a spell does in `src/sim/powers`, how a meter fills in `src/sim/meters` |
| A weapon's Hit set and Big set, a gift, a missile, a ground patch, a place off the road, a giant, touch | `docs/BUILDING.md` has a section for each |
| A rule over the whole road (combo, falling, encounters) | `src/sim/systems`. They run in the order listed |
| An enemy's mind | `src/sim/ai` |
| A rig, a backdrop, an effect | `src/render/rig`, `backdrop`, `fx`. Poses are in `rig/moves`, weapons in `rig/weapons.ts` |
| Something to break | `src/data/things`, and its picture in `src/render/props/things.ts` |
| A screen, a bot | `src/ui/screens`, `src/bots` |
| A sound | `src/audio/cues.ts`: a line for every event, null if it is silent on purpose. Weapons are in `strikes.ts`, music in `music.ts` and `phrases.ts` |
| Something to see or hear that no event says (a footfall, a weapon coming round) | `src/watch.ts` |
| How large an attack looks and sounds | Nowhere: `src/data/blows.ts` reads it from the attack's harm and wind-up |
| A number the HUD or the results show | `src/ui/readout.ts`, the one place the screens read the sim from |
| A state to take a picture of | `src/testing/scenes` |

Sim tests use `src/sim/test-kit.ts` on the empty `yard` stage. What is only a stand-in says `PLACEHOLDER`: there is none now, and none should be merged without saying so.

## Balance

- Hold it to the bots, not to a feeling: `child` for the first player on Squire, `learner` for a grown-up on Knight, `masher` as the floor. `src/bots/fights.test.ts` keeps the promises of GDD §10 and §11.5.
- Levers, in the order to reach for them: a spawn's `more` (`src/data/types.ts`: comes on Squire, or for two), an encounter's `attackers` and `knits`, then the difficulty's own numbers, then a weapon or an enemy. A weapon or an enemy moves everything.
- Bots play perfectly in ways people do not (they never look away and never misread a key), and never dawdle. A real first game is longer and harder than the table.

## Rules

- All content is original. Never use names, characters, level layouts, music or art from existing games. Use the vocabulary in GDD §2. If a name or a line reminds you of a game, change it.
- No gore. Bones scatter, monsters fall. Text is short and plain enough for a nine-year-old to read aloud.
- `src/sim`, `src/data` and `src/bots` are pure: no DOM, no `window`, no `Date`, no `Math.random`. Randomness comes from `src/core/rng.ts`. They are unit-tested in Node.
- The sim steps 60 times a second. One input frame per player goes in, the state is mutated, a list of events comes out. `src/render`, `src/ui` and `src/audio` read state and events and never mutate sim state.
- All text is drawn on the canvas with `src/render/font.ts`, and large words with `src/render/forge.ts`. No DOM text over the picture.
- Sim state must be plain JSON: no classes, Maps, Sets or functions.
- Enemies and bots produce the same input frames a player does, or call the same actions. Nothing may reach round the fighter's own rules.
- What an attack hits is data in `src/data` (steps and boxes). Poses in `src/render` are drawn to match; they never decide a hit.
- Units: one unit is one pixel of the 480×270 picture. x along the road to the right, z across it away from the viewer, y up. Time is in steps (60 a second).
- Nothing assumes one player. Anything about "the player" takes a player index.
- No runtime dependencies. No asset downloads: art is drawn on canvas, audio is synthesized.
- Numbers to tune live in tables in `src/data`, not scattered through logic.
- Cross-module contracts live in each module's `types.ts`. Changing one is allowed when the issue needs it, but say so in the PR description: other work depends on them.
- `main` is deployed and is being played. Never merge something that leaves the game unplayable.

## Workflow

One GitHub issue per branch per PR. Stay inside the modules the issue names; if you must touch another, keep it small and say so. PR body: what changed, how you verified it, anything you were unsure about, `Closes #N`. Commit screenshots of anything visual to `docs/screens/`.
