# Ephraim Waite

Phase 9, built (2026-12-07): **her body was generated with Tripo AI on the author's account** (text to model, task
`01a25125-5273-78a5-9d0b-283c9af9f9ca`, model `01a25126-49ab-718a-acd2-709f368e9b69`; rigged there, task
`01a25128-0d8f-7d61-a008-ddc1e5cea296`, model `01a25128-d07d-74e3-90db-326743cc99de`), from the tale's words, changed by hand and keyed
here (`tools/creatures/creatures/ephraim_waite*.py`). A horror of Innsmouth, the fifth met (`src/data/entities/named.ts`,
`mind_thief`, the first band), fought in the study of the Waite House (`src/data/lairs.ts`). His blows and their review are
docs/CREATURE_REVIEWS.md §13; his blows' data `src/data/bossMovesFirst.ts`. As decided there, he is fought in his daughter Asenath's
body: the game's card ("Who wore his daughter's body"), field note and recorded lines all say so.

## The tale's words

"The Thing on the Door-step" (Weird Tales, 1937), read on Wikisource and checked by a script against that text.

Asenath: "She was dark, smallish, and very good-looking except for over-protuberant eyes; but something in her expression alienated
extremely sensitive people." "Asenath, on the other hand, had the premature crow's-feet which come from the exercise of an intense
will." "She had aged tremendously since her marriage"; "her whole aspect seemed to gain a vague, unplaceable repulsiveness"; she
"looked fiendishly like him at times"; "that female shell that wasn't even quite human".

Ephraim in her: "Haven't you seen old Ephraim's soul glaring out of that she-devil's eyes dozens of times"; his own face "wolfish,
saturnine", with "the wild eyes and the unkempt beard that never turned white"; the same glare in any body he holds: "There was the
same blazing vision—so like Asenath's and old Ephraim's—and the same firm mouth!"

Her powers: "She was, beyond question, a genuine hypnotist"; "words and glances of a most inexplicable potency"; "She professed to be
able to raise thunderstorms"; "she could make any dog howl by certain motions of her right hand"; of him, "legend averred that he
could raise or quell storms at sea according to his whim".

The end of that body: "the dwarfed, humped figure on the steps"; "The caller had on one of Edward's overcoats—its bottom almost
touching the ground, and its sleeves rolled back yet still covering the hands." "On the head was a slouch hat pulled low, while a
black silk muffler concealed the face." "What they finally found inside Edward's oddly-assorted clothes was mostly liquescent horror";
"Some dental work positively identified the skull as Asenath's".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| whose body | Asenath's while he wore it | "a stern grey-green man in a long jacket and trousers" | Asenath's: the painted man is set aside (Ephraim's old body, dead before the tale begins) |
| her size | "smallish" | a man | about 1.6 m, in the 1.8 m capsule as it stands |
| her face | "dark", "over-protuberant eyes", "premature crow's-feet", "aged tremendously" | stern | a dark-haired woman under thirty who looks past forty: hard, set, the firm mouth, crow's-feet; the eyes over-protuberant |
| her eyes | "Ephraim's soul glaring out of that she-devil's eyes"; "blazing vision" | | wide and blazing: the whites and a light in each iris lit of themselves, and since 2027-01-01 a pale burning light seen from afar (docs/EYES.md) |
| her blood | "that female shell that wasn't even quite human" | grey-green skin | little red in the skin: the Innsmouth look at its first stage, no more |
| what she wears | (nothing named while alive) "one of Edward's overcoats" at the end | "a long jacket and trousers" | a plain dark dress of the 1930s under a long dark man's overcoat too big for her, the sleeves turned back |
| her eldritch skin | "liquescent horror"; "Asenath's rotting carcass" | "stooped, green-skinned corpse-like man in a dark green suit" | the same body as it truly is: rotting, mottled, sunken, in the same coat, soaked at the hem and the cuffs |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): humanoid at a sprite scale of 2: 1.8 m tall, 0.36 m in radius. Her body about
1.6 m stands in it, as Keziah Mason's 1.40 m stands in her 1.44 m capsule; no reach moves.

**Body plan**: jointed, on the biped kit; the dress and the coat skinned to the body, the coat's skirts on bones of their own. The
skeleton fitted to the generated body by hand.

