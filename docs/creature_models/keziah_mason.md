# Keziah Mason

Phase 6 (docs/CREATURE_MODELS.md §15), by §12's method and her decided table (docs/CREATURE_REVIEWS.md §5, decided 2026-12-05: the
author's "go" to all seven): the witch of the garret, the tale's crone and not her painted frames' charcoal-robed caster. Her files:
`tools/creatures/creatures/keziah_mason*.py` (the body, its knife and bowl, its clips, blows, arts and fall, its page), her
blows' data in `src/data/bossMovesFirst.ts`, her death's in `src/data/bossDeathsWaking.ts`. Brown Jenkin, fought with her, has his
own sheet (`brown_jenkin.md`).

> **Remade with Tripo (2026-12-10).** Her body, skeleton, page and clips are new ("Remade with Tripo" below); her robe's file
> (`keziah_mason_robe.py`) is gone, the knife and bowl in `keziah_mason_held.py`. What follows is the sheet as built on
> 2026-12-06; where it names the clay body, its robe or its sizes, that section stands over it. What she wears now, and how her
> knife and her bowl are painted, is in the last section.

## The tale, the sprite and the model

**The tale's words** ("The Dreams in the Witch House", written 1932, Weird Tales, July 1933):

> "Her bent back, long nose, and shrivelled chin were unmistakable, and her shapeless brown garments were like those he remembered."

> "...a little old woman in rags..."; "the crone's withered claws"; "the evil, sardonic, and seemingly unmotivated stare of the
> beldame..."

> "...a gleaming, grotesque-hafted knife in her right hand, and a queerly proportioned pale metal bowl covered with curiously chased
> designs and having delicate lateral handles in her left."

> "...those murderous claws had locked themselves tightly around his own throat... Her strength was altogether superhuman..."

