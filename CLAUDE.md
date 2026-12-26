# Dark Revolution

A dark-fantasy beat 'em up in the browser, for the keyboard, one or two players. Read `docs/GDD.md` (design) and `docs/ROADMAP.md` (milestones) before changing anything.

## Commands

- `pnpm dev`: dev server
- `pnpm check`: typecheck, tests, build, download budget. Must pass before a PR.
- `pnpm test`: vitest only
- `pnpm shot`: screenshots of the built game in headless Chrome
- `pnpm e2e`: the built game played by keyboard in headless Chrome
- `pnpm balance`: bots play the stage in Node

## Rules

- All content is original. Never use names, characters, level layouts, music or art from existing games. Use the vocabulary in GDD §2. If a name or a line reminds you of a game, change it.
- No gore. Bones scatter, monsters fall. Text is short and plain enough for a nine-year-old to read aloud.
- `src/sim`, `src/data` and `src/bots` are pure: no DOM, no `window`, no `Date`, no `Math.random`. Randomness comes from `src/core/rng.ts`. They are unit-tested in Node.
- The sim steps 60 times a second. One input frame per player goes in, the state is mutated, a list of events comes out. `src/render`, `src/ui` and `src/audio` read state and events and never mutate sim state.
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
