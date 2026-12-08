# Keziah Mason

Phase 6 (docs/CREATURE_MODELS.md §15), by §12's method and her decided table (docs/CREATURE_REVIEWS.md §5, decided 2026-12-05: the
author's "go" to all seven): the witch of the garret, the tale's crone and not her painted frames' charcoal-robed caster. Her files:
`tools/creatures/creatures/keziah_mason*.py` (the body, its robe, knife and bowl, its clips, blows, arts and fall, its page), her
blows' data in `src/data/bossMovesFirst.ts`, her death's in `src/data/bossDeathsWaking.ts`. Brown Jenkin, fought with her, has his
own sheet (`brown_jenkin.md`).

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
