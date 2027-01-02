# 58. Being of Ib

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `being_of_ib` · lesser · `skirmisher` · built (Phase 16b)

[The Doom that Came to Sarnath](https://www.hplovecraft.com/writings/texts/fiction/ds.aspx): the beings of Ib “were in hue as
green as the lake and the mists that rise above it; … they had bulging eyes, pouting, flabby lips, and curious ears, and were
without voice. … they descended one night from the moon in a mist”. They “worshipped a sea-green stone idol chiselled in the
likeness of Bokrug, the great water-lizard; before which they danced horribly when the moon was gibbous”, and “one day
discovered fire, and thereafter kindled flames on many ceremonial occasions.” The men of Sarnath found them “weak, and soft
as jelly to the touch of stones and spears and arrows.” On the night of the doom the banquet-hall held “a horde of
indescribable green voiceless things with bulging eyes, pouting, flabby lips, and curious ears; things which danced
horribly, bearing in their paws golden platters set with rubies and diamonds containing uncouth flames.”

| The tale says | The sprite says | The model does |
|---|---|---|
| Green as the lake; bulging eyes; pouting, flabby lips; curious ears | A green gaunt goblin-humanoid, bulging eyes, flabby red lips, long claws, crouching. Frames 775, 796, 790, 796m, 786, 787. | Keep the sprite: it is the tale. Lake-green skin, the bulging eyes, the heavy pouting lips. The ears are a scallop shell a side, pleated and large, cut from another take’s head (one ear, mirrored). |
| Soft as jelly; without voice | — | The flesh wobbles after every step, landing and hit (morphs, a damped ripple). It never cries. |
| Golden platters set with rubies and diamonds, holding flames; the dance | — | A rigid golden platter in the paws, put away into the belly for the run, the lurch and the mist; its fire is three tongues of flame on bones of their own. |

## Body and motion

**H / R / aim** 1.700 / 0.440 / 1.020 m. 130 HP, 30 poise, damage 18, speed 3.6 m/s, aura 0.3, sanity damage 2.
A crouching biped with long arms and paws, soft-fleshed. It walks bowed and loose; it dances when it fights. At rest
the lips work without sound and the flesh trembles. The turn is a shuffle. Hits make the jelly ripple (shape keys), not
the rig. Cap the neck and arms for a killing cut (`gore.ts`: sever, ichor). On death it slumps and spreads a little.
Current note: “Grey, bulging-eyed, froglike and mute” — the tale says green. Proposed: *Green as the lake of Ib, with
bulging eyes, pouting flabby lips and curious ears, and without voice. They came down from the moon in a mist. Sarnath
was built where they lived.*

## Proposed §10 attacks

Far bracket 3–10 m. Total power **4.70**. The tale’s dance, platters, flames and mist; no cry, since they are without
voice.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `ib_lips` · bite | 24/6/22 | 0.60 | The flabby `lips` push out and close on you, a soft wet smack. Guard. |
| `ib_platter` · slam | 34/5/34 | 1.10 | The golden `platter` comes down flat, flame and all. Roll aside as it lifts. |
| `ib_lurch` · lunge | 30/12/36 | 0.75 | The soft `body` lurches 3 m and falls on you. Roll aside as it sags back. |
| `ib_dance` · combo | 24/6/8 | 0.50 | The horrible dance: `pawR` swings… |
| `ib_dance_2` · combo_2 | 18/6/10 | 0.50 | …`pawL` swings back… |
| `ib_dance_3` · combo_3 | 44/6/38 | 0.85 | …and both `feet` stamp down. Guard twice and roll the stamp. |
| `ib_flame` · spit | 46/1/38 | 0.40 | The `platter` tips its flame at you (8 m/s, lobbed); it burns where it lands (radius 1.2, 3.3 s). Leave the fire. |
| `ib_mist` · dream_cloud | 50/1/46 | 0 | A green mist breathes from the `mouth` and drifts (radius 2.4, 5 s, mind 0.25). Walk out of it. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `ib_lips` | 0–1.8 | 0.80 | 0.40 | 0.90 | 0° to 0° | 0.70 |
| `ib_platter` | 0–2.1 | 1.20 | 0.65 | 0.40 | 0° to 0° | 0.30 |
| `ib_lurch` | 2–5.5 | 1.00 | 0.60 | 0.55 | 10° to −10° | 3.00 |
| `ib_dance` | 0–3 | 1.20 | 0.45 | 0.60 | 70° to −70° | 1.50 |
| `ib_dance_2` | link | 1.20 | 0.45 | 0.60 | −70° to 70° | 0.50 |
| `ib_dance_3` | link | 1.30 | 0.60 | 0.20 | 0° to 0° | 1.00 |

## Invented, fitting

The tale has the beings dance, carry flaming platters and come in a mist, but never strike: every blow is read from those.
The bite by the lips is the game’s (`bite` is an old job). The mist on the mind is from “descended one night from the moon
in a mist”. Since they “were without voice”, the cries in `creatureSounds.ts` (croak, gargle, frog) become body sounds only:
a wet smack, the slap of soft feet, the flame’s hiss.

The staging the tale does not give, invented to fit it: the flame drunk in and grown before it is tipped, the look into the emptied
bowl and the small flame that comes up in it again; the platter pressed away into its own jelly and brought out of it; the bow over
the dish and its lifting to the brow, as to Bokrug; the two hops round after the platter and the frog's leap that ends the dance; the
paws laid on its breast for the mist; at its death the moment it stands as if it listened, and the dish that falls first and rings
over on its rim. The ears fold and stand each in its own time; the eyes go each its own way.

## Page and paint

On the 256 px page paint the skin the green of a lake under mist, paler on the belly, the lips a dull swollen red-green,
the eyes glassy and pale, the platter bright gold with eight stones in its rim, four red and four white turn about (Tripo made eight, the red ones magenta: painted red).
(So it was first painted; what it wears today: the last section.)

Draft Tripo prompt for the being of Ib

> One crouching soft-fleshed humanoid creature, green as lake water, gaunt limbs with long thin paws, large bulging
> glassy eyes, heavy pouting flabby lips, a hairless round head. Jelly-soft wet skin. Neutral crouched standing pose,
> arms slightly away from the body, paws open and empty, mouth closed. No ears, clothing or base.
>
> Parts: one large oddly folded ear; one round golden platter with a raised rim set with red and white gems.

## Built (Phase 16b, 2026-12-21)

The standard budget (4,992 / 2,500 / 1,150 triangles, 256 px page), 53 bones, 19 clips (1,201 frames), 13 morphs, 702 KB. The
Tripo HD body `a2` below, unrigged (`tripo_body.py`), grown to 1.70 m as it stands bowed, remeshed closed and its field worked
(`being_of_ib_body.py`): its thorny strands and pointed elf's ears opened away and what is left smoothed, for the tale has them
"soft as jelly"; the ears of `a3`, scallop shells, set where the others were. It is weighted by region (`_skin.py`) onto our own
skeleton (`being_of_ib.py`): the trunk in three, neck, head, jaw, a bone to each lip, the eyes as balls in their lids, two bones
an ear, shoulder blades, arms with a twist bone, three fingers and a thumb of two joints each, legs, toes, the platter, and a
bone to each of three flames. The paws keep the long fingers the body came with, in place of the sprite's claws. The page is
Tripo's own, carried to lake green, paler down the front, the lips dull red going green, the eyes pale and clouded with a dim
pupil so that their turning is seen (`_paint.py`). Its green holds little blue and the flesh is laid at 0.80 of full: seen by moon in
the game, with more of either it went to ice and its crown to white. (Overtaken by the last section.)

**The platter** (`_platter.py`) is a Tripo part 42 cm across, rigid on one bone. In the carried pose both palms are under it, thumbs
beside the rim, fitted to within half a centimetre of its foot; `_hold.py` solves the arms from where the dish is, and keeps every
wrist within its range (a bend of 70° at the most, a turn of 92° from thumb-up at the most: measured over every frame). A free paw
goes palm first. The flames are fire, not an organ: three tongues made in code as the game's candle flames are, glowing on the page in
the hue the thrown one has (`src/data/shotForms.ts`); they stand up whatever the dish does, lick, stream from the dish's way, leap
(`flare`) and go out (`flameout`). Dish and fire together are put away into the belly by a morph (`stowed`, `HIDES`: struck nowhere
then) in the run, the lurch and the mist, and brought out again before the clip ends.

**The jelly** (`_jelly.py`): the belly and the breast, the haunches and the thighs sag, lift and swing (`sag`, `lift`, `swayL`,
`swayR`) on a damped ripple a moment after every footfall, landing and hit; `quiver`, which the game never lets rest; the breath
(`full`, `empty`), the lips pushed out (`pout`), the eyes swelling (`bulge`), and the slump of its death (`slump`).

**The clips** (`_clips.py`, `_fall.py`, `_blows.py`, `_dance.py`, keyed with `_kit.py`). It stands and sways as a weed does in slow
water, each joint of the trunk after the one below, the lips working without a sound; walks loose from the hips, the long feet slapping
down, the platter level; runs a boneless lope, the arms trailing; turns in a shuffle; is thrown aside in one low hop, the platter
hugged to it. `ib_lips`: the head sinks back, and is thrust out on a neck that stretches, the lips swelling out and closing.
`ib_platter`: it bows to the dish, lifts it over its brow, and brings it down flat. `ib_lurch`: all of it sags back, then is flung
3 m, arms wide, and falls on you breast first. `ib_dance`, `_2`, `_3`: the right paw swings across palm first with the platter flung out
behind; the platter goes over and the left comes back; it goes once round after the dish in two hops, leaps with its knees drawn up,
and comes down on both long feet. `ib_flame`: the fire grows, the dish is thrust out and tipped, and the flame leaves it on frame 46
from the bowl itself (`at: [0, 1.03, 0.97]` in `src/data/foeMovesLesser.ts`). `ib_mist`: the breast blown up under its paws, then the
lips a ring and the breast falling in, the mist from the `mouth` on 50. Slain, the dish falls first and its fire goes out; the knees
give, it folds down between them and lies on its cheek, the lips going on a little after.

Severed: the head and the arms, each on the killing cut. Struck and thrown parts: `body`, `head`, `lips`, `platter`, `armL`/`armR`,
`pawL`/`pawR`, `legL`/`legR`, `footL`/`footR`, `earL`/`earR`. `flame` is a loose part (fire: what it licks it does not pierce) and the
thin pleated ears are cloth in the self-hit pass. The guard broken and the parry play the stagger, slower.

### Tripo

Four bodies and one platter, text to model. **Built: `s16b-being_of_ib-a2-20261221`**, task `01a29a63-0517-7578-89b9-c82a1031da44`,
model `01a29a65-2d8a-765d-9bb8-c384789d492e` (`hd`, `v3.5-20261108`, textured), unrigged: lean and stooped, the eyes bulging and
glassy, the lips red and pouting. Its thorny strands and its elf's ears are taken off in code.

> A being of Ib from H. P. Lovecraft's "The Doom That Came to Sarnath", full body, standing on two bent legs in a slight crouch,
> both feet flat, arms hanging away from the body, facing straight ahead, symmetric. One tall, gaunt, hairless, sickly humanoid
> thing from a stagnant lake, with a grown man's proportions and a head no larger than a grown man's, hunched at the shoulders.
> Soft, slack, wet, jelly-like flesh hangs loose on thin limbs, lake-green and mottled, paler on the sunken belly. Long thin arms
> end in long limp paws with four thin separate fingers, open and empty; long flat bare feet. The head is low-browed, broad and
> sloping, with two dull, clouded, BULGING eyes like a dead fish's, set wide apart and swelling out under heavy wet lids; a wide
> mouth whose thick, swollen, POUTING, FLABBY lips hang forward, closed, dull red-green, like a grouper's; almost no nose; and two
> CURIOUS EARS, large, thin, crumpled and folded like wet leaves, standing out from the sides of the head. Grim, unsettling,
> realistic cosmic horror, not cartoon. No clothing, no base.

Negative prompt: `cute, cartoon, big head, baby, child, gremlin, goblin, elf, pointed ears, round white eyeballs, black dot pupils, bird beak, nose, hair, fur, teeth, fangs, open mouth, horns, tail, claws, big muscles, clothing, loincloth, jewellery, weapon, plate, glowing eyes, stone base, pedestal, toy`

The ears, cut from **`s16b-being_of_ib-a3-20261221`**, task `01a29a6d-5492-704a-8bf8-fd291e346172`, model
`01a29a6f-4b2f-7149-9b56-97559b70f980` (`hd`, `v3.5-20261108`, textured), unrigged. The rest of it is set aside: a pot belly, barbels, a
frog's flat mouth, brown pupils.

> A being of Ib from H. P. Lovecraft's "The Doom That Came to Sarnath", full body, standing on two bent legs in a slight crouch,
> both feet flat, arms hanging away from the body, facing straight ahead, symmetric. One tall, stooped, hairless humanoid lake-
> thing with a grown man's proportions and the soft, slack, boneless flesh of a jellyfish: smooth wet frog-like skin hanging in
> loose rounded folds on long limbs, lake-green and mottled, paler on the sagging belly. Long limp arms end in long soft webbed
> paws with four thick blunt fingers, open and empty; long flat bare feet. The head is a drowned fish's more than a man's: broad,
> low and sloping, with two dull clouded BULGING eyes set wide apart on its sides, swelling out under heavy wet lids; a wide mouth
> whose thick, swollen, POUTING, FLABBY lips hang forward like a grouper's, closed, dull red-green; no nose; and two CURIOUS EARS,
> round, thick, frilled and folded like wet tree-fungus or a scallop shell, standing out from the sides of the head. Grim,
> unsettling, realistic cosmic horror, not cartoon. No clothing, no base.

Negative prompt: `pointed ears, elf, goblin, gremlin, alien grey, cute, cartoon, big head, baby, child, spikes, thorns, leaves, roots, vines, veins, ribs, skeleton, round white eyeballs, black dot pupils, bird beak, nose, hair, fur, teeth, fangs, open mouth, horns, tail, claws, big muscles, clothing, loincloth, jewellery, weapon, plate, glowing eyes, stone base, pedestal, toy`

The platter, **`s16b-being_of_ib-platter-p1-20261221`**, task `01a29a63-4e38-7a6a-9050-ab67d72b6b44`, model
`01a29a66-b348-74bd-9c74-a8fef896feff` (`hd`, `v3.5-20261108`, textured), unrigged:

> One old golden platter from the drowned city in H. P. Lovecraft's "The Doom That Came to Sarnath", lying flat and level, seen
> whole. A round, shallow, heavy golden dish about forty centimetres across, with a smooth slightly hollow middle, empty, and a
> broad raised rim. Set evenly around the rim are exactly FIVE large plain round gemstones: three dull red rubies and two clear
> white diamonds. Worn, dented, dull old yellow gold with green-black grime in its hollows. A single isolated object on its own.
> Grim realistic, not cartoon. No food, no fire, no flame, no hand, no stand or base.

Negative prompt: `food, fire, flame, candle, bowl, cup, goblet, legs, handles, hand, table, cloth, many small gems, glowing, coins, stand, stone base, pedestal, cartoon, toy`

Set aside: a1 (task `01a29a5e-80a1-7275-bca0-749e215ee57a`, model `01a29a5f-bba2-7016-a331-0e0fb3e52d77`: a cartoon goblin with googly
eyes) and a4 (task `01a29a71-1784-709f-af98-b3e9748e7209`, model `01a29a72-63a6-7d8b-bb65-541e20b3d6c3`: pale and comic, its tongue out).

## Proof sheets (posed and drawn offline, from the built mesh and page)

- [being_of_ib_turn.png](being_of_ib_turn.png): the carried pose from six sides; the face, the ears and the platter close
- [being_of_ib_gait.png](being_of_ib_gait.png): the idle, the walk, the run (the platter put away, the arms trailing) and the evade
- [being_of_ib_paws.png](being_of_ib_paws.png): the paws close, under the dish, free in the blows, on the breast for the mist, and dead
- [being_of_ib_platter.png](being_of_ib_platter.png): `ib_lips`, `ib_platter` and `ib_flame`, tell to rest (the flame leaves on 46)
- [being_of_ib_dance.png](being_of_ib_dance.png): the dance of three links, the hops round and the leap
- [being_of_ib_lurch.png](being_of_ib_lurch.png): `ib_lurch`, the platter pressed away, the sag, the fall and the gathering up
- [being_of_ib_mist.png](being_of_ib_mist.png): `ib_mist`, the breath drawn in and the mist let go on 50, the lips close
- [being_of_ib_fall.png](being_of_ib_fall.png): the four hurts, the stagger, and the death

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`being_of_ib`, `being_of_ib_ears_1024` (1024 px),
`being_of_ib_platter_896` (896 px); 2048 px a side where nothing else is said), on one sheet of 2048 × 3280: 827 texels to the metre where the baked page had
94. The few triangles that no cut could put right, 10 % of its surface, wear a picture sampled anew from the originals' own colours (`being_of_ib_laid.jpg`).
Cut along the pictures' islands, its three levels have 12,072 / 5,608 / 2,788 triangles (they had 4,992 / 2,500 / 1,150); shape, bones, clips and hurt shapes
are as they were. The file is 1,812 kB (was 701). What no generator made of it, 3 % of its surface, is painted by its painter, at the new grain and in the
colours of what it joins. Put right on the generator's own picture, at its full size and no further than this (`tools/creatures/mends/being_of_ib.py`): “in
hue as green as the lake and the mists that rise above it” (The Doom That Came to Sarnath). It came grey down the limbs and the back: its hide is turned
toward the lake's green, less where it is pale, which is the mist's; its light and its mottling stay as they are, and its lips red. “curious ears”, on a head
“in hue as green as the lake”: the shells of the other take came cream with ochre rims. They go the head's green, their pleats as pale beside their folds as
they were. “golden platters set with rubies and diamonds”: its rubies came magenta.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Its eyes are mended too, “they had bulging eyes”: they came as balls of dark grey glass, which from any way off were two holes in the head. They are a dead
fish's now, pale and clouded over, with a dim pupil in each by which their turning is seen; the wet light on them and the veins in them stay. The pale of
the balls is lit of itself, for by them it is found at night.

Of the painter's work only the flames are still seen, and a few small places on the dish.