Her bones: "a rather undersized, bent female of advanced years", "mixed with shreds of rotten brownish cloth". Her frames
(`canonLooks: true`) agree with much: a hunched old woman, grey-haired, in a long tattered robe, a bowl held out in one hand. Their
robe is charcoal where the tale's garments are brown, and the tale outranks them (§3).

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| the woman | "a rather undersized, bent female of advanced years", "her bent back" | a hunched robed figure, 1.8 m | a small, narrow old woman, 1.40 m to the crown as she stands bent (in her 1.44 m capsule): the back bowed, the head thrust forward and lifted to stare out from under the brow |
| her dress | "shapeless brown garments", "a little old woman in rags", "shreds of rotten brownish cloth" | a long tattered charcoal robe | a shapeless brown wool gone to rags, closed all round, its hem torn to ragged flaps; plain dark shoes under it (the tale is silent: the plainest) |
| her face | "long nose, and shrivelled chin", "evilly-grinning" | a hooded old face | the long hooked nose, the shrivelled chin, the face sallow, creased and spotted; thin grey hair (the frames'; the tale is silent), the scalp showing through it |
| her eyes | "the evil, sardonic ... stare" | | small and dark under the brow, with no light in them |
| her hands | "withered claws", "murderous claws", a strength "altogether superhuman" | | bony old hands, the fingers crooked and knotted, the nails long |
| what she holds | the knife in her right hand, the bowl in her left | a bowl held out | the knife and the bowl in her hands the whole fight, on rigid bones under them (docs/DECISIONS.md, 2026-12-05) |
| her light | "the old woman seemed to radiate a faint violet light" | | her violet is her death's and her realm's light, not a lamp in her model |

## Sheet (§12.1)

**Size and capsule** (data/bodies.ts): robed, scale 1.6: 1.44 m high, 0.32 m in radius. Carried bent, as every clip carries her
(`CARRY`), she stands 1.39 to 1.41 m to the crown; her clay, straight and never drawn so, 1.53 m (`model.over`: 0.09).

**Bones**: a plantigrade biped (`biped.py`), narrow-shouldered, with hands of a thumb and two fingers, a jaw, her garments below the
waist closed all round on eight columns of two bones from the hips nearly to the ground, folding at the knee (each kin to both
thighs; each point of the cloth on its two nearest columns, tools/creatures/drape.py, since 2026-12-06: four skirts parted and showed
the legs between them), and two bones of what she holds: `knife` under the right hand, `bowl` under the left. The game hangs her
garments as cloth (render/models/modelDrape.ts). Parts: hips, robe, chest, head, jaw, each arm, forearm and hand, each thigh, shin and
foot, the knife and the bowl. Anchors besides the eyes, muzzle, mouth, brow, palms and feet: `knife`, the blade's point. Nothing is
severed: the chain takes her by the throat, and no blade parts her (`SEVER = {}`).

**Her page** (512 px, painted in code, `keziah_mason_paint.py`): the brown wool coarse and dull, darker in its folds and stained in
blotches, worn paler at the ragged hems; the shoes dark; the face and claws an old woman's, sallow, creased across the brow and down
the cheeks, spotted, the knuckles creased; the hair thin and grey with the scalp through it; the eyes small and dark; the blade
gleaming, the haft dark; the bowl a pale metal with fine lines chased about it. Brought to the frames' own mean. Nothing keeps its
own light.

**The budget**: a horror's, its headroom used (Phase 6b, 2026-12-05): 14,000 / 6,800 / 3,000 triangles; her garments below the waist
(closed all round, the hem ragged), the knife and the bowl are 664 of the first, made by hand (544 with the four skirts they were).

## Clips (§8)

Twenty-one. **Carried**: `idle` (6 s; the stare, a shallow old breath, the claws crooking), `walk` (slow and short, bent, as the tale
has her move: she never runs or leaps), `run` (hurried, bent further), `turn`, four hurts. **Her own**: `stagger`, `death`, the
rats' coming (`summon`: she does nothing to call them, turns her head to the rat-holes and grins as they come), and her blows and
arts below. **Laid over whatever plays**: `speak`, the jaw to her croaking words, and `phase`, her second phase's coming: the bowl
and the knife raised before her, as at the rite.

**Her arrival** (`arrive`, 424 frames, 2026-12-23): she "always appeared out of thin air near the corner where the downward slant met the
inward slant. She seemed to crystallise at a point closer to the ceiling than to the floor". So she is there edgewise, off the floor and
out of true with it; turns out of that angle, past it and back, and is let down on her feet. Then the stare, the knife beside it, and
the bowl held out.

## Her blows (as decided)

Each on its move's frames from the game (`build/game.json`); what strikes is within 0.15 m of the game's hit sphere on every frame the
blow is open (check.py).

| blow | performed by | as the clip has it | worst gap |
|---|---|---|---|
| `keziah_knife` | `knife` | the knife drawn back at her right and drawn across before her, from her right to her left | 4 cm out from it |
| `keziah_rite` | `knife` | the knife raised "as high as her right hand could reach", held there, and brought down | inside by 21 cm |
| `keziah_throttle` | `palmL`, `palmR` | the claws come in from wide apart and lock at the throat as she steps in, with a strength past an old woman's; held; let go | inside by 13 cm |
| `keziah_yank` | `palmL`, `palmR` | she seizes the investigator by the shoulders and yanks them out to her side, into empty space | inside by 13 cm |
| `keziah_arms` | her arms | she strains up and crosses her arms "in a singular fashion", held while the investigator is drawn along their angle; uncrossed as her claws come up for the throttle | (no sphere) |
| `keziah_eye` | her face | the stare turned full on the investigator, grinning | (no sphere) |
| `keziah_croak` | her mouth | the bowl held up in her left hand, the jaw to the croaking ritual | (no sphere) |
| `keziah_step` | the whole body | she is gone, and out of the air within her knife's reach of the investigator, forming high and settling, the knife in her hand | (no sphere) |

## Her fall

**Her fall** is the tale's (data/bossDeathsWaking.ts): the crucifix's chain takes her by the throat; her claws go to it, she writhes,
goes onto her knees and down onto her face, and lies still where she has fallen as the violet light about her goes out.

## Proof (§13)

The four sides beside the sprite, idle, under the moon (`creature_shots.mjs keziah_mason turn`); the model at the left of each frame,
the painted frames at the right. A small bent crone in brown wool where the frames stand a taller figure in charcoal, the bowl low in
her left hand. Under the arena's moon her pale skin and thin grey hair take its teal, as the frames do:

![four sides under the moon](keziah_mason_turn_moon.png)

The same by the lantern (`--light lantern`):

![four sides by the lantern](keziah_mason_turn_lantern.png)

Her silhouette beside the sprite's at 5, 10 and 25 m, from the front, her left and three-quarters (`blockout`):

![at 5, 10 and 25 m](keziah_mason_blockout.png)

Her four blows at a frame they strike on, the game's volumes drawn (`strike <move> --volumes`: red the blow's sphere, green the capsule
she is struck by): the knife drawn across; the rite's knife brought down; the throttle, both claws at the throat; the yank, the
shoulders seized:

