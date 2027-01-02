# 60. Bhole (id `dhole`)

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `dhole` · greater · `burrower` · built (Phase 16b)

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) puts them in “the vale of
Pnath, where crawl and burrow the enormous bholes; … no one has ever seen a bhole or even guessed what such a thing may be
like. Bholes are known only by dim rumour, from the rustling they make amongst mountains of bones and the slimy touch they
have when they wriggle past.” Carter feels “his whole side brushed by a great slippery length which grew alternately convex
and concave with wriggling”, and flees “the unendurable nuzzling of that loathsome and overfed bhole whose form no man might
see.” [Through the Gates of the Silver Key](https://www.hplovecraft.com/writings/texts/fiction/tgsk.aspx) adds “the bleached,
viscous bholes in the primal tunnels that honeycombed the planet”, and on Yaddith “one reared up several hundred feet and
levelled a bleached, viscous end at him.” The texts read here spell it *bhole*, and so does the game (decision 9); its id
stays `dhole`.

| The tale says | The sprite says | The model does |
|---|---|---|
| A great slippery length, bleached and viscous | A pink segmented worm rising from a coiled base. Frames 1175, 1188, 1184, 1188m, 1180, 1181. | Keep the worm rising from its coil. Bleached, not pink: a dead grey-white, wet and glistening, with no segments but the folds that come and go as it wriggles. |
| Convex and concave with wriggling; it nuzzles | — | Shape keys swell and pinch the length in waves that run along it. |
| A bleached, viscous end | A round tooth-ringed maw | The end is blunt and viscous and opens in a round soft-lipped hole, a pale bruised grey inside that goes dark. No teeth, no eyes: the tale gives none (the sprite’s ring has no source). |
| Never seen; known by rustling among bones | — | When it is hidden, its tell is a rustle of bones over the burrow. |

## Body and motion

**H / R / aim** 3.938 / 1.500 / 1.800 m. 1200 HP, 220 poise, damage 46, speed 3.4 m/s, aura 2, sanity damage 6; hides
in its burrow and shows at 7 m.
One chain of thirty bones along its line: a root where the length leaves the coil, fifteen up to the mouth, and fourteen
through the coil and the tail. It lies hidden in its burrow and rises out of it; above ground it sways, the end questing and
nuzzling. The turn is the length bending, and the coil sliding after. It has no limbs to cut: a killing cut takes the end
off, or the whole raised length at the coil (as a sprite it is split, pale: `gore.ts`). On death the length goes slack and
sinks back into the burrow. Its note in the bestiary (the one before, “a worm as wide as a house … leaving nothing standing
above it”, had no source): *No one has seen a bhole or guessed what it may be like. It is known by the rustling it makes
among the bones of Pnath and the slimy touch it has when it wriggles past: a great slippery length, bleached and viscous.*

## §10 attacks

Far bracket 3.2–15.8 m (k 1.58; the data’s 2–10). Total power **3.20**. The length, the end, the slime, and the burrowing.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `dhole_maw` · bite | 20/5/22 | 0.60 | The `maw` darts out and closes, a wet suck. Guard. |
| `dhole_length` · slam | 42/6/36 | 1.10 | The `body` rears and falls along the ground on you. Roll aside as it rears. |
| `dhole_writhe` · combo | 24/8/8 | 0.30 | The `body` wriggles across you, bowed out from its right… |
| `dhole_writhe_2` · combo_2 | 18/8/10 | 0.30 | …then the `body` from its left… |
| `dhole_writhe_3` · combo_3 | 34/6/40 | 0.50 | …and the `maw` comes down soft and heavy and nuzzles you. Guard twice and roll the last. |
| `dhole_slime` · spit | 44/1/38 | 0.25 | The `maw` levels at you and slings viscous slime (8 m/s, lobbed, from the `mouth`: `at: [0, 2.36, 1.6]`) that lies in a pool (radius 1.5, 4.5 s). Leave the pool. |
| `dhole_tunnel` · quake | 48/1/44 | 0.15 | It drives its end into the earth, the `tail` beats the ground, and a ridge of earth runs out (6 m/s, 0.9 wide, 12 m). Step off the ridge’s line. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `dhole_maw` | 0–1.8 | 1.40 | 0.40 | 0.60 | 0° to 0° | 0.60 |
| `dhole_length` | 0–2.4 | 1.30 | 0.75 | 0.20 | 0° to 0° | 0.00 |
| `dhole_writhe` | 0–2.4 | 1.20 | 0.50 | 0.30 | 90° to −20° | 0.40 |
| `dhole_writhe_2` | link | 1.20 | 0.50 | 0.30 | −90° to 20° | 0.30 |
| `dhole_writhe_3` | link | 1.10 | 0.85 | 0.25 | 0° to 0° | 1.00 |

Pick, reach and radius are the data’s (`src/data/foeMovesGreater.ts`): the game multiplies them by k = 1.58, and travel by √k.

## Invented, fitting

The tale’s bholes are never seen and never strike in the text; they brush, wriggle and nuzzle. The bite, the falling length,
the slime and the ridge of earth are read from “slippery length”, “viscous”, “nuzzling” and “crawl and burrow”. The mouth
itself is the sprite’s, kept soft. The quake replaces nothing: `bite`, `slam` and `spit` are its old jobs and all are kept.

Added by the build (2026-12-21): the one coil and the tail’s thin end (the tale has only “length”); the lip’s three lobes that
feel about; what it swallows or brings up seen as a swelling going down or up it (“overfed”); the coil unwound to trail
behind as it crawls, half sunk in the earth it ploughs; the end driven into the ground in the middle of its own coil for the
tunnel, with the tail thrown up and beaten down; the body sinking whole into the burrow as it dies.

## Page and paint

It wears the picture its body was generated with, mended (the last section): bleached, a cream white with a faint yellow in the folds
and greyer along the back, wet highlights painted in the texture (never a light), the mouth’s inside a pale grey-brown that goes dark.

Draft Tripo prompt for the dhole

> One enormous blind worm rising upright out of a coiled base on the ground, a long thick slippery body without limbs,
> eyes or segments, bleached grey-white and viscous, glistening wet, the upper end blunt and rounded with a closed round
> soft mouth. No teeth, spikes or base.

## Built (Phase 16b, 2026-12-21)

Built and drawn under `?models` and `?spawn=dhole`: the standard budget (5,000 / 2,500 / 1,150 triangles, 256 px page, 33 texels
to the metre), 30 bones, 17 clips, 16 morphs, 0.75 MB. The Tripo HD body below, not rigged by Tripo; its line, skeleton, weights,
morphs, clips and paint are this repository's (`dhole.py` the tables, `_body`, `_rig`, `_morphs`, `_reach`, `_clips`, `_blows`,
`_fall`, `_paint`).

