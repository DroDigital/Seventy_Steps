# The Black Man

Phase 6 (docs/CREATURE_MODELS.md §15), by §12's method and his decided table (docs/CREATURE_REVIEWS.md §6, decided 2026-12-05: the
author's "go" to all seven): the cult's "deputy or messenger of hidden and terrible powers", the tale's man and not his painted frames'
hooded figure with violet eyes. His files: `tools/creatures/creatures/black_man*.py` (the body, its robe, its clips, its blows, its
page), his blows' data in `src/data/bossMovesFirst.ts`, his death's in `src/data/bossDeathsWaking.ts`.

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
| his face | "no trace of expression on his small, regular features" | two violet eyes in the hood | a small, regular face that never moves, its features shown only by the shade in their hollows; the eyes unlit (`MODEL_EYES`: none) |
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