![her blows at their strike frames](keziah_mason_strike.png)

Her arts and acts (`clip`): her arms crossed "in a singular fashion" (frame 50), the bowl held up to the croak (frame 60, from before her), forming out
of the air at her step (frame 24), turned to the rat-holes as the rats come (`summon`, frame 44), the stare (frame 44), and her second
phase's bowl and knife raised (frame 30):

![her acts](keziah_mason_acts.png)

The killing blow (the cane's first light blow, `cut light1 --kill`; frames 2 to 70). The green motes are the Echoes the investigator
draws in:

![the killing blow](keziah_mason_kill.png)

Her page (512 px, painted in code):

![her page](keziah_mason_page.png)

**Size**: `public/creatures/models/keziah_mason.s7m` is 1,852,204 bytes (871,610 gzipped): 14,000 / 6,800 / 3,000 triangles,
47 bones, 21 clips, one 1024 px page (2026-12-06, her garments closed and hung as cloth; Phase 6b's was 1,833,924 bytes and 39 bones,
the first 836,116 bytes, 35 bones and a 512 px page). `check.py keziah_mason` is clean and so is the self-hit gate: nothing of her
touches anything else of her on any frame of any clip; in the game the cloth keeps 1.5 cm from every leg and foot in every clip
(tests/modelDrapeBuilt.test.ts); no bone turns more than 57° between two frames (the right
forearm, as the knife is drawn across). Carried bent, she stands 1.39 to 1.41 m at idle, 1.28 to 1.32 m in her hurried run.

**Her balance** (`BALANCE_WRITE=1 npm run audit`, docs/BALANCE.md): at her standing (the eighth horror met) the bot's fight with her cost 0.37 of a life against a floor of 0.38, and more health did not raise it (1,750 cost 0.36, 1,900 0.35). So (2026-12-05) her damage is 44 (from 38): 0.42 of a life.

## What I could not judge

Whether a small bent crone in brown reads at 25 m as the fight's centre beside her frames' taller charcoal figure: she is half a
metre shorter, and the knife's gleam and the pale bowl are what catch the light. The motion in the claws, and her croak by ear.

## Remade with Tripo (2026-12-10)

Asked for: the creatures remade with Tripo AI, one at a time (docs/CREATURE_MODELS.md, "Where it stands"), the list's sixth. Only the
model and its animations are new; her data (blows, numbers, lines, sounds, capsule), clip names, strike and loose frames, part and anchor
names (the gown is still `robe`), tale words and look stand as they were. The clay body's sections above stay as they were, under the
note at the top.

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard), face limit 150,000), from the tale's words and
the sheet's look:

> Keziah Mason, the witch of H. P. Lovecraft's "The Dreams in the Witch House": a little, undersized, bent female of very advanced
> years, a crone escaped from Salem in 1692. Full body, standing in a symmetric A-pose, arms held away from the body, hands open and
> empty with the fingers apart, feet a little apart. Her back bent and bowed with age, a hump of age between the shoulders, the head
> thrust forward on a scrawny neck. A long hooked nose, a shrivelled chin jutting up toward it, sunken cheeks, a deeply creased,
> sallow, spotted face, thin lips drawn back in an evil, sardonic grin, small dark deep-set eyes with no light in them. Thin, lank grey
> hair straggling past the ears, the scalp showing through. Shapeless brown garments gone to rags: a loose, coarse, rotten brown wool
> gown closed all round, falling from the shoulders to the ankles, stained and darker in its folds, its hem torn into ragged strips,
> loose ragged sleeves ending above the wrists. Bony withered forearms; hands like claws, long knotted crooked fingers, long dirty
> nails. Plain dark worn shoes under the hem. Grim realistic horror, frightening, not cartoon.

