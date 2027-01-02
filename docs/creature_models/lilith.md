# Lilith

Phase 10 on paper (2026-12-07; docs/CREATURE_REVIEWS.md §19): her sheet; built on 2026-12-08 ("How she was made", below). A horror
of Providence, the sixteenth met (`src/data/entities/named.ts`, `caster`, standing 27), fought in the shrine at the end of the
vaults under Red Hook (`src/data/lairs.ts`), by the canal and the golden pedestal; she calls the cultist (already modelled). Her
blows' data `src/data/bossMovesMiddle.ts`; their review and the decisions are §19 and "Decided (2026-12-07, Phase 10)". Nothing of
the tale's racial caricature is carried into her body, her worshippers' or any word here.

## The tale's words

"The Horror at Red Hook" (Weird Tales, 1927), read on hplovecraft.com and checked by a script against that text. The tale never calls
her a woman: she is "a thing". Her coming: "the insane titter of a naked phosphorescent thing which swam into sight, scrambled ashore,
and climbed up to squat leeringly on a carved golden pedestal in the background". Her body: "the leprous limbs of phosphorescent
Lilith"; she "anointed its feet with red". Her voice: "the thing tittered and pawed at the bedding". Her stride: "the abominable naked
phosphorescent thing that had squatted on the carved golden throne, and that now strode insolently bearing in its arms the glassy-eyed
corpse of the corpulent old man". Her harm: "It was murder—strangulation—but one need not say that the claw-mark on Mrs. Suydam's
throat could not have come from her husband's or any other human hand". Her trace: "clouded for a second with a certain
phosphorescence".

Her rite: "Lilith, Great Lilith, behold the Bridegroom!"; the hymn, "Gorgo, Mormo, thousand-faced moon, look favourably on our
sacrifices!"; "forming at once into a ceremonial procession"; her place, "Somewhere dark sticky water was lapping at onyx piers".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| her body | "a naked phosphorescent thing"; "the leprous limbs" | "a very thin, pale, bald, nude-looking humanoid" | a gaunt, naked thing in a woman's long shape, drawn without sex: no breast, nothing between the legs, smooth where a body would show it |
| her skin | "leprous"; "phosphorescent" | pale, a magenta glow | dead-pale, scabbed and flaking in patches; a cold green-white glow from within, strongest at the joints and the scabs |
| her head | (nothing more) "squat leeringly" | bald, red eyes, horns | bald, the face lean and leering, the mouth wide; the eyes dark and wet; **no red eyes** (the frames' alone); no horns either, until the author asked for them (2026-12-19: below) |
| her hands | "the claw-mark ... could not have come from her husband's or any other human hand" | | long hands ending in hooked claws |
| her feet | "anointed its feet with red" | | the feet stained red to the ankle |
| how she goes | "swam into sight, scrambled ashore, and climbed up to squat"; "strode insolently"; "raced" | stands | she squats, scrambles, strides; she swims in the black water |
| her voice | "the insane titter"; "tittered" | | the titter, in every wind-up and in her arrival |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): humanoid at a sprite scale of 2.1: 1.89 m tall, 0.29 m in radius. She stands about
1.85 m; squatting, about 1.1 m.

**Body plan**: jointed, on the biped kit; long fingers with claws of their own; a squat among her poses.

**Her model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `handL`, `handR`, `clawL`, `clawR` | parts, anchors | the long hands; the claws' tips | `lilith_embrace` (both), `lilith_talons`, `_talons_2` (left, right), `lilith_tear`, `lilith_curse` (the right palm) |
| `palmL`, `palmR` | anchors | | `lilith_curse` (a clot of her glow), `lilith_hymn` (both raised) |
| `feet` | part | the red feet | `lilith_tear` (the leap), the stride of `lilith_rite` |
| `mouth` | anchor | | the titter; her recorded lines |
| `glow` | anchors (joints, scabs) | | the phosphorescence, brightening on each wind-up; going out from the feet in her fall |

## Her blows (as decided, §19)

