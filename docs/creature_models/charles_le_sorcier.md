# Charles le Sorcier

Phase 5 (docs/CREATURE_MODELS.md §15), by §12's method and his decided table (docs/CREATURE_REVIEWS.md §3, decided 2026-12-04 under
the author's rule: "everything should be highly lore accurate, don't invent anything"): the second horror met, the tale's man and not
his painted frames' hooded caster. His files: `tools/creatures/creatures/charles_le_sorcier*.py` (the body, its tunic, its clips,
blows, throws, curse and fall, its page), his blows' data in `src/data/bossMovesFirst.ts`, his death's in
`src/data/bossDeathsWaking.ts`, read on his body by `src/render/shaders/deathModel.ts`.

> **Remade with Tripo (2026-12-19, rework 2).** His body, skeleton, page and change of phase are new, and his clips are made for
> two phases ("Rework" below). What follows is the sheet as built on 2026-12-04 and 2026-12-06; where it names the clay body, its
> hand-made tunic, its one beard bone or its sizes, that section stands over it, and for what he wears and his triangles the last one.

## The tale, the sprite and the model

**The tale's words** ("The Alchemist", written 1908, The United Amateur, November 1916):

> "...clad in a skull-cap and long mediaeval tunic of dark colour. His long hair and flowing beard were of a terrible and intense
> black hue, and of incredible profusion. His forehead, high beyond the usual dimensions; his cheeks, deep-sunken and heavily lined
> with wrinkles; and his hands, long, claw-like, and gnarled, were of such a deathly, marble-like whiteness as I have never elsewhere
> seen in man. His figure, lean to the proportions of a skeleton, was strangely bent and almost lost within the voluminous folds of
> his peculiar garment."

> "...his eyes, twin caves of abysmal blackness..."

> "...he drew from his tunic a phial of colourless liquid which he threw in the face of his father's slayer ... leapt backward into
> the black wood..."

> "...raised a glass phial with the evident intent of ending my life..."

His frames (`canonLooks: true`) are a hooded robe hiding the face, magenta eyes in the hood, a staff, a magenta cloud flung from the
hand: none of it is the tale's, and by §3 the tale outranks them. The frames give his size and how dark his cloth reads; the tale gives
the rest.

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| the man | "lean to the proportions of a skeleton", "strangely bent" | a tall robed figure, 2.1 m square | a long, narrow frame, 1.83 m to the crown standing straight, carried bent: the back bowed, the head thrust forward and lifted to look out from under the brow |
| his dress | "a skull-cap and long mediaeval tunic of dark colour", "the voluminous folds of his peculiar garment" | a hooded robe | a close skull-cap; a dark tunic falling loose from the shoulders to above the ankles, its skirts in four panels the thighs push as he strides, full sleeves widening to their hems; dark hose and plain dark shoes under it (the tale is silent: the plainest that fits). No belt, no hood |
| his face | "long hair and flowing beard ... of a terrible and intense black hue, and of incredible profusion", "forehead, high beyond the usual", "cheeks, deep-sunken and heavily lined" | hidden in the hood | the high forehead and sunken cheeks, marble-white and lined in fine grey; the black hair falling thick past the ears and down the back; the black beard broad under the chin and flowing over the breast, on a bone of its own that sways |
| his eyes | "twin caves of abysmal blackness" | two magenta lights in the hood | black sockets with nothing in them; no glint in the dark (`EYE_LIGHTS`: none) |
| his hands | "long, claw-like, and gnarled ... of such a deathly, marble-like whiteness" | | long white hands, the knuckles knotted and greyed, the fingers crooked at rest and crooking slowly |
| what he carries | a phial "drawn from his tunic", thrown or dashed | a staff | nothing in his hands until he draws a phial from his tunic; the thrown phial is the game's shot (`phial`, colourless glass); no staff, no knife |
| his fall | the torch flung at him; "the distorted and blackened form" | | the phial raised, the torch takes him: he writhes, lets the phial fall, shrieks with his head raised, sinks onto his knees and over onto his face |

