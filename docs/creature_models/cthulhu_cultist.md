# The cultist

> **Amended 2026-12-04 (nothing invented, docs/CREATURE_MODELS.md §3).** The tale names no knife: it is gone, and with it the blood of
> its work and the burn's scar. Its blows are the raid's "Wild blows": the right fist swung across (`cultist_cut`), both fists raised
> and clubbed down as at an altar (`cultist_offering`), the rite's blows from left to right and back and the leap that ends with the
> fist driven down; each reach is 0.2 m shorter than the knife's (`fistR`, `fistL` strike; data/foeMovesLesser.ts). The blows keep
> their names. What follows is the sheet as built on 2026-12-02; where it names the knife, this note stands over it.

Phase 3 (docs/CREATURE_MODELS.md §15), built by §12's method: its sheet, its block-out, its model and rig, its clips, the passes in
the game, and its proof. It is an upright plantigrade biped on the corpse's kit (`tools/creatures/biped.py`, `biped_gait.py`,
`biped_clay.py`; docs/creature_models/reanimated_corpse.md, "The biped kit"). Its blows share `tools/creatures/biped_blow.py`
with the troglodyte. Its own files are `tools/creatures/creatures/cthulhu_cultist*.py`. Its moveset is in
docs/creature_models/movesets_phase3.md.

## The tale, the sprite and the model

