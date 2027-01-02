# The demo build (round 114)

The demo is a build of its own. `npm run build:demo` (`vite build --mode demo`) writes a `dist/` that holds the demo and
nothing of the rest of the game: its code, data, pictures, sounds, voices and text are left out of the bundle, not hidden at
run time. Before round 114 the demo was the whole game with a flag that closed the other realms, so the full bundle was in
every demo. `npm run check:demo` proves what the demo's build holds and fails when anything of the full game gets in.

## What the demo keeps

`src/data/demoContent.ts` (`KEEP`) lists the ids the demo keeps, by kind: the realms (`regions`), signs and gates, dungeons,
room sets, arenas, kits, creatures (`entities`), the horrors and their halls, the people (`npcs`), those shut in behind the lit
doors (`shutIns`), quests, the things those send one to fetch (`errands`), the oils for the lantern (`lanternOils`), documents, points of interest, wanderings, achievements, weapons, the hints left out, the realm and boss tracks, models, set kits and voices.
The demo's realms are the university, Arkham and the Blasted Heath. Their borders are edge stubs (`d_edge`, `i_edge`,
`p_edge`, `v_edge` in `regions.ts`), and `full_game` is the edge where the demo's end is said (`sites.ts`).
`tests/demoContent.test.ts` holds each list to the full game's data from the other side: a kept id the data lacks fails it.

### The lantern's oils (2026-12-28)

Of the six (docs/LANTERN.md) the demo keeps five. Dothur's is sold by nobody and lies only on the shore of Ib and in the purses of the dreamlands' creatures and the black galleys' crews, so nobody can come by it in the
demo: its name, its words, its flame, its smoke, its sound, its flask and its procession are cut from every table (`tools/demo/rules/oils.ts`), and its burning is not shipped (`oilKept` in `tools/demo/assets.ts`). A word keyed by an oil's id is
cut with the oil (`oilsOrOther` in `rules/keep.ts`). None of the demo's foes shuns the light, so the hint that says so (`shy`) is left out as well. `tests/demoContent.test.ts` holds the list to what the demo's people sell, its creatures
carry and its places hide; `tests/demo/lantern.test.ts` pours each of the five in the demo.

### Its land, its skies and what lives there (2026-12-31)

- **The grounds** (docs/GROUNDS.md). The demo ships the photographs its own land wears and no other: `groundKept` in `tools/demo/rules/keep.ts` asks `groundsOf` of `render/groundFaces.ts` for
  the university, Arkham and the bare land past them, and both the rules and `demoShip` go by it. Ten of forty-five. The edge stubs wear the university's and Arkham's, or they would have been
  the one painted land beside photographed ones.
- **The skies** (docs/SKIES.md): `SKIES` in `data/skies.ts` is cut to its realms.
- **What lives in the open land**: a wonder of a realm the demo has not stands under `...(__DEMO__ ? [] : [...])` in `render/wonders/index.ts`. Nobody makes it there, so its code, its shader and its
  numbers are shaken out with it. A new one of such a realm has to stand there too: its realm's name in its numbers is what the leak check finds.

### The weapon oils (2026-12-29)

All five (docs/AFFLICTIONS.md §4) are kept: the demo's lamp traders sell them, and its creatures carry those their tales fit. The afflictions are kept whole with them. Dr. Muñoz's room is as cold as in
the game; the two snowy realms are not in the demo, so `COLD.realms` (`data/placeAfflictions.ts`) is empty there. `tests/demo/afflictions.test.ts` holds both.

### The lit doors (2026-12-28)

Of the 21 people shut in (`docs/SIDE_QUESTS.md`) the demo keeps the nine of its two realms, their nine favours and the six things
those send one to fetch. A person is cut in every table of theirs at once: `src/data/shutIns.ts` (an array to a realm: those of the
other realms are emptied, so the nine keep their numbers), what they say, their quest, their mutterings, and each language's tables
of these. `src/systems/guidance.ts` reads a person and their quest together, so the two must be cut alike: `tests/demo/shutIns.test.ts`
holds that, and plays the chain from the first door to its end. `tests/demoContent.test.ts` holds the lists from the other side:
whoever is added to the university or Arkham has to be added to `KEEP` with their quest, their thing and their voice.

What differs in the demo's words (`__DEMO__` in the data):

