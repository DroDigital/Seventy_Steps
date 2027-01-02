# CLAUDE.md

Seventy Steps: a Lovecraftian open-world soulslike in retro 3D (TypeScript, Three.js, Vite; Electron for Steam and itch.io).

**The aim is the best game this can be.** No rule here is meant to save effort or tokens. The author, who writes to you, comes first:
where a line about how to work stands in the way of a better result, do the better thing and say so.

## Taking a request
- **Read it at full width.** "Make the portals better" means every portal, and all of it: look, motion, sound, how it plays. One example the
  author gives stands for every place with the same fault: mend the cause, then check the other places. An exact request ("make this red")
  stays exactly that; a named phase of a plan in the docs is that phase, done whole.
- **Plan in full before building.** No plan has a cap on its length. Work out what is really wrong and why, every place it touches, the ways
  it could be done and why the best one wins, how the finished thing looks, moves and sounds, and how you will check it. For large work write
  the plan down in the subject's doc, and change it when what you find says so. Then carry it out without waiting for approval, also where a
  skill says to wait.
- **Where the message leaves a choice open, take what makes the better game**, not what is simplest or quickest to build.
- **Change as much as the result needs.** If the cause lies deeper (a shader, the lighting, a builder, the shape of the data), rework it there.
  Leave unrelated things alone, and name what you noticed.
- **Do all of it.** Never hand over a first version and name the better one as future work. Say plainly what truly cannot be done here, and what it
  would take.
- **Ask only what is the author's to decide:** a merge, a release, paid credits past what a doc allows, a change to the lore's words, replacing
  something they said they like.
- **When sources disagree:** the author's message, then their newest quoted words in the docs, then this file, then `docs/SPEC.md` (the design:
  read the section your work touches) and the rest. The spec's numbers are where the game began, not a ceiling. Correct a stale line as you pass.

## Before changing something
- `grep -n "<subject>" docs/DECISIONS.md` (2 MB: never read it whole): what the author asked for, liked, disliked and had put back. Do not bring
  back what they rejected, and do not mend one complaint into its opposite (too dark into too bright).
- `grep -n "<name>" docs/MAP.md`: where it lives. Then the subject's own doc, from the table below.
- Other sessions work on this repository at the same time. Before large work, see what they are changing (the open pull requests, the running
  sessions, `git fetch && git branch -r --sort=-committerdate | head`), so that no two build the same thing or rewrite the same files unawares.
- Photograph it as it is now, from the views you will use afterwards. An edit reloads the page and spoils a picture being taken (or a check being
  run): take the "before" from a copy, as shown under the table.
- For a new look, start from the tale's own words and real references (period photographs, films, the best games of the kind), not from memory.
- Use whatever makes the best thing: code, Blender, Tripo, ElevenLabs, free sources. Write a generator's prompt in full from those words and
  references, look at or measure what comes back, and better the prompt rather than settle for the first result.

## Done means
`npm run check` says that nothing broke. It cannot say whether the game looks, moves, sounds or plays better: that takes the running game.
1. **Seen in the game**, from the same views before and after. Open every picture, list what is wrong, fix it, photograph again: three rounds at
   least for anything new the player sees. Motion needs a row of frames or a video, not one still.
2. **Better than what it replaces, side by side.** If it is not, the old one stays, and you say so.
3. **Where two things pull apart, in this order** (the author's for the creatures, held for everything): fair, readable play; the tale's words;
   how it reads at the game's resolution (640×360 by default); detail.
4. **Only this game's.** It has failed, even if it all works, if it could be any other game's, if it looks like another artist's work than what
   stands beside it, if a fight stops being fair, if the frame rate drops, or if the lore had to change.
5. `npm run check` passes.

## When you finish
- `docs/DECISIONS.md`, at its end: the date, the author's words, what you chose and why, what you measured, what fell short.
- `CHANGELOG.md`, under Unreleased: what a player would notice, in a player's words.
- A new file gets a line in `docs/MAP.md`, a new command one in `docs/TOOLS.md`: neither goes here.
- Commit, and merge `main` before you push. Where `docs/DECISIONS.md` clashes keep both entries. What a tool wrote (a `.s7m` model,
  `docs/BALANCE.md`, `bossStanding.ts`) cannot be merged by hand: take `main`'s and run your tool again on it.
- **Tell the author in plain words, as long as it needs:** what is different in the game, with the before and after pictures; how you checked it;
  what fell short; what you could not judge here (sound by ear, feel in the hand, frame rate on a real graphics card); what to look at first. No
  file dumps or long diffs.

## The author's standing rules (a date marks their word: only they change these)
- **No budgets or ceilings** (2026-12-12, 2026-12-19): nothing caps faces, triangles, particles, draw calls, file sizes or lines, and no test may
  hold such a cap. Make the thing as good as it can be, then measure how it runs (F3, `?perf`, `?bench`, `boss_shots --info`) and say what it
  costs. The engine's own numbers (`WORLD.maxActive`, the particle pools, the crowd's thinning, the slicer) are tunables, not rules. The audits of
  correctness stay: holes, depth fights, colliders, licences, the demo's leak check.
