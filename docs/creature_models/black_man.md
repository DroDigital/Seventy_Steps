# The Black Man

Phase 6 (docs/CREATURE_MODELS.md §15), by §12's method and his decided table (docs/CREATURE_REVIEWS.md §6, decided 2026-12-05: the
author's "go" to all seven): the cult's "deputy or messenger of hidden and terrible powers", the tale's man and not his painted frames'
hooded figure with violet eyes. His files: `tools/creatures/creatures/black_man*.py` (the body, its robe, its clips, its blows, its
page), his blows' data in `src/data/bossMovesFirst.ts`, his death's in `src/data/bossDeathsWaking.ts`.

> **Remade with Tripo (2026-12-10).** His body, skeleton, page and clips are new ("Remade with Tripo" below); the robe below the
> waist is Tripo's, hung on the same columns, not made by hand. What follows is the sheet as built on 2026-12-06; where it names
> the clay body, its robe, its page or its sizes, that section and the last one stand over it.

## The tale, the sprite and the model

**The tale's words** ("The Dreams in the Witch House", written 1932, Weird Tales, July 1933):

> "...beyond the table stood a figure he had never seen before—a tall, lean man of dead black colouration but without the slightest
> sign of negroid features; wholly devoid of either hair or beard, and wearing as his only garment a shapeless robe of some heavy
> black fabric. His feet were indistinguishable because of the table and bench, but he must have been shod, since there was a
> clicking whenever he changed position. The man did not speak, and bore no trace of expression on his small, regular features. He
> merely pointed to a book of prodigious size which lay open on the table..."

> "There was a dark open doorway on the right, to which the black man silently pointed."

> "...halting only when seized and choked by the waiting black man."

His frames (`canonLooks: true`) are a tall figure in a hooded black robe, faceless in the hood but for two violet eyes, with a violet
glow about him. The hood, the eyes and the glow are not the tale's (the violet is Keziah's light), and by §3 the tale outranks them.
The accounts of a "huge robed negro" are the revellers' and a newspaper's, the tale's racial framing: nothing of it is carried, and the
narrator's own words already exclude it.

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| the man | "a tall, lean man" | a tall robed figure, 2.34 m | a long, lean frame, 1.93 m to the crown, carried upright and still |
| his skin | "dead black colouration", "wholly devoid of either hair or beard" | hidden in the hood | a flat, dead black as no living skin is: no sheen, no warmth, no mottling; the scalp bare and as black |
| his dress | "a shapeless robe of some heavy black fabric", his "only garment" | a hooded robe | one heavy black robe from the shoulders to the ground, long in the sleeve, no belt, no hood, closed all round; it hangs and swings slowly as cloth |
| his face | "no trace of expression on his small, regular features" | two violet eyes in the hood | a small, regular face that never moves, its features shown only by the shade in their hollows; the eyes unlit (`EYE_LIGHTS`: none) |
| his feet | "indistinguishable ... he must have been shod, since there was a clicking whenever he changed position" | | unseen under the hem; each footfall his clips set down is heard as a click (`OWN_STEP`), whatever the ground |
| his voice | "The man did not speak" | | the game's recorded lines stay (§1), and play over a still face: no `speak` clip (`model.still`) |
| his acts | he points, he waits ahead, he seizes and chokes | bolts, ink, a beam, rows of a coven | he points, regards, is waiting ahead, seizes, chokes; the strike and the stride are what his body plainly can |

## Sheet (§12.1)

**Size and capsule** (data/bodies.ts): humanoid, scale 2.17: 1.95 m high, 0.39 m in radius. The model stands 1.93 m to the crown.

**Bones**: a plantigrade biped (`biped.py`), lean, with hands of a thumb and two fingers and a jaw that never opens, and the robe below
the waist closed all round on eight columns of two bones from the hips to the ground, folding at the knee, each kin to both thighs (a
stride pushes the cloth, it does not pierce it); each point of the cloth rides its two nearest columns (tools/creatures/drape.py, since
2026-12-06: four skirts parted and showed the legs between them). The game hangs it as cloth, heavy and slow (render/models/modelDrape.ts). Parts (eighteen): hips, robe, chest, head, jaw, each arm, forearm and hand, each thigh, shin and foot.
Anchors besides the eyes, mouth, brow, palms and feet: `backR`, the back of the right hand, what his strike strikes with. Nothing is
severed: he is never wounded (`SEVER = {}`).