**Her model must have**: `handR` and `handL` with `palmR`, `palmL`, `knuckleR`, `knuckleL`, `nailsR`, `nailsL` (the hold, the knocking
and clawing, the drawing's motions); `eyeL`, `eyeR` (the stare: a light of their own); `chest` (the shudder); `head`, `jaw`, `mouth`
(her recorded lines). Her hurt shape baked from the model.

**Her blows** (as decided, docs/CREATURE_REVIEWS.md §13 and "Decided (2026-12-07, Phase 9)"):

| blow | verdict | staged on |
|---|---|---|
| `ephraim_stare` | kept | the eyes, blazing; she stands still |
| `ephraim_storm` (new: `thunderfall`) | **replaces `ephraim_bolt`**, at its weight | her right hand raised; the lightning comes in at the study's windows and its marks fall about the investigator |
| `ephraim_hold` | kept | her right hand on the shoulder |
| `ephraim_knock` to `_5` | **re-staged**, numbers kept | three blows of the knuckles, the pause, two rakes of the nails; its line rewritten without the signal |
| `ephraim_glare` | **cut**, its weight to the storm | |
| `ephraim_drawn`, `_out` | kept | the motions of her right hand, the eyes fixed; the burst the shudder through her body |
| `control_swap`, `camera_warp` | kept | |

**Her arrival**: still; then the eyes come up and blaze. **Her phase**: the shudder of the exchange, the face twisted for a moment (2026-12-21: remade as the exchange made visible, below, Phase).
**Her fall**: kept: the body slumps in its coat and goes to liquescent ruin from the feet up.

## Invented, fitting (the author's rule of 2026-12-07)

1. The plain dark dress under the long overcoat.
2. The greyish cast of the skin, and the eyes' faint pale light (the sprite's pale eye glint).
3. The storm in a room: the lightning at the windows, its marks on the floor.
4. The clawing beats as the nails.
5. Every pose, gait and timing of her clips.
6. **What Tripo added to the words** (as built): the coat's rumpled, mottled cloth and its broad lapels, the dress's buttoned collar,
   the hair parted and gathered in a knot at the nape.
7. **Her carriage**: upright and still, the hands half closed at her sides; the left hand gathering the coat when she hurries.
8. **The knocking's staging**: the fists hammered down and across at the breast as at a door, the foot stepping in after each; the
   pause held with the fist where it struck; the nails raked down, the left and then the right, low, her weight falling after them.
9. **The storm's hand**: the right hand raised over her head and worked, then thrown down at the marks.
10. **Her fall's pose**: slumped in the coat, sunk onto her heels inside it, the coat's sides held out from them, and down onto her
    hands before her: the game's ruin takes her from there.
11. **Her eldritch coat's edges** (2026-12-07, Phase 9's fixes): the hem and the turned-back cuffs soaked dark from within, a dull
    grey-green sheen in streaks on the wet ("liquescent horror" in "Edward's oddly-assorted clothes").

## How she was made

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard), face limit 150,000; idempotency key
`s7-ephraim_waite-a-20261207`, task `01a25125-5273-78a5-9d0b-283c9af9f9ca`), exactly the sheet's:

> Asenath Waite from H. P. Lovecraft's "The Thing on the Doorstep", possessed by her father's soul, full body, standing in a symmetric
> A-pose, arms held away from the body. A small, dark-haired woman not yet thirty who looks past forty: a hard, determined, aged face
> with premature crow's-feet from an intense will, a firm set mouth, over-protuberant staring eyes with a fierce blazing glare that is
> not her own; something faintly not quite human about her, the skin with a slight greyish cast. Dressed modestly in a plain dark
> 1930s dress, and over it a long dark man's overcoat far too large for her, the sleeves turned back. Grim realistic horror portrait,
> not cartoon, not glamour.

Negative prompt: `cartoon, anime, glamour, makeup, cleavage, revealing, smiling, young girl, child, fish head, gills, scales, webbed
hands, tentacles, armor, hat, base, pedestal`

**The candidate**: one generation, kept: the face is the tale's (hard, aged past her years, crow's-feet, the firm mouth, the eyes wide
and staring), the dark dress buttoned to the throat, the long dark coat to below the knee. **Rigged** by Tripo as a biped (idempotency
key `s7-ephraim_waite-a-rig-20261207`, task `01a25128-0d8f-7d61-a008-ddc1e5cea296`): its joints are where the skeleton is fitted, its
weights the skin's. Two Tripo tasks in all.

![the candidate as downloaded, front and left (no game light)](ephraim_waite_candidate.png)