- **The body** (`dhole_body.py`). Tripo made it in two shells: a column bending over to a deep round toothless hole, and a closed
  ring about it that nothing joined to the column. Both are bent, as a rope is laid, along one line 10 m long: from the tail's end
  on the ground, round by the front in an open coil, up out of the coil at the back, and over to the mouth. The ring is cut at one
  place and lies along the coil and the tail, full round the front (a blade swung from ahead meets it there: thinner, the cane's light
  blow passed over it) and narrowing after; the column stands in the raised length; where one gives over to the
  other their fields are blended. Every point of the skin is Tripo's. The ring's creases, which read as segments once laid along
  the coil, are let down to a third.
- **The line** (`dhole_rig.py`). No limb and no joint: a clip says which way the length points at six places along it and how the
  coil and the tail are turned, and the bones are laid along a smooth curve through them, four bones to a point of skin, so it
  bends as one body and keeps its length. What would go through the ground or through its own coil lies on it, at its thickness
  as it is swollen there.
- **The skin** (`dhole_morphs.py`): four waves a quarter of a swell apart, weighed in turn, run the swelling and the pinching
  along the whole of it in every clip ("alternately convex and concave with wriggling"); six lumps for what is swallowed or brought
  up; the mouth wide, or drawn in; three lobes of the lip; and the length gone slack where it lies.
- **Carried**: it never holds still. At rest the length sways, the end dips to its left and nuzzles at nothing, looks up and out to
  its right, leans low, the lip feeling about, the tail's end curling. Going, the coil unwinds behind, half sunk, and one winding
  runs from the mouth down the length and through what trails, along one path. Turning, the length bends round first and the coil
  slides after. It has no feet and marks no footfall.
- **Blows**: `dhole_maw` gathers in a bow with the mouth wide, darts, shuts, and a lump runs down it. `dhole_length` rears to 4.9 m,
  hangs trembling, tips and falls along the ground on 42–48, lies slack, and drags itself up from the foot. `dhole_writhe` and `_2`
  come across side on, bowed out, the end trailing; `_3` lifts the end over you, lets it down and nuzzles from side to side.
  `dhole_slime` levels the end, wrings two swellings up from the foot and slings on 44. `dhole_tunnel` arches the end over and
  drives it into the earth inside its own coil from 22, swelling after swelling forced down, the tail thrown up 2.6 m and beaten
  down ahead of it and to its right on 48; it draws the end out by 73 and shakes it. Each is wound up in the coil and the foot first
  and dies out at the end last. Guard break and parried borrow the stagger.
- **Ends**: thrown back, it reels over its coil. Dying, it goes slack from the mouth down, folds over its own coil by 37, one last
  swelling goes along it and stops, and the whole sinks out of sight by 80.
- **Severed**: the end (`maw`), or the raised length at the coil (`body`), each on the killing cut.
- **Where it lies on itself** both give: every part is in `SOFT_PARTS`, and the thin end of the tail, tucked against the coil and
  dragged under the length, in `LOOSE_PARTS`. `check.py` is clean; the strikes' surface is 0.1 to 1.2 m inside the hit spheres on
  every active frame, and the mouth is where the slime leaves (0 cm).
