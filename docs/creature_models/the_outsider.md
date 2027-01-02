# The Outsider

Phase 5 (docs/CREATURE_MODELS.md §15), by §12's method and its decided table (docs/CREATURE_REVIEWS.md §4, decided 2026-12-04 under
the author's rule: "everything should be highly lore accurate, don't invent anything"): the third horror met. Its files:
`tools/creatures/creatures/the_outsider*.py` (the body, its rags, its clips, its blows of the paw and of its whole body, its fall, its
page), its blows' data in `src/data/bossMovesFirst.ts`, its death's in `src/data/bossDeathsWaking.ts`, read on its body by
`src/render/shaders/deathModel.ts`.

> **Remade with Tripo (2026-12-10).** Its body, skeleton, page and clips are new ("Remade with Tripo" below); the jacket's skirts
> are Tripo's, on the same three tails, not made by hand (`the_outsider_rags.py` is gone). What follows is the sheet as built on
> 2026-12-05; where it names the clay body, its rags or its sizes, that section stands over it.

## The tale, the sprite and the model

**The tale's words** ("The Outsider", written 1921, Weird Tales, April 1926):

> "...the putrid, dripping eidolon of unwholesome revelation; the awful baring of that which the merciful earth should always hide.
> God knows it was not of this world—or no longer of this world—yet to my horror I saw in its eaten-away and bone-revealing outlines
> a leering, abhorrent travesty on the human shape; and in its moldy, disintegrating apparel an unspeakable quality that chilled me
> even more."

> "...I touched the rotting outstretched paw of the monster beneath the golden arch."

> "...the glassy orbs..."; "...something mockingly like myself, yet distorted, shriveled, and decaying like the castle..."

> "I did not shriek, but all the fiendish ghouls that ride the night-wind shrieked for me..."

