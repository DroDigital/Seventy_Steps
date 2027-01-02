# For whoever plants a realm (read in this order: brief.md, flora_brief.md, families.md, docs/FLORA.md "Planting a realm", then the Dreamlands' entry and forms as the worked example)

**Your files, and nobody else's:** `src/data/plantings/<realm>.ts`, `src/render/planting/forms/<realm>.ts`, your realm's section in docs/FLORA.md, its tests if it has any of its own. The engine (`plantings.ts`,
`plantSheet.ts`, `planting.ts`, `render/planting/*.ts`, `shaders/planted.ts`) belongs to the flora worker: if it lacks something, say so to `main` with the exact change; a small mend you need at once you may make, in a
commit of its own, and report it. Register your realm with one line in `data/plantings.ts` and one in the forms' index.

**What was there before goes.** Where your planting covers what `data/foliage.ts` strewed (tufts, ferns, daisies), turn the old cover off for your realm, as the Dreamlands does. No realm may show both.

**The sculpted stands** (`src/data/stands.ts`; `tools/stand_shots.mjs` photographs them on your land): `skunk_cabbage` Arkham · `nurse_log` Vermont · `abyss_garden`, `sea_lilies` R'lyeh · `cycad_stump`, `calamite` Pnakotus · `cave_grove`
K'n-yan · `fungus_rods` Yuggoth · `wrack_cedar` Innsmouth · `rime_crag` the Mountains · `black_roots` the Black Wood. Few, and placed as a garden's statues are: a glade's heart, a road's turn, a slope's foot; never
two alike in one view at the same turn and size. Your coded forms carry the masses and the distance and must not look like another artist's work beside them: same colours, same wear.

**Rounds.** One: the whole realm planted roughly, photographed from the eight "before" views (`land_before/`) at once. Look, list what is wrong, mend. Three rounds at the least. Judge at 640x360 through the play camera, and at
the far views, where the drifts must read as a composition. Put your sheet beside the Dreamlands' and your neighbours' (`$S/<name>/`).

**Measure** (the engine's own line in docs/FLORA.md says how): triangles, draws and milliseconds before and after at your densest view. State them.

**Commit often** on your branch with `WIP` messages; an autosave takes your files every six seconds besides. Keep `notes.md` in your scratch folder up to date: what is done, what is next, what you decided: if the session is cut
off, you go on from it.

**Report** (at most 60 lines): what the realm looks like now, in words; the pictures to look at (before, after, far, a row of frames for the wind); what you measured; what fell short; what you changed outside your own files.

- [from the COORDINATOR, 10:17] (1) the near land's shader asks for 224 of 224 uniform vectors: nothing may add one (pack it, or use vertex colours, cover, plants). (2) All three lanes change the engine: each change additive, small, its own commit headed "engine:", defaults that leave other realms as they are, committed soon; the coordinator takes them into the main branch: `git merge claude/wonderful-meitner-33uooz` before you start another. (3) Both your plans are right: go on.

- [from the COORDINATOR, 2 January 01:20] The author, looking at pictures: "why do all the regions look so empty ?" ... "and all the other regions?" The ground is closed now in every planted realm; what is still thin is the MIDDLE and the BACK of the picture: what stands over a man's head. Counted over 2 m high, to a hectare: Vermont 97, Dreamlands 61, Dunwich 60, hub and Arkham 59, Yuggoth 47, K'n-yan and Providence 48, R'lyeh 42, but Innsmouth 20, Pnakotus 20, the Mountains 10. Critics: judge every view for three depths (something large and near at one side; a middle ground of forms that overlap; something great behind), and where one is missing give it one of the realm's own, gathered and not strewn: groves, `solids`, `avenue`/`rows`, stands, tall groups of the planting. The marsh, the desert and the ice stay wide (their tales say so), but wide with great dark shapes at the edge of sight and lines that lead to them, never blank. Roads, doors, arenas and the sky's great thing stay clear.