- **Paint**: Tripo's fine folds over a dead grey-white, a faint yellow in the folds, the underside dulled with dust, wet lights
  painted along the back, a pale bruised grey inside the lip that goes dark with the depth. Nothing pink, nothing lit. The whole is
  laid at two thirds of full, the wet lights higher (`LEVEL`): seen by moon in the game at paper white it glared like a lamp. (Overtaken by the last
  section: it wears the generator's picture, as light as it was made.)

### Tripo

Three generations of five (`hd`, `v3.5-20261108`, text to model, textured), none rigged. **Built: `s16b-dhole-a3-20261221`**, task
`01a29a6a-fda5-71d7-b657-e6a3007c9bf4`, model `01a29a6c-8dc4-7b08-aa48-4079ef01fb39`, GLB export
`01a29a6d-c161-7b6b-a026-6a006fe8c97f`. Turned down: `a1` (task `01a29a5e-bde7-75c6-91db-2d423dde6721`, model
`01a29a60-4465-7a3a-a88f-7cc09311c76f`: eyes, teeth, rings) and `a2` (task `01a29a63-0f85-799a-b9c4-332b01cb387d`, model
`01a29a65-74a8-7749-8a77-962fa76b88e3`: eye sockets, a face, folds like drapery).

> One colossal bleached-white LEECH, seen whole: a single smooth, thick, boneless, limbless tube of pale wet flesh. Its rear
> half lies in one heavy loop coiled flat on the ground; its front half rises straight up out of the loop like a column as
> thick as a tower, and bends forward at the top. The tube is as thick at the top as at the bottom and simply stops there,
> bluntly, in one plain round SUCKER: a wide, soft, empty hole in the very end of the tube, facing straight ahead, ringed by
> one thick, wet, puckered rim like the mouth of a sack, pale bruised grey inside. The skin is plain, smooth, slippery and
> glistening all the way round, dead grey-white, faintly yellow in a few soft creases; the length bulges thick in some places
> and pinches in at others. Blind and featureless. Grim realistic cosmic horror, not cartoon. No base.

Negative prompt: `eyes, eye sockets, nostrils, ears, face, skull, fish, eel, snake, animal head, jaw, chin, neck, teeth, fangs, spikes, earthworm rings, segments, ribs, drapery, cloth, melting wax, roots, pink, red, legs, arms, fins, tentacles, tongue, scales, stone base, rocks, dirt, pedestal, cartoon, cute, toy`

## Proof sheets (drawn offline from the built model, the earth laid over what is under it; the ring is the hit sphere)

- [dhole_turn.png](dhole_turn.png): the idle's first frame, painted (front, left, back, as it is met) and plain (front, left, back, top)
- [dhole_mouth.png](dhole_mouth.png): the end close, at rest, nuzzling, wide before the bite, in the bite, and shut on the slime
- [dhole_clips.png](dhole_clips.png): idle, walk, run, turn, the four hurts, stagger
- [dhole_maw.png](dhole_maw.png): `dhole_maw`, frames 8–34
- [dhole_length.png](dhole_length.png): `dhole_length`, frames 12–81
- [dhole_writhe.png](dhole_writhe.png): `dhole_writhe`, `_2` and `_3`
- [dhole_slime.png](dhole_slime.png): `dhole_slime`, frames 10–72 (loosed on 44)
- [dhole_tunnel.png](dhole_tunnel.png): `dhole_tunnel`, frames 10–86 (the ridge starts on 48)
- [dhole_death.png](dhole_death.png): the death, frames 4–80

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## Its weight and its sounds (2026-12-24)

Of its 7 blows (each phase's taken apart), 7 were quicker than a body of 3.9 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed:
`dhole_writhe_2` lands on frame 61 (was 18), `dhole_length` lands on frame 80 (was 42), `dhole_writhe_3` lands on frame 59 (was
34).

Heard: "the rustling they make amongst mountains of bones": the drag of its length; the wet of its maw; the boring as it goes
under the ground.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`dhole`, 2048 px a side), on one sheet of 2048 × 2248: 248 texels to
the metre where the baked page had 34. The few triangles that no cut could put right, 2 % of its surface, wear a picture sampled anew from the original's own
colours (`dhole_laid.jpg`). Cut along the picture's islands, its three levels have 7,756 / 4,422 / 2,384 triangles (they had 5,000 / 2,500 / 1,150); shape,
bones, clips and hurt shapes are as they were. The file is 1,530 kB (was 749). Put right on the generator's own picture, at its full size and no further than
this (`tools/creatures/mends/dhole.py`): “a bleached, viscous end” (Through the Gates of the Silver Key). The end of the ring, which rises here off the ground
and goes over into the column, came with the shadow and the blue of what lies on the ground: it is as light round about as the column is, and as cream. The
rest lies, and keeps its shade. Where the column came up out of the ring its skin ended in a torn hem: it is grown smooth, and the two are of one light and
one cream where they meet.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The mend does one thing more: “a great slippery length”, “the slimy touch they have when they wriggle past” (The Dream-Quest of Unknown Kadath). The generator gave the
front of the ring the gleam of a wet thing and left the back of all of it dry, so two long wet lights are laid down the back of the length and one along the coil,
broken at each fold. The painter lays nothing on it now: its bruised grey mouth, its dust beneath and its holding down of the whole are gone. Behind, low
on the raised length, a torn hem showed where the coil gives over to the column; since 2027-01-02 it is grown smooth.