- `lilith_embrace` (kept): both arms close; the claw at the throat.
- `lilith_curse` (kept, invented): a clot of her own phosphorescence flung from the palm.
- `lilith_talons` to `lilith_tear` (kept): the claws, left and right, then the leap at the throat.
- `summon` (kept): the titter, and her dark men come (the cultist).
- `lilith_hymn` (re-staged ¶): her arms raised, and the hymn sung to her goes out in a fan; the line names its words.
- `lilith_step`, then the embrace (kept): down into the black water and up behind you.
- `lilith_rite` (kept): she strides, and the procession goes out from her in rows.
- `lilith_waters`, `_burst` (kept): crouched at the water's edge, her hands in it; she rises out of it.

## Invented, fitting (the author's rule of 2026-12-07)

1. **Her body drawn without sex**, a woman's long shape (the tale's "naked" and "thing", the game's bride).
2. **The glow's colour** (cold green-white), the dark wet eyes, the scabbed patches.
3. **Her curse** as a clot of her glow; her hands raised for the hymn.
4. **Her motion**: the squat, the scramble, the insolent stride; every pose and timing.

## Tripo

**Recommended: yes, with care.** Text to model, family `hd`, `v3.5-20261108`, textured, a biped rig, our own decimation. A naked body
asked of Tripo may come back sexed: the result is to be checked before rigging, and the chest and the groin smoothed by hand if it is
(the paint then the scabs'). The prompt (to be sent exactly; key `s10-lilith-a-<date>`):

> Lilith from H. P. Lovecraft's "The Horror at Red Hook", a naked phosphorescent thing, not a woman: a gaunt, emaciated, sexless
> humanoid creature with a smooth featureless body like a mannequin, no breasts and no genitals, full body, standing in a symmetric
> A-pose, arms held away from the body, legs apart. Long thin limbs, long fingers ending in hooked claws; bald; a lean leering face
> with a wide mouth and dark wet eyes. Leprous dead-pale skin, scabbed and flaking in patches, glowing faintly greenish-white from
> within. Her feet stained red to the ankle. Grim realistic horror creature, not glamour, not sexualised, not cartoon.

Negative prompt: `breasts, nipples, genitals, sexualised, glamour, beautiful, makeup, lingerie, hair, horns, red eyes, wings, tail,
clothing, jewellery, crown, demon, succubus, cartoon, anime, base, pedestal`

## How she was made

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard), face limit 150,000). The sheet's prompt as
written (key `s10-lilith-a-20261208`) was refused by Tripo's content check (`moderation_rejected`, not run; no model). It was sent again
reworded (key `s10-lilith-a2-20261208`, task `01a25438-f421-7531-bc5a-ab420885de1e`): "naked" and "sexless", "no breasts and no
genitals" and "not sexualised" taken out, and the body asked "without any anatomical detail"; the negative prompt without its first
four words. Sent exactly:

> Lilith from H. P. Lovecraft's "The Horror at Red Hook", a phosphorescent thing, not a woman: a gaunt, emaciated humanoid creature
> with a smooth featureless body like a mannequin, without any anatomical detail, full body, standing in a symmetric A-pose, arms held
> away from the body, legs apart. Long thin limbs, long fingers ending in hooked claws; bald; a lean leering face with a wide mouth and
> dark wet eyes. Leprous dead-pale skin, scabbed and flaking in patches, glowing faintly greenish-white from within. Her feet stained
> red to the ankle. Grim realistic horror creature, not glamour, not cartoon.

Negative prompt: `glamour, beautiful, makeup, hair, horns, red eyes, wings, tail, clothing, jewellery, crown, demon, succubus, cartoon,
anime, base, pedestal`

**The candidate**: one generation, kept. A gaunt, bald, long-limbed thing with a leering open mouth and dark sunken eyes; dead-pale,
scabbed skin; long hooked fingers; the feet red to the ankle. The groin came back smooth; the chest with a small swell and two faint
painted discs (handled below). Nothing cute in it. **Rigged** by Tripo as a biped (key `s10-lilith-a-rig-20261208`, task
`01a2543c-f3fd-7dd4-af30-201af6cdfc8e`). Two Tripo tasks run in all, and the one refused.

![the candidate as downloaded: front, left, back, the face (no game light)](lilith_candidate.png)