- the chain ends with Elwood (`black_book` has no `next`), and his last line sends nobody to Providence;
- Manton does not name Carter, who is nobody the demo has: he told "a friend" that nothing was unnamable, and it was "my friend" who was right.
  Those two lines and Elwood's stand by themselves (`DEMO_OWN` in `src/data/speechShutIns.ts`), and each has a recording of its own beside the
  full game's (`demoLines` in `src/data/speechLines.ts`, held by `tests/voiceCoverage.test.ts`);
- what lies on Hangman's Hill is "The Field Telephone", and not Carter's.

A translation is keyed by its English line, so a line only the full game says is written under `__DEMO__` in the translations too, as
in `src/data/lang/story/*/people.ts`. The rules cut whole people, and the leak check finds a line that was forgotten.

## How the build cuts

1. **`__DEMO__`.** Vite defines it as `true` in `--mode demo` only (`tools/demo/config.ts`, used by `vite.config.ts` and
   `vitest.config.ts`). Code that names the rest of the game is written `__DEMO__ ? <the demo's> : <the game's>`, or
   `...(__DEMO__ ? [] : [...])`. The bundler folds the condition and drops the side the demo does not use. The declaration is
   `src/demoFlag.d.ts`. Nothing reads it as a runtime lock.
2. **Pruning.** `demoStrip` (`tools/demo/vitePlugin.ts`) runs `pruneModule` (`tools/demo/prune.ts`) over the modules its rules
   name. The rules are in `tools/demo/rules/` (459 of them: world 144, creatures 129, story 114, assets 30, render 11, ui 6, oils 25). A rule
   names a table, deletes each entry whose id the demo does not keep, and shakes out what only that entry used. A rule fails
   the build when its table has moved, or when it removes nothing (unless it says `mustRemove: false`), so a refactor that
   moves a table has to move its rule. Vite builds each worker as a bundle of its own, which the page's plugins never see:
   `workerStrip` runs the same rules there (`demoWorkers` in `tools/demo/config.ts`).
3. **Tree shaking.** In the demo, a module of `src/` that nothing the demo reaches uses is dropped, except the entry points
   `main.ts` and `boot.ts` (`DEMO_BUILD` in `tools/demo/config.ts`) and, in the workers, each worker's own. A worker's file is
   therefore named `*Worker.ts`: under another name its entry would be dropped as unused. There are no sourcemaps: a map
   names every module. A file of the build's own bears no word the demo lacks either: the physics library's chunk is called
   `physics` there, since a rapier is one of the swords.
4. **Files.** `public/` is not copied. `demoShip` (`tools/demo/assets.ts`) names what ships: the interface's fonts and the
   title's theme; the realm and boss tracks the keep lists name; every recorded sound but the motor car's, and of the effects in `audio/made` those of what it has (`hasEffect` in `tools/demo/rules/keep.ts`) (the sample sets name them whole); the
   voice clips whose words the bundle holds (a clip is `clipOf(speaker, words)`, `src/data/speech.ts`), with the voice index
   cut down to them; the menus' views of its signs, of every mount its page offers and of the settings
   (`tests/demo/plates.test.ts`: every view a page asks for ships); the grounds its land wears (`tests/demo/grounds.test.ts`); the bodies of the far land its realms show, and the picture each of them wears (`public/far`); and the creature art in `tools/demo/art/`. Every
   CREDITS.md of the full game is left out, since their texts name what it holds; the fonts' licence texts ship with the fonts.
5. **Creature art.** `tools/demo/pack_art.py` (needs `pip install pillow`) repacks the kept creatures from the full atlases
   (`public/creatures/reviewed` and `allies`) into `tools/demo/art/creatures/`, in the same schema. Each frame is copied pixel for
   pixel, and each creature's frames share one page. `tests/demo/art.test.ts` checks every frame, name and page against the
   source. Run the script again when the source atlas or `KEEP.entities` changes.

## The leak check

`tools/demo/leak.ts` reads every file of the demo's `dist` and fails on:

- a forbidden id as a whole word in a string or a property name of the JavaScript (the code is parsed, so a minified name is
  not a hit), in the text files (html, json, css), or in a file's own path;
- a forbidden display name of six letters or more, matched without case.

