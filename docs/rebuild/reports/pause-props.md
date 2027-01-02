# Hand-over at the pause of 2027-01-02: props

**This is a pause report, not the finished hand-over.** You told me to stop and hand nothing over yet, but the harness required a report before my run could end. Step 8 and the follow-on job (every model standing in the open world) are both unfinished.

## State
- My work is committed on `wip/finish`, last commit `4cece611d`. **It is not pushed**, because I am not allowed to push.
- My bake, server and browser are stopped by process id, and port 5183 is down. I touched no other hand's processes.
- **At risk if the machine is lost:** the raw Tripo models, my helper scripts and the pictures exist only in the scratchpad, not in git: `$S/raw`, `$S/finish` and `$S/shots/finish`.
- To resume, read `$S/wt/finish/docs/rebuild/progress/finish.md`. It has the commands, the order of work and the known faults.
- Redone and missing, in one sentence: the restart lost nothing, but three ruins were cut wrongly out of their rows and must be baked again, and most of the bake, all judging by eye in place, the measuring, the review and the documents are still missing.

## done
- **Merges:** the job's branch (`a1f7180ac`) and `wip/assets` (`d45889cbd`) are in, with the four clashes resolved to keep both sides.
- **Page rule:** the bake now keeps 512 pixels to the metre of the true surface, or all that Tripo's picture has, at WebP quality 92. A record's `lean` stands up a model that came leaning.
- **Bake:** 43 of 192 models are baked by this rule. All 121 model files in the game read back whole.
- **Realms in a use:** a record's use can now name its realms, such as `pillar:round@earth,dreamlands`, or exclude them, such as `ruin:slabs@!rlyeh`. I corrected about 45 records this way, from their words and the sheets, not by eye. The demo's rule is updated to match.
- **Written, but never seen in a picture or tested:**
  - Pillars, monoliths, altars, crosses, obelisks and ruins can now wear models. Before, they had no fit, so thousands of props wore nothing.
  - Ruins are made up of one standing piece with broken walls out to the ends of their collider.
  - Clusters are heaped from single stones.
  - The studio has an `--hour` option for the lightest hour; it is untried.

## notDone
- **Bake:** 149 models are left: 78 stand by the old rule and 71 were never baked. `ruin_gable_a`, `ruin_arch_round_a` and `ruin_colonnade_a` must also be baked again from their new cuts. The list is in `$S/finish/bake_left.json`.
- **Looking:** no model has been checked on its real places, and the yard, graveyard, street, hillside and dungeon views are not taken.
- **Share of the land wearing a model:** not known. The tool says 87.5 % of 31,662 things, but it only matches names and ignores realms, missing fits and unbaked files. It must ask the game's own swap. Before this work the share was 0.
- **Not started:** the hostile review, the worst place's cost, true sizes in the records, and the documents (`FINISH.md`, `ASSET_GUIDE.md`, `TOOLS.md`, `MAP.md`, `DECISIONS.md`, `CHANGELOG.md`).

## tests
- `npx tsc --noEmit` is clean on the committed code. `npm run check:shell` has not been run.
- `tests/finish.test.ts` last passed (13 of 13) after the first merge, before the new bake, the ruins code and the realms in uses. It has not been run since.
- No other test has been run since the merges.

## pictures
Code's piece on the left, model on the right; lantern above, moon below. All were taken before the ruins code.
- `$S/shots/finish/s2/set_crate.png`: good.
- `$S/shots/finish/s2/wall_drystone.png`: good, at the upper end of brightness.
- `$S/shots/finish/s2/rock_split_3.png`: **not right yet**. The granite is too pale by lantern and far taller than the low rock it replaces.

The final named before-and-after set does not exist yet.

## cost
- **Files:** 84 models weighed 76.2 MB by the old rule. The 43 by the new rule weigh 42.6 MB, and the six baked both ways went from 3.7 to 6.2 MB. All 121 now weigh 115.1 MB.
- **Graphics memory:** about 197 MB for pages and points, by count. It stays fixed however many kinds there are.
- **Draws, triangles and frame time:** not measured.

## forNext
1. Start the server with `bash $S/finish/up.sh`. Photograph the ruins, pillars and monoliths first, since that code is unseen.
2. Run `tests/finish.test.ts`, then finish the bake.
3. Darken pale stone by raising `FINISH.tone.hold` from 0.72 toward 0.85.

Known faults, not mended:
- A ruined arch still cannot be walked through, because its collider is one box, as before.
- A model that arrives late is not shown until its chunk is rebuilt.
- Recovery after a lost graphics context is not hooked up.
- Birds and cats still perch at the old heights.

## howToUse
Provisional, until the above is seen and tested.
- **Items hand:**
  - A planner can name a model directly: a `set` whose id is a model's id wears it.
  - Code that builds things itself should follow `propJob` in `$S/wt/finish/src/render/propMeshes.ts`: ask with `wantFinish`, wait for `finishSettled`, then lay the copies.
  - Uses such as `item:axe` or `relic:blackCoin` are only labels so far; nothing in the game reads them.
  - Which parts of lids and drawers move (`movers`) is not written in the records yet.
- **Surfaces hand:**
  - Use `finishedSurface(colour, form, options)` in `$S/wt/finish/src/render/finish/material.ts`. It shares the `FINISH` lighting block with the models.
  - Its pixels carry 1.09 in the picture's alpha, down to 1.076 when wet. The last pass then keeps their own colours and uses no palette.
  - A page with its own uv needs `uvScale: [2, 2]`.

## files
- `$S/wt/finish/src/render/finish/setting.ts` (new, untested)
- `$S/wt/finish/src/render/finish/swap.ts`
- `$S/wt/finish/src/data/finishFit.ts`
- `$S/wt/finish/src/data/propModels.ts` (generated)
- `$S/wt/finish/tools/props/bake.py`
- `$S/wt/finish/tools/props/sources` (built, dead, land, store, yard)
- `$S/wt/finish/tools/prop_studio.mjs`
- `$S/wt/finish/tools/demo/rules/keep.ts`
- `$S/wt/finish/public/props`
