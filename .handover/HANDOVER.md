# Handover: the creatures and the people wear their generator's own pictures (pull request #517)

This folder is for whoever goes on if the session that does this work is cut off. It is written by a script every few minutes (`work/saver.py`) and is taken out again in the last commit, before the pull request is ready to merge.

- **Asked by the author** (2026-12-27): "Please apply the original Tripo textures to all in-game enemies without baking them. Instead, apply minor optimizations only where necessary, as the in-game retro filter will handle the remaining stylistic processing. Also improve the player characters' and NPC textures as well." Later: the Elder Thing has two Tripo bodies (built from both). Helpers always on opus at high effort. Everything saved and pushed every few minutes.
- **How it works**: `docs/CREATURE_MODELS.md`, "The generator's own picture, worn as it was made"; `docs/FIGURE_MODELS.md` for the people. The tool is `tools/creatures/wear.py`, the retouches `tools/creatures/mends/`, the game's side `src/render/models/modelSheet.ts`.
- **What is in the branch**: the models in `public/creatures/models` are the dressed ones, with their pictures in `public/creatures/textures`, as soon as each is settled. A creature whose name stands in `work/q7.txt` is to be dressed once more with the tool as it is now:
  `python3 -I tools/creatures/wear.py <id> --from <folder of undressed models>`; the undressed ones are those of `main` (`git show origin/main:public/creatures/models/<id>.s7m`), but for elder_thing, gnoph_keh and curwen_pit_thing, which `build.py` makes anew.
- **Notes of the helpers**: `agents/*/notes.md`; their briefs `work/BRIEF*.md`. Drafts of the texts to come: `decisions_draft.md` (the entry for `docs/DECISIONS.md`), `changelog_draft.md`, `pr_body.md`; the places marked `@@…@@` are still to be filled in.

## Left to do
1. Finish the creatures in `work/held7.txt` (the last helpers' mends) and `work/q7.txt` (dressed once more); look at each in the game beside the old one.
2. A last round of judging old beside new, by moon and by lantern.
3. `node tools/creatures/hurt_bake.mjs gnoph_keh curwen_pit_thing elder_thing` after their last dressing; `wear.py --tidy`.
4. Measure (`?perf`, `?bench`, start-up, the size of the build); time the cuts of limbs on the Gnoph-keh and the Elder Thing.
5. The documents: `work/doc_sections.py`, `work/credits_creatures.py`, the drafts above, `docs/RELEASE.md` and `docs/STEAM.md` sizes.
6. Merge `main`, `npm run check`, take this folder out, a commit without [skip ci], the pull request's text, the report to the author.