**What I changed by hand** (the body itself is Tripo's, decimated by our own welded decimation to 14,000 / 6,800 / 3,000 triangles):

1. **The skeleton fitted to the body**: the biped kit's bones where Tripo's rig put its joints (`J` in `lilith.py`), the skin Tripo's
   weights, and **a jaw** by hand (the wide mouth opens for the titter and her recorded lines).
2. **The chest pressed flat** (`_flat` in `lilith.py`): the swell Tripo gave the chest is pressed back to a flat, ribbed breast before
   anything else reads the body (the sheet: drawn without sex).
3. **The paint unsexed** (`lilith_paint.py` `_unsexed`): the two painted discs on the chest and the shading at the groin blurred out
   into the skin about them. (Since 2026-12-28 the generator's own picture is mended so: the last section.)
4. **Her phosphorescence** (`lilith_paint.py`): a cold green-white lit from within over all her skin (0.16 of the page's glow), most at
   the joints and the scabs (up to 0.6), in the Void Green the palette allows an anomaly; not on the red feet, the eyes or the mouth.
   Where it glows the skin is drawn toward that cold white by a third of its glow.
5. **The wrists turned out** (`base`): carried, the claws turn out from the thighs, so the long hands never lie in them.
6. **Her colour is her page's** (`OWN_MATTER`).

## Horns and wings (2026-12-19)

The author asked, after the reference review of 2026-12-19, for "demon horns and wings". The review found only three clear pictures of
her among the candidates on DeviantArt and ArtStation (the rule of docs/CREATURE_MODELS.md §6): gomro's *The Horror at Red Hook*,
verreaux's *Lilith Lovecraft 2* and Darkirstorm28's *The Crimson Altar Chain* (kept in the scratchpad, never committed). The rest were
the Lilith of other myths and games, or too faint to read. So the design leans on the tale's words and on what those three share: a
pale, gaunt, leprous thing, horned, with a bat's wings. The body is kept as it was.

**The parts were generated alone** with Tripo AI (text to model, family `hd`, `v3.5-20261108`, textured), one try each, both kept:

- **The wing** (task `01a28c58-45e5-714f-a793-4c59d602a51c`, model `01a28c59-0788-76ba-b364-f342983481f0`): a single large demonic
  bat's wing, spread, a bony arm with a thumb's claw, four long fingers, a ragged leathery membrane, pale grey-green leprous skin. The
  negative prompt kept out a body, a head, a second wing and feathers. Brought unrigged: `tripo_body.py lilith_wing --ahead=-y`.
- **The horn** (task `01a28c58-4916-70c6-a13e-590e08f02490`, model `01a28c59-0315-7265-bdde-ef8c02da65ea`): a single curved, ridged
  demon's horn, goat-like, ivory to a dark tip. Brought unrigged: `tripo_body.py lilith_horn`.
- **Her body** is the rigged model of 2026-12-08, downloaded again (task `01a2543c-f3fd-7dd4-af30-201af6cdfc8e`, model
  `01a2543e-20f2-72c4-8203-12b320d93ac0`).

**What I did by hand** (`lilith_parts.py`):

1. **The wings** are set over her shoulder blades, just behind the skin. The membrane's inner edge lies down her back to the middle of
   it: its lower inner corner is cut away, as it hung off her lower back where a raking arm swings back behind her waist. Each
   wing is grown to a span of about 2.4 m, laid back 12 degrees and swept back 28. The right wing is the left one mirrored.
2. **The horns** have their knotted base cut away. They rise from her upper brow, laid back 42 degrees and splayed out 36, about a
   third of a metre long: they sweep back over her skull and their tips hook up.
3. **They join her body before its collapse**, so every level of detail has them. The wings take a smaller share of the page
   (`DENSITY` 0.4, her head 1.7): their broad membranes, both faces, are more than half her surface, and at her own density they
   would take half her page. Her face stands 3.7 times the page's median, which lies on the wings; since the author struck the
   texel cap (2026-12-19) check.py only notes that spread. They rise 0.2 m over her capsule, as her entity says (`model.over`).
4. **One colour** (`lilith_paint.py` `_as_skin`): each part's own texture is read, then each channel's mean and spread is matched to
   her skin's. A quarter of the wing's own colour is kept and half of the horn's; the membrane is a little darker and the horn a little
   paler. They glow as her skin glows. (Since 2026-12-28 each wears its own picture, drawn toward her skin by a mend: the last section.)
5. **The wings are jointed** (`lilith.py`). Each has three bones (two until 2026-12-21, when her change of phase needed the elbow):
   `wing`, the arm from the shoulder blade to its elbow, `wingfore`, the arm from the elbow to the knuckle, and `wingtip`, the fingers.
   The elbow lies 37% of the way out along the arm, where the source's arm bows (`lilith_parts.ELBOW`); the arm's weights pass from
   one to the other over 28 to 46% of its length. The membrane along her back keeps her trunk's weights (the hips', the spine's, the chest's, never an arm's), so it follows
   her spine. It passes to the wing's arm over
   0.04 to 0.16 m out, and to the fingers past the knuckle by the way each lies from it: the leading finger goes whole with the
   fingers' bone and the lowest, pointing down, stays with the arm, so the fan closes as the wing folds rather than turning whole. The horns are the head's. Neither adds a capsule, so nothing she can be hit
   on has changed.
6. **They move in every clip** (`lilith_wingbeat.py`, §8). At rest they hang half folded behind her and breathe. They fold close along
   her back as she stalks or runs, and bob with her stride. They flare wide and high over the curse, the hymn and the rite, and shiver
   with the hymn's song. Crouched for the summons or the waters, they mantle forward about her, low. For the step down into the water
   they shut tight, and they open again as she comes up behind you. Over a blow's windup they rise spread and come down in one beat on
   it. They flinch open on a hurt and flail on the stagger. No fold takes a wing more than 30 degrees behind her nor shuts its fingers
   past 52: further, the two membranes cross behind her spine (the self-hit pass found them 26 to 40 cm through each other). They draw shut as she climbs ashore and unfurl as she arrives; they unfurl on her phase; they slump shut as
   she goes down.

**Proof** (2026-12-19; `SELFHIT_JOBS=3 python3 -I tools/creatures/build.py lilith --redo all`): 14,000 / 6,799 / 2,999 triangles, the
wings and horns within them; 33 bones (the four of the wings added); the page 156 texels to the metre at its median (which lies on the
wings), a triangle's density 0.55 to 3.68 of it, the worst pull 1.46; no clip warning; the self-hit pass clean; 1,966,240 bytes. **check.py**: clean, 2.08 m
tall in her 1.89 m capsule and the 0.2 m her entity draws over it. **hurt_bake**: the same 27 capsules and 44,541 bytes as before; only
the model's digest changed. The four sides and the quarters under the moon (`creature_shots.mjs lilith turn`; the model left, the
sprite right): the wings hung half folded behind her, the horns swept back over her skull, all of one pale, glowing skin:

![four sides and the quarters, winged, under the moon](lilith_winged_turn.png)

Her motions from the quarter (`clip`): the phase's flung arms with the wings flared (frames 16, 32); the hymn, arms raised, the wings
spread behind them (24, 32); the talons' windup, the wings raised high over her and coming down as she strikes (24, 32):

![the phase, the hymn and the talons, winged](lilith_winged_acts.png)

**What I could not judge**: whether the author wants the wings spread wider at rest (they hang half folded behind her;
spreading them is `REST` in `lilith_wingbeat.py`), and whether the horns should be longer (`HORN_GROW`).

## Clips (§8)

Twenty-four, 1,835 frames. **Carried**: `idle` (6 s; crouched, the long arms hung forward, the head craned and tilting as she leers,
the claws working), `walk` (the insolent stride: more upright, the hips rolled and the shoulders thrown back against them, the face up
and tilted), `run` (low, as she scrambled ashore, the arms forward), `turn`, four hurts (a flinch, the claws thrown out). **Her own**:
`stagger` (knocked up out of her crouch, the jaw open; `guardBreak` and `parried` borrow it, `evade` the run), `death` (a shriek, flung
back, the claws clawing up at the air, and down into a deep crouch with the arms still raised and the face up: the treatment takes her
into the black water from there), `arrive` (her scene bids it at 0.4 s: squatted low as she climbed up on the pedestal, leering, she
titters, and rises into her crouch), `phase` (her unveiling: below, Phase), `speak` (the
titter: the jaw jerked open in short beats, the head bobbing), and her blows below.

## Her blows (as built)

Each on its move's frames from the game (`build/game.json`); what strikes is within 0.15 m of the game's hit sphere on every frame the
blow is open, and what she looses leaves her palm where the simulation looses it, on that frame (check.py). No number changed;
`lilith_hymn`'s line rewritten (the hymn's words: "Gorgo, Mormo, thousand-faced moon"), and each blow's `by`/`from` named
(`data/bossMovesMiddle.ts`).

| move | frames | when | the game's volume | what strikes or leaves her (`STRIKES`, `LOOSES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `lilith_embrace` | 85 | 33 to 39 | reach 1.6 m, radius 0.5 m, arc 60..-60, unblockable | `clawL`, `clawR` | 12 cm outside (15 allowed) |
| `lilith_talons` | 43 | 31 to 37 (a step of 0.8 m, 25 to 37) | reach 1.3 m, radius 0.5 m, arc -80..60 | `clawL` | 4 cm outside |
| `lilith_talons_2` | 32 | 18 to 24 (0.6 m, 12 to 24) | reach 1.3 m, radius 0.5 m, arc 80..-60, at 1.04 m | `clawR` | 7 cm outside |
| `lilith_tear` | 81 | 30 to 35 (the leap of 2.2 m, 24 to 35) | reach 1.3 m, radius 0.8 m, at 0.76 m | `clawL`, `clawR` | 11 cm outside |
| `lilith_curse` | 79 | looses on 34 | one clot, 0.5 m, 11 m/s | `palmR` | 0 cm from where the simulation looses it |
| `lilith_hymn` | 95 | looses on 48 | seven in a 100° fan, 10 m/s | `palmR` | 0 cm |
| `summon` | 81 | calls on 40 | her cultist | (none) | none |
| `lilith_step` | 45 | gone on 24, then the embrace | up to 30 m | (none) | none |
| `lilith_rite` | 102 | marks on 44, they burn 56 later | three rows of eight, 1.5 to 9.5 m | (the stride) | none |
| `lilith_waters` | 85 | draws you in, 30 to 84 | 3.2 m/s from 10 m | (the hands in the water) | none |
| `lilith_waters_burst` | 67 | 10 to 16 | 4 m about her, at 0.57 m | `palmL`, `palmR`, the feet | inside |

The rakes carry the off hand out at her side and turn the trunk after the claw (the hips, the spine and the chest each a share of the
arc) rather than carrying the claw across the body, so the claw comes through the sphere, the arm never crosses her breast, and no
bone turns more than 60 degrees between two frames, as the game's player allows (`tests/creatureModels.test.ts`); the rakes are keyed
three times over their windows, the embrace's right claw each frame, its elbow kept bent (`lilith_blows.py` `_rake`). The embrace's
left claw waits wide on her other side while the right sweeps in, and both close at the throat after the window. Her squats keep the
palms outside the knees.

## Invented in the build (to the list above)

5. **The rewording of the prompt** Tripo's content check asked for (above), and the flat chest and blurred paint by hand.
6. **The glow's Void Green** (#2BFFA0 the palette's anomaly hue, drawn mostly white), strongest at the joints and the scabs. It does not
   brighten on her wind-ups as the sheet asked: a model's page glow is fixed in its paint and the game has no per-blow glow for models;
   the wind-ups are read in her poses.