## Sheet (§12.1)

**Size and capsule** (data/bodies.ts, unchanged): robed, scale 2.1: 1.89 m high, 0.42 m in radius. The model stands 1.83 m to the
crown straight, about 1.78 m bent.

**Bones**: a plantigrade biped (`biped.py`) with hands of a thumb and two fingers, a jaw, the beard on a bone of its own from the chin
(kin to the chest it lies on: the self-hit gate does not measure the one against the other), and the tunic below the waist closed all
round on eight columns of two bones from the hips, folding at the knee, each kin to both thighs (a stride pushes the cloth, it does
not pierce it): the front half and the back pushed by the thighs, the sides a third as much; each point of the cloth rides its two
nearest columns (tools/creatures/drape.py, since 2026-12-06: four skirts parted and showed the legs between them). The game hangs the
tunic as cloth (render/models/modelDrape.ts); a chain swings the beard. Parts (eighteen): hips, tunic, chest, head, jaw (with the beard),
each arm, forearm and hand, each thigh, shin and foot. Anchors besides the eyes, mouth, brow, palms and feet: `phial` (what the right
hand holds, where a phial leaves it). Nothing is severed: his death burns him, and no blade parts him (`SEVER = {}`).

**His page** (512 px, painted in code, `charles_le_sorcier_paint.py`): the tunic's dark wool and the cap's, the hose and shoes darker;
the face and hands marble-white, grey in the hollows and in fine wrinkles across the brow and down the cheeks, the knuckles greyed; the
hair and beard black, a little lighter where the strands catch the light; the eye sockets black. No stain, no mark of his trade, no fire.
Brought to the frames' own mean. Nothing keeps its own light.

**The budget**: a horror's, its headroom used (Phase 6b, 2026-12-05): 14,000 / 6,800 / 3,000 triangles; the tunic below the waist is 384 of
the first, made by hand, closed all round (since 2026-12-06; its four skirts were 256).

## Clips (§8)

Seventeen. **Carried**: `idle` (6 s; a shallow breath, the head turning slowly to regard what is before him, the long fingers crooking
and easing; the tale shows him only standing, speaking, throwing and leaping, so nothing more), `walk` (bent, the head forward, the arms
swinging little in their sleeves), `run` (he hurries, bent further), `turn`, four hurts. **His own**: `stagger` (knocked back on his
heels, the hands thrown up, the head snapped back; bent again), `death`, the curse and his four blows of the phial below. A step aside
plays his gaits (`BORROWS.evade`). **Laid over whatever plays**: `speak`, his jaw to his words, slow, opening wide on the vowels; and
`phase`, his second phase's coming, the tale's turn in the chamber: "suddenly the fiendish glare returned, and with a shocking sound like
the hissing of a serpent, the stranger raised a glass phial with the evident intent of ending my life". His head thrust forward to
glare, his hand into the tunic for a phial and up high before him with the hiss, held, then lowered.

**His arrival** (`arrive`, 432 frames, 2026-12-23): "strangely bent and almost lost within the voluminous folds of his peculiar garment",
the head sunk in them; it comes up to look from under the brow; the long hands come out and are lifted claw by claw while the chant goes;
the right goes into the tunic; the cork is drawn on the cork's sound; and he holds the phial up between his eyes and theirs, as he
"raised a glass phial with the evident intent of ending my life".

## His blows (as decided)

Each on its move's frames from the game (`build/game.json`); what strikes is within 0.15 m of the game's hit sphere on every frame the
blow is open, and his phials leave the `phial` anchor on the frame the simulation looses them (check.py).