**His page** (512 px, painted in code, `black_man_paint.py`): the skin a flat, dead black, a little cold, the hollows of the small
face a shade deeper; the robe a heavy close-woven black a shade apart from the skin, darker in its folds and at its hem; the unseen
shoes as black. No mark on him at all. Brought to the frames' own mean. Nothing keeps its own light.

**The budget**: a horror's, its headroom used (Phase 6b, 2026-12-05): 14,000 / 6,800 / 3,000 triangles; the robe below the waist is 384 of
the first, made by hand, closed all round (since 2026-12-06; its four skirts were 256).

## Clips (§8)

Eighteen. **Carried**: `idle` (6 s; still as no living man is: nothing moves in him but the regard he turns slowly on what is before
him, held, and turned back; the robe alone stirs), `walk` (upright, long even strides, the arms hanging), `run` (the strides
lengthen and he leans a little, no more), `turn`, four hurts (struck, he gives a little and no more). **His own**: `stagger`,
`death`, the regard, the door and his five blows below. A step aside plays his run (`BORROWS.evade`). **Laid over whatever plays**:
`phase`, his second phase's coming: he points, as he "merely pointed to a book of prodigious size", holds it, and lowers the arm.
**His arrival** (`arrive`, 420 frames, 2026-12-23): his head bent to the page, still; it comes up; he changes his position, one foot and
the other, and each is heard ("there was a clicking whenever he changed position": `snd_step`); the arm goes out and down to where the
book is, for he "merely pointed"; and the hand is turned over, open, and waits.
No `speak`: his face does not move to his words.

## His blows (as decided)

Each on its move's frames from the game (`build/game.json`); what strikes is within 0.15 m of the game's hit sphere on every frame the
blow is open (check.py).

| blow | performed by | as the clip has it | worst gap |
|---|---|---|---|
| `blackman_regard` | his face | he stands still and looks, the head turned full on the investigator and held over the gaze's frames, nothing in the face moving | (no sphere) |
| `blackman_door` | the whole body | still before he goes, and still where he stands after it, ahead of the investigator where they were going, waiting | (no sphere) |
| `blackman_draw` | his right arm | he points, silent, the arm straight out at the investigator and held while they are drawn along it; lowered as his hands come up for the choke | (no sphere) |
| `blackman_choke` | `palmL`, `palmR` | both long hands up and open; in at the throat as he steps in, closing; lifting by the throat, held; let go | 4 cm out from it |
| `blackman_seize` | `palmL`, `palmR` | the same hands from a long step off, 1.6 m | 4 cm out from it |
| `blackman_strike` | `backR` | the long right arm drawn back out at his right and swept across him, the back of the hand leading, the trunk turning after it; carried on across, and brought back round before him, the arm well out from his body | 9 cm out from it |
| `blackman_stride` | `palmL`, `palmR` | long strides as the simulation carries him 6 m, the long hands coming up before him as he arrives | inside by 11 cm |

The strike's reach is 1.2 m, not the table's 1.6: swept across his body, the back of his hand could not come within 0.15 m of the
farther sphere on its last frames.

## His fall

**His fall** is his own (data/bossDeathsWaking.ts): he is not wounded; he stands, the head bows a little and the arms hang, and the
dead black of him goes into the dark as the death's treatment takes him, with no violet about it (the violet is Keziah's).

## Proof (§13)

The four sides beside the sprite, idle, under the moon (`creature_shots.mjs black_man turn`); the model at the left of each frame, the
painted frames at the right. Bare-headed and hairless where the frames hood him; no light in his face where the frames give him violet
eyes; the robe to the ground, the feet unseen under it:

![four sides under the moon](black_man_turn_moon.png)

The same by the lantern (`--light lantern`):

![four sides by the lantern](black_man_turn_lantern.png)

His silhouette beside the sprite's at 5, 10 and 25 m, from the front, his left and three-quarters (`blockout`):

![at 5, 10 and 25 m](black_man_blockout.png)

His four blows at a frame they strike on, the game's volumes drawn (`strike <move> --volumes`: red the blow's sphere, green the capsule
he is struck by): the choke and the seize, both hands in at the throat; the strike, the long arm swept across; the stride, the long
hands up before him as he arrives:

![his blows at their strike frames](black_man_strike.png)