The catalog (`tools/demo/leak/catalog.ts`) is read from the full game's own data, less what the demo keeps and less the
engine's ordinary words (`tools/demo/leak/vocabulary.ts`). A file the build may hold (`tools/demo/leak/allowed.ts`) is its
page, its edition marker, its hashed scripts and styles, or one the demo ships. Any other file is part of the rest of the game.
The photographed grounds are held by their files alone and not by their names, which are plain words (moss, shells, caps, cells) that the demo says of other
things in some sixty places; `tests/demo/grounds.test.ts` holds that it knows no others than its own.

`tests/demoLeak.test.ts` builds the demo into `node_modules/.cache/demo-leak/demo` and reads it. It also builds the whole game
through the same path, with no rules, and requires that build to fail: a check that passes everything proves nothing. To see
where a hit comes from, build unminified (`buildDemo(dir, undefined, false)`, `tools/demo/build.ts`): the build's source
markers name the module.

## Commands

- `npm run build:demo`: the typecheck, then the demo's build into `dist/`.
- `npm run check:demo`: the demo's tests in demo mode (`tests/demo/`), the leak check and the keep-list test. CI runs it
  (`.github/workflows/demo-edition.yml`).
- `npm run smoke:demo`: serves a built demo (`dist/`, or a directory given), starts a new game with `?fresh`, walks a little,
  and fails on any page error, console error, failed request or missing file. It needs the Chromium of a local Playwright
  install, so run it on a machine that has one, after `build:demo`.

## Adding content

- A new table of content: add its ids to `leak/catalog.ts`, and give its table a rule in `tools/demo/rules/`.
- A new id the demo keeps: add it to `src/data/demoContent.ts`. `tests/demoContent.test.ts` checks that the data has it.
- A ground for the demo's land: name it for the realm in `LANDS` of `render/groundFaces.ts`. What ships follows from there.
- A living wonder (`render/wonders/index.ts`): for a realm the demo has not, put it under `...(__DEMO__ ? [] : [...])`.
- A new creature the demo keeps: add it to `KEEP.entities`, then run `python3 -I tools/demo/pack_art.py`.
- A word that is also an English or engine word and trips the check: add it to `leak/vocabulary.ts`. Keep that list short:
  the content it names is still checked by its display name.

## What is left as it was

- **Packed desktop demos now use `build:demo`.** `npm run package:demo`, `package:demo:win`, `package:demo:mac`, and
  `package:demo:linux` (and `.github/workflows/release-builds.yml` when `demo=true`) build via `npm run build:demo`, run
  `npm run check:demo` in CI, and verify `dist/edition.json` equals `"demo"` in both `desktop/main.js` (`--smoke-test`)
  and `tools/itch_push.mjs`.
- **The Morgan line about Dunwich** (`src/data/npcs.ts`) is gated out of the demo, so its recording is not shipped either.
- **Every recorded sound ships** but the motor car's and those of the axe, the cutlass and the rapier (`FULL_SOUNDS` in `tools/demo/assets.ts`): the demo has none of them. The sample sets name their sounds whole, and none of them is part of the story. (So a blow that has a sound of its own name is not looked for by the leak check, which looks for every other blow of a horror the demo has not: `BLOWS` in `leak/catalog.ts`, 2027-01-02.)
- **The demo's cultist is named "Cultist"** (`DEMO_NAMES` in `pack_art.py`; `src/data/entities/lesser.ts`).
- **`archives` and `cylinders` are in the engine's words** (`leak/vocabulary.ts`). The full game's dungeon of `archives` is cut
  from the data, but the word is in the Special Elite licence text the demo ships. `cylinders` is a wall item the engine draws
  (`render/loreItems`), and the dungeon of that id is cut by its own rule.
- **The CC BY works the demo ships** are five pieces of Goblinatron's PSX Dungeon (`pd_*`) and five of BlenderVoyage's graveyard
  (`gy_wall`, `gy_grave`, `gy_stone_*`). Both authors are named on the credits page (`src/data/credits.ts`), which both editions
  show. The licence links and the changes are in `src/data/models/CREDITS.md`, which neither edition ships. Adding them to the
  credits page is a follow-up.
- **The intro's narrator is a library voice** (*Finley - Articulate Anchor*, `narrator:intro`). The full game casts it too, and
  the demo ships its clips. `public/voice/CREDITS.md` says its licence is to be checked before the game is sold.