7. **Her coming at 0.4 s of her scene**, and the staging of every blow, rite and fall as listed in the clips above.
8. **The horns and the wings** (the author's, 2026-12-19), their placing, their colour and every motion of the wings (above).

## Proof (§13; the page and the triangles overtaken by the last section)

**The build** (`SELFHIT_JOBS=1 python3 -I tools/creatures/build.py lilith`): 14,000 / 6,800 / 3,000 triangles (23,800 over the three
levels), 29 bones, 24 clips, the page 1024 px at 364 texels to the metre, a triangle's density 0.62 to 1.79 of the median, no clip
warning; the model `public/creatures/models/lilith.s7m`, 1,791,980 bytes. **check.py**: clean (89 checks): nothing inside on any clip
(the deepest touch 2.1 cm on one frame, `lilith_tear`, a claw by the jaw at the leap; 1.6 and 1.7 cm on a frame or two as the hands go
to the floor in `summon` and `lilith_step`: all too brief to see); the curse and the hymn leave the right palm 0 cm from where the
simulation looses them; 1.85 m tall in her 1.89 m capsule. **hurt_bake**: 27 capsules, 18 clips, 4,590 keys, 44,541 bytes
(`src/data/hurt/shapes/lilith.ts`).

Four sides and the quarters beside the sprite, idle, by the moon (`creature_shots.mjs lilith turn`; the model at the left of each
frame, the sprite at the right): the crouch, the long hung arms and hooked claws, the bald craned head, the red feet:

![four sides under the moon](lilith_turn_moon.png)

By the lantern (`--light lantern`), the investigator in frame:

![four sides by the lantern](lilith_turn_lantern.png)

Nearer (the front, idle, by the moon; and by the lantern): the leer, the open mouth and the dark eyes; the flat ribbed breast and the
smooth groin; the scabs as darker flecks:

![nearer, moon and lantern](lilith_close.png)

Her blows at a frame they strike or loose on, the game's volumes drawn (`strike <move> --volumes`): the embrace, the talons left and
right, the tear's leap, the curse and the hymn. The claws are within each sphere; the clot and the hymn leave the right palm:

![her blows](lilith_strike.png)

Her motions (`clip`, from the quarter): the walk, `arrive`, `phase`, `death`, the hymn, the curse, the waters, the rite and the summons:

![her motions](lilith_acts.png)

**Looked at twice** (the turns and the nearer crop; then the blows and the motions): she reads as the tale's thing, not a woman: gaunt,
bald, long-clawed, leering, the dead-pale skin lit from within; frightening in the crouch and the leap, never cute. Under the moon the
glow reads nearly white and strong: the green is faint, most seen by the lantern. The red feet read at every distance.

**What I could not judge**: whether the glow is too strong for the author under the moon (0.16 over all her skin; lowering it is a
number in `lilith_paint.py`); how the titter's jaw reads with her recorded voice; whether the strike pictures' effects, which crowd the
quarter view, hide the claws more than the game does.

## Phase (2026-12-21, the boss rework programme)

The tale: "the insane titter of a naked phosphorescent thing", which climbed up "to squat leeringly on a carved golden pedestal",
and which later "strode insolently". Her
change is an unveiling: the wings drawn tight about her open over her in overlapping beats, and she rises out of her crouch to her full
height, the arms flung wide and the head back, tittering. **Nothing bleeds**: she rises and unfolds, which wounds nothing
(PHASE_CHANGES.md: blood only where the change wounds).

**The beats** (`lilith_fall.py` `phase`, 150 frames, built in her first stage and ending in her second's carriage; the wings
`lilith_wingbeat.unveil`, their frames `UNVEIL`):

| frames | beat |
|---|---|
| 0-18 | the wings drawn shut tight against her back (`snd_rustle` 6); a shudder of the drawn-in body runs through them |
| 4-38 | she hugs herself: the claws drawn to her breast, the wrists turned in, the fingers curled; the trunk gathers and hunches (22) |
| 6-66 | a shudder builds up the spine, chest, neck and head to the break, and dies out through the rise |
| 40 | the break (`cry`, `snd_titter`): the hips drop 6 cm, the hunch is deepest, the jaw opens; the titter runs from here to 112 |
| 36-62 | the shoulders lift the wings away from her (`snd_creak` 36) |
| 46-72 | the elbows open (`snd_unfurl` 48) |
| 56-82 | the fingers spread |
| 86 | the membrane snaps taut (`snd_snap`) and shivers |
| 40-132 | she rises bone by bone, each on its own eased beat, each a little past its new carriage and settling: hips 40-92, spine 42-100, chest 46-116, neck 50-124, head 52-132; the shoulders thrown back and the breast opened (48-116) |
| 42-62 | the arms flung wide out of the hug, the palms open to you; held, breathing, through the titter to 112 |
| 90-118 | the wings held spread wide and high, beaten once as a display |
| 96 | the head thrown back, tipped as she titters |
| 100 | `swap`: the second phase's clips take over under the act |
| 112-146 | the arms let down, the wings settle into her second phase's half-open rest |

**The second phase keeps the new body** (stage clips, `modelStages.ts`): drawn up tall (the hips 3.5 cm higher, the trunk upright,
the head up), the arms held a little out from her with the claws spread before her hips, the wings half open behind her (`OPEN`)
rather than half folded: `idle@1`, `walk@1` (a more upright stride), `run@1`, `turn@1`, the hurts, `stagger@1`, the embrace, the
summons and the step down into the water as `@1`; `death`, the hymn, the rite and the waters play only in her second phase and are
built tall. The step is built in both phases because it chains into the embrace, which both phases use. The hurt shape is baked from
the same clips (`swap` 100).

**Sounds** (`CLIP_SOUNDS.lilith`): `rustle` (6, the wings drawn tight), `creak` (36, their joints flexing open), `unfurl` (48, the
membrane opening), `snap` (86, pulled taut), `titter` (40, on the break). ElevenLabs v3, one take of two kept each
(public/audio/CREDITS.md).

**Remade from Tripo's files** (the build's cache is not kept): her body, the wing and the horn were exported again from their models
(listed above) and brought in as before; the horn came in with `--ahead=-y` (with no flag the tool refuses an unrigged part), which
lays its foot within 2 cm of where the horn was set before (`HORN_FROM`).