His acts (`clip`): he points (the draw, frame 50), he regards (frame 52), and his second phase's pointing (frame 30):

![his acts](black_man_acts.png)

The killing blow (the cane's first light blow, `cut light1 --kill`; frames 2 to 70): he stands, and the dead black of him goes into the
dark. The green motes are the Echoes the investigator draws in:

![the killing blow](black_man_kill.png)

His page (512 px, painted in code):

![his page](black_man_page.png)

**Size**: `public/creatures/models/black_man.s7m` is 1,667,308 bytes (814,065 gzipped): 14,000 / 6,800 / 3,000 triangles, 45 bones,
18 clips, one 1024 px page (2026-12-06, the robe closed and hung as cloth; Phase 6b's was 1,651,316 bytes and 37 bones, its first
663,256 bytes, 33 bones and a 512 px page). `check.py black_man` is clean and so is the self-hit gate: nothing passes through his own
body on any frame of any clip, the deepest touch 0.4 cm (a foot in the robe as he walks and runs, which may be pressed 4 cm); in the
game the cloth keeps 0.4 cm or more from every leg and foot in every clip (tests/modelDrapeBuilt.test.ts); no bone turns more than 41° between two frames (the forearms, as his hands
go in at the throat in the choke and the seize).

**His balance** (`BALANCE_WRITE=1 npm run audit`, docs/BALANCE.md): at his standing (the tenth horror met) the bot's fight with him cost 0.40 of a life against a floor of 0.39, too near it to hold. So (2026-12-05) his damage is 58 (from 54): 0.43 of a life. His health is kept at 2,500 (2,650 would have put him at 0.54).

## What I could not judge

Whether a flat, dead black reads as a body and not a hole under the moon: his silhouette and the robe's shade against his skin carry
him, and the arena's fires light his edges. The click by ear: it is the recorded click the creatures' blows already use.

## Remade with Tripo (2026-12-10)

Asked for: the creatures remade with Tripo AI, one at a time (docs/CREATURE_MODELS.md, "Where it stands"), the list's seventh. Only the
model and its animations are new; his data (blows, numbers, lines, sounds, capsule), clip names, strike frames, part and anchor names
(the robe is still `robe`, the back of the hand `backR`), tale words and look stand as they were. The clay body's sections above stay as
they were, under the note at the top.

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard), face limit 150,000), from the tale's words and
the sheet's look:

> The Black Man of H. P. Lovecraft's "The Dreams in the Witch House": the silent messenger of hidden and terrible powers, a
> supernatural figure, not a living man. Full body, standing upright and utterly still in a symmetric A-pose, arms held away from the
> body, long hands open and empty with the long fingers apart, feet a little apart under the hem. A tall, lean, gaunt man, very long
> limbs, narrow shoulders. His skin an inhuman, flat, dead matte black like soot or charred stone, as no living skin is: no sheen, no
> warmth, no mottling. Wholly devoid of hair or beard: a bare, smooth, hairless black skull, no eyebrows. Small, regular, mask-like
> features with no trace of expression, the mouth closed, the eyes small, dark and unlit, the face perfectly still and dreadful in
> its blankness. His only garment a shapeless robe of some heavy black fabric: one long, plain, heavy black robe hanging straight
> from the shoulders to the ground, closed all round, no belt, no hood, no collar, no buttons, long heavy sleeves ending at the
> wrists, deep vertical folds, its hem brushing the ground and hiding the feet. Plain black shoes barely seen under the hem. Grim
> realistic horror, uncanny and frightening, not cartoon.

Negative prompt: `cartoon, cute, comic, caricature, chibi, hood, cowl, cloak, cape, glowing eyes, violet glow, light, hair, beard,
eyebrows, smile, grin, open mouth, teeth, jewellery, necklace, belt, sash, rope, buttons, collar, book, staff, wand, weapon, anything
held in the hands, monk, priest, wizard, ninja, armour, shiny skin, glossy, muscular, fat, short, base, pedestal` (the hood and the
violet are his frames', not the tale's). The tale's racial framing is not carried (as above): the prompt asks for a black as no living
skin is, soot or charred stone.

