# 60. Dhole (the tale’s bhole)

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `dhole` · greater · `burrower` · design for review

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) puts them in “the vale of
Pnath, where crawl and burrow the enormous bholes; … no one has ever seen a bhole or even guessed what such a thing may be
like. Bholes are known only by dim rumour, from the rustling they make amongst mountains of bones and the slimy touch they
have when they wriggle past.” Carter feels “his whole side brushed by a great slippery length which grew alternately convex
and concave with wriggling”, and flees “the unendurable nuzzling of that loathsome and overfed bhole whose form no man might
see.” [Through the Gates of the Silver Key](https://www.hplovecraft.com/writings/texts/fiction/tgsk.aspx) adds “the bleached,
viscous bholes in the primal tunnels that honeycombed the planet”, and on Yaddith “one reared up several hundred feet and
levelled a bleached, viscous end at him.” The texts read here spell it *bhole*; the game’s id and name say *dhole*
(decision 9).

| The tale says | The sprite says | The model does |
|---|---|---|
| A great slippery length, bleached and viscous | A pink segmented worm rising from a coiled base. Frames 1175, 1188, 1184, 1188m, 1180, 1181. | Keep the worm rising from its coil. Bleached, not pink: a dead grey-white, wet and glistening, with no segments but the folds that come and go as it wriggles. |
| Convex and concave with wriggling; it nuzzles | — | Shape keys swell and pinch the length in waves that run along it. |
| A bleached, viscous end | A round tooth-ringed maw | The end is blunt and viscous and opens in a round soft mouth. No teeth: the tale gives none (the sprite’s ring has no source). |
| Never seen; known by rustling among bones | — | When it is hidden, its tell is a rustle of bones over the burrow. |

## Body and motion

**H / R / aim** 3.938 / 1.500 / 1.800 m. 1200 HP, 220 poise, damage 46, speed 3.4 m/s, aura 2, sanity damage 6; hides
in its burrow and shows at 7 m.
A chain of about thirty bones along the length, a few more in the coil. It travels under the ground and rises in a
spray of earth and bones; above ground it sways, the end questing and nuzzling. The turn is the length bending. It has
no limbs to cut: a killing cut splits it (`gore.ts`: split, pale). On death the length goes slack and sinks back into the
burrow. Current note: “a worm as wide as a house … leaving nothing standing above it” has no source. Proposed: *No one has
seen a bhole or guessed what it may be like. It is known by the rustling it makes among the bones of Pnath and the slimy
touch it has when it wriggles past: a great slippery length, bleached and viscous.*

## Proposed §10 attacks

Far bracket 3.2–15.8 m (k 1.58). Total power **3.20**. The length, the end, the slime, and the burrowing.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `dhole_maw` · bite | 20/5/22 | 0.60 | The `maw` darts out and closes, a wet suck. Guard. |
| `dhole_length` · slam | 42/6/36 | 1.10 | The `body` rears and falls along the ground on you. Roll aside as it rears. |
| `dhole_writhe` · combo | 24/8/8 | 0.30 | The length wriggles convex one way… |
| `dhole_writhe_2` · combo_2 | 18/8/10 | 0.30 | …concave the other… |
| `dhole_writhe_3` · combo_3 | 34/6/40 | 0.50 | …and the `maw` nuzzles down at you. Guard twice and roll the last. |
| `dhole_slime` · spit | 44/1/38 | 0.25 | The `maw` levels at you and slings viscous slime (8 m/s, lobbed) that lies in a pool (radius 1.5, 4.5 s). Leave the pool. |
| `dhole_tunnel` · quake | 48/1/44 | 0.15 | It sinks its `body` and a ridge of earth runs out from the `tail` (6 m/s, 0.9 wide, 12 m). Step off the ridge’s line. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `dhole_maw` | 0–2.84 | 1.40 | 0.40 | 0.60 | 0° to 0° | 0.60 |
| `dhole_length` | 0–3.79 | 1.30 | 0.75 | 0.20 | 0° to 0° | 0.00 |
| `dhole_writhe` | 0–3.79 | 1.20 | 0.50 | 0.30 | 90° to −20° | 0.40 |
| `dhole_writhe_2` | link | 1.20 | 0.50 | 0.30 | −90° to 20° | 0.30 |
| `dhole_writhe_3` | link | 1.10 | 0.85 | 0.25 | 0° to 0° | 1.00 |

Reach and radius are the data’s; the game multiplies them by k = 1.58 and travel by √k.

## Invented, fitting

The tale’s bholes are never seen and never strike in the text; they brush, wriggle and nuzzle. The bite, the falling length,
the slime and the ridge of earth are read from “slippery length”, “viscous”, “nuzzling” and “crawl and burrow”. The mouth
itself is the sprite’s, kept soft. The quake replaces nothing: `bite`, `slam` and `spit` are its old jobs and all are kept.

## Page and paint

A greater enemy is a standard body (§13): one 256 px page. Paint it bleached grey-white with a faint yellow in the folds,
wet highlights painted in the texture (never a light), the mouth’s inside a pale bruised grey.

Draft Tripo prompt for the dhole

> One enormous blind worm rising upright out of a coiled base on the ground, a long thick slippery body without limbs,
> eyes or segments, bleached grey-white and viscous, glistening wet, the upper end blunt and rounded with a closed round
> soft mouth. No teeth, spikes or base.