**Proof** (2026-12-21; `python3 -I tools/creatures/build.py lilith --redo clips`): 35 bones (the two wing elbows added), 36 clips, 2,702
frames, no clip warning, the self-hit pass clear (its graze and brief-touch notes said); 2,039,808 bytes. **check.py**: clean (116
checks), 2.08 m tall in her 1.89 m capsule. **hurt_bake**: 27 capsules, 25 clips, 5,918 keys, 57,428 bytes. `npm run check`: 578 files,
5,830 tests passed.

**What I could not judge**: whether the wings' tight shut (frames 18 to 36) stands too high behind her head: drawn shut they rise above
it like a cowl rather than lying down her back, as the fold is limited so the two membranes do not cross; and how the titter (2 s) sits
under her recorded voice in the fight.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`lilith`, `lilith_wing`, `lilith_horn_640` (640 px); 2048 px a
side where nothing else is said), on one sheet of 2688 × 4096: 1159 texels to the metre where the baked page had 237. The few triangles that no cut could put
right, 2 % of its surface, wear a picture sampled anew from the originals' own colours (`lilith_laid.jpg`). Cut along the pictures' islands, its three levels
have 29,166 / 12,087 / 5,551 triangles (they had 14,000 / 6,799 / 2,999); shape, bones, clips and hurt shapes are as they were. The file is 3,493 kB (was
2,040). What no generator made of it, 5 % of its surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the
generator's own picture, at its full size and no further than this (`tools/creatures/mends/lilith.py`): The sheet has her drawn without sex, and her chest is
pressed flat to its ribs (creatures/lilith.py `_flat`): but the generator had painted a bosom on it, lit above and shaded beneath. The light and colour of the
breastbone and the flanks run on over it, and it has the drawing of the ribs that the generator gave her beneath her right arm. So has the fork, plain skin.
Made alone too, with brown bones and blue folds: drawn half way to her own cold grey-green, so that they are hers; the sheen of the membrane stays. It was
made alone, as a trophy's; grown out of her it is hers at the root (lilith_parts.HORN_CUT): the ragged rim that lies on her scalp is skin, and goes over into
the horn's ivory.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Her light is still her painter's (`lilith_paint.py`), and is as it was: faint over all her skin, her wings and her horns, and not on the red feet, the eyes or
the mouth. Where it is faint the generator's colours stay as they are and only shine a little. At the joints and the scabs, where it is strongest, the painter's
own colour, drawn toward the cold white, is laid over them: that is what is told above as made by no generator.

Seen and left: the horns still stand on her scalp with a hard edge at the root, as they did on the old page; dark open sores on her shoulders and a thigh are the
generator's.