| blow | performed by, from | as the clip has it | worst gap |
|---|---|---|---|
| `charles_vial` | `handR`, from `phial` | the right hand goes into the tunic at his right breast (clear of the beard that hangs before it) and comes out closed; out beside his hip and swung back low beside it, the jaw open on his hiss, and up before him, let go rising at his chest's height so the phial goes up high; the open hand carried on up after it, his regard after it | (the phial: 7 cm from where the bolt leaves) |
| `charles_vials` | `handR`, from `phial` | three drawn together; the hand out before his right shoulder, then carried back across to his right at his chest's height and flung round sidearm, let go before him, carried on round across him | (0 cm) |
| `charles_splash` | `phial` | a phial drawn; the hand out before his right shoulder and drawn back by his right ear; dashed at the face at arm's length as the trunk unwinds after it and the knees bend; then, as the simulation carries him back 3.5 m, a leap off both legs, the arms flung out and the phial let go, landing crouched; up again | inside by 15 cm |
| `charles_poison` | `palmL`, `palmR` | the phial drawn first; both hands up and open before him; he lurches in and both come in from wide apart and close at the throat before him as the sphere crosses; held; he draws himself up from it, the left keeping its hold, and the right carries the phial up to the mouth, the elbow under it, and tips it | inside by 5 cm |
| `charles_curse` | his mouth | he draws himself up out of his stoop, the head raised and the arms at his sides, and speaks the two lines of the curse, the jaw to their syllables through the frames it takes the mind; then sinks into his stoop again | (no sphere) |

## His fall

**His fall** is his own (data/bossDeathsWaking.ts: "the torch takes him: he burns where he stands, flames licking up him, and the
phial breaks at his feet"), carried to his body: the `death` clip raises the phial high in his right hand with the left flung up
before his face, writhes this way and that, lets the phial fall on the frame its glass breaks at his feet (0.4 of the fall), raises
his head and shrieks, and goes onto his knees and over onto his face, the arms drawn up beside his head; the death's treatment chars
him from the feet up as it rises.

## Proof (§13)

The four sides beside the sprite, idle, under the moon (`creature_shots.mjs charles_le_sorcier turn`); the model at the left of each
frame, the painted frames at the right. The cold blue on his face and hands is the arena's light and the hub's grade on the marble
white the tale gives him: nothing of his keeps its own light, and his eye caves stay black where his frames' hood has magenta eyes:

![four sides under the moon](charles_le_sorcier_turn_moon.png)

The same by the lantern (`--light lantern`):

![four sides by the lantern](charles_le_sorcier_turn_lantern.png)

His silhouette beside the sprite's at 5, 10 and 25 m, from the front, his left and three-quarters (`blockout`):

![at 5, 10 and 25 m](charles_le_sorcier_blockout.png)

His four blows of the phial at the frames they strike on, the game's volumes drawn (`strike <move> --volumes`: red the blow's sphere,
green the capsule he is struck by; the vial and the volley as they leave his hand), and the curse spoken (`clip charles_curse`, frame 50):

![his blows at their strike frames](charles_le_sorcier_strike.png)

His acts (`clip`): the phase's phial raised high with the hiss (frame 34), and the curse, drawn up out of his stoop, the jaw to its
lines (frames 30 and 50):

![his acts](charles_le_sorcier_acts.png)