**Its body is the bayou's worshipper** ("The Call of Cthulhu", II): one of the "horde of human abnormality" about "a monstrous
ring-shaped bonfire" in the morass south of New Orleans. The author's rule holds: the tale outweighs the sprite every time. The
painted frames draw a hooded man in a black robe. The tale's worshippers are "Void of clothing", so no robe is modelled. The tale
gives the worshippers' bodies nothing more except its racial caricature of them. No body carries that, and nothing of it is
modelled or painted. What the place and the rite would leave on a bare body fills the rest.

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| what it wears | "Void of clothing" | a plain black hooded robe to the ground, the face in shadow, the hands in the sleeves | nothing. The robe's charcoal is kept as the swamp's mud and the fire's soot on the skin. Nothing explicit: the loins are in shadow and caked mud |
| its body | nothing but the caricature, which is not modelled | hidden | a lean, wiry man, wild-haired |
| its skin | the swamp: "the black morass", "the fire" | black cloth | coated in the morass's grey mud, dried pale where it is thin and caked where it is thick, and blackened with soot down the side it turns to the fire; an old burn scar on the left shoulder |
| its knife | none named; "human sacrifices", the squatters' "oddly marred bodies" | none (the hands hidden) | a plain broad-bladed knife in the right fist, its edge down. The blood of the rite's work is dried in patches on the knife hand, spattered up the forearm and across the chest |
| how it moves | "leaped and twisted", "jumped and roared", "the general direction of the mass motion being from left to right" | stands | never still. It bobs on sprung knees to the tom-toms' beat, sways from left to right, throws its head about and turns the knife in its fist. It goes at a crouching lope and runs in a wild rush |
| its rite | "a well-drilled chorus of hoarse voices", "howls and squawking ecstasies" | | the chant: its arms up to the sky, swaying as the ring moved. The howl: it rears and bellows until it shakes |
| its field note | (the game's words, which the tale outranks) "A hooded man with a stone in his pocket and a chant he cannot pronounce." | | rewritten to the model (below) |

**Its field note**, rewritten (`src/data/bestiaryNotes.ts`, and in German, French and Spanish in
`src/data/lang/story/{de,fr,es}/creatures.ts`): "A worshipper from the ring that leaps about the swamp-fire: naked, caked grey with
the morass's mud and blackened by the fire's soot, a knife in his fist and a chant he cannot pronounce. Brave in a crowd; the crowd
is not usually far." No recorded line describes its look.

## Sheet (§12.1)

The tale was read on Wikisource ("Weird Tales/Volume 11/Issue 2/The Call of Cthulhu") on 2026-12-02 and 2026-12-03. Its words are
in docs/creature_models/movesets_phase3.md, "The cultist". The model must have: `knife` (a bone and the part that strikes, its point
an anchor), `handR` and `handL`, `palmL` and `palmR`, `mouth` for the chant and the howl, and the head and the jaw. Its capsule is
data/bodies.ts's, which stays: 1.89 m tall and 0.42 m across.

## Block-out (§12.2)

It was shown grey, in the game, at 400×225, beside the sprite, at 5, 10 and 25 m.

![the cultist's block-out beside its sprite, 5, 10 and 25 m](cthulhu_cultist_blockout.png)

- **At 5 m**: a lean, bare, crouched man with a knife low before him, where the sprite is a still black robe.
- **At 10 m**: the crouch and the arms held out from its sides read.
- **At 25 m**: it is a small pale upright figure. In the grey of the block-out it reads paler than it will.

It was judged to read as the tale's worshipper and not as the sprite's monk, which is what the author's rule asks.

## Model, texture, rig (§12.3)

**The body**: clay on a frame of joints (`cthulhu_cultist.py`).

- A lean trunk, long wiry limbs, a hollow-cheeked face under matted hair, and a jaw of its own.
- It is modelled upright with its arms out and its feet apart. It is carried in a frenzied crouch (`CARRY`): bent from the hips,
  the head up and thrust out, the shoulders drawn up, turned a little to its knife's side.
- The knife is made by hand on the finished body (`cthulhu_cultist_knife.py`), riding a bone of its own.
- 3,280 triangles (1,650 and 780 at the lighter levels), 30 bones.

**The page** (256 px, one skin, all of it made in code; `cthulhu_cultist_paint.py`):

- the mud and the soot, the hair, the scar, the blood, the face and the steel;
- 113 texels to the metre;
- no triangle's density past 1.78 of the median, the worst pull 1.31;
- 52% of the page used;
- the whole page brought to its painted frames' mean (`MATTER`), the colour its realm tone is measured on.

![its page](cthulhu_cultist_page.png)

**The rig** (`biped.py`) was posed at its extremes before anything was keyed, carried as it is (`biped.extremes`). No joint
collapses and there is no hard edge of weight at a bend.

![the rig at its extremes, from its left and from the front](cthulhu_cultist_extremes.png)

## Clips (§12.4)

Its clips are its own, keyed on the game's frames (`export_data.mjs cthulhu_cultist`):

- carried clips in `_clips.py`;
- the stagger and the fall in `_fall.py`;
- the cut, the offering and the jostle in `_blows.py`;
- the rite's chain of three in `_rite.py`;
- the chant and the howl in `_cries.py`.

| clip | frames | what it does |
|---|---|---|
| idle | 360, a loop | it bobs on its sprung knees to a beat, sways, throws its head about, mutters at the chant, turns the knife |
| walk | 62 | a crouching lope |
| run | 40 | the wild rush |
| turn | 46 | short steps about itself |
| hurt, four sides | 22 to 24 | knocked back, forward or aside, laid over what plays |
| stagger | 34 | knocked up out of its crouch, the knife arm flung wide, the left hand to its chest; `guardBreak` and `parried` play it (`BORROWS`) |
| death | 80 | it rears up rigid, its knees buckle, it drops onto its haunches and topples onto its back, its arms wide; it lies out of its crouch |
| `cultist_cut` | 43, strikes 18 to 23 | the knife drawn back at its right shoulder and slashed across to its left |
| `cultist_offering` | 77, 36 to 41 | the knife raised in both fists over its head, held as at an altar, driven down late and straight, then wrenched free |
| `cultist_rite`, `_2`, `_3` | 34, 30 and 73 | a backhand cut from its left round to its right, a cut back, then a leap, twisting, and a stab low and in |
| `cultist_jostle` | 74, 30 to 40 | the head down and the right shoulder first, off its feet across 3.4 m |
| `cultist_chant` | 112 | the arms up to the sky, the knife's point up, swaying from left to right |
| `cultist_howl` | 92 | it sinks, rears with its chest flung out and bellows until it shakes |

**What strikes is placed where the game wounds** (`biped_blow.place`): the knife's point is put on the game's hit sphere each
active frame, the blade turned the way it goes. `check.py` holds every point inside the sphere on every active frame.

**Every hand and foot stays within reach** (`reachable`): a one-shot's hands and feet are kept within their limb's reach of
where the trunk carries it.

**The rite's links begin on the last link's final key** (`_ENDS`). Played as a chain it runs on without a seam.

**Through itself** (`selfhit.py`): every clip is clear, the deepest touch 1.4 cm. No bone turns more than 56 degrees in a frame (the cut's forearm; the game's player holds 60)
after pass 2's mends (below).

## In the game (§12.5)

Each pass was photographed in the running game (`tools/creature_shots.mjs`, `?spawn=cthulhu_cultist&models`, the arena at night,
400×225 enlarged by whole pixels, beside its sprite), every picture was looked at, and what was wrong was listed and mended.

**Pass 1.**
- Read rightly: by moonlight a dark crouched man beside the sprite's robe, darker than the robe's green; by the lantern, the mud,
  the soot and the blood.
- Wrong: the model test found the rite's second link starting half a radian from where the first left the knife arm, a snap when
  the chain is played through.
- Mended: each link begins on the last link's final key (`_ENDS`).

**Pass 2.**
- Wrong: under the lantern the blood on the knife hand was even and read as a red glove.
- Wrong: two blows turned a forearm faster than the game's player allows, a jump on screen. In the rite's last link it was 65
  degrees in a frame: two keys fell on one frame, and the stab was past the arm's reach, so the arm snapped straight. In the
  jostle it was 65: the left hand was left behind and held at full stretch.
- Mended: the blood dried in patches with the skin between. The leap's hold and the thrust's start are keyed apart. The stab is
  drawn in within reach and the thrust begins with the wrist set as it strikes. The jostle's left hand is flung back from its
  shoulder.
- Tried and taken back: from the front its arms held out from its sides read a little as hands on hips. With the hands brought
  before it, they crossed the knife arm's sweep in the cut and the rite (the self-hit gate found 2 to 5 cm). It is kept as it was.
  The arms out from its sides are the crouch's, and the gate is not loosened.
- Not mended: the matted hair reads as close-cropped hair at 400×225. A wilder outline would be a new clay and was not made.

**Pass 3.**
- By moonlight it is a dark crouched figure, darker than the sprite's green robe, in its realm's colours. By the lantern the mud,
  the soot, the patchy blood and the knife read. The hand reads no longer as a glove.
- Its walk reads from all four sides as a crouching lope, and the idle never rests.
- Each blow meets its sphere: the cut across, the offering down, the rite's three, the jostle's shoulder.
- Nothing more found wrong.

![by moonlight and by lantern, beside its sprite](cthulhu_cultist_turn.png)

## Proof (§13)

From the running game, beside its sprite (`?spawn=cthulhu_cultist&models`, the game's own 400×225 frame): its four sides and a
quarter view by moonlight and by lantern (above, pass 3); at 5, 10 and 25 m (the block-out); its idle and its walk; each blow on the
frames it strikes on with the fight's volumes drawn over it (`strike <move> --volumes`: the knife hand, the shoulder, inside the
game's hit sphere on each); the investigator's heavy blow killing it (`cut heavy1 --kill`), from behind him and from the side: it
flinches white, staggers, falls and goes in texels.

![its six blows at their strike frames with the fight's volumes, its walk, its idle, and the killing blow](cthulhu_cultist_proof.png)

Short videos of each blow (the cut, the offering, the rite's three, the jostle), the chant, the howl and the death were made and
looked at, and kept in the scratch folder, not in the game (`video_<move>/*.mp4`, 3 s each, 1200×676): each plays from and back into
its crouched carriage; the offering's knife comes down on the sigil it leaves, the rite's third stab goes into the ground with its
ring, the death falls to its knees and onto its face, and goes in texels, leaving its blood.

**Size and load**: `public/creatures/models/cthulhu_cultist.s7m` is 330,952 bytes (5,710 triangles over three levels, 30 bones, 18
clips, one 256 px page); parsed in 10.3 ms the first time and 2.9 to 8.3 ms after; fetched from the dev server in 2 to 14 ms.
`check.py cthulhu_cultist` is clean, the self-hit gate with it (its deepest touch 1.44 cm, under the gate's 1.5). Rebuilt in Phase 6b (2026-12-06), the headroom used: 392,448 bytes (244,149 gzipped), 5,000 / 2,500 / 1,150 triangles, 29 bones,
18 clips, the same 256 px page; nothing of it touches itself.

**The entity**: `src/data/entities/lesser.ts`, `model: { asset: 'cthulhu_cultist' }` beside its sprite; drawn only with the switch on then, and always now.

**What could not be judged**: its hair is short and close to the skull in the game's frame, where the tale's "wild" hair would need
another clay; the piece the killing cut parts could not be told apart at this size; the chant and the howl were judged without their
sound; it has no eldritch variant.

## Remade with Tripo (2026-12-08)

Asked for: the creatures remade with Tripo AI, one at a time, as Father Dagon and Mother Hydra were (docs/CREATURE_MODELS.md, "Where it
stands"). Only the model and its animations are new: a Tripo body, its texture, its skeleton fitted to it and its clips re-keyed where
the body needed it. Its data (moves, numbers, lines, sounds, capsule), its clip names, the frames its blows strike on, its part and
anchor names, its tale words and its look above stand as they were. Everything above this section describes the clay body, replaced.

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard), face limit 150,000; idempotency key
`s12-cthulhu_cultist-a-20261208`, task `01a257d6-db1a-7bd7-9f4e-41d535bc48f2`), from the sheet's tale words:

> A worshipper of Cthulhu from H. P. Lovecraft's "The Call of Cthulhu": one of the frenzied swamp cultists who leap and howl about a
> ring-shaped bonfire in the black Louisiana morass. Full body, standing in a symmetric A-pose, arms held away from the body, legs
> apart, hands open. A lean, wiry, gaunt man, void of clothing, sinewy long limbs, ribs showing, long wild matted hair, a
> hollow-cheeked face with staring mad eyes and a mouth open in a hoarse chant. His whole body is coated in the swamp's grey mud, dried
> pale and cracked where it is thin, caked thick and dark on the shins, the hips and the groin, and blackened with soot down one side
> from the fire; the groin hidden under a thick crust of caked mud, nothing explicit. Grim realistic horror, frightening, not cartoon.

Negative prompt: `cartoon, cute, comic, caricature, clothing, robe, hood, cloth loincloth, knife, weapon, staff, mask, feathers,
jewelry, tattoos, body paint, genitals, bodybuilder, smiling, horns, tail, wings, base, pedestal`. No ethnicity is named, so nothing
of the tale's caricature reaches the body.

**The candidate**: one generation, kept. A gaunt, sinewy man with the ribs standing, long wild matted hair falling past the shoulders,
the mouth wide open in a scream, clawed open hands; the mud caked in dark flakes on the shins, thighs and arms and in a thick crust over
the hips and groin, pale and grey on the chest. Nothing cute or comic in it. **Rigged** by Tripo as a biped (key
`s12-cthulhu_cultist-a-rig-20261208`, task `01a257d8-8781-7de8-940a-1faf689fabd0`). Two Tripo tasks in all.

**What I changed by hand** (the body is Tripo's, decimated by our own welded decimation, `mesh_ops.py`, to 5,000 / 2,500 / 1,150
triangles, a standard enemy's budget; never Tripo's Smart Mesh):

1. **The skeleton fitted to the body**: the biped kit's bones where Tripo's rig put its joints (`J`, read by `tripo.Body.frame`), the
   skin Tripo's weights (`tripo.Fitted`), and a jaw Tripo's rig has not (the lower lip and chin under the open mouth). Grown to 1.75 m
   at the hair's top, the clay body's height, so its clips' hand and foot places still fit.
2. **The farthest level closed before it is collapsed** (`tools/creatures/mesh_close.py`, new): the hair's strands and the mud's flakes
   make about 200 loops in the surface, and a collapse can take no triangle off a loop, so it stalled at 2,382 triangles. That level is
   voxel-remeshed (2.2 cm) first, then collapsed to 1,150; its corners take the page's uv where they lie on the finer level. Only a
   level that stalls is closed (`ACROSS_SEAMS = (2,)`); the rats' far level collapses as before.
3. **The page** (as first remade; what it wears now is in the last section): Tripo's texture found again on the baked mesh; what it left a living pink of bare skin is
   taken most of the way to the morass's grey; the whole page brought to the painted frames' mean, as the clay body's was, so its realm
   tone is unchanged.
4. **The clips** are the clay body's (the same files, names and strike frames), with three mends for a body whose thighs are thicker with
   mud and whose forearms are shorter: the left hand hangs further out and before it (`HANG`), the offering's two fists are held 10 cm
   further apart, and in the death it falls back onto its hands behind it as it drops to its haunches, the trunk leaning back (its knees
   splayed wide was tried first and read frog-legged).
5. **The forearms' capsules stop 2.5 cm short of the wrists** (`clay`): fitted to what each bone holds, a forearm's took in the
   sleeve (4.5 cm about) and the hand's is leaner (3.6 cm), so a blade at the wrist took the forearm, not the hand
   (`tests/modelGore.test.ts`). The wrist is the hand's again.

**Proof**: `build.py` writes 564,400 bytes (8,650 triangles over three levels, 29 bones, 18 clips, one 256 px page, 84 texels to the
metre, 50% of the page used). `check.py`: clean; nothing passes through its own body on any clip (the deepest touch 0.4 cm, but one frame
of the rite's stab, 2.1 cm, brief and unseen in play); every fist and the jostle's shoulder within its hit sphere on every active frame.
`hurt_bake`: 27 capsules, 13 clips, 3,375 keys.

By the moon, four sides and the two quarters (the model at the left, its sprite at the right):

![turn by the moon](cthulhu_cultist_tripo_turn_moon.png)

Nearer, at 2.5 m by the moon (the front and the quarter): the long wild hair about the gaunt face, the staring eyes, the clawed
hands, the crouch.

![nearer, by the moon](cthulhu_cultist_tripo_close.png)

By the lantern: a dark, mud-caked body, warm where the light falls, the hair black.

![turn by the lantern](cthulhu_cultist_tripo_turn_lantern.png)

Its blows at a frame they strike on, the fight's volumes drawn (`strike <move> --volumes`): the cut, the offering, the rite's three and
the jostle; the fist (the shoulder) in each red sphere, the green capsules on the new body.

![its blows](cthulhu_cultist_tripo_strike.png)

Its acts: the walk, the chant, the howl and the death.

![walk, chant, howl, death](cthulhu_cultist_tripo_acts.png)

**Beside the clay body** (`cthulhu_cultist_6b.png`): that one was a dark crouched silhouette with close-cropped hair; this one is a gaunt,
long-haired, mud-caked man whose wild hair and clawed hands read at the game's frame. It was paler under the moon than the clay body
(the mud's grey light where it is thin): mended below.

**What fell short** (on 2026-12-08, all four mended below): its hair did not swing; under the moon it read lighter than the sprite's
dark robe; its eyes did not read at play distance; its farthest level was a closed, smoothed body whose hair was one mass.

### Mended (2026-12-09; the page of points 2 and 3, and its triangles, overtaken by the last section)

1. **Its hair swings** (`cthulhu_cultist_hair.py`, new): three chains of two bones from the head, a lock either side of the face and
   the curtain down its back (35 bones). The body is one surface, the strands fused to the scalp and, behind, to one another; a strand
   is told by being thin (its far side within 2.5 cm), eased over 1.5 cm so nothing tears, and given to its chain from nothing at the
   scalp to all of it 12 cm below. Its parts' capsules are fitted as before, to the hair where Tripo bound it (27, unchanged). The
   rite's last blow had its fist swing wide of its chest and locks on the way back (a key at frame 4; the strike frames are as they were).
2. **Darker by the moon** (`cthulhu_cultist_paint.py`): the page brought to 0.85 of the frames' mean (1.1 before) and its pale end
   eased down (`PALE`: 0.55 of its lightness above the mean kept). In the moonlit front view the torso's median is 0.050 to the robe's
   0.066 (0.086 before), its lightest tenth no longer standing out.
3. **Its eyes** sooted dark in their sockets and their whites painted over Tripo's, pale and a little yellowed, 2.1 cm across (no light
   of their own; the tale gives them none). They stare out at 1.2 m, read as two pale points in dark sockets at 2.5 m by the moon (fainter by the
   lantern), and are a pixel or two at 4 m, about all the game's 400×225 frame holds.
4. **Its lighter levels closed** (`mesh_close.py`): both are collapsed as bare meshes after closing their loops at the finest voxel at
   which the collapse reaches its count (6 mm here; it was 2.2 cm for the far level alone). The middle level's loops had held most of
   its 2,500 triangles, its limbs slabs and its fingers gone: now it keeps limbs, hands and the hair's strands; the far level keeps the
   curtain and the locks.

5. **A back under its curtain** (`back` in the hair's file; `EXTRA_TRIS` 128): the curtain was the upper back's surface too, so a swing
   moved the back's outline. A sheet of 81 points lies 2.5 cm inside the first surface behind the spine (±38°, 1.24 to 1.56 m), bound
   to the trunk only, painted as the back below it (0.7 of its light in the middle, its own at the edges, so no seam shows); the curtain
   hangs from the nape. Between the lowest strands at rest it reads, in the game at 1.3 m, as the shadow under the hair.
6. **The locks no longer tear the chest** (`REST`): Tripo fused each front lock to the chest where it lies on it, and the lock's whole
   length went with the head, so a bowed head (the howl) lifted it off and stretched the chest into a pale bulging sheet. A lock is now
   the chest's below 1.36 m, wholly its chain's above 1.48: it swings only where it hangs free beside the face and neck.

**Proof**: `build.py` writes 630,264 bytes (8,650 triangles over three levels, 35 bones, 18 clips). `check.py`: clean. `hurt_bake`:
27 capsules, 13 clips, 3,369 keys. The turns, blows and acts above were taken before point 6 (the same at rest).

The hair in the howl at 2.3 m by lantern, every 12th frame (`video cultist_howl --gap 1.1 --dist 2.3`; brightened 2.2×; the chant
it was in, fading out over its first frames, left off):
![the hair in the howl](cthulhu_cultist_tripo_hair.png)

The face by moon and by lantern at 1.2, 2.5 and 4 m (`clip idle --view front --dist <m>`, enlarged); the middle and far levels,
before and now: ![its eyes](cthulhu_cultist_tripo_eyes.png) ![its levels](cthulhu_cultist_tripo_levels.png)

Its back at rest and with the curtain lifted 25°; the head bowed, before and now (point renders of the build, not the game):
![the back under the curtain](cthulhu_cultist_tripo_back.png) ![the locks with the head bowed](cthulhu_cultist_tripo_locks.png)

**What still falls short**: the eyes do not read beyond about 3 m (a pixel or two in the game's frame; no glint, the tale gives none).

## Its own texture again (2026-12-24; overtaken by the last section)

At the author's word (2026-12-24) the page is Tripo's own texture (`cthulhu_cultist_paint.py`, `tripo_page.worn`): the mud caked and cracked on a man's
flesh, the matted hair, the open screaming mouth. Its light is evened, its middle held at .15. Put right by the morass he comes from: what Tripo left a clean
living pink goes 0.45 of the way to the mud's grey, and the orange of a fire it painted on him goes with it, for the game lights him. Painted still: the
sooted sockets, the pale eyes, and the back under the hair where Tripo's locks lay. Its colour is now its page's own (`OWN_MATTER`).

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`cthulhu_cultist`, 2048 px a side), on one sheet of 2048 × 2136: 957
texels to the metre where the baked page had 93. The few triangles that no cut could put right, 6 % of its surface, wear a picture sampled anew from the
original's own colours (`cthulhu_cultist_laid.jpg`). Cut along the picture's islands, its three levels have 16,403 / 5,175 / 2,196 triangles (they had 5,000 /
2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 1,269 kB (was 489). Put right on the generator's own picture, at its full
size and no further than this (`tools/creatures/mends/cthulhu_cultist.py`): “Void of clothing, this hybrid spawn were braying, bellowing, and writhing about a
monstrous ring-shaped bonfire” (The Call of Cthulhu), in “the black morass”: the generator lit his shins by that fire, which is wherever he stands no longer
there. They are the mud's grey with the flesh still under it, as the rest of him. The leather band it had sewn about his hips is gone under the mud that is
caked on his thighs. What was clean bare skin has the same mud dried thin on it, for he is caked grey with it (data/bestiaryNotes). And his staring mad eyes
(docs/creature_models/cthulhu_cultist.md), two black hollows, show their whites all round.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing of its painter's (`cthulhu_cultist_paint.py`) is left on it: no sooted sockets, no pale discs for eyes, no shaded back under the hair. The eyes are the
mend's, on the generator's own face: a yellowed white all round, bloodshot at the corners, and a small pale iris. They are smaller than the painted ones were, and
are not lit (the tale gives them no light). The mud over the hips is a piece of the mud that has dried on his own right thigh.

Seen and left: by the moon the eyes sink into their sockets sooner than the old pale discs did.