Its frames (`canonLooks: true`) agree with the tale and fill in what it leaves open: a man's frame in grey-green rot, a jacket
hanging open on a torn shirt and the ribs, trousers to the ankles, dark shoes, the head bare, pale eyes, the fingers hooked to claws.

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "eaten-away and bone-revealing outlines", "distorted, shriveled" | a thin grey-green man, 1.8 m | a man's frame shrivelled thin, 1.78 m to the crown, stooped a little, the head canted and one shoulder higher; the waist sunken, the ribs standing under the torn shirt, the forearms and shins eaten to the bone |
| its face | "a leering, abhorrent travesty", "the glassy orbs" | a bald rotted head, pale eyes | bald, the skull near the skin, the cheeks fallen in, the nose rotted short, the lips gone from the teeth; the eyes glassy and pale, deep in their sockets (the frames' pale glint kept: glass catches the light) |
| its hands | "the rotting outstretched paw" | hooked claws | long hooked fingers, the knuckles standing, bone at the knuckles |
| its dress | "moldy, disintegrating apparel" | a torn jacket and trousers | a dark wool jacket hanging open, its skirts rotted ragged at the hem; what was a shirt, torn open on the ribs; trousers ragged off above the ankles; dark shoes. Blotched with mould, rotted through to the flesh in holes |
| its flesh | "putrid, dripping", "the carrion thing" | grey-green | grey-green going brown and black where it is eaten, wet on its downward slopes where it drips, bone showing yellow-white at the brow, the cheekbones, the teeth, the ribs, the knuckles and the forearms |
| its breath | "the carrion thing, whose hideous hollow breathing" | | its idle is that breath, slow and deep, the slack jaw falling on each draw |
| its end | it touches "a cold and unyielding surface of polished glass" | | struck, it straightens and puts out its paw to what is not there, and holds; the picture breaks like the mirror (its death's treatment) |

## Sheet (§12.1)

**Size and capsule** (data/bodies.ts, unchanged): humanoid, scale 2: 1.80 m high, 0.36 m in radius.

**Bones**: a plantigrade biped (`biped.py`) with hands of a thumb and two fingers, a jaw on a chain (slack, never quite still), and
three skirts of the jacket hung from the hips, each kin to both thighs, pushed by them and swung by chains. Parts (eighteen): hips,
jacket, chest, head, jaw, each arm, forearm and hand, each thigh, shin and foot. Anchors besides the eyes, mouth, brow, palms and feet:
`clawL`, `clawR` (the first finger's tip, what a raking paw strikes with), `kneeL`, `kneeR` (what the topple lands on). Nothing is
severed: its death is the mirror's, and no blade parts it (`SEVER = {}`).

**Its picture** is the generator's own (the last section). Nothing keeps its own light; its eyes give back what falls on them, pale (`src/data/eyeLights.ts`).

**The budget**: a horror's, its headroom used (Phase 6b, 2026-12-05): 13,952 / 6,800 / 3,000 triangles (14,000 asked); the jacket's skirts are 144 of the first, made by hand.

## Clips (§8)

Nineteen. **Carried**: `idle` (6 s; the hollow breath, the head turning to regard what is before it), `walk` (a heavy stagger, the
trunk rolled over each foot, the feet dragged a little, the arms loose from the shoulders), `run` (lurching, pitched forward), `turn`,
four hurts. **Its own**: `stagger` (knocked back on its heels, the paws flung up; it staggers forward again into its stoop, as the tale
has it stagger), `death`, and its eight blows below. **Laid over whatever plays**: `phase`, its second phase's coming. The thing in
the glass does as the one before it does, and the tale says what that is: "a backward stumble which failed to break the spell"; "I tried
to raise my hand to shut out the sight, yet so stunned were my nerves that my arm could not fully obey my will"; "The attempt, however,
was enough to disturb my balance; so that I had to stagger forward several steps to avoid falling". Its trunk recoils, the right paw
rises toward its face and stops short of it, shaking, and it pitches forward after it, the arms out to keep from falling; then sinks
back into its stoop.

**Its arrival** (`arrive`, 440 frames, 2026-12-23; begun with the scene): "Something is climbing up out of the dark." It has climbed all
its life; at the tower's top it comes out on "nothing less than the solid ground". The right paw comes up out of the ground and takes
hold, then the left; the bald head, bowed; it drags itself out, gets a knee and its feet under it, and stands, staggering; and it puts
out its paw, "the rotting outstretched paw", and lets it fall. (Its coming out of *this* ground is invented; the paw is the tale's.)

## Its blows (as decided)

Each on its move's frames from the game; what strikes is within 0.15 m of the game's hit sphere on every frame the blow is open
(check.py).

| blow | performed by | as the clip has it | worst gap |
|---|---|---|---|
| `outsider_rake` | `palmR`, `clawR` | the right paw drawn back high at its right and raked across and far round to its left, the body turning a quarter and more after it, leaning in; carried on round and held a moment, the left arm drawn back out of its way; the paw brought out before it and back | inside by 8 cm |
| `outsider_clutch` | `palmL`, `palmR` | both paws outstretched; it staggers forward onto them as it is carried 1.5 m, and they close on what they find before it; held closed | inside by 11 cm |
| `outsider_maul` | `palmR`, `clawR` | the right paw drawn back far out at its right and raked across, running on low at its left, the left paw drawn back for the next | inside by 10 cm |
| `outsider_maul_2` | `palmL`, `clawL` | the left paw backhand from its left round to its right, running on into the lurch | inside by 9 cm |
| `outsider_lurch` | `palmL`, `palmR`, `brow` | the left paw brought round well out before it, gathered, both paws before it; the whole body pitched in after them, paws first, as it is carried 2.4 m | inside by 22 cm |
| `outsider_topple` | `palmL`, `palmR`, `brow`, `kneeL`, `kneeR` | it sways back on a hollow breath, the jaw falling; then falls forward onto its paws and its knees, stays down a breath, and gets up | 8 cm out |
| `outsider_stumble` | `palmL`, `palmR`, `brow` | it gathers itself and goes, pitched forward, the paws out before it, its feet run through the 6 m carry in two strides of three metres (each step a fall caught); caught at the end, all but down, then up | inside by 6 cm |
| `outsider_shriek` | its face, shown | it straightens out of its stoop, lifts its face into the light and spreads its arms wide, the paws open, and holds so, the hollow breath drawing in it, while the screams run about it; then sinks back | (no sphere) |

The maul's chain runs on without a seam: the maul ends where the backhand begins, and the backhand where the lurch begins.

## Proof (§13)

The four sides beside the sprite, idle, under the moon (`creature_shots.mjs the_outsider turn`); the model at the left of each frame,
the painted frames at the right. Its grey-green rot reads brown and violet under the arena's light and the hub's grade (its middle
lavender), as its frames' do; the pale glint of its glassy eyes is kept:

![four sides under the moon](the_outsider_turn_moon.png)

The same by the lantern (`--light lantern`):

![four sides by the lantern](the_outsider_turn_lantern.png)

Its silhouette beside the sprite's at 5, 10 and 25 m, from the front, its left and three-quarters (`blockout`):

![at 5, 10 and 25 m](the_outsider_blockout.png)

Its eight blows at the frames they strike on, the game's volumes drawn (`strike <move> --volumes`: red the blow's sphere, green the
capsule it is struck by): the rake, the clutch, the maul and its backhand, the lurch, the topple onto paws and knees, the stumble's
fall caught, and the shriek's spread arms (no sphere):

![its blows at their strike frames](the_outsider_strike.png)

Its phase (`clip phase`): the paw raised toward its face and stopped short (frame 20), and the stagger forward after it (frame 44):

![its phase](the_outsider_acts.png)

The killing blow (the cane's first light blow, `cut light1 --kill`; frames 2 to 70): it straightens and puts out its paw to what is not
there, and holds; at 70 the picture breaks like the mirror. The green motes are the Echoes the investigator draws in:

![the killing blow](the_outsider_kill.png)

Its page (512 px, painted in code):

![its page](the_outsider_page.png)

**Size**: `public/creatures/models/the_outsider.s7m` is 1,683,524 bytes (737,931 gzipped): 13,952 / 6,800 / 3,000 triangles, 32 bones,
19 clips, one 1024 px page (rebuilt 2026-12-05, Phase 6b). `check.py the_outsider` is clean and so is the self-hit gate: nothing passes through its own body on any
frame of any clip, the deepest touch 1.0 cm (in the clutch); no bone turns more than 55° between two frames (at the most 50°, the
left forearm as it pitches forward in its phase).

**Its balance** (`BALANCE_WRITE=1 npm run audit`, docs/BALANCE.md): at the standing it is met at (Vigour 4, Endurance 2, Might 4, the
cane +2), the bot's fight with it took 265 of the bot's 224 health in 42 seconds, 0.46 of a life. Before its blows were cut to the
tale's (5b44e80: the flagstones gone, the stumble slowed) it took 237 (0.41), and 220 (0.38) after. Its numbers are unchanged since
then; under the soulslike's contract (2026-12-05, docs/SPEC.md §3E) it no longer holds back after every third blow, and one heals in
the openings after its blows. At the last journey's reference (30/30/30, +10) 0.01.

## What I could not judge

How far its exposed bone should go: the tale's "bone-revealing outlines" and its frames' open chest are kept to the ribs, the face,
the knuckles and the forearms. The motion in the hand.

## Remade with Tripo (2026-12-10)

Asked for: the creatures remade with Tripo AI, one at a time (docs/CREATURE_MODELS.md, "Where it stands"), the list's eighth. Only the
model and its animations are new; its data (blows, numbers, lines, sounds, capsule), clip names, strike frames, part and anchor names
(the skirts are still `jacket`, the claws `clawL` and `clawR`, the knees `kneeL` and `kneeR`), tale words and look stand as they were.
The clay body's sections above stay as they were, under the note at the top.

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard), face limit 150,000), from the tale's words and
the sheet's look. The first try's:

> The Outsider of H. P. Lovecraft's tale "The Outsider": the putrid, dripping eidolon that the merciful earth should always hide, a
> leering, abhorrent travesty on the human shape, a dead man long buried and risen, distorted, shriveled and decaying like an ancient
> castle. Full body, standing upright in a symmetric A-pose, arms held away from the body, the hands open with long hooked fingers
> apart, feet a little apart. A man's frame shrivelled thin, 1.78 m tall: eaten-away and bone-revealing outlines, a sunken waist, the
> ribs standing through torn rotten flesh, the forearms and shins eaten down to the bone. Bald head, the skull close under the skin,
> the cheeks fallen in, the nose rotted away short, the lips rotted from the bared teeth in a leer; glassy, pale, staring eyes deep in
> dark sunken sockets. Long bony clawed hands, the knuckles standing, bare bone at the knuckles. Its moldy, disintegrating apparel: an
> old dark wool jacket hanging open, its skirts rotted ragged at the hem; what was a shirt torn open on the ribs; dark trousers ragged
> off above the ankles; old dark shoes. Cloth blotched with grey-green mould and rotted through to the flesh in holes. Flesh grey-green
> going brown and black where it is eaten, wet and dripping, yellow-white bone showing at the brow, the cheekbones, the teeth, the ribs
> and the forearms. Grim, realistic horror, putrid and frightening, not cartoon.

Negative prompt: `cartoon, cute, comic, caricature, chibi, funny, zombie costume, hat, hood, cloak, cape, hair, beard, glowing eyes,
light, weapon, anything held in the hands, armour, jewellery, crown, muscular, fat, healthy skin, clean clothes, base, pedestal, wings,
tail`.

**The candidates** (two generations):

1. `s12-the_outsider-a` (task `01a2604b-c341-7481-b93f-0b338d80b7c8`, model `01a2604c-fb38-7207-bfd0-e2617a7d9e24`): **not kept**. A bare
   skull and a whole bare ribcage in a jacket: a stock skeleton, not the sheet's shrivelled man in rotting grey-green flesh.
2. `s12-the_outsider-b` (task `01a2604f-1792-7743-a0d2-69b70cc379bf`, model `01a2604f-dc0e-7418-bcd8-9b101c8aa218`): **kept**. The prompt
   asked for "a rotting dead man, not a skeleton: its whole body still covered in rotten grey-green flesh and leathery skin, shrunk
   tight onto the bones", "grey-green dead skin stretched tight over the skull ... a rotten human face, not a bare skull", the chest's
   skin "pulled tight over the standing ribs, seen through a torn, filthy shirt; only a few small places eaten through to yellow bone",
   the negative adding `skeleton, bare skull, exposed skull, bare ribcage, exposed spine, bones without flesh`. A gaunt rotted man in
   a long open coat torn to mid-thigh, the ribs bared under the open shirt, a fleshed face with sunken sockets and bared teeth, long
   clawed hands; grim, nothing comic. Judged by Tripo's preview and a turn of the raw mesh.
   **Rigged by Tripo** (biped, `s12-the_outsider-b-rig`, task `01a26050-d518-7657-a3cf-5cbd49ea6c0b`, model
   `01a26055-ead4-74a4-a181-49291260427f`), exported as glb (`s12-the_outsider-b-rig-glb`, task `01a26056-1633-7758-a00c-5acba88e0f7c`):
   its skin is the body's weights, its joints read for the kit's frame (`J`), Simon Orne's way (`tripo.Fitted`).

**What I changed by hand** (the body is Tripo's, decimated by our own welded decimation, `mesh_ops.py`, to 14,000 / 6,800 / 3,000
triangles, a horror's budget; never Tripo's Smart Mesh):

1. **Grown to 1.78 m** at its crown (its frames' height, the clay body's) and moved 0.35 cm to its centre (`DX`).
2. **A jaw** (Tripo's rig has none): the lower lip, the bared lower teeth and the chin, within the chin's breadth, go on `jaw`, slack
   on its chain as the clay body's was.
3. **The jacket's skirts on their three tails** (`_tails`, the corpse's way): Tripo bound the coat below the hips to the thighs, so a
   stride would have torn its back between them. What stands out from each thigh's line past the trouser (10.5 to 13.5 cm), below
   the hips (0.9 to 0.8 m), is given to `tailB` behind and to `tailL` and `tailR` before, each kin to both thighs and swung by its
   chain as before; the part is still `jacket`, and a limb may press it 4 cm (`CLOTH`). Nothing of it is made by hand now (the clay
   body's 144 triangles of rags are gone, `EXTRA_TRIS` and `the_outsider_rags.py` with them). Its capsules are Tripo's (`tripo.clay`),
   the skirts' none, the forearms stopped short of the wrists.
4. **Its arms hung wider** (`HANG`: 3.5 cm further out, the right 4.5, 1 cm further ahead): Tripo's trousers are baggier than the clay
   body's, and the hanging hands sank 3 to 4 cm into the thighs in nearly every clip. Its **carriage** is the clay body's (stooped a
   little, the head canted, one shoulder higher).
5. **Clips mended for the body**, never a blow's number or frame: the phase's paw stopped short of a face that stands 5 to 6 cm further
   forward, and brought up round before the chest, not through it; its recoil flings the hands out from the trousers, not back into
   them; the rake's left hand carried round with the turning chest, out wide and low, and round the outside of its thigh on the way
   back (held where it was, the turning hip and chest took it in), the paw drawn back before it to its right; the backhand's right
   arcs out before the turning chest; the lurch pitched less with its head lifted more, its paws 7 cm lower and 6 cm further out at
   the strike and let fall before it rises (its face came down onto its forearms); the stumble's paws caught out before its chest.
6. **The page** (`the_outsider_paint.py`): Tripo's colour found again on the baked mesh; each hue swung toward the sheet's grey-green
   (`tripo_paint.kin`, the flesh three-quarters of the way, the cloth half), the bone Tripo laid bare (the ribs, the brow, the teeth,
   the knuckles) kept a yellow-white, the pale skull's light held to three-quarters about its mean (by the moon it would read as a
   lamp), the glassy eyes painted pale in dark sunken sockets, shaded by its occlusion, its mean brought to the painted frames'
   (`MATTER`). No scan is used. Nothing keeps its own light.

**Proof**: `build.py` writes 1,919,696 bytes (876,146 gzipped; 23,800 triangles over three levels, 32 bones, 19 clips, one 1024 px page,
299 texels to the metre), no warnings. `check.py`: clean; nothing passes through its own body on any clip (the deepest touches, each on
one frame and judged unseen in play: 2.4 cm, the right forearm at the jaw as the lurch strikes; 2.2 cm, the right forearm at the chest
in the backhand; 1.7 cm in the phase and a flinch); every striking point within its hit sphere on every active frame (at the worst
8 cm outside the sphere's surface, the topple's knees, as before; 15 allowed). `hurt_bake`: 27 capsules, 14 clips, 3,689 keys.
**Its balance** (`BALANCE_WRITE=1 npm run audit`, docs/BALANCE.md): unchanged; the bot at its standing fells it in 40 s,
taking 233 (0.40 of its lives), and the table is as it was (its blows are struck from its data, not from the model). Its numbers are as
they were.

By the moon and by the lantern, four sides and the two quarters (the model at the left, its sprite at the right):
![turn by the moon](the_outsider_tripo_turn_moon.png)
![turn by the lantern](the_outsider_tripo_turn_lantern.png)

Its eight blows at the frames they strike on, with the fight's volumes, one row each: the rake, the clutch, the maul, the backhand,
the lurch, the topple, the stumble and the shriek (no sphere). Its acts: the phase (the recoil at frame 7, the paw stopped short of its
face at 20, pitched forward with its arms out at 44) and the walk at frames 0, 18 and 36:
![its blows](the_outsider_tripo_strike.png)
![its acts](the_outsider_tripo_acts.png)

**What falls short**: Tripo bared the whole ribcage under the open shirt, where the sheet asked for ribs standing under skin with only
a few places eaten through (it is the tale's "bone-revealing outlines", but more bone than the clay body showed); its trousers end at
the knee behind and mid-shin before, not above the ankles; its shoes are open at the toes; as the clay body, it reads dark under the
moon beside its bright sprite, and its face only close up; the page uses 34% of its area (Tripo's charts are many and small); the file
is 14% larger than the clay body's (18% gzipped).

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so. (It was so until 2026-12-28.)

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`the_outsider`, 2048 px a side), on one sheet of 2048 × 2096: 914
texels to the metre where the baked page had 321. The few triangles that no cut could put right, 0.7 % of its surface, wear a picture sampled anew from the
original's own colours (`the_outsider_laid.jpg`). Cut along the picture's islands, its three levels have 23,444 / 8,968 / 3,962 triangles (they had 14,000 /
6,800 / 3,000); shape, bones, clips and hurt shapes are as they were. The file is 1,578 kB (was 1,941). Put right on the generator's own picture, at its full
size and no further than this (`tools/creatures/mends/the_outsider.py`): “The putrid, dripping eidolon” (The Outsider), whose flesh is "grey-green going brown
and black where it is eaten" (its sheet): it came rose and raw red on the thighs, the knees, the forearms and the throat, as if laid open an hour ago, and is
turned to that, each place as light and as dark as it was. The head is "bald, the skull near the skin", and came as bare white bone, which by the moon was
seen before the man was: a breath of the grey-green lies over the vault, the temples and the jaw. The brow and the cheekbones are the bone's yellow-white
still, and the teeth, the coat and every hole are as they came.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Its painter lays nothing on it. The ribs, the brow and the hands are the picture's pale yellowish bone, no longer held down; the jacket is a slate grey, browner
and greener behind. Since 2027-01-02 its flesh is the sheet's grey-green: raw red and rose had shown at the throat, the forearms, the thighs and the knees, as on
one dead an hour. The skull has a breath of the same and a little less light, its gleams left: so white, it was seen by the moon before the man was. The eyes are the picture's own, grey in dark sockets: "the glassy orbs" are told by the light they give back.
