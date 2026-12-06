# The Outsider

Phase 5 (docs/CREATURE_MODELS.md §15), by §12's method and its decided table (docs/CREATURE_REVIEWS.md §4, decided 2026-12-04 under
the author's rule: "everything should be highly lore accurate, don't invent anything"): the third horror met. Its files:
`tools/creatures/creatures/the_outsider*.py` (the body, its rags, its clips, its blows of the paw and of its whole body, its fall, its
page), its blows' data in `src/data/bossMovesFirst.ts`, its death's in `src/data/bossDeathsWaking.ts`, read on its body by
`src/render/shaders/deathModel.ts`.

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

**Its page** (512 px, painted in code, `the_outsider_paint.py`), brought to the frames' own mean. Nothing keeps its own light.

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
