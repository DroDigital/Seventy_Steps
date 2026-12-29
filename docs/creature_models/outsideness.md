# What grows on the investigator

2026-12-29, for the Tall Man's path (docs/OUTSIDENESS.md 7.1). A model of six limbs and nothing else, worn by the investigator and by nobody besides:
`public/creatures/models/worn/outsideness.s7m`. It is no creature (it has no line in the roster, no clips, no blows, no hurt shape), and it lies in a folder of its own so that
whatever lists the creatures' models does not take it for one.

## The tale's words

> "from the abdomen a score of long greenish-grey tentacles with red sucking mouths protruded limply. Their arrangement was odd, and seemed to follow the
> symmetries of some cosmic geometry unknown to earth"

> "When the thing breathed, its tail and tentacles rhythmically changed color, as if from some circulatory cause normal to the non-human side of its
> ancestry. In the tentacles this was observable as a deepening of the greenish tinge"

("The Dunwich Horror".) Wilbur Whateley is the one man in the tales with such limbs under a coat buttoned to the chin.

## How it was made

Nothing was generated for it. The flesh is the tentacle Tripo AI made for Wilbur Whateley (docs/creature_models/wilbur_whateley.md, "Two parts generated alone"), as his own
model wears it: `node tools/creatures/outsideness.mjs` reads `wilbur_whateley.s7m`, takes six of his feelers, each from another chain, cuts each at its own place, lays it out
straight, gives it its own length and thickness (`src/render/growthSix.ts`, `cut`) and 14 joints (`src/render/growthLimbs.ts`), and writes the file. The page is his, texel for
texel, highlights and all; what no limb wears is left empty. `--check` says whether the file is what the tool would write: run the tool again after a change of a cut or of his model.

| | out of | metres | what it is like |
|---|---|---|---|
| 1 | the left sleeve, before the wrist | 1.08 (three quarters of it at first) | feels about, curls back when the hand has work |
| 2 | the left sleeve, behind the wrist | 0.98 | thinner, quicker, curled the other way |
| 3 | under the scarf, over the left shoulder | 1.20 | slow, heavy at its end |
| 4 | the left skirt's hem | 1.24 | the thickest and the slowest; it feels along the ground |
| 5 | the open coat | 1.30 | the strong one, which carries the lantern |
| 6 | the vent behind, on the right | 1.45 | long and lean, never quite at rest |

Three levels of detail: 6832, 701 and 310 triangles for all six.

## How it lives

No clips: every frame is reckoned from him (`src/render/`). `growthOpenings.ts` finds the opening it comes out of on the clothes as they hang now (the cuff's ring, the scarf, the
skirt's own cloth, the open breast) and what of him it must lie against; `growthMotion.ts` bends it (a curve of its own that travels along it, each joint after the one before,
weight, what it touches); `growthPlace.ts` says when each is there, keeps the beat, and draws it back from light, from his hand and from a wall; `growthPosture.ts` bends his back
over whatever clip he is in; `openCoat.ts` opens the coat; `growthLantern.ts` puts the lantern in the fifth; `growthComing.ts` is how each stage comes and goes;
`growthShown.ts` is the same for the menus. `playerGrowth.ts` draws them, with the shader the creatures have.

Where it is worn its greens are drawn half toward grey ("greenish-grey" beside his coat), the red of the mouths kept.

See it: `?fresh&outside=<stage>` (0 to 5; not in `?arena`, which has no world to keep his path in). Tests: `tests/playerGrowth.test.ts`, `tests/growthPlace.test.ts`.