**What I changed by hand** (the body itself is Tripo's, decimated by our own welded decimation to 14,000 / 6,800 / 3,000 triangles):

1. **The skeleton fitted to the body** (the author's rule): the biped kit's bones put where Tripo's rig put its joints (`J` in
   `ephraim_waite.py`, read once from the rigged download by `tripo.Body.frame` and written down as numbers), the skin Tripo's weights
   carried onto them (`tripo.Fitted`), and **a jaw** Tripo's rig has not (the chin and lower lip, eased at the edges), for her recorded
   lines and the cries.
2. **The coat hung as cloth**: Tripo bound the coat's skirts to the thighs and shins; they are taken off the legs and hung on the
   garment's eight columns (`drape.py`, two columns by angle, eased in from the hip), so the legs stride inside the coat and the game's
   cloth swings it (`DRAPE`, as Keziah Mason's rags); her legs' capsules are a woman's legs within it (`clay`, as the priest of
   Dagon's), not the coat's width, so the cloth hangs clear of them.
3. **The right eye repainted**: Tripo painted her eyes unlike (the right a pale blue, the left dark); the right is painted from the left,
   mirrored (`ephraim_waite_paint.py`).
4. **The greyish cast**: every hue swung a little toward the kin's greyish green and held dull (`tripo_paint.kin`, 0.3 of the way), the
   lips spared: the Innsmouth look at its first stage, no more.
5. **A faint pale light in the eyes** (2026-12-07, Phase 9's fixes: was 0.32 of the page's glow on the dark irises' own colour, a
   pixel or two): the iris and a rim of the white about each pupil (8.5 mm across, 5.5 mm up) painted the sprite's pale eye glint
   (`PALE_EYE`) and lit of itself 0.35 at the rim to 0.75 at the pupil (the Hound's: 0.6 to 0.95 over 16 mm), the same on both
   pages, so "Ephraim's soul glaring out of that she-devil's eyes" reads in the study's dark.
6. **The eldritch page** painted in code from the first on the same body: the skin grey-green and black in blotches, the whites
   yellowed, the sockets sunk, the coat stained ("Asenath's rotting carcass", "liquescent horror"), its hem and cuffs soaked dark
   with a grey-green sheen in streaks (`soaked`); the same light in the eyes.
7. **Her colour is her page's** (`OWN_MATTER`, as the other Tripo bodies).

Points 3 to 6 are the baked page's and are overtaken by the last section: one eye is still laid over the other, but on the generator's own picture;
the greenish grey cast is off; the eyes are the generator's, lit; the eldritch skin is made of other matter.

![her two pages: the base and the eldritch skin (1024 px each, shown at half)](ephraim_waite_page.png)

## Clips (§8)

Twenty-three. **Carried**: `idle` (8 s; she stands still, the stare held, a shallow breath, the fingers of the right hand working
now and then), `walk` (short, firm steps, the coat swinging), `run` (hurried, the left hand gathering the coat), `turn`, four hurts.
**Her own**: `stagger` (`guardBreak` and `parried` borrow it; `evade` the run), `death` (she slumps in the coat, the coat's sides going out
from her knees as she sags, sinks onto her heels inside it and goes down onto her hands: the game's ruin takes her from there), `arrive` (she stands with the head down; then it comes up and the
eyes blaze, the cry at 100), `phase` (the exchange made visible, 2026-12-21: below, Phase; the second phase's clips are built
again in his carriage as `@1`), `speak` (the jaw to his lines through her, the head lowered on the investigator and turned slowly), and her blows below.

## Her blows (as built)

Each on its move's frames from the game (`build/game.json`); what strikes is within 0.15 m of the game's hit sphere on every frame the
blow is open (check.py). No number changed but those the decision named (the storm at the bolt's weight, the glare's to the storm).

| blow | what strikes (`STRIKES`) | as the clip has it | the worst frame (check.py) |
|---|---|---|---|
| `ephraim_stare` (100 f) | her eyes | still, the head forward, the eyes held on the investigator | no hit sphere |
| `ephraim_storm` (97 f, marks at 39) | (the marks) | her right hand raised over her head and worked, the fingers crooking; thrown down at the marks on 38 as the lightning comes in at the windows | no hit sphere |
| `ephraim_hold` (92 f, hit 36..42, reach 1.4) | `palmR`, `knuckleR` | she steps in on her left foot and lays her right hand on the shoulder, leaning after it and turning with it across to her left; held; let go | 2 cm inside (15 allowed): her hand on the shoulder at the sphere's near side |
| `ephraim_knock` (45 f, hit 33..39) | `knuckleR` | the first knock: the right fist drawn back by her ear and struck forward | on the surface |
| `ephraim_knock_2` (37 f, hit 23..29) | `knuckleL` | the second, the left fist | 1 cm outside |
| `ephraim_knock_3` (53 f, hit 23..29) | `knuckleR` | the third, the right; then the pause (10 frames held) | 1 cm outside |
| `ephraim_knock_4` (38 f, hit 24..30, reach 1.5) | `nailsL`, `palmL` | the nails: the left hand opened and raked down and across, low, her weight leaning after them | 2 cm outside (15 allowed): the low rake's nails at the sphere's near side |
| `ephraim_knock_5` (88 f, hit 32..37, reach 1.5, low) | `nailsR`, `palmR` | the second rake, the right, lower and harder, her weight after it | 5 cm inside |
| `ephraim_drawn` (77 f) | her right hand | the motions of her right hand, circling before her, the eyes fixed | no hit sphere |
| `ephraim_drawn_out` (71 f, hit 10..16, round her, 3.4 m) | `chest`, `palmL`, `palmR` | the shudder through her body: the hands gathered to her chest and flung out | 2.79 m inside |

## Proof (§13)

Four sides and the two quarters beside the sprite, idle, under the moon (`creature_shots.mjs ephraim_waite turn`); the model at the left of
each frame, the painted frames (Ephraim himself, the old wizard) at the right. A small woman in a long dark man's coat to below the
knee, the pale hard face and the dark hair over it, the hands bare at the turned-back sleeves:

![four sides under the moon](ephraim_waite_turn_moon.png)

The same by the lantern (`--light lantern`), the investigator in frame:

![four sides by the lantern](ephraim_waite_turn_lantern.png)

Nearer (`--gap 3 --dist 3.2 --h 1.45 --aim 1.35`; retaken 2026-12-07 with the eyes' pale light), by the moon (front, left) and by the
lantern (the quarter, left): the face is the face of the candidate; at the game's resolution the stare reads as a pale face under
dark brows, the eyes' light a pale point in the face's shadow:

![nearer, moon and lantern](ephraim_waite_close.png)

Her eldritch skin under the moon (`--variant eldritch`; retaken 2026-12-07 with the coat's hem and cuffs soaked and the eyes' pale
light, which at this distance are a few pixels of grey-green at the hem and the wrists):

![the eldritch skin](ephraim_waite_eldritch.png)

Her blows at a frame they strike on, the game's volumes drawn (`strike <move> --volumes`: red the blow's sphere, green the capsules
she is struck by): the hold (the right hand laid on the shoulder), the first knock, the third, the two rakes of the nails low, and the
drawing out (the hands flung out from her chest, the sphere round her). The hold and the first rake were re-keyed after these
(2026-12-07: leaning further, the hold turning with the sphere, both within 2 cm of the sphere now); their pictures could not be
retaken (the browser's renderer crashed in every `strike` run that day, the machine under other builds), so these show them as
they were:

![her blows at their strike frames](ephraim_waite_strike.png)

Her acts (`clip`): `arrive` at 0, 40, 80 and 100 (the head down, then up as the eyes blaze); `phase` at 0, 40, 80, 100 (as it was
before 2026-12-21: the jolt and the clawed hand at 40); `death` at 0, 28, 48 and 79 (slumped, the coat's sides going out from the knees, sunk on her heels in it, down on her hands; retaken
2026-12-07); then the storm's hand
raised and thrown down (10, 38), the stare (38) and the drawing's circling hand (38):

![her acts](ephraim_waite_acts.png)

The killing blow (the cane's heavy blow, `cut heavy1 --kill`; frames 2 to 70), and her walk from her left (0 to 45) and from before
her (15): the coat swings about the legs and keeps them in it:

![the killing blow and her walk](ephraim_waite_kill.png)

Strips of the hold and of the second rake against the sprite (`video <move>`, four frames a second) were looked at and are not kept:
the hold's step and reach and the rake's lunge after the low nails read at the game's distance; the wind-ups read; the knock's fists
are small at that distance.

**Size**: `public/creatures/models/ephraim_waite.s7m` is 2,839,320 bytes (989,868 gzipped): 14,000 / 6,800 / 3,000 triangles,
45 bones, 23 clips (1,822 frames), one 1024 px page with its eldritch twin (325 texels to the metre, density 0.65 to 1.76 of the
median, 33% of the page used). `check.py ephraim_waite` is clean, and so is the self-hit gate: nothing of her goes through her own body
deeper than 1.3 cm in any clip (1.5 allowed), the coat pressed 1.0 cm at the most (4 allowed: the death, its sides spread). The game's cloth, solved as the game
solves it, keeps her legs inside the coat in every clip (`tests/modelDrapeBuilt.test.ts`). Her hurt shapes: 43 capsules over 17 clips
(`src/data/hurt/shapes/ephraim_waite.ts`, `hurt_bake.mjs --check` current).

## What I could not judge

- **The eyes at play distance** (2026-12-07, Phase 9's fixes): the eyes now carry a pale light of their own (above, How she was made, 5),
  and at five metres, her face in shadow, they are a pale point or two on it; at ten metres an eye (1.7 cm) is under one of the game's
  pixels and shows only where a pixel falls on it. A halo far off (`FAR_READ`, as the Hound's eyes keep to 30 m) would carry it
  there; I left that, the light being an invention to keep faint. (Overtaken: since 2027-01-01 her eyes burn in the game,
  `src/data/eyeLights.ts`, docs/EYES.md, for "the same blazing vision", and are seen from far off.)
- **The eldritch skin** reads in the face and hands, and now at the coat's hem and cuffs (soaked, a grey-green sheen); the rest of
  the coat is dark either way.
- **Motion** only in strips and still frames: the knock's rhythm (three knocks, the pause, two rakes) is the move's frames from the
  game, but I could not hear it against the door.

## Phase (2026-12-21, the boss rework programme)

The tale: "old Ephraim's soul glaring out of that she-devil's eyes"; Edward sees him in her as "the dwarfed, humped figure". The change
is the exchange made visible: old Ephraim takes Asenath's body for his own, and her upright carriage, her hands and her face become
his. **Nothing bleeds**: the exchange wounds nothing (PHASE_CHANGES.md: blood only where the change wounds).

**The beats** (`ephraim_waite_fall.py` `phase`, 150 frames, built in her first stage and ending in his second's carriage to the bone;
the feet planted throughout):

| frames | beat |
|---|---|
| 6 | the jolt (`snd_gasp`): she is struck rigid, drawn up and back, the hands thrown open, the jaw dropped on a gasp |
| 6-84 | a shudder through her, the spine, chest, neck and head each a frame after the one under it, on uneven beats: building to the break, dying out through the stoop |
| 8-34 | her hands up to her temples, the palms flat against them and the fingers pressing into her hair (curled 20 to 36), the elbows before her face, the head bowed into them |
| 41-46 | on the cry her hands are flung off her head, the fingers sprung open, the palms out |
| 44 | the break (`cry`, `snd_exchange`): the head thrown back and aside, the jaw wide; the cry roughens from hers into his |
| 46-112 | his stoop comes on bone by bone, each on its own eased beat, each a little past its mark and settling: the hips 46-82 (2.5 cm down, 1.2 back), the spine 48-88, the chest 52-96 (the shoulders drawn up and round), the neck 58-102 and the head 62-112, thrust up out of it last to glare; `snd_creak` at 54 and 66 |
| 50-104 | his face comes up in hers (`ephraim_waite_face.py`), each morph on its own beat, a little past and settling: the glare 50-72, the brow knit 56-80, the mouth set 64-88, the cheeks hollowed 70-104 |
| 50-66 | the hands drawn down from where they were flung, clawing, the palms down, before her shoulders |
| 64-100 | each hand hooked into his grip as it comes down to hang, the left first (64-92), the right after (70-100); `snd_knuckle` at 74 |
| 104 | `swap`: his second phase's clips take over under the act |
| 114 | `snd_rasp`: he stands in her and breathes, hard, through the set mouth |

**The second phase keeps the new body** (stage clips, `modelStages.ts`): stooped (the spine, chest and neck bent 6, 10 and 5 degrees,
the head lifted 13 out of it), the arms hung a little bent before the thighs, the hands hooked (the fingers 62 degrees closed, the
thumbs 34, the wrists turned in), and his face on hers: `idle@1`, `walk@1` (an old man's walk, `old_walk`: a slower cycle, shorter
strides, the feet lifted less), `run@1`, `turn@1`, the hurts, `stagger@1`, the stare, the storm, the hold and the knock as `@1`; the
death and the drawing play only in his second phase and are built in it. The walk, the coming, the phase and the speech are hers and
built once. In his stage the storm's hand is raised 10 cm lower and 12 cm further forward, from the lower shoulder (built at the old
height, the right forearm flipped in a frame). The hurt shape is baked from the same clips (`swap` 104).

**Sounds** (`CLIP_SOUNDS.ephraim_waite`): `gasp` (6, her gasp as she is struck), `exchange` (44, her cry dropping into his groan),
`creak` (54 and 66, the spine bending into the stoop), `knuckle` (74, the fingers cracking into the claw), `rasp` (114, his breath).
ElevenLabs v3, one take of two kept each (public/audio/CREDITS.md).

**Remade from Tripo's files** (the build's cache is not kept): her body was exported again from its rigged model (task
01a25128-0d8f-7d61-a008-ddc1e5cea296) and came in as before: 83,040 points, 149,884 triangles, 78 bones, a 2048 px texture.

**Proof** (2026-12-21; `python3 -I tools/creatures/build.py ephraim_waite --redo clips`): 45 bones, 40 clips, 3,156 frames, no clip
warning, the self-hit gate clear (the phase's touches said, advisory); 2,976,924 bytes. **check.py**: clean (147 checks), 1.60 m tall
in her 1.80 m capsule. **hurt_bake**: 43 capsules, 29 clips, 7,742 keys, 72,804 bytes. `tests/modelMorphs.test.ts` keeps her face hers
in every clip of her phase and his in every clip of his. `npm run check`: 578 files, 5,831 tests passed.

**What I could not judge**: the face's four morphs are a few millimetres each, so in the game they read on her face at close range
and as a darker, harder set of it at the fight's distance; and from the three-quarter view, as her hands are drawn down (50 to 60),
the near hand passes in front of her mouth.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The rebalance (2026-12-25)

The second and the third knock and the last rake come 5, 5 and 6 frames later (docs/REBALANCE.md): each had come before a roll out of the
one ahead of it was over. Her hand is up already when a link begins, so with the longer wind-up she stood still under it. She gathers
herself now in all four (`ephraim_waite_knock.py`, `deep`): the hand goes back over the shoulder, the trunk winds away and leans over
her heels, the knees give, and it all goes out of her through the eight frames before the blow. Made with `reclip.py`; no part touches
another by more than 0.9 cm.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`ephraim_waite`, 2048 px a side), on one sheet of 2048 × 2128: 958
texels to the metre where the baked page had 337. For its eldritch skin it wears `ephraim_waite_eldritch` and `ephraim_waite_laid_eldritch` over them. The few
triangles that no cut could put right, 0.4 % of its surface, wear a picture sampled anew from the original's own colours (`ephraim_waite_laid.jpg`). Cut along
the picture's islands, its three levels have 21,528 / 9,092 / 4,082 triangles (they had 14,000 / 6,800 / 3,000); shape, bones, clips and hurt shapes are as
they were. The file is 1,678 kB (was 2,983). Put right on the generator's own picture, at its full size and no further than this
(`tools/creatures/mends/ephraim_waite.py`): “old Ephraim's soul glaring out of that she-devil's eyes”, “the same blazing vision” (The Thing on the Doorstep):
one soul, one glare. Her right eye came a pale milky blue and her left one dark and set: the left one, turned about, is on both, and their whites, which lay
pink in a painted shade, are lifted out of it, and each iris has caught a light, for the glare is what is seen of her across a dark room. And she came as
ruddy as a farmer's wife who was never “quite human”: a third of the red is out of her face, her neck and her hands, which came redder still. Every line and
light of them is as it was.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

On her first skin the painter does nothing of its own: it begins from the generator's picture as it is mended and leaves it so. The pale marks it had laid
on the eyes blotted them out, and are dropped (`DROPPED` in `ephraim_waite_wear.py`). Lit of themselves are only what is light within each eyeball, the
whites and the caught light in the iris (`LIT`), not the lids, on both skins alike; over that the game draws its own light (`src/data/eyeLights.ts`,
`burn`).

Her eldritch skin is the painter's work on the same picture. Her flesh is the small of the ghoul's back laid over her own face's light and dark
(`wear_swatch.py`), livid where the blood has sunk, with the sockets sunk, the lips black and the whites yellowed; the irises stay, for the same soul looks
out. Her hair is dull and grey. The wet that has crept from her into the hem, the cuffs and the stockings is the growth on the Exham troglodyte's hump,
toned to a dull grey-green. So that skin needs those two originals at hand, and must be dressed again when her own mend changes.
