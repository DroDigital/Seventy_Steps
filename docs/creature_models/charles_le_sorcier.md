# Charles le Sorcier

Phase 5 (docs/CREATURE_MODELS.md §15), by §12's method and his decided table (docs/CREATURE_REVIEWS.md §3, decided 2026-12-04 under
the author's rule: "everything should be highly lore accurate, don't invent anything"): the second horror met, the tale's man and not
his painted frames' hooded caster. His files: `tools/creatures/creatures/charles_le_sorcier*.py` (the body, its tunic, its clips,
blows, throws, curse and fall, its page), his blows' data in `src/data/bossMovesFirst.ts`, his death's in
`src/data/bossDeathsWaking.ts`, read on his body by `src/render/shaders/deathModel.ts`.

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
| his eyes | "twin caves of abysmal blackness" | two magenta lights in the hood | black sockets with nothing in them; no glint in the dark (`MODEL_EYES`: none) |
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