The killing blow (the cane's first light blow, `cut light1 --kill`; frames 2 to 70): the phial raised in the right hand and the left
flung up before his face, writhing as the torch takes him, the char rising from his feet; at 70 he is gone to embers. The green motes are the Echoes the investigator
draws in:

![the killing blow](charles_le_sorcier_kill.png)

His page (512 px, painted in code):

![his page](charles_le_sorcier_page.png)

**Size**: `public/creatures/models/charles_le_sorcier.s7m` is 1,722,036 bytes (803,320 gzipped): 14,000 / 6,800 / 3,000 triangles,
46 bones, 17 clips, one 1024 px page (2026-12-06, the tunic closed and hung as cloth; Phase 6b's was 1,706,788 bytes and 38 bones, the
first 708,404 bytes, 34 bones and a 512 px page). `check.py charles_le_sorcier` is clean and so is the self-hit gate: nothing passes
through his own body on any frame of any clip, the deepest touch 1.2 cm (the right hand on the chest in the splash), the tunic pressed
0.4 cm at most though it may be by 4; in the game the cloth comes 1.7 cm into a thigh at the most, as he falls in his death, and
keeps clear of every leg and foot in every other clip (tests/modelDrapeBuilt.test.ts allows 2); no bone
turns more than 55° between two frames (at the most 54°, the right forearm as he writhes in the fire).

**His balance** (`BALANCE_WRITE=1 npm run audit`, docs/BALANCE.md): at the standing he is met at (Vigour 3, Endurance 1, Might 3, the
cane +1), the bot's fight with him took 238 of the bot's 208 health in 57 seconds, 0.44 of a life. When his blows were cut to the tale's
(5b44e80: the dagger, the staff's chain, the elixir, the torches and the brand gone) he took 91 in 52 seconds, 0.17, the easiest
horror in the game; the author: "make him harder - no boss should be so easy, it's a soulslike after all". So (2026-12-05) his health
is 950 (from 800) and his damage 32 (from 17): the poison at the throat takes 45 (22% of a person's health where he is met), the splash
37; and under the soulslike's contract (docs/SPEC.md §3E) he no longer holds back after every third blow, so one heals in the openings
after his blows. At the last journey's reference (30/30/30, +10) 0.04.

## What I could not judge

Whether a tale-built Charles (bare-faced, black-bearded, dark-robed, no light about him) reads far enough off beside his frames'
hooded caster with magenta eyes: he is darker and narrower than his sprite, and the frames' magenta stays only as the colour that marks
his blows. The motion in the hand, and his lines by ear.

## Rework (2026-12-19, rework 2)

The second boss of the rework programme (after Wilbur Whateley). He was the last horror still on a body modelled by hand in clay;
the earlier review read it as "close" to its two references. So the rework is his body remade with Tripo AI as the others were, and
his change of phase brought to the standard (docs/PHASE_CHANGES.md). His data (blows, numbers, lines, capsule), clip names, strike and
loose frames, anchor names and tale words stand as they were.

**The references** (docs/CREATURE_MODELS.md §6: only pictures that clearly show him, kept in the scratchpad, never committed). The
search was made again (DeviantArt, ArtStation, Wikimedia Commons, image search). Of Charles himself only four clear pictures by four
artists exist: ThatArtistFeller (ink: full length in the doorway, a gown to the ankles, a pointed hat), jones0116 ("The Alchemist":
a skull-like white face, a high bald forehead, a huge black beard, a long clawed white hand), wrsatm (pencil: lank long hair, hollow
eyes, a long beard, a corded tunic, a phial in his hand) and TheDwarfsPen ("Charles le Sorcier": a bent silhouette in a doorway, a
claw of a hand). Seven more fill out the ten, of the tale's figure and not of him (a mediaeval alchemist-sorcerer in a skull-cap and a
long dark tunic; logged in docs/DECISIONS.md): jaynedarcy ("The Medieval Alchemist"), HectorHerreraArt ("Medieval Alchemist"),
daimoc-art ("Old Alchemist"), rodg-art ("The Alchemist", a bent old man), kain-darkwind ("Sorcerer, Dyson 1": a long gown, gaunt),
and two paintings, William Fettes Douglas's "The Alchemist" and Joseph Wright of Derby's "The Alchymist". Set aside as not showing
him: a card of another character, a blurred photograph, a book's cover, and every ArtStation result.

**The one design** (where a reference and the tale differ, the tale wins): a close black skull-cap, not the pointed hat; one long
tunic of dark wool to the ankles, closed all round, full in the sleeve, no belt (the tale gives none); a face of marble whiteness,
the forehead high, the cheeks sunk and lined, the eyes black caves; lank jet-black hair past the shoulders and a huge black beard
down the breast; long gnarled claws of hands; lean, and bent. Nothing in his hands: the phials are the game's shots.

**The body** (Tripo text to model, family `hd`, `v3.5-20261108`, textured, face limit 150,000; two generations, the second kept). The
first (key `s17-charles_le_sorcier-a-20261219`, task `01a28f83-93fe-7c22-8519-01f46eb8b3ed`) asked for a "skull-like" face on a "living
corpse" and came with a bare skull under a pointed hood, its beard in ropes to the knees: not the tale's man, who is alive. The second
(key `s17-charles_le_sorcier-b-20261219`, task `01a28f86-f9eb-7e36-aab6-33b846fb1578`, model `01a28f87-bdc7-73ff-a046-e7342d7972b2`):

> Charles le Sorcier of H. P. Lovecraft's "The Alchemist": a mediaeval French alchemist and sorcerer of the thirteenth century, a
> living old man of terrible aspect. Full body, standing in a symmetric A-pose, arms held away from the body at forty-five degrees,
> hands open and empty with the fingers apart, feet a little apart. A very tall, gaunt, lean man with narrow bony shoulders and long
> thin limbs. On the crown of his bare head he wears a small round close-fitting black cap that leaves the forehead, the ears and the
> hair uncovered. He wears one long mediaeval tunic of dark charcoal-brown wool: a plain gown hanging in deep heavy folds from the
> shoulders to the ankles, closed all round, with a small standing collar at the neck and long sleeves moderately wide at the wrists;
> no belt. Plain dark soft leather shoes under the hem. His face is a living human face of flesh, emaciated and of a deathly
> marble-white pallor: a very high bare forehead, hollow sunken cheeks deeply lined with wrinkles, a long thin nose with its flesh,
> thin bloodless closed lips, and deep-set dark eyes burning with hatred in shadowed sockets under a heavy brow. Long lank hair of
> intense jet black falls from under the cap to his shoulders, and a huge full jet-black beard, a single thick solid mass, hangs from
> his cheeks and chin down over his breast to the bottom of his breastbone, no lower. His hands are long, claw-like and gnarled, with
> knotted knuckles and long bony fingers, of the same marble whiteness. Grim realistic gothic horror, frightening and malevolent, not
> cartoon.

Negative prompt: `skull, skeleton, bare bone face, exposed teeth, missing nose, mask, cartoon, cute, comic, caricature, chibi, hood,
cowl, pointed hat, wizard hat, cone hat, brim, cloak, cape, staff, wand, book, phial, bottle, weapon, anything held in the hands,
glowing eyes, magenta, light, magic effects, white beard, grey beard, grey hair, bald chin, beard below the waist, dreadlocks,
tentacles, belt, sash, rope, pouches, jewellery, necklace, armour, embroidery, ornaments, fat, muscular, short, smiling, base,
pedestal, ground plane`.

It came as asked but for three things: the beard hangs to his waist; the sleeves are bells hanging a forearm's length under the
wrists; and a hood lies folded on his back, down (never up: his head is the cap's). Rigged there as a biped (key
`s17-charles_le_sorcier-b-rig`, task `01a28f88-0cc3-7567-8203-d96a4cd71d00`, model `01a28f88-7a02-78a5-94a2-7930555830a1`) and
exported as glb (export `01a28f88-8d00-7df4-9daf-55514a064da6`); `glb_plain.mjs`, then `tripo_body.py charles_le_sorcier <plain.glb>`:
83,897 points, 149,430 triangles, 78 bones, a 2048 px texture.

**What I did by hand** (`tools/creatures/creatures/charles_le_sorcier.py`):

1. **The skeleton fitted to the body** (`tripo.Fitted`): the kit's joints read where Tripo's rig put them, grown to 1.84 m at the
   cap's crown (the clay body's height, so his clips still fit), the jaw's hinge and share by hand (the lower lip, the chin and the
   beard's root).
2. **The tunic's skirts** off the legs Tripo bound them to and onto the drape's eight columns of two bones (`_skirts`), from the hips
   to the hem at 17 cm, the shoes below it; the game hangs them as cloth, the legs stride inside.
3. **The beard on a chain of three bones** (`beard`, `beard2`, `beard3`, hung from the chest, 1.42 m down to 0.86 m): Tripo made it
   in one skin with the tunic, so a point is the beard's by how far it stands before the tunic's front (`bearded`), its foot left on
   the cloth. It swings in the game (`CHAINS`) and is a part of its own, soft to the self-hit gate as cloth is: a hand passes it.
4. **The bell sleeves taken up** (`_gathered`): hanging at his sides they stood through his hips, so what hung more than 7 cm under
   the arm's line keeps 30% of the rest (14 cm under the wrist at most): a long full sleeve still widening to its hem.
5. **Two morphs for his change** (`MORPHS`): `withered` (the cheeks and temples sunk to the skull, the eyes' caves deeper, the hands
   drawn to bone, the frame within the tunic fallen away from the shoulders to the hips) and `bristle` (the beard spread wide and
   forward, the hair lifted from the skull and the neck).
6. **His page** (`charles_le_sorcier_paint.py`): Tripo's texture, its pink flesh taken out to marble white with its lines kept as
   grey, the hair and the beard taken down to black, the sockets black with nothing in them, the whole brought to the frames' mean.
   (Overtaken by the last section: the marble and the black sockets are in the picture itself now, the rest is not done any more.)

**Every finger on its own bones, and the sleeves swung** (the author, 2026-12-19: "add bones to each finger to make the animations
even better and more realistic, also ... add cloth sim"). Each finger and thumb has three bones (`FINGERS`: 30 in all, on Tripo's own
finger joints and weights; the kit's three digits stay in the skeleton holding nothing). A hand's `curl` is shared out finger by
finger and joint by joint (`CLOSE`, `JOINT`: the little finger closes most, the middle joint most), over it each finger's own
`fingers<side>` and the knuckles' fan `spread<side>`, and the thumb's three joints by `thumb<side>` (`_fingers`). Every clip but his
death, his speaking and his change runs a slow ripple through each hand, the two out of step (`fingered`); the change keys them (the
hands spread before his face, crooking one after another from the little finger in; the left a fanned claw at the break). Cloth: the
skirts were already hung as cloth by the game and the beard swung on its chain; now the cloth under each forearm is a bone of its own
too (`sleeveL`, `sleeveR`: what hangs 3.5 cm or more under the arm's line, eased in), swung by the game as the beard is (`CHAINS`)
and soft to the self-hit gate as cloth.

**Two phases of clips** (`charles_le_sorcier_clips.py`; src/data/modelStages.ts). His second phase is the first withered: the same
carriage and the same blows, `withered` at 1 and `bristle` at 0.3. What both phases play is made for each (`idle`, `walk`, `run`,
`turn`, the four hurts, `stagger`, `charles_splash`, `charles_poison`, `charles_vial`, and each again as `<clip>@1`); what only the
second plays is made for it (`death`, `charles_curse`, `charles_vials`: `STAGES`).

**His change of phase** (`phase`, 138 frames, was 96; docs/PHASE_CHANGES.md). The tale gives no second form, so the reading is mine
(docs/DECISIONS.md): struck to the half, the elixir that has kept him six hundred years fails in him, and then the tale's own moment
comes, "suddenly the fiendish glare returned, and with a shocking sound like the hissing of a serpent, the stranger raised a glass
phial".

| frames | what happens | marked |
|---|---|---|
| 0 to 25 | he doubles over, the hands clawed to his belly, and retches blood twice, sagging lower | `snd_retch` 8, 21; `gore_jaw` 13, 25 |
| 22 to 74 | `withered`: the flesh goes from his face, his hands and his frame, past its end at 60 and settled by 74 | `snd_wither` 26, 44 |
| 25 to 57 | he brings his hands up before his face and stares at them, the fingers crooking as they wither; a shudder builds from 26 | |
| 57 to 67 | the glare returns; the right hand into the tunic at the breast and out closed on a phial | `snd_phial` 62 |
| 67 to 72 | the break: his bent spine cracks straight as he wrenches himself up, the phial high, the left hand flung out clawed, the jaw wide on the hiss, blood on it; `bristle` rises from 64 | `snd_crack` 67, 70; `cry` 71; `snd_hiss`, `swap` 72; `gore_jaw` 73 |
| 72 to 104 | held, the jaw shaking on the hiss, the shudder dying away | |
| 98 to 138 | `bristle` falls to 0.3; he sinks into his stoop again, withered | |

**The sounds** (ElevenLabs sound effects, Eleven text to sound v3, two takes each, 2026-12-19; `public/audio/CREDITS.md` has the
prompts): `bloodRetch`, `skinWither`, `phialDraw`, `spineCrack`, `serpentHiss` (`src/data/samples.ts`), played by
`CLIP_SOUNDS.charles_le_sorcier` (`src/data/creatureFoley.ts`): the retch, the wither and the phial heard to 28 m, the crack and the
hiss over the arena, 48 m. His blood is red (`src/data/gore.ts`).

**The build** (2026-12-19): `public/creatures/models/charles_le_sorcier.s7m`, 2,220,424 bytes; 14,000 / 6,800 / 3,000 triangles
(10,883 / 6,225 / 3,413 vertices), kept; 80 bones (was 38: the 30 finger bones, the beard's three, the two sleeves, the kit's);
29 clips over 2,301 frames, none warned; a 1024 px page at 272 texels to the metre. `check.py charles_le_sorcier` is clean: every blow
strikes in its sphere, the vial leaves his hand 15 cm from the bolt and the vials on it, and nothing passes into his body on any frame
(skin on skin 2.5 cm allowed; the cloth, the beard and the sleeves 4 cm); said and no fault: a foot against the hem for two or three
frames of `run` and `charles_poison`, and in `death` (advisory) the right hand's fingers 2.6 cm into its palm. Refitted to the new
body, and nothing else of his blows: where the hand goes into the tunic (the breast stands further out), the bow of the poison's
seize (his own face met his hands), the vial's swing back beside the hip, the curse's lowered hands, and the hips a centimetre or two
lower in the walk, the run and the break (the legs are a little shorter). The hurt shapes rebaked (`node tools/creatures/hurt_bake.mjs
charles_le_sorcier`: 53 capsules). The self-hit pass takes about an hour on this body (three workers), four times the clay one's.
In the game (`creature_shots.mjs ... clip phase --frames 13,47,72,100`): the change reads at the game's frame, the retch doubled
over, the hands before the face, the phial high at the break; the arena's grade takes his marble flesh to its pale blue, as it takes
his sprite's.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`charles_le_sorcier`, 2048 px a side), on one sheet of 2048 × 2096:
848 texels to the metre where the baked page had 303. The few triangles that no cut could put right, 0.5 % of its surface, wear a picture sampled anew from
the original's own colours (`charles_le_sorcier_laid.jpg`). Cut along the picture's islands, its three levels have 22,684 / 9,558 / 4,478 triangles (they had
14,000 / 6,800 / 3,000); shape, bones, clips and hurt shapes are as they were. The file is 1,997 kB (was 2,251). Put right on the generator's own picture, at
its full size and no further than this (`tools/creatures/mends/charles_le_sorcier.py`): “his hands, long, claw-like, and gnarled, were of such a deathly,
marble-like whiteness as I have never elsewhere seen in man” (The Alchemist): the hollows of them came as brown as tanned leather. “long mediaeval tunic of
dark colour”, “the voluminous folds of his peculiar garment”: it came so dark that behind him no fold was left of it by night. It is as dark a stuff still,
and its folds are seen.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing on him is painted by code now. What is done to his picture is more than the words above say. The pink goes out of his face and hands to a marble with
no blue in it, for the moon lays its own on him; the hollows of the face, which came rust red, take marble's grey; and the white is let up where it was nearly
white, so that it stays as white by moon as the tale has it, its wrinkles left. His eyes had come with a grey iris and a light in each, in red sockets: “twin
caves of abysmal blackness”, so within the lids there is nothing but black, deepest in the middle (`_eyes`; `CAVES` says where). `src/data/eyeLights.ts` holds
them dark. His hair, his beard and his tunic are as the generator made them: the black that was laid on the hair on the old page is not laid on now.

Seen and left: unlit and from very near, a few small white points of the forehead under the rim of the cap, and a straight seam at his left temple. Neither
was made out in the game.