Negative prompt: `cartoon, cute, comic, caricature, chibi, Halloween witch, pointed hat, hat, hood, cloak, cape, shawl, broom, cauldron,
wand, staff, knife, dagger, bowl, cup, weapon, anything held in the hands, glowing eyes, green skin, warts, jewellery, necklace, belt,
pouch, black robe, grey robe, young, beautiful, base, pedestal` (the knife and the bowl are ours, held in her hands as before; nothing
the tale does not give her).

**The candidate** (one generation, `s12-keziah_mason-a`, task `01a25d49-1065-77e3-893e-339a988e1e5c`, model
`01a25d4a-8b3e-7af8-b01e-b7e4b85dc8b8`): **kept**. A small, bent crone in brown rags to the ankles, long straggling grey hair, a hooked
nose and a sallow creased face, claw hands, dark shoes, the head thrust well forward of the hips and the knees bent; grim, nothing
comic. **Rigged by Tripo** (biped, `s12-keziah_mason-a-rig`, task `01a25d4f-f706-7709-86b6-895c346bcc80`, model
`01a25d50-657c-7eca-aa4f-542ca6f93fb2`), exported as glb (`s12-keziah_mason-a-rig-glb`, task `01a25d51-6c67-7a58-9f66-9ff0c0a8917f`):
its skin is the body's weights, its joints read for the kit's frame (`J`), Simon Orne's way (`tripo.Fitted`).

**What I changed by hand** (the body is Tripo's, decimated by our own welded decimation, `mesh_ops.py`, to 14,000 / 6,800 / 3,000
triangles, a horror's budget; never Tripo's Smart Mesh; the far level closed by voxels before its collapse, `mesh_close.py`, where its
loops stalled it at 4,292):

1. **Grown to 1.40 m** at her crown (the clay body's carried height) and moved 2.8 cm to her centre (`DX`): Tripo's mesh and rig both
   stood off it.
2. **A jaw** (Tripo's rig has none): the lower lip and the shrivelled chin, within the chin's breadth, go on `jaw`, so she croaks and
   speaks as the clay body did.
3. **Her gown hangs as cloth** (`keziah_mason.py` `ROWS`, `TAILS`, `DRAPE`, unchanged): Tripo bound the gown below the hips to the
   thighs and shins; what of it the legs held is put on the garment's columns (`_skirts`, the Dagon priest's way: eight round her, two
   bones each), its legs pressing it no more than 4 cm (`CLOTH`). Her robe's file is gone; the knife and the chased bowl, all that was
   left in it, are in `keziah_mason_held.py`. Her clay for the self-hit pass (`clay()`) is Tripo's, with thin cones for the legs inside
   the gown and the forearms 2.5 cm shorter, as the claws close past them.
4. **Her hands kept off her head, her hair and her skirts.** Tripo's head stands further forward over the shoulders and its hair hangs
   thick to them, and its skirts fill the hips: in the knife the hand is drawn back nearer and lower and carried out from her hip until
   the cut comes round (`OUT`), the left hand carried clear after it; in the rite the knife is raised out at her right, not straight up
   through her hair; in the throttle the claws close wider at her right, outside the hanging hair, and the head is lifted less after;
   in the yank the grip is lower and wider and her head turned from her own arm; her arms cross lower in her arts, and in the hurt from
   behind her left hand is drawn in before the skirts. Tripo's thighs lean forward to its bent knees, close behind the gown's front: as
   she holds the throat her hips are drawn back over her feet (`HOLD`), her trunk straightened by her spine more than her pelvis, and
   lying dead her pelvis is turned on past level, or her knees came through the gown's front. Never a blow's number or frame.
5. **The page** (as first remade; now "Its own texture again", at the end): Tripo's colour found again on the baked mesh, shaded by its occlusion and its mean brought
   to the painted frames' (`MATTER`, at 1.0: `EXPOSURE`, as the clay body's), the pale above the mean lifted (`PALE` 0.6); the knife and bowl painted as before. No
   scan is used.