- **Assets** (2026-12-12): made in code or brought in as a file, whichever makes it best. What is brought in is credited with its licence where it
  lies, and nothing ships whose licence forbids it (`docs/ASSETS.md`).
- **Dependencies** (2026-12-12): add what the work needs without asking, and say in `docs/DECISIONS.md` what and why.
- **Nothing is out of scope by rule** (2026-12-12): online play and mobile are not built yet, and may be when the work calls for them. Local co-op is in
  (`docs/COOP.md`).
- **Files** (2026-12-12): no limit on a file's length. One responsibility to a file: split it when it does two jobs. Never pack several statements
  onto a line to save lines (2026-12-09).
- **Long checks** (2026-12-23): `npm run check` once before a commit; after a small change on top of it, the typechecks and the tests that cover
  it. No `npm run audit` or `npm run check:all` by hand: GitHub's `validate` job runs them on every pull request and on `main`, and what it finds
  is still mended. No waiting for it before a merge the author has asked for. No test is skipped or disabled in the code.
- **Merging is the author's call**: never unasked.
- **No animation ever looks stiff** (2026-12-20): the whole body carries a move, its parts start and settle at different times, and the hands face
  what they do.
- **A model from Tripo wears Tripo's own textures** (2026-12-24, 2026-12-27): not baked, not painted over, their highlights left in, the parts of one
  body matched in colour. Optimise only where it is needed: the game's retro filter does the rest.

## What to read, and how to see it
| Subject | Read first (`docs/*.md`) | See it with (`tools/*.mjs`) |
|---|---|---|
| Light, sky, weather, ground, plants, water | ATMOSPHERE, SURFACE_DETAIL and SURFACE_MAPS (textures), FLORA, WATER, RAIN | `ground_shots`, `flora_shots`, `water_shots`, `rain_shots` |
| The horizon, what is seen on the sea and in it | HORIZON | `horizon_shots`, `far_studio` |
| Dungeons, boss halls | LEVEL_DESIGN, DUNGEON_MODELS | `room_shots`, `shell_shots`; `dungeon_map` prints the plan |
| The open bosses' arenas | BOSS_PLACES, GATES | `boss_shots` (`--info` counts draws and triangles) |
| Towns, monuments, points of interest, portals | TOWNS, MONUMENTS, POI_SCENES, PORTALS | `town_shots`, `monument_shots`, `poi_studio`, `gate_studio`, `gate_shots` |
| Creatures: body, look, movement | CREATURE_MODELS (its Brief: `grep -n "^## Brief"`), `creature_models/<id>`, BOSS_WEIGHT, EYES | `creature_shots`, `eye_shots` |
| Blows, effects, changes of phase | FX_FIDELITY, ATTACK_FX, PHASE_CHANGES | `fx_shots`, `shot_forms`, `phase_shots`, `moment_shots` |
| How hard a fight is | REBALANCE, NGPLUS | `bands` |
| The investigator, the people, the mounts | PLAYER, FIGURE_MODELS, MOUNTS | `player_shots`, `mount_shots` |
| The films: the opening, and what follows an ending | DECISIONS (`grep -n "filmed\|^### .*film"`), MAP (`render/film`) | `film_shots` (stills), `film_close` (near by), `film_motion` and `film_clips` (what is jerked, what goes through what) |
| HUD, menus, maps, words on screen | UI_REVIEW (its last section), LOCALIZATION | `hud_shots`, `menu_shots` (`--check` finds text cut off, too small or hard to read) |
| Sound, music, voices | SOUND, VOICES | `python3 tools/audio_levels.py` after adding or changing a recording |
| Store, demo, release | RELEASE, STEAM, DEMO_BUILD | `scene_shots`, `store_shots` |

