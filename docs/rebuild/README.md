# The rebuild's working papers

2026-12-31. What the hands on this job wrote for one another while the work asked for on that day is under way (`docs/PLACES_PLAN.md`,
`docs/CHAMBERS.md`, `docs/FINISH.md`). They are kept in the repository because the machine they were written on does not last. They are not part of
the game and are taken out again before the work is merged.

`$S` in them is the scratch directory of that machine: give it any directory outside the repository.

- `guides/`: `handbook.md` (how several hands work at once), `asset_guide.md` (how a model is asked of Tripo, judged, fetched and recorded),
  `design_guide.md` (how the book of a place is written).
- `lists/`: the common library in eight families; `left_*.txt` the kinds of props no plan names yet (`tools/props/coverage.mjs`), to be listed next.
- `reports/`: what was read out of the code before the work: the props, the items, the dungeons' layout and look, the arenas and their courts'
  measures, the path of a textured model, what the author liked and disliked, the tools and tests.
- `research/`: what the designers of the places had gathered when they were cut off: the tales' own words, true buildings, measures, first
  shapes; for eight of the nine groups (the places outside had not begun). `finish_path.md`: the plan of the path by which the models are drawn.
- `runs/`: the briefs each group of hands was given.
- `bin/`: small helpers (`wt.sh` a working copy, `slot.sh` how many browsers at once, `grab.py` fetches an export, `sheet.py` and `look.py` pictures).

## Where it stands
- **Made with Tripo**: the models recorded in `tools/props/sources/*.json`, by their ids in the author's account, with their words; the raw files
  are not in the repository and are exported again from those ids. All but the first nine have still to be judged by eye.
- **Not begun in code**: the baking of the models, their drawing and breaking, the chambers' engine and renderer, the surfaces (their sources are
  chosen in `tools/surfaces/sources.json`), the places' books and plans.
- **Nothing of the game has changed yet.**

## How to go on
1. The library: the rest of `lists/`, then judging. 2. The path (`research/finish_path.md`) with the crate, whose parts are there. 3. The
chambers' engine by `docs/CHAMBERS.md`. 4. The books from `research/`. 5. The third list. Each by its brief in `runs/`.