**Proof**: `build.py` writes 2,191,300 bytes (959,665 gzipped; 23,798 triangles over three levels, 47 bones, 21 clips, one 1024 px
page, 216 texels to the metre), no warnings. `check.py`: clean; nothing passes through her own body on any clip (the deepest touch
1.4 cm, the throttle's right arm brushing her hanging hair; the cloth pressed 4.1 cm by the left forearm on two frames of the hurt from
the left, brief and unseen in play); every striking point within its hit sphere on every active frame (at the worst 0 cm from the
sphere's surface, the yank, 15 allowed); no bone turns more than 57° between two frames (the knife's). `tests/modelDrapeBuilt.test.ts`: no leg comes through the gown on any clip.
`hurt_bake`: 27 capsules, 15 clips, 2,811 keys.

By the moon and by the lantern, four sides and the two quarters (the model at the left, its sprite at the right):
![turn by the moon](keziah_mason_tripo_turn_moon.png)
![turn by the lantern](keziah_mason_tripo_turn_lantern.png)

Her blows at the frames they strike on, with the fight's volumes (the knife, the rite, the throttle, the yank, one row each), and her
acts (the idle, the walk, the arms):
![her blows](keziah_mason_tripo_strike.png)
![her acts](keziah_mason_tripo_acts.png)

**What falls short**: Tripo gave her thick, long grey hair, not thin and lank with the scalp showing; her knees are bent deep, so she
reads crouched more than bowed; her claws came reddish from Tripo's colour (put right since: the last section); she is dark at a distance, the knife and bowl what catch the
light; her blows' clips are reshaped round the new body (the rite's knife raised out at her side, the throttle's claws wider), each
still within its hit sphere; the page uses 26% of its area (Tripo's charts are many and small: 2,025 of them); the file is 18% larger
than the clay body's.

## Its own texture again (2026-12-24; overtaken by the last section)

At the author's word (2026-12-24) the page is Tripo's own texture (`keziah_mason_paint.py`, `tripo_page.worn`): the ragged brown wool, the creased and
spotted face, the claws, the thin grey hair. Wool, flesh and hair are each held at a brightness of their own (.15, .27, .27), so that her face and her hands
are seen at play distance (she was dark all over). Put right: her raw red pink goes 0.45 of the way to a sallow one. Painted still: the knife and the
bowl, made by hand. Its colour is now its page's own (`OWN_MATTER`).

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`keziah_mason`, 2048 px a side), on one sheet of 2048 × 2168: 735
texels to the metre where the baked page had 241. The few triangles that no cut could put right, 2 % of its surface, wear a picture sampled anew from the
original's own colours (`keziah_mason_laid.jpg`). Cut along the picture's islands, its three levels have 32,798 / 13,346 / 4,800 triangles (they had 14,000 /
6,800 / 2,998); shape, bones, clips and hurt shapes are as they were. The file is 2,631 kB (was 2,107). What no generator made of it, 2 % of its surface, is
painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size and no further than
this (`tools/creatures/mends/keziah_mason.py`): “the crone's withered claws” (The Dreams in the Witch House): the generator gave her an old woman's brown and
furrowed face and a young one's clean pink hands. They have the face's sallow brown, a little darker, and what lies deep between the knuckles and in the
creases deeper.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

What its painter (`keziah_mason_paint.py`) still makes is the two things she holds, out of matter the generator made for others: the blade is the steel of a spear
of Leng and the haft the knotted wood of a torch from there, the bowl the beaten metal of the platter of Ib gone pale, chased in crooked flutes that wind down from
a ring under the rim. They are as large as can be told on a thing no wider than a hand: finer ones were noise. Knife and bowl are named in `HANDMADE`
(`keziah_mason_wear.py`), for they lie so near her fingers that the haft had gone the red of her flesh. Nothing of her is lit. Seen and left: the bowl's two walls
are wound with their backs to one another (`keziah_mason_held.py`), so the painter tells its inside from its outside the other way about.