```bash
npm run dev & sleep 3   # menu_shots alone needs no server
export PLAYWRIGHT_MODULE="$(node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"   # the cloud container's Playwright
node tools/room_shots.mjs <out dir> --quick --views in,high witch_house/boss                  # <out dir>: outside the repository
# the game as it was, to photograph while you work (--url http://localhost:5174); afterwards: git worktree remove --force ../before
git worktree add --detach ../before "$(git merge-base HEAD origin/main)" && (cd ../before && npm ci && npm run dev -- --port 5174) &
```
Each tool's usage is at the top of its file. The first picture takes a minute or two (it is drawn in software), the next ones seconds: ask for
several views in one run. `--bright` and `--gain` are for seeing form, never for judging light.

## Commands (all of them: `docs/TOOLS.md`)
```bash
npm ci                                             # first: a fresh checkout has no node_modules
npm run dev                                        # the game, at http://localhost:5173
npm run check                                      # the typechecks and the everyday tests: must pass before every commit. 25 to 30 minutes in the
                                                   # cloud container: in the background with an hour's limit, or it is cut off with no result
npx tsc --noEmit && npm run check:shell            # the typechecks alone
npx vitest run tests/<name>.test.ts                # one test file
npx vitest run --mode audit tests/<name>.test.ts   # one of the slow audits
npm run check:demo                                 # the demo build's tests
npm run build                                      # and build:demo, desktop, package[:win|:linux|:mac], smoke: docs/RELEASE.md, docs/STEAM.md
node tools/bands.mjs [id ...] [--foes]             # how hard each horror or ordinary enemy is to three kinds of player
node tools/bands.mjs --write                       # after any change to a horror's numbers or blows: docs/BALANCE.md, src/data/bossStanding.ts
```
- The game's URL flags: `?fresh` (new game, no title), `?demo`, `?arena`, `?bestiary` (click one to fight it), `?spawn=<id>[&variant=eldritch|boss]`,
  `?models=off` (the creatures as their old sprites), `?look`, `?perf` (F3 anywhere), `?bench`, `?trailer`, `?edit` (the world editor), `?debug`
  (sliders, and `window.game`, `world`, `audio`, `pipeline`, `camera`, `settings`).
- A creature's model (`pip install bpy numpy pillow scipy`, Python 3.13): `node tools/creatures/export_data.mjs <id>`, then
  `python3 -I tools/creatures/build.py <id> [--redo mesh,paint,clips|all]`, `node tools/creatures/hurt_bake.mjs <id>`,
  `python3 -I tools/creatures/check.py <id>` and `npm run check`.
- Python tools that read downloads run with `-I`.

## Where things live
`src/core` loop, entities, events, input, languages · `src/systems` the simulation · `src/data` creatures, blows, places, looks, words and every
tunable number · `src/world` terrain, towns, dungeons, arenas · `src/render` pipeline, shaders, models, effects and, in `render/audio`, sound ·
`src/ui` HUD, menus, map · `src/editor` the world editor · `desktop` the Electron shell · `tools` bakers, measures, photographs · `public` models,
sound, music, voices, fonts · `tests`

## The engine's rules and traps (most are held by a test)
- `src/systems`, `src/core` and `src/data` never import Three.js.
- The simulation runs at a fixed 60 Hz. The order of the systems in `stepGame` is pinned: change it only on purpose. Moves are frame windows
  `[from, to)`. Yaw 0 faces +z, right = (−cos, sin).
- Colours are display sRGB end to end (`ColorManagement` off). The world's materials are `ShaderMaterial`s on one uniform set (`worldUniforms`).
  Effects flow `FxState → computeFx() → update*Uniforms()`.
- The picture's alpha says what each pixel is: never `THREE.AdditiveBlending`, but `ADDED` (`render/blend.ts`). No `packUnorm2x16` or its kin in a
  shader: some Macs return nothing.
- What a failing mind does to the picture is a `[calm, mad]` ramp in `src/data`, blended by stress = min(1 − sanity/100, the cap in settings); hooks
  listen to `SanityBandChanged` and `InsightChanged`.
- Tunable numbers live in `src/data` (`tuning.ts` re-exports the other tuning files). A boss's blows are its own (`bossMoves*.ts`), an ordinary
  enemy's are in `foeMoves*.ts`.
- Creatures and boss scripts are data, not classes, of whatever length they need. A new creature: its id in `roster.ts` and an entry in its tier file
  (a `voice`, or its tier's); `npm run check` runs `validateRegistry()`.
- A new realm: its look in `data/looks.ts` (grade, accents, mist, sky, light, far colours). No two realms may grade alike, and no colour that lights
  or fills the scene may read as an anomaly's hue.
- Words on screen go through `t()` or `story()`, in all four languages. A save from an earlier version must still load (`systems/saveVersion.ts`).
- Read a library's source in `node_modules/` when its behaviour matters; never edit it, or `dist/`.
