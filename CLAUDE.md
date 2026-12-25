# CLAUDE.md

Lovecraftian open-world soulslike in retro 3D. **Spec: `docs/SPEC.md`.** At session start read it and this file, then do only the
phase named in the message. Log judgment calls in `docs/DECISIONS.md` (append at its end; read only the sections that bear on the
work: it is long). Where things live: **`docs/MAP.md`** (every folder and file by what it does; grep it, do not read it whole). Every
command and tool with its options: **`docs/TOOLS.md`**. What may be an asset file: **`docs/ASSETS.md`**.
The adversaries are 3D models (2026-11-29; all of them approved by the author on 2026-12-24, so the game draws them): the brief, the
formats, the treatments table and each creature's sheet are `docs/CREATURE_MODELS.md`; read it before any work on a creature's picture
or blows.

## Commands (the everyday; the rest in docs/TOOLS.md)
- `npm run dev`: the game (title, then the open world, saved to localStorage). URL flags: `?fresh` (new game, no title), `?demo`,
  `?arena` (combat arena), `?bestiary` (every roster entity, click to fight), `?spawn=<id>[&variant=eldritch|boss]`, `?models=off`
  (the creatures drawn as their sprites again; `=bilinear` filters the models' textures), `?look`, `?perf` (F3 anywhere), `?bench`, `?trailer`, `?edit`
  (the world editor, dev only), `?debug` (sliders, and `window.game`/`world`/`audio`/`pipeline`/`camera`/`settings`...).
- `npm run check`: typecheck (the game and its shell) + the everyday Vitest set. **Must pass before every commit.** `npm run audit`:
  the slow tests (soak, bots, walks, the horrors' bands): left to GitHub, which runs
  them on every pull request and on `main` (see the rule on long checks), but for the numbers they write. `npm run check:all`: both
  (CI). `npm run check:demo`: the demo build's tests.
- `node tools/bands.mjs [id ...] [--foes]`: how hard each horror or ordinary enemy is to three players (docs/REBALANCE.md); `--write` rewrites
  `docs/BALANCE.md` and `src/data/bossStanding.ts`: run it after any change to a horror's numbers or blows.
- `npm run build` / `build:demo`; `npm run desktop` (the Electron shell); `npm run package[:win|:linux|:mac]`, `npm run smoke`
  (docs/RELEASE.md, docs/STEAM.md).
- The creatures' models (docs/CREATURE_MODELS.md; `pip install bpy numpy pillow scipy`, Python 3.13):
  `node tools/creatures/export_data.mjs <id>`, then `python3 -I tools/creatures/build.py <id> [--redo mesh,paint,clips|all]`
  (stops in seconds on a broken seam, `seams.py`; the self-hit pass is kept per clip, `clipcache.py`), then
  `python3 -I tools/creatures/check.py <id>` and `npm run check`. Photographs in the game:
  `PLAYWRIGHT_MODULE=… node tools/creature_shots.mjs <out> <id> blockout|turn|clip|video|strike|cut ...` (`npm run dev` running).
- Python tools that read downloads run with `-I`. Every other tool (art, sound, music, flora, monuments, dungeons, towns, the
  store's pictures, the world editor's file): docs/TOOLS.md.

## Rules (spec §0, condensed)
- Do only the requested phase; never scaffold later ones. Plan in ≤15 lines, then execute without asking.
- Ambiguity: pick the simplest option that fits the spec, log one line in `docs/DECISIONS.md`, keep going.
- No file dumps or large diffs in chat. End each phase with a ≤10-line summary and a git commit.
- Surgical edits. One responsibility to a file: split a file when it does two jobs, not at a line count (2026-12-12: no limit on a
  file's length). Never pack several statements onto a line to save lines.
- Verify with `npm run check` and read only the failing output. Never open `node_modules/` or `dist/`.
- Long checks (2026-12-23, asked for: skip the unnecessary ones): no `npm run audit` or `npm run check:all` by hand, no waiting
  for GitHub's `validate` before a merge the user has asked for, no full run again after a small change. What stays: the
  typechecks, one `npm run check` before a commit, and after a small change on top of it the tests that cover it (an audit among
  them runs alone: `npx vitest run --mode audit tests/<name>.test.ts`). No test is skipped or disabled in the code, and what
  `validate` finds afterwards is still mended. This is no go-ahead to merge: that is the user's.
- Assets (2026-12-12, asked for: the rule 'no asset files' was taken out): a thing may be made in code or brought in as a file,
  whichever makes it best; what is brought in is credited with its licence where it lies, and nothing ships whose licence forbids it
  (the licence audits stay). What is in the game so far: `docs/ASSETS.md`.
- Creatures are data, not classes (of whatever length they need); boss phase scripts are data too.
- No budgets (2026-12-12, asked for): nothing caps what may be authored, no faces, triangles, particles, draw calls, file sizes
  or lines, and no test may hold such a cap. Make the thing as good as it can be, then measure how it runs (F3, `?perf`,
  `?bench`, `tools/boss_shots.mjs --info`) and say what it costs. The engine's own numbers (`WORLD.maxActive`, the particle
  pools, the crowd's thinning, the slicer) are tunables, not rules; the audits of correctness (holes, depth fights, colliders,
  licences, the demo's leak check) stay.
- Deps (2026-12-12, asked for: no asking first): add what the work needs, and say in `docs/DECISIONS.md` what was added and why.
  So far: `three` (+ `@types/three`), `typescript`, `vite`, `vitest`, `electron` (the desktop shell, playtest round 11),
  `gamepad-node` (the shell's controllers over SDL2, round 36), `steamworks.js` (the shell's Steam: achievements, overlay; round
  47), `electron-builder` (packaging, round 47).
- Simulation code (`src/systems`: combat, stamina, sanity, AI, registry, streaming math) must not import Three.js.
- Nothing is out of scope by rule (2026-12-12, asked for: the list was taken out): online play and mobile are not built yet, and may be
  when the work calls for them (local co-op is in: docs/COOP.md; the adversaries, the investigator, the people and the horse are skinned
  on skeletons in the game's own shaders: the small lives and the props stay rigid parts).
- New work adds its line to `docs/MAP.md` (where it lives) and `docs/TOOLS.md` (a new command), not to this file.

## Conventions
- Sim: fixed system order in `stepGame`; moves are 60 Hz frame windows `[from, to)`; yaw 0 faces +z, right = (−cos, sin).
- Colours are display sRGB end to end (`ColorManagement` off); every material is a `ShaderMaterial`.
- World materials share one uniform set (`worldUniforms`). FX flow: `FxState → computeFx() → update*Uniforms()`.
- Sanity FX are `[calm, mad]` ramps in `tuning.ts`, blended by stress = min(1 − sanity/100, fx cap); hooks listen to `SanityBandChanged`/`InsightChanged`.
- New creature: its id in `roster.ts` + an entry in its tier file (a `voice`, or its tier's); `npm run check` runs `validateRegistry()`.
- New realm: its look in `data/looks.ts` (its grade, accents, mist, sky, light and far colours); `npm run check` makes no two realms grade alike and keeps every colour that lights or fills the scene from reading as an anomaly hue.
- Tunable numbers live in `src/data` (`tuning.ts` re-exports `bossTuning`, `playTuning`, `lifeTuning`, `fxTuning`); a boss's blows
  are its own (`data/bossMoves*.ts`), a standard enemy's in `data/foeMoves*.ts`.
