# 57. Gnorri

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `gnorri` · lesser · `skirmisher` · built (Phase 16b)

The Dream-Quest names Ilek-Vad but not the Gnorri; [Through the Gates of the Silver
Key](https://www.hplovecraft.com/writings/texts/fiction/tgsk.aspx) has them in one phrase: Ilek-Vad, “that fabulous town of
turrets atop the hollow cliffs of glass overlooking the twilight sea wherein the bearded and finny Gnorri build their
singular labyrinths.” Bearded, finny, sea-dwelling builders of labyrinths: that is all.

| The tale says | The sprite says | The model does |
|---|---|---|
| Finny | A hulking teal-green brute with a crest and fins, a pale bony face-plate. Frames 469, 486, 480, 486m, 476, 477. | Keeps the hulking build, the crest and the pale face-plate. One tall sail runs from the brow to the loins (crest and back’s fin in one, the body’s own); a webbed fan stands on the outer edge of each forearm (one Tripo part, set twice). |
| Bearded | Three hanging tentacles | The sprite’s three hanging strands become the beard: wet locks under the jaw from cheek to cheek, down to the breast, one Tripo part that swings in three strands. |
| They build labyrinths in the twilight sea | — | Big hands for setting stone (it turns an unseen block over in them as it idles); a body that walks heavily on land. |

## Body and motion

**H / R / aim** 1.700 / 0.440 / 1.020 m. 140 HP, 30 poise, damage 18, speed 3.4 m/s, aura 0.2, sanity damage 1.
A heavy biped, stooped, with long arms. Out of the water it walks with a sea-thing’s rolling weight and drips. At rest
the fins open and close and the beard sways. The turn is two heavy steps. Cap the neck and forearms for a killing cut
(`gore.ts`: sever, ichor). On death it sinks to its knees and falls forward. Current note: “dislike the sun” has no
source. Proposed: *The bearded and finny Gnorri build their singular labyrinths in the twilight sea under the glass
cliffs of Ilek-Vad. The ones that wander ashore want something.* (The last sentence is the game’s.)

## Proposed §10 attacks

Far bracket 3–10 m. Total power **4.80**. A builder’s blows: fins, hands that set stone, the brine it carries ashore and
a stone of its labyrinth.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `gnorri_fin` · sweep | 22/6/22 | 0.75 | The fin of `forearmR` cuts across from its right. Guard. |
| `gnorri_set` · slam | 40/5/34 | 1.10 | Both `hands` lift together and come down, palms flat, as if setting a block. Roll aside while they rise. |
| `gnorri_surge` · lunge | 34/14/34 | 0.60 | It drives forward 3.3 m, `chest` and shoulders low, with a sea’s weight. Roll aside on the lean. |
| `gnorri_build` · combo | 24/6/8 | 0.50 | `handR` slaps a stone in place… |
| `gnorri_build_2` · combo_2 | 18/6/10 | 0.50 | …`handL` another… |
| `gnorri_build_3` · combo_3 | 40/6/38 | 0.90 | …and both `hands` drive it home. Guard twice and roll the last. |
| `gnorri_brine` · spit | 44/1/36 | 0.25 | The `head` throws back and spews brine from its `mouth` (9 m/s) that lies in a slick (radius 1.4, 4 s). Leave the slick. |
| `gnorri_stone` · projectile | 50/1/40 | 0.20 | The `hands` draw a stone of the labyrinth out of the ground and the right one (`palmR`) heaves it flat (9 m/s, radius 0.34). Step aside on the heave. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `gnorri_fin` | 0–2.2 | 1.35 | 0.45 | 0.60 | 80° to −40° | 0.00 |
| `gnorri_set` | 0–2 | 1.40 | 0.75 | 0.35 | 0° to 0° | 0.40 |
| `gnorri_surge` | 2–5.5 | 1.20 | 0.55 | 0.60 | 30° to −30° | 3.30 |
| `gnorri_build` | 0–3 | 1.20 | 0.50 | 0.50 | 30° to −30° | 1.60 |
| `gnorri_build_2` | link | 1.20 | 0.50 | 0.50 | −30° to 30° | 0.40 |
| `gnorri_build_3` | link | 1.25 | 0.85 | 0.30 | 0° to 0° | 0.80 |

## Invented, fitting

The tale gives the Gnorri no deeds but their building. Every blow is read from “finny” and “build their singular
labyrinths”: the fin cut, the setting slam, the building chain and the thrown stone. The brine spit keeps the existing
`spit` job and its bubbles (`shotForms.ts`). The crest and face-plate are the sprite’s.

Staged to fit, clip by clip: the fin cuts as a scythe does, the forearm held bent before the breast, elbow high, the whole trunk
swinging it over a bowed head; the set is a block lifted overhead and laid with both palms; the surge is two bounds, the right
shoulder first and then the left, ending on both hands; the chain slaps one stone from the right, one from the left, and drives
the last home with both palms; the brine is hauled up from the belly, the throat filling, before it is spewed; the stone is drawn
up out of the ground, borne shaking beside the right shoulder and shoved off with the flat of the hand. Idling, it turns an
unseen block over in its hands and looks at it. Dying, it goes to its knees, bears itself a moment on one hand, and falls forward.

## Page and paint

It wears the pictures its pieces were generated with, mended (the last section): the hide sea-green all over, cracked and wet, the
fins of the same green, the face-plate bone-white and worn, the beard nearly black. The page it had before (256 px) was painted a
deep sea teal going olive on the back. Seen by moon in the running game (2026-12-22) that teal went
electric blue and the plate blew out to white with its eyes lost in it: the moon lays its own blue on whatever is pale or blue. So the
hide was laid greener than it reads, and the mend does the same with the generator's picture (`SEA` in `mends/gnorri.py`): by moon it
is a sea-green body with a pale face and two dark sockets.

## Built (Phase 16b, 2026-12-21)

Built and drawn under `?models` and `?spawn=gnorri`: the standard budget (5,000 / 2,500 / 1,156 triangles, 256 px page, 53
texels to the metre), 55 bones, 19 clips, three morphs. Three Tripo parts below, none rigged by Tripo: the body grown to 1.70 m
at the sail’s crown, the longest spikes of its shoulders and arms pared (`gnorri_body.py`); the beard, set under the jaw from
cheek to cheek and carried by three strands of three bones; the fan, set along the outer edge of each forearm on three rays
that open and shut it (`gnorri_parts.py`). Its skeleton, weights by region, clips and paint are this repository’s (`gnorri.py`,
`_rig`, `_poses`, `_steps`, `_dress`, `_clips`, `_blows`, `_chain`, `_throws`, `_fall`, `_paint`). Tripo closed its mouth and
left the jaw a hollow horseshoe of bone: the slit is cut in the body’s field and the skin stretched between the jaw’s two sides,
so that it opens on a dark red mouth (37° in the spew).

It is a stooped biped on its toes, heavy, a sea-thing’s roll in its hips: the shoulders come round after the hips, the arms
swing late and long, the sail folds and lifts in four bones, the fans open and shut, the breath fills the chest by a morph
(`breath`), the brine fills the throat by another (`throat`). The beard’s locks, the sail’s bones and the fans’ rays are swung
by a small simulation baked into every clip (`gnorri_dress.py`); the game’s own springs (`CHAINS`) move the locks a little on
top. Hands are hung from the shoulders by a place and turned by where the palm must face, each wrist kept within what a wrist
can do (`LIMIT`: 70° of bend, 28° to either side, and a turn about the arm of 84° at most, 52° of it the forearm’s); a hand on
the ground comes down heel first and leaves it heel first (`gnorri_steps.py`: `off_ground`).

The stone it throws is a prop made in code (`gnorri_block.py`): a slab with the square spiral of the game’s own shot
(`shotShapesWork.ts`: `meander`) cut on its face, so what leaves its hands is what flies. It rides a bone of its own, is put away
inside the chest by a morph (`stone`, struck nowhere then: `HIDES`), is made whole under the ground by frame 12, gripped on 14, drawn
up and borne, and let go on 50.

Its moves `gnorri_fin`, `_set`, `_surge`, `_build`, `_build_2`, `_build_3`, `_brine`, `_stone` are in `src/data/foeMovesLesser.ts`;
the brine leaves the mouth at `[0, 0.78, 0.86]`. The stone leaves from its own middle, `[-0.34, 1.12, 1.16]`, the right palm flat on
its back face 42 cm behind, so that the game’s shot stands where the model’s block stood on the frame it is let go. Guard break and
parried borrow the stagger. Severed: the head at the neck and each forearm at the elbow, on the killing cut.

### Tripo

Three generations, each kept at the first try (`hd`, `v3.5-20261108`, text to model, textured, not rigged). The body,
**`s16b-gnorri-a1-20261221`**, task `01a29a5e-6537-7012-9915-068538c98953`, model `01a29a60-431a-77df-961c-2e7d3ae5bd8d`:

> A Gnorri from H. P. Lovecraft's "Through the Gates of the Silver Key", full body, neutral A-pose, standing on two legs
> facing straight ahead, symmetric. One hulking, stooped, finny sea creature that builds with stone, massive in the
> shoulders, with a hunched broad back, a thick neck and a low head set forward. Long heavy arms are held away from the body
> and end in big strong hands, each with four thick separate fingers, open and empty. Short thick legs set apart on broad
> flat webbed feet. One tall webbed fin with bony rays stands along the top of the head as a crest, another runs down the
> middle of the back, and one stands out from the outer edge of each forearm; every fin is thin, paler at its edge and
> stands clear of the body. The whole face is one pale, worn, bone-white bony plate grown from the skull, with two small
> dark eyes set in it and a plain closed mouth at its lower edge, the chin bare. Thick wet skin of deep sea teal, going
> olive on the back. Grim realistic cosmic horror creature, not cartoon. No clothing, tools or base.

Negative prompt: `beard, tentacles, hair, tail, turtle shell, fish head, shark, spikes, armour, clothing, weapon, tool, glowing eyes, open mouth, stone base, pedestal, cartoon, cute, toy`

It came with clawed three-toed feet on raised hocks and a skull’s sockets in the plate, and with spikes in spite of the negative
prompt: the short ones are kept. Its small eyes are painted deep in the two great sockets.

The beard, **`s16b-gnorri-beard-p1-20261221`**, task `01a29a63-51a6-7df3-a2c8-769d39723cdc`, model
`01a29a66-02e8-76c0-a738-030cb8de74e4`:

> One long wet beard on its own, hanging straight down from a curved upper edge shaped to fit under a broad jaw. It is made
> of about nine thick, heavy, tapering locks of soaked hair like strands of dark kelp, hanging side by side and close
> together, the middle locks the longest, each one clearly separate from the next at its lower half and ending in a point.
> Dark wet green-black, slick, with a few paler olive strands. A single isolated creature part. Grim realistic cosmic
> horror, not cartoon. No head, no face, no mouth, no body, no base.

Negative prompt: `head, face, lips, mouth, moustache, teeth, human, tentacles with suckers, octopus, braid, beads, jewellery, blond, white hair, plant pot, stand, stone base, pedestal, glowing, cartoon, cute, toy`

The fan of the forearm, **`s16b-gnorri-fin-p1-20261221`**, task `01a29a64-9cec-706a-8b84-4c39b7624382`, model
`01a29a66-2ee2-73e7-93dd-222128567e61`, set twice:

> One single webbed fin of a sea creature, on its own, standing upright and flat, seen from its broad side. A wide fan like
> a lionfish's or a gurnard's side fin: eight long, thin, slightly curved bony rays spread out like the ribs of a fan from
> one narrow thick fleshy root at the bottom, with thin wet deep teal-green skin stretched between them, the outer edge
> scalloped, ragged and paler where it thins. The whole fin is thin as leather and flat. A single isolated creature part.
> Grim realistic cosmic horror, not cartoon. No fish, no body, no base.

Negative prompt: `fish, body, head, eyes, tail, shark fin, wing, feathers, leaf, plant, shell, spikes, two fins, stand, stone base, pedestal, glowing, cartoon, cute, toy`

## Proof sheets (drawn offline from the built model)

- [gnorri_turn.png](gnorri_turn.png): the idle’s first frame, front, left, back and three-quarter; the face, its mouth shut and open
- [gnorri_gait.png](gnorri_gait.png): the idle (it turns an unseen block over in its hands), the walk, the run, the turn, the evade
- [gnorri_fin.png](gnorri_fin.png): frames 7-44, the coil, the forearm’s fan cutting across (struck 22-28), the turn run on
- [gnorri_set.png](gnorri_set.png): `gnorri_set` (struck 40-45) and `gnorri_surge` (struck 34-48)
- [gnorri_build.png](gnorri_build.png): the chain, right palm, left palm, both
- [gnorri_brine.png](gnorri_brine.png): the brine (loosed on 44) and the stone drawn, borne and thrown (loosed on 50)
- [gnorri_fall.png](gnorri_fall.png): the flinches, the stagger and the death

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`gnorri`, `gnorri_beard_640` (640 px), `gnorri_fin_512` (512 px);
2048 px a side where nothing else is said), on one sheet of 2048 × 3200: 557 texels to the metre where the baked page had 53. The few triangles that no cut
could put right, 12 % of its surface, wear a picture sampled anew from the originals' own colours (`gnorri_laid.jpg`). Cut along the pictures' islands, its
three levels have 18,505 / 7,292 / 3,250 triangles (they had 5,000 / 2,500 / 1,156); shape, bones, clips and hurt shapes are as they were. The file is 1,870
kB (was 758). What no generator made of it, 24 % of its surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on
the generator's own picture, at its full size and no further than this (`tools/creatures/mends/gnorri.py`): “the bearded and finny Gnorri” of “the twilight
sea” (Through the Gates of the Silver Key): the generator had painted it slate blue and as if the light came from its left alone, so that by moon one half of
it went into the ground's own blue and the other, with the arm that strikes, into the night. The dark of it is brought up to the light of the rest, its gleams
stay as they came, and it is sea-green; the bone stays the bone it came, and the plate over the face, which went half blue on the brow and brown on its right,
is bone all over: the pale face it is known by from afar. The same hide.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The plate's two great sockets came filled with rubble, blind. The mend darkens them and sets in each a small wet black eye with one pale glint; they have no light.
The painter has what no generator made: the dark red inside of the mouth that was cut, the skin between the two sides of the jaw (in the picture's own colours), and
the block of stone it throws, which is by far the most of it and lies inside the chest until it is drawn. The block keeps its own stone, for nothing the painter
does here is brought to the colours of the hide (`MATCHED` in `gnorri_wear.py`).
