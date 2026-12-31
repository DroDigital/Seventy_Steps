# Unfinished: the bosses' motion and their solid parts (2026-12-31)

Notes for whoever picks this up if the session that wrote them is cut off. This folder goes when the work is done. The branch holds all of pull request 518, `main` as of 9246daba, and:
- **The 24 bosses that had only a first sketch** (`src/data/motion/bosses/`), being tuned by the brief in `TUNE.md`. `git log --stat -- src/data/motion/bosses` says which have had their turn.
- **The known faults** (`ENGINE.md`): Ghatanothoa's trunk end, the colossus's gaze while buried, cthulhu@2's hands in `drown`, Hydra's death, the rat's forearms and hind feet, martins_beach, Yeb's lashes, Zkauba's coat, the high priest's silk and flute, the hem hands of nyarlathotep_eldritch, Shub-Niggurath's ropes.
- **Every part of every boss solid** (`COLLISION.md`), the author's word of 2026-12-31: "Every part of the boss should have collision, so the investigator can't clip through."
- Then: blind judges over all 56 bodies (`JUDGE.md`, `tools/motion_strips.mjs --blind`) and a repair round; films from the running game before and after; the frame's cost; `node tools/bands.mjs --write`; the docs; `npm run check`.
`*.patch` here, if any, is work of a helper not yet brought into the branch, against commit 6645db19.
