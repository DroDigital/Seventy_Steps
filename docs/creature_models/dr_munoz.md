# Dr Muñoz

> **Amended 2026-12-04 (nothing invented, docs/CREATURE_MODELS.md §3).** "Cool Air" gives him no knife and no device: the canister,
> its hose, nozzle and cock, the amputating knife and the rime at his beard and cuffs are gone, and with them the chill he shot from the
> nozzle (`munoz_chill`, cut: nothing of his looses a bolt). His blows are his "ice-coldness ... of his bloodless-looking hands": the
> touch (`munoz_touch`, the right hand swept flat across, the scalpel's place and numbers) runs on into the hand at the chest
> (`munoz_chest`, the left palm driven flat at the breast, "sounded my chest": the incision's place and numbers), and the clasp. The
> ammonia and the cold running round the walls are his rooms' ("an absorption system of ammonia cooling"): he steps back from the
> fumes, his forearm before his face, and draws his coat about him while the cold runs. He is a `brute` now, not a `caster`. His
> coat's skirts were in `dr_munoz_coat.py` (gone since 2026-12-09: the coat hangs as cloth, "Remade with Tripo" below). What follows is the sheet as built on 2026-12-03; where it names the gear or the cut blows,
> this note stands over it; where it tells of the clay body and the page painted in code, "Remade with Tripo" and the last section do.

Phase 4 (docs/CREATURE_MODELS.md §15), by §12's method and §9's table (docs/CREATURE_REVIEWS.md §1, decided 2026-12-02): the first
horror met, the first drawn as a body. A short physician in a grey three-piece suit, his apparatus at his hip, a knife in his
breast pocket. His files: `tools/creatures/creatures/dr_munoz*.py` (the body, its gear, its clips, blows, fall and page), his blows'
data in `src/data/bossMovesFirst.ts`, his death's in `src/data/bossDeathsWaking.ts`, read on his body by
`src/render/shaders/deathModel.ts`.

## The tale, the sprite and the model

**The tale's words** ("Cool Air", written 1926, Tales of Magic and Mystery, March 1928):

> "...short but exquisitely proportioned, and clad in somewhat formal dress of perfect cut and fit."

> "...a short iron-grey full beard, and an old-fashioned pince-nez shielded the full, dark eyes..."

> "...his lividly inclined complexion and coldness of touch..."

> "I could not even perceive that he breathed."

> "...the cold was maintained by an absorption system of ammonia cooling..."

His frames (`canonLooks: true`) and the tale agree on the man; the tale outranks them on his apparatus, which the frames dropped and
two of his blows need (§9, decided).

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| the man | "short but exquisitely proportioned", "formal dress of perfect cut" | a grey three-piece suit, grey hair, 1.69 m to the crown | the same: a mid-grey worsted, the coat open over a darker waistcoat, a white collar and cuffs, a black tie, black shoes; the wild grey hair and the beard; 1.69 m to the crown |
| his face | "a short iron-grey full beard", "an old-fashioned pince-nez", "the full, dark eyes" | the beard, a pale face | the beard rimed white at its ends; the pince-nez's two rims over full dark eyes; his idle settles them once a loop |
| his skin | "lividly inclined complexion" | pale | pale, livid in the hollows and at the fingertips; never an anomaly hue |
| his breath | "I could not even perceive that he breathed" | | none: at rest his hands tremble finely and his head turns slowly to regard what is before him |
| his apparatus | "an absorption system of ammonia cooling"; the bestiary's "ammonia engine to cool his own flesh" | not drawn | a dull steel canister at his left hip on a belt over the coat, two rimed lines from it to his left shoulder, a short black hose from its foot to a brass nozzle clipped on its face, a brass drain cock (decided) |
| his blade | (none: his profession's) | not drawn | a long amputating knife in the coat's inner breast pocket, drawn by the right hand in the wind-up, put away after (decided: it reads past 5 m) |
| his cold | "a rush of cool air" | | let out of the nozzle as three bursts of rime (`munoz_chill`; shot form `rime`, decided) |
| his fall | "the end ... had come at last", "a dark, slimy trail" | he melts | he goes rigid, sags onto his knees and falls forward onto his face; frost breaks off him in a white breath, and he runs down from the head in dark slime |

## Sheet (§12.1)

**Size and capsule** (data/bodies.ts, unchanged): humanoid, scale 2: 1.80 m high, 0.36 m in radius. The model stands 1.69 m to the
crown, as the frames do.

**Bones**: a plantigrade biped (`biped.py`, the cultist's kit) with hands of a thumb and two fingers, a jaw, three skirts of the
coat on chains, and four bones the solver places each frame for his gear: the `knife` (in the pocket, or in the right fist while a
clip's `drawn` says), the `nozzle` (on its clip, or in the left hand while `held` says) and the hose's two lengths between the
canister and the nozzle. Parts (twenty): hips, coat, chest, head, jaw, each arm, forearm and hand, the knife, the hose, the nozzle,
each thigh, shin and foot. Anchors besides the eyes, mouth, brow, palms and feet: `knifeTip`, `nozzle` (where the cold leaves),
`cock` (what the ammonia is let out of), `clip`, `canister` (where the left hand steadies it) and `pocket`. Nothing is severed: his
death has no `gore`, and no blade parts him.

**His page** (512 px, painted in code, `dr_munoz_paint.py`): the suit's worsted, the shirt and tie, the face and hands pale and
livid, the eyes dark under the pince-nez, rime at the beard and cuffs; the canister's dull steel and its rimed lines, the brass of
the nozzle and the cock, the hose's rubber, the knife's steel and ebony. Brought to the frames' own mean. Nothing keeps its own
light.

**The budget**: a horror's, its headroom used (Phase 6b, 2026-12-05): 13,976 / 6,800 / 3,000 triangles (14,000 asked); the coat's
skirts are 120 of the first, made by hand.

## Clips (§8)

Eighteen. **Carried**: `idle` (6 s; the fine tremor of the hands, the regard turning, the pince-nez settled once), `walk` (measured
and upright, the left arm held clear of the canister), `run` (he hurries; he does not sprint), `turn`, four hurts. **His own**:
`stagger` (knocked back on his heels, the hands thrown up; he steadies and puts a hand to the canister as if to be sure of it),
`death`, and his six blows below. A step aside plays his gaits (`BORROWS.evade`). **Laid over whatever plays**
(render/models/modelPlayer.ts `act`): `phase`, the pump failing at half his health ("a spasm caused him to clap his hands to his
eyes": he goes rigid and claps both hands to his eyes, then lowers them slowly, the head left bowed), and `speak`, his jaw to his two
lines, short and precise, laid as loud as his voice is.

## His blows (§9, as decided)

Each on its move's frames from the game (`build/game.json`), his feet stepping as the simulation carries him; what strikes is within
0.15 m of the game's hit sphere on every frame the blow is open, and his bolts leave from the nozzle on the frame the simulation
looses them (check.py).

| blow | verdict | performed by (`by`), from | as the clip has it | worst gap |
|---|---|---|---|---|
| `munoz_chill` | re-stage | `handL`, from `nozzle` | the left hand takes the nozzle off its clip, raises it to his shoulder and levels it; the cold leaves its mouth as the bolts are loosed, the hand braced against the rush; the nozzle clipped back. Its bolts are rime | (bolts: from the nozzle's mouth) |
| `munoz_scalpel` | reshape: reach 1.0, r 0.35, lunge 0.8, bracket to 2.1 m | `knife` | the knife drawn from the breast pocket, drawn back at his right shoulder, cut flat across at his chest from his right to his left as the left foot steps in | +8 cm |
| `munoz_incision` | reshape: reach 1.3, r 0.35, lunge kept, `thrust` | `knife` | the point brought back to his right hip and driven low at the belly in a falling lunge, the right foot far ahead; held in what it found, recovered, the knife put away | −2 cm |
| `munoz_clasp` | reshape: reach 1.0, r 0.4, a 0.4 m step | `handL` | the left hand, bare and spread, reaches across to his right and sweeps round to his left, slow, and closes on what it finds; held closed through the blow's stop ("it does not let go") | +13 cm |
| `munoz_ammonia` | re-stage | `handR`, from `cock` | the left hand steadies the canister, the right reaches across and wrenches open its drain cock, and he leans away from the fumes, the forearm before his face | (clouds: rise where they always rose) |
| `munoz_thaw` | re-stage: the room's blow, which he calls | `handR` | the right hand raised high, open, and brought down hard on the frame the marks are laid; held, and let fall | (the room's pipes) |

The three reshapes are as proposed and nothing else moved. The incision wounds along the blade's line (`thrust`), so the shorter
reach still meets what stands close. The thaw's line now says "Stand in toward the middle of the room until it has passed" (German,
French and Spanish with it; not voiced). His balance after them is in "Proof".

## His arrival, his phase and his fall

**His arrival** is the scene he had (data/cutscenesRest.ts: the cold, the frost off him, his name), and his jaw now moves to his
line ("Forgive the cold, señor...") by his voice's loudness. He comes into view by the picture's dither: he does not rise out of the
ground. **What his body does in it** (`arrive`, 436 frames, 2026-12-23): turned from his caller, two fingers of the left hand on the right
wrist, counting a pulse that stopped eighteen years ago; his head comes round before he does; he settles the pince-nez and bows, his hand
on his breast; the hand is offered, trembling, and he remembers "the ice-coldness and shakiness" of it and takes it back. (The pulse is
invented.)

**His phase** at half his health: `phase` laid over whatever he is doing; the halo in the colour of his blows grows about him, as
about his picture.

**His fall** is his own (data/bossDeathsWaking.ts), carried to his body: the `death` clip lays him face down; frost breaks off him in
a white breath, then he goes from the crown down, each texel tinted to dark slime before it goes and running down as it goes (its
motion `drip`, what is highest running furthest), a white rim at the edge of what is going, the body drawn a little aside as the
picture's was; a dark trail is left where he lay. His shadow loses the same texels.

## Proof (§13)

The four sides beside the sprite, idle, under the moon (`creature_shots.mjs dr_munoz turn --sanity 100`); the model at the left of
each frame, the painted frames at the right. The blue, lavender, gold and pink on his suit are the arena's lights and the grade of the
hub, the realm he is met in (data/looks.ts: its darks blue, its middle lavender, its lights gold), which a pale suit reaches far more
than a dark body does; his sprite takes them alike, to the same straight edge of a light across it:

![four sides under the moon](dr_munoz_turn_moon.png)

The same by the lantern (`--light lantern`):

![four sides by the lantern](dr_munoz_turn_lantern.png)

His silhouette beside the sprite's at 5, 10 and 25 m, from the front, his left and three-quarters (`blockout`):

![at 5, 10 and 25 m](dr_munoz_blockout.png)

His acts (`clip`): the phase (rigid, the hands clapped to his eyes, lowered slowly, the head left bowed), the thaw's hand raised
high and brought down as the marks are laid, `speak` (his jaw; small at this distance) and the walk:

![his acts](dr_munoz_acts.png)

His six blows at the frames they strike on, the game's volumes drawn (`strike <move> --volumes`: red the blow's sphere, green the
capsule he is struck by): the knife's flat cut and its low thrust, the clasp's bare hand, the rime from the nozzle (the burst's
light over him), the cock wrenched open, the thaw called down:

![his blows at their strike frames](dr_munoz_strike.png)

The killing blow (the cane's first light blow, `cut light1 --kill`; frames 2 to 120): rigid, onto his knees, face down, dark from
the crown as he runs down, the white rim at the edge of what goes, and the trail left where he lay; the green motes are the Echoes
the investigator draws in:

![the killing blow](dr_munoz_kill.png)

His page (512 px, painted in code):

![his page](dr_munoz_page.png)

Videos (in the scratch folder, not committed): idle, the scalpel, the incision, the clasp and the chill, each beside the sprite.

**Size and load**: `public/creatures/models/dr_munoz.s7m` is 1,674,056 bytes (787,363 gzipped): 13,976 / 6,800 / 3,000 triangles, 32
bones, 17 clips, one 1024 px page (rebuilt 2026-12-05, Phase 6b; the read below was timed on the file before it); read in 10 to 16 ms by the game's reader in the browser once fetched (the middle of seven reads, run twice, on this machine while it was busy). `check.py dr_munoz` is clean
and so is the self-hit gate with it: nothing passes through his own body on any frame of any clip, the deepest touch 1.2 cm (his
jaw on his chest in the phase).

**His balance** (`BALANCE_WRITE=1 npm run audit`, docs/BALANCE.md): at the standing he is met at (Vigour 1, Might 1, the cane +0),
the bot's fight with him took 0.41 of a life, where it took 0.25 before the reshapes (114 health taken, now 187, in 48 seconds
where it was 45): the incision's wound along the blade meets what stands close, and the bot stands close. Charles le Sorcier, the
next met, takes 0.39. At the last journey's reference (30/30/30, +10) 0.22, where it was 0.20.

## Fair play (2026-12-04)

His blows against the contract of fair play (docs/SPEC.md §3E), as the game compiles them at 60 frames a second, first band:

| Blow | Shown for | Then | Free after | What it takes (of 176 health at his standing) |
| --- | --- | --- | --- | --- |
| The chill (`munoz_chill`) | 44 frames (0.73 s), three bolts at 12 m/s | | 49 | 13 a bolt |
| The scalpel, then the incision | the cut 33 frames (0.55 s) | the thrust lands 32 frames after the cut (0.53 s) | 51 (0.85 s) | 13, then 20 |
| The clasp (`munoz_clasp`) | 36 frames (0.6 s), no guard holds it | | 50 | 19 |
| The ammonia (`munoz_ammonia`) | 40 frames; three clouds drift at 0.8 m/s, slower than a walk | | 59 | a little a tick |
| The thaw (`munoz_thaw`) | 40 frames; two rings, the inner after the outer | | 61 | 13 a ring |

- Every blow is shown for more than half a second; the one string (cut and thrust) leaves 0.53 s between its blows, and the thrust passes by
  one the cut staggered (no true combos). Every blow is followed by 49 to 61 frames he cannot act in, and he waits 72 to 124 frames between
  blows, 210 after every third (his breath, in which he stands his ground).
- No blow takes more than 11% of the health a person has when they meet him.
- He is the first horror and the frailest: a dead man kept by the cold, whose danger is the cold and not his hand. After his blows' reshapes he
  cost 0.41 lives, and 0.36 under the new rules; his health is now 650 (from 750), and he costs about 0.29 (docs/BALANCE.md).
- **2026-12-05, the soulslike's contract** (docs/SPEC.md §3E): he is recalibrated. He no longer holds back after every third blow; one heals
  in the openings after his blows. His health is 680. His heaviest blow, the palm at the chest, takes 20 (11%). He costs about 0.40 lives, and
  the first horror met may cost no less than 0.35.

## What I could not judge

Whether his harder fight is wanted: by the reshapes as decided he is now as hard as Charles, the second horror met, where he was
the gentlest. Whether he reads far enough off: in the block-out he is slimmer and darker than his sprite at every distance (the tale's "short but exquisitely proportioned" man against the sprite's broad outline), and the knife, put away, is not seen at all; at 25 m both are a few pixels. Whether the hub's
gold on his pale suit, which his sprite shares, is how he should be seen. The motion in the hand, and his lines by ear.

## Remade with Tripo (2026-12-09)

Asked for: the creatures remade with Tripo AI, one at a time (docs/CREATURE_MODELS.md, "Where it stands"), the list's fifth. Only the
model and its animations are new; his data (blows, numbers, lines, sounds, capsule), clip names, strike and loose frames, part and anchor
names, tale words and look stand as they were. The clay body's sections above stay as they were, under the note at the top.

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard), face limit 150,000), from the tale's words and
the sheet's look:

> Dr Muñoz from H. P. Lovecraft's "Cool Air": a Spanish physician of birth and cultivation who died eighteen years ago and keeps his
> dead body from decay only by the cold of his rooms. Full body, standing upright in a symmetric A-pose, arms held away from the body,
> legs a little apart, hands open. A short man, slight, upright and exquisitely proportioned, about fifty. Clad in formal dress of
> perfect cut and fit: a mid-grey worsted three-piece suit, the coat open and falling to the upper thigh over a darker grey waistcoat,
> a stiff white collar and white shirt cuffs, a narrow black tie, pressed grey trousers, polished black shoes. A short iron-grey full
> beard trimmed close; wild, unkempt grey hair standing up from the head; an old-fashioned pince-nez clipped on the nose before full,
> dark, glassy eyes that do not blink. A high-bred, composed face, but the skin is a corpse's: a dead grey pallor, livid blue-grey in
> the hollows of the eyes and the cheeks, bloodless lips; the hands thin and bloodless, livid at the fingertips, the nails dark. He does
> not breathe. Grim realistic horror, frightening, not cartoon.

Negative prompt: `cartoon, cute, comic, caricature, chibi, smiling, glowing eyes, frost, ice, snow, blood, gore, wounds, rotting flesh,
exposed bones, stitches, zombie, green skin, weapon, knife, scalpel, canister, tank, hose, backpack, satchel, bag, hat, cane, gloves,
cape, long coat, tailcoat, monocle, glasses with arms, base, pedestal` (nothing the tale does not give him, §3: no apparatus, no knife,
no rime).

**The candidate** (one generation, `s12-dr_munoz-a`, task `01a25c5c-5d57-7d95-9a25-10e91516ab06`, model
`01a25c5d-d75e-74a1-b455-8c5dcb8fe443`): **kept**. A slight, upright man in a grey three-piece suit, the coat cut away before and
hanging to mid-thigh behind, a close grey beard, wild grey hair, dark glasses before the eyes, a grey dead face and livid hands; grim,
nothing comic. **Rigged by Tripo** (biped, `s12-dr_munoz-a-rig`, task `01a25c5f-4228-7d13-8f1a-a64f43cfdefe`, model
`01a25c5f-d204-78f2-a223-5873b5317aa8`), exported as glb (`s12-dr_munoz-a-rig-glb`, task `01a25c61-2e5b-7589-9fbe-97553417c7d6`):
its skin is the body's weights, its joints read for the kit's frame (`J`), Simon Orne's way (`tripo.Fitted`).

**What I changed by hand** (the body is Tripo's, decimated by our own welded decimation, `mesh_ops.py`, to 14,000 / 6,800 / 3,000
triangles, a horror's budget; never Tripo's Smart Mesh):

1. **Grown to 1.74 m** at the top of his hair (the clay body's top). Tripo gave him a larger head and shorter legs than the clay body
   (0.70 m from hip to sole, not 0.78), so the walk and the run carry the hips 1.6 and 3 cm lower, or the feet would be out of reach.
2. **A jaw** (Tripo's rig has none): what lies below the mouth and before the neck, within the beard's breadth, goes on `jaw`, so he
   speaks as the clay body did.
3. **His coat hangs as cloth** (`dr_munoz.py` `ROWS`, `TAILS`, `DRAPE`): Tripo bound its skirts to the thighs, and a stride drove them
   through the shins. What lies beyond the trousers below the waist (found by sector round each leg, `_coat`) is put on the drape
   columns Simon Orne's coat hangs on (eight round him, each folding above the knee), its legs pressing it no more than 4 cm
   (`CLOTH`), and the game's cloth solver hangs it (`DRAPE`, stiffer than Orne's long one, 70 not 48: at 48 its back swung into a shin
   as his knees gave in his death). In the hand at the chest the coat's back is turned back twice the lunge's bow past the chamber
   (`plumb`, `dr_munoz_blows.py`): hung plumb, the cloth lagged as he came upright and swung in between his thighs, 6.6 cm into the
   right. The coat's file of its own (`dr_munoz_coat.py`) is gone.
4. **His hands kept off his head and chest.** Tripo's face stands some 10 cm further forward of the shoulders and 3 cm higher than the
   clay's, so the hands are carried out and forward where they rose near it: the idle's, the phase's (eyes, approach, away), the
   thaw's, the stagger's and the death's, the clasp's right hand; in the hand at the chest the right hand is brought round before him at
   frame 9, not through his belly. Never a blow's number or frame.
5. **The page** (`dr_munoz_paint.py`): Tripo's colour found again on the baked mesh, its mauve casts (the hands and face came lilac)
   taken toward a livid grey (`CAST` 0.9, lightness kept), shaded by its occlusion and set to the clay page's grey at 0.98 (`MATTER`,
   `EXPOSURE`), the pale above the mean lifted (`PALE` 0.6). No scan is used. (Overtaken by the last section: none of this is laid on
   him now.)

**Proof**: `build.py` writes 1,891,844 bytes (23,800 triangles over three levels, 45 bones, 17 clips, one 1024 px page, 297 texels to
the metre). `check.py`: clean; nothing passes through his own body on any clip (the deepest touch 1.7 cm, brief and unseen in play:
the stagger's left hand and thigh on one frame, the phase's two hands on two); every striking palm within its hit sphere on every
active frame (at the worst 6, 7 and 11 cm out, 15 allowed). `tests/modelDrapeBuilt.test.ts`: no leg comes through the coat on any
clip. `hurt_bake`: 27 capsules, 11 clips, 2,317 keys.

By the moon and by the lantern, four sides and the two quarters (the model at the left, its sprite at the right):
![turn by the moon](dr_munoz_tripo_turn_moon.png)
![turn by the lantern](dr_munoz_tripo_turn_lantern.png)

His blows at the frames they strike on, with the fight's volumes (the touch twice, the hand at the chest, the clasp, the ammonia, the
thaw), and his acts (the phase, the idle, the walk):
![his blows](dr_munoz_tripo_strike.png)
![his acts](dr_munoz_tripo_acts.png)

**What falls short**: Tripo gave him round dark spectacles, not a pince-nez, and no prompt word made them one; his head and hair are
large for the body and his legs short, so he reads less "exquisitely proportioned" than the clay body; he is slimmer and darker than
his sprite; the hub's grade lays pink and gold on the grey suit by the lantern, as it did on the clay body; the page uses 32% of its
area (Tripo's charts are many and small: 660 of them).


## Phase (2026-12-21, the boss rework programme)

The tale ("Cool Air"): his cold room's pump fails, and the cold that "had been keeping him alive" goes; he holds himself together by
"that strange and terrible will", and by the end the "dark, slimy trail" leads to the couch. The change is that failure: at half his
health the pump dies, he clutches himself and staggers, a shudder breaks in a choked cry, he sags, and he rises by will alone into a
dead man's laboured carriage while his flesh gives way. **Blood only where the change wounds**: his blood is dark (data/gore.ts), and
it seeps out at the collar and the cuffs as the flesh fails, a few slow drops let fall (`seep_` markers, no gush). The sagging and the
darkening wound nothing and do not bleed.

**The beats** (`dr_munoz_pump.py` `phase`, 150 frames, built in his first stage and ending in his second's carriage to the bone; the
left foot planted throughout, the right stepped back and drawn in again):

| frames | beat |
|---|---|
| 1 | `snd_pump`: the pump in the next room knocks and dies |
| 4 | struck rigid: drawn up, the head come up and turned to his left as if to listen, the hands thrown open |
| 8-38 | each hand brought up before him (never through him), then wrapped about his chest, the right first and low on his left side, the left over it high on his right, the palms in against him, gripping harder to 30 (`dr_munoz_hands.clasped`: the palms laid on points of his chest as made, the wrists within 50 degrees) |
| 22-34 | the stagger: the right foot stepped back 17 cm, the hips back and down, the trunk folded over his arms |
| 22-96 | a shudder up through him, the spine, chest, neck and head each a frame after the one under it, building to the break and dying away through the sag; the clutching fingers tremble with it |
| 36-72 | the face sags (`sag`) |
| 52-100 | the skin of the face and hands slackens into the bone and goes dark (`slack`) |
| 58 | the break (`cry`, `snd_cry`): the head jerked back, the chest recoiling, the jaw open on a choked cry |
| 60-78 | he sags: the knees going (8.5 cm), the trunk folding, the head hung away from the hand at his shoulder, the right shoulder dropped |
| 64-118 | his blood soaks through the collar and runs down the shirt's front (`collar`); `seep_neck` 70 and 88, `snd_seep` 68 |
| 80-138 | by will he rises into the second carriage, bone by bone, each a little past its mark and settling: the hips 80-112, the spine 84-116, the chest 88-122, the neck 94-128, the head 100-138, lifted last to regard; `snd_rattle` 108 |
| 90-104 | the right foot drawn back under him |
| 92-134 | the blood soaks through the cuffs and runs onto the backs of the hands as they come away (`cuffs`) |
| 96-132 | he lets go of himself a hand at a time, the wrist leading off the chest, the fingers trailing, down to hang heavy: the right 96-120 (`seep_handR` 106), the left 106-132 (`seep_handL` 120) |
| 112 | `swap`: his second phase's clips take over under the act |

**His flesh** (`dr_munoz_decay.py`, four morphs, all off in his first phase and on through his second): `slack`, the eyes sunk in
their sockets 3.5 mm, the cheeks hollowed under the bones 4 mm, the temples and brow drawn in, the backs of the hands 2.2 mm and the
fingers 1.4 mm thinned to the bone; `collar`, a band soaked into the collar's top under the beard and four runs down the shirt's
front; `cuffs`, a band at each cuff's edge and three runs over the back of each hand; `sag`, the cheeks dragged 6 mm down, the lower
lids 3 mm, the upper lids heavy, the jowls 5 mm down under the beard, the mouth's corners down. The first three darken the skin they
move (`SHADES`: the slackened skin to 0.8 of the way to a dull dark brown at its deepest, the seeps past full at their middles, so a
seep's middle soaks through first and its runs after as it comes in); the shader does it (`SKIN_SHADE`), no texture changes.

**The second phase keeps the new body** (stage clips, `modelStages.ts`): the knees given 2 cm, the trunk bowed (the spine, chest and
neck 5, 9 and 3 degrees more than his first) and leaning to his right over the dropped right shoulder, the head hung forward and
tipped, the jaw let fall 3 degrees, the arms hung heavy and straight, the fingers stiffening (30 and 28 degrees closed to 22 and 24),
and the decay: `idle@1` (the tremor heavier, a slow sway over the feet that never settles, the knees giving twice and caught, and the
right hand drawn up to the wet collar under the beard, held out a moment and looked at, then let fall heavily in place of the
pince-nez), `walk@1` (`labour_walk`: a slower cycle, 72 frames to 64, shorter strides, the right leg weaker and dragged, lifted
2.8 cm to the left's 5, the hips dipping over it), `run@1`, `turn@1`, the hurts, `stagger@1`, the touch, the hand at the chest, the
clasp and the ammonia as `@1`; the death and the thaw play only in his second phase and are built in it. What his hands do at his
chest is carried with his bowed chest in his second stage (`dr_munoz_hands.shift`: 7 cm forward and 4 down at the breast), the
stagger's hand to his breast, the thaw's at his lapels and the death's. The hurt shape is baked from the same clips (`swap` 112).

**Sounds** (`CLIP_SOUNDS.dr_munoz`): `pump` (1, the room's pump knocking, sputtering and dying with a hiss), `cry` (58, a choked,
strangled cry cut short), `slacken` (42, the flesh loosening, wet and quiet), `seep` (68, the fluid oozing through cloth and dripping),
`rattle` (108, the rattle in his throat as he forces himself up). ElevenLabs v3, one take of two kept each (public/audio/CREDITS.md).

**What I could not judge**: check.py's pictures draw no shading, so the darkening is seen only in the game's own pictures; the seeps
are laid on a body of 14,000 triangles, so their runs are as fine as its vertices allow (136 at the collar, 106 at the cuffs).

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`dr_munoz`, 2048 px a side), on one sheet of 2048 × 2080: 959 texels
to the metre where the baked page had 323. The few triangles that no cut could put right, 0.6 % of its surface, wear a picture sampled anew from the
original's own colours (`dr_munoz_laid.jpg`). Cut along the picture's islands, its three levels have 22,274 / 9,038 / 4,116 triangles (they had 14,000 / 6,800
/ 3,000); shape, bones, clips and hurt shapes are as they were. The file is 1,718 kB (was 2,095). Put right on the generator's own picture, at its full size
and no further than this (`tools/creatures/mends/dr_munoz.py`): “his lividly inclined complexion and coldness of touch”, “his bloodless-looking hands” (Cool
Air): his face came lilac with red cheeks, his neck and ears and above all his hands a raw violet. They take a corpse's grey, a little livid (“pale, livid in
the hollows and at the fingertips; never an anomaly hue”: his sheet), each wrinkle and spot as light as it was, the hands a little lighter. And the glasses,
lit deep blue, are “an old-fashioned pince-nez” before “full, dark eyes”: dark glass, a breath of blue left.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing on him is painted by code now: what `dr_munoz_paint.py` did to his skin is done in the picture, and its levelling of the whole page to the frames'
mean is not done at all. Two things more were put right in the picture than are told above. The worsted came a charcoal, darkest down his back, and is let up
to the mid-grey of the prompt; his hair, beard and face are let up a little with it. And between his shoulder blades a triangle of the jacket reached past the
end of its cloth in the picture and stood as a white fleck on his back: about that end the picture's margin is given the colour of the cloth (`_behind`). What
his second phase darkens (`SHADES`, `dr_munoz_decay.py`) is laid on by the shader, over whatever he wears, and is as it was.

His eyes lie behind dark glass and have no light: `src/data/eyeLights.ts` has no line for him.