**The candidate** (one generation, `s12-black_man-a`, task `01a25dce-aadf-7e4b-b9c5-f249a946c1c4`, model
`01a25dcf-8d27-7214-b2bd-b81151455f30`): **kept**. A tall, lean, hairless man in one heavy robe falling straight to the ground, the
sleeves close to the wrists, long bony hands, a bare skull and a still, closed-mouthed face; grim and uncanny, nothing comic. Judged by
Tripo's preview and a turn of the raw mesh. **Rigged by Tripo** (biped, `s12-black_man-a-rig`, task
`01a25dd1-ad72-7d0f-847e-0a85c9e77a56`, model `01a25dd2-04e1-72a7-beb9-8813cebfafc9`), exported as glb (`s12-black_man-a-rig-glb`,
task `01a25dd2-7c8a-76bb-a5eb-1dd47397cefe`): its skin is the body's weights, its joints read for the kit's frame (`J`), Simon Orne's
way (`tripo.Fitted`).

**What I changed by hand** (the body is Tripo's, decimated by our own welded decimation, `mesh_ops.py`, to 14,000 / 6,800 / 3,000
triangles, a horror's budget; never Tripo's Smart Mesh):

1. **Grown to 1.93 m** at his crown (the clay body's height) and moved 1.2 cm to his centre (`DX`): Tripo's mesh and rig both stood
   off it.
2. **A jaw** (Tripo's rig has none): the lower lip and the small chin, within the chin's breadth, go on `jaw`, as the clay body had
   one (it never opens: `model.still`).
3. **His robe hangs as cloth** (`black_man.py` `ROWS`, `TAILS`, `DRAPE`, measured on the body): Tripo bound the robe below the hips to
   the thighs and shins; what of it the legs held is put on the garment's columns (`_skirts`, Keziah Mason's way: eight round him, two
   bones each), the legs pressing it no more than 4 cm (`CLOTH`). Nothing of the robe is made by hand now (the clay body's 384
   triangles of robe are gone; `EXTRA_TRIS` with them). His capsules (`clay()`) are Tripo's, but for thin cones for the legs inside the
   robe and plain shoes for the feet (Tripo bound the hem to the feet too, and a capsule about all they held was 12 cm about: the game's
   cloth was pushed out by it). `tests/modelDrapeBuilt.test.ts`: no leg comes through the robe on any clip.
   The trunk's capsules (`TRUNK`) are fitted to the robe's breadth as it is seen and struck (0.16 m at the hips, carried down over
   the robe at the thighs as the clay body's were; 0.145 at the waist; 0.14 at the chest): fitted to what each bone held, a flat
   trunk's gave 0.12, and the investigator's blows passed by a body they plainly met (the audit's bot took 92 s to fell him, past his
   tier's 90).
4. **His ears pressed to the skull** (`EARS`): by the moon a tall crown over ears standing out at the eyes' band read as a bowler hat
   and its brim; what stood past the skull's breadth above them keeps 30% of itself.
5. **His arms hung straight and close** (`HANG`, the hands open, `curl` 10°): bent at the elbow, as the clay body's were, they
   bowed out and the hands hooked in at his hips; hung straight, the loose sleeves come down by the robe's sides and the hands a little
   before the hips, touching the skirts (amended 2026-12-10: at first they hung a hand's breadth wide of a robe Tripo made full at the
   hips, a stiff stance; 3 cm closer still and the hands sank into the skirts). Where a blow's hips sink or turn, or a flinch or the
   stagger throws the trunk, the hands are carried a little further out between the blow's first key and its last.
   His **carriage** is the clay body's again (the chest a degree forward, the neck on, the regard level) and the shoulders let down 2°.
   **The hips lowered** in the walk (1.5 cm) and the run (4 cm), and **held low** in the choke and the seize (not lifted as he holds
   the throat): Tripo's legs are 2 cm shorter, and the feet could not reach the ground. Never a blow's number or frame.
6. **The page** (as first remade; now the last section): Tripo's colour found again on the baked mesh, its lightness kept but its hue dropped for the
   sheet's cold, dead black (`SKIN` for the head, neck and hands, a shade darker than `ROBE`), half its mottling kept (`FLAT`; the
   face's still less, its painted sockets read as a band), shaded by its occlusion (the face's hollows half as deep), and its mean
   brought to the painted frames' (`MATTER`). No scan is used.

7. **The robe let out** (amended 2026-12-10; `_hang`, `_sleeves`): Tripo made it cling, an hourglass at the waist and sleeves tight on
   a thin arm. Between the armpits (1.42 m) and the hips each side of the trunk is let out to the straight line from the one to the
   other and 1.4 cm more off the breast and the back, eased at both ends and by the share of each point the trunk holds (Tripo gave
   some of the robe's sides to the thighs, and the arms' points under the armpits); the sleeves stand off the arm by 1.3 cm at the
   shoulder, 2.2 at the elbow and 3 at the cuff, which stops at the wrist (the arm's two lines eased into each other across the elbow,
   so nothing folds there). The trunk's capsules follow it (`TRUNK`: 0.15 m at the waist and the chest).

**Proof** (rebuilt 2026-12-10 with the robe let out and the arms brought in): `build.py` writes 1,738,628 bytes (614,496 gzipped;
23,800 triangles over three levels, 45 bones, 18 clips, one 1024 px page, 333 texels to the metre), no warnings. `check.py`: clean;
nothing passes through his own body on any clip (the deepest touch 0.8 cm, his hands meeting at the throat in the choke and the
seize, and a hand at the hip in the stagger; the hands rest on the robe's skirts 2.8 cm in at his standing, and the robe is pressed
4 cm by the left foot on one frame of the run, brief and unseen in play); every striking point within its hit sphere on every
active frame (at the worst 9 cm from the sphere's surface, the strike's back of the hand, 15 allowed). `hurt_bake`: 27 capsules,
13 clips, 1,816 keys. **His balance** (`BALANCE_WRITE=1 npm run audit`, docs/BALANCE.md): the bot at his standing fells him in
85 s, taking 611 (0.62 of its lives), where the clay body took 82 s and 585; at the cap 17 s. His numbers are as they were.

By the moon and by the lantern, four sides and the two quarters (the model at the left, its sprite at the right):
![turn by the moon](black_man_tripo_turn_moon.png)
![turn by the lantern](black_man_tripo_turn_lantern.png)

His blows at the frames they strike on, with the fight's volumes (the choke, the seize, the strike, the stride, one row each), and his
acts (the draw's point at frame 50, the regard at 52, his phase's point at 30; the walk at frames 0, 18 and 36):
![his blows](black_man_tripo_strike.png)
![his acts](black_man_tripo_acts.png)

**What falls short**: Tripo's face is gaunter than "small, regular features": sunken cheeks and deep sockets, a corpse's more than a
mask's, though still and closed-mouthed; the robe, let out by hand, still shows Tripo's folds and the breast's shape under it at the
lantern; at his standing his hands rest 2.8 cm into the robe's skirts (cloth may be pressed 4), seen only up close; as the clay body,
he is a near-black silhouette under the moon, his features lost at play distance; the page uses 33% of its area (Tripo's charts are many and small); the file is 4% larger than the
clay body's (but 25% smaller gzipped); the bot's fight with him is 3 s longer than with the clay body, the leaner body struck as
it is drawn.

## Its own texture again (2026-12-24; overtaken by the last section)

At the author's word (2026-12-24) the page is Tripo's own texture (`black_man_paint.py`, `tripo_page.worn`; it takes the place of the flat colours above):
the robe's folds and its worn cloth, the face's bones, the lines of the hands. Its light is evened, its middle held at .095. Put right by "dead
black colouration": every hue goes 0.6 of the way to a cold black, and the skin is laid a little darker than the robe. Nothing glows. Its colour is now its
page's own (`OWN_MATTER`), not the painted frames' mean.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`black_man`, 2048 px a side), on one sheet of 2048 × 2104: 1027 texels
to the metre where the baked page had 355. The few triangles that no cut could put right, 0.1 % of its surface, wear a picture sampled anew from the
original's own colours (`black_man_laid.jpg`). Cut along the picture's islands, its three levels have 19,206 / 8,588 / 3,900 triangles (they had 14,000 /
6,800 / 3,000); shape, bones, clips and hurt shapes are as they were. The file is 1,143 kB (was 1,747). Put right on the generator's own picture, at its full
size and no further than this (`tools/creatures/mends/black_man.py`): “a tall, lean man of dead black colouration ... a shapeless robe of some heavy black
fabric” (The Dreams in the Witch House). It came olive.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

All of him is the generator's, so his painter draws nothing now. The mend turns every hue to one cold black and lowers the light by rather more than a
quarter; the folds, the weave and the bones of the face keep their own light and dark. The skin is no longer laid darker than the robe: both stand as the
generator lit them. Nothing on him is lit, his eyes least of all (`src/data/eyeLights.ts`: none).
