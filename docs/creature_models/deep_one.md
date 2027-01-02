# The Deep One

Phase 9 on paper (2026-12-07; docs/CREATURE_REVIEWS.md, "Phase 9 on paper: Innsmouth"): its sheet, built the same day ("How it was
made", below). A standard enemy of Innsmouth (`src/data/entities/lesser.ts`, `pack_hunter`), met in packs of three in the realm's
table, in Y'ha-nthlei, at its places and in the deep procession; the Order's priest summons it. It is Mother Hydra's and Father
Dagon's kind at a man's size, so its body, hide and palette are theirs (docs/creature_models/mother_hydra.md, father_dagon.md).
Nothing here changes a number in the game; the moveset below is the one it was built with (`src/data/foeMovesLesser.ts`, under §10).

## The tale's words

"The Shadow over Innsmouth" (1936), read on Wikisource as in Phase 8 and checked by a script against that text. What the narrator
sees in the pursuit, the one full sight of them:

> "I think their predominant colour was a greyish-green, though they had white bellies. They were mostly shiny and slippery, but the
> ridges of their backs were scaly. Their forms vaguely suggested the anthropoid, while their heads were the heads of fish, with
> prodigious bulging eyes that never closed. At the sides of their necks were palpitating gills, and their long paws were webbed. They
> hopped irregularly, sometimes on two legs and sometimes on four. I was somehow glad that they had no more than four limbs."

> "Their croaking, baying voices, clearly used for articulate speech, held all the dark shades of expression which their staring
> faces lacked."

Of the horde: "flopping, hopping, croaking, bleating"; "the ground almost shaking with their alien-rhythmed footfalls"; "a bestial
babel of croaking, baying and barking without the least suggestion of human speech"; "the bobbing heads and flailing arms"; "limitless
swarms of them"; "half ichthyic and half batrachian in suggestion"; "blasphemous fish-frogs". Zadok Allen, of what they want and what
they did: "Them things liked human sacrifices"; "What they done to the victims it ain't fer me to say"; "they rattled our door";
"Maounds o' the dead an' the dyin'"; "Them things never died excep' they was kilt violent"; "Shapes talkin' sign language with their
hands".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "Their forms vaguely suggested the anthropoid"; "no more than four limbs" | a hunched frog-fish humanoid | a hunched, lean anthropoid at a man's size: two arms, two legs, one head; no tail |
| its head | "the heads of fish, with prodigious bulging eyes that never closed" | bulging-eyed | the pair's fish's head, set low on the shoulders, the two great lidless balls filmed pale, a wide mouth of thin needle teeth |
| its gills | "At the sides of their necks were palpitating gills" | | red frills at the neck's sides, palpitating on bones of their own |
| its paws | "their long paws were webbed" | "webbed hands and feet" | long arms to long webbed paws at the knee; broad webbed feet |
| its hide | "greyish-green, though they had white bellies"; "shiny and slippery, but the ridges of their backs were scaly" | grey-green, a pale belly, "a fin ridge down its back" | the pair's hide: greyish-green held dull, wet and slick, the belly white, coarse scales down the back's ridge. **No fin**: the frames' and not the tale's |
| how it goes | "They hopped irregularly, sometimes on two legs and sometimes on four"; "flopping, hopping" | stands | crouched on two legs, hopping; down onto all four to close and to rise |
| its voice | "croaking, baying voices"; "baying and barking" | | its cry is the bay (below) |
| its field note | (the game's words) "They come up from Devil Reef in packs and keep to the dark side of every street. The old men of Innsmouth say they will not cross a fire; fire is no more than a nuisance to them." | | kept: the tale says nothing of fire. Its weakness to fire is the game's |

**Kin to the remade pair**: the same hide and the same palette (`tripo_paint.kin`: greyish-green held dull, the reds of the gills and
mouth kept), the same fish's head with the dead filmed eyes and the needle teeth, the same red frills. It is younger and leaner: no
barnacles, no sea growth, no bloated belly; slick rather than crusted. Side by side with Mother Hydra it reads as one of the children.
(Since 2026-12-28 each of the three wears the picture its own body came with, and the shared palette is laid on none. This one's and
hers are dyed to the tale's greyish-green; Father Dagon's hide is slate. The last section.)

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): hunched at a sprite scale of 2.3: 1.955 m tall, 0.506 m in radius. Its body stands
about 1.9 m in its crouch.

**Body plan**: jointed, on the biped kit with the `four` gait as Mother Hydra's (two legs and four). The skeleton fitted to the
generated body by hand, as the pair's (`tripo_body.py`), with a jaw, two gills and a throat of its own.

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `jaw` | part | the lower jaw | `deep_gout`, `deep_bay` |
| `gillL`, `gillR`, `throat` | bones | the frills and the throat | the gout and the bay (the throat fills first) |
| `handL`, `handR` | parts | the long webbed paws | `deep_rake` (right), `deep_drag` (both), `deep_flail` (both) |
| `palmL`, `palmR`, `clawL`, `clawR` | anchors | the palms; the first fingers' tips | the rake and the flail strike with the claws, the drag with the palms |
| `feet` | parts | both feet, the hop's landing | `deep_hop`, `deep_flail_2` |
| `mouth` | anchor | inside the jaw | where the gout leaves and the bay is heard |
| `eyeL`, `eyeR`, `belly` | anchors | | the eldritch glow, the hits' flinch |

## Its moveset

It struck the library's sweep and lunge (2.3 of power). It will have six blows of its own (§10: a quick blow, a heavy one, a chain
of two, two from afar; five it may open with). Powers are proposals, to be measured by `tests/foeAfar.test.ts` and held by `WEIGHS` in
`tests/foeMovesets.test.ts` when built; frames and volumes are set at build on the clips.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `deep_rake` | `sweep` | quick blow | one long webbed paw raked across from the crouch, the claws first | about 0.7 | "their long paws were webbed" |
| `deep_drag` | `grab` | heavy blow, no guard holds it | both paws seize, and it hops back a step dragging the prey toward the water | about 1.3 | "Them things liked human sacrifices"; "What they done to the victims it ain't fer me to say". Kin to Father Dagon's drag-down |
| `deep_flail`, then `deep_flail_2` | `combo`, then `combo_3` | chain of two | both arms flailed down at the prey, then it hops in and comes down on all four onto it | about 0.45, then 0.65 | "the bobbing heads and flailing arms"; "sometimes on two legs and sometimes on four" |
| `deep_hop` | `lunge` | closes the gap | a long low hop on all four, the paws first | about 0.95 | "They hopped irregularly"; "flopping, hopping" |
| `deep_gout` | `projectile` (a lob, no pool) | from afar | the throat fills, the gills stand out, and a gout of sea-water is spat from the wide mouth | about 0.35 | invented, kin to Mother Hydra's gout |
| `deep_bay` | `roar` | on the mind, from afar | it throws its head back and bays | sanity about 0.45 | "croaking, baying voices"; "baying and barking" |

- **How it chooses** (`pack_hunter`): the rake, the drag and the flail close, the hop to close, the gout and the bay from afar, each
  from afar only in its turn; never twice running.
- **Its budget**: the set's power about 4 where the sweep and the lunge had 2.3, each blow near the one it lifts from, as the
  troglodyte's went from 2.3 to 3.8; a pack of three is measured from afar.
- **Its tells**: the rake narrow and quick; the drag's two paws raised wide; the flail's arms up; the gout's throat swelling and the
  gills standing out; the bay's head thrown back.

## Invented, fitting (the author's rule of 2026-12-07)

The tale gives its body whole and its harm almost not at all; so:

1. **The pair's details** on its body: the needle teeth, the red of the frills, low spines in the scales of the back's ridge, the dead
   filmed eyes.
2. **The gout** of sea-water, and its staging (the throat filling, the gills standing out), as Mother Hydra's.
3. **The staging of every blow**: the rake's single paw, the drag's step back toward the water, the flail's arms, the hop's landing.
4. **Its motion**: the breath, the gills' palpitation on their chains, the crouch, the turn, the flinches, the stagger, the fall.

## Tripo

**Recommended: yes.** Generated from the tale's words with Tripo AI, text to model, on the pair's settings (family `hd`, textured), the
skeleton fitted by hand and the page brought to the kin's palette (`tripo_paint.kin`). The pair are the reference: the prompt is
Mother Hydra's chosen prompt brought to a man's size and a younger, leaner body. The prompt (to be sent exactly; key
`s9-deep-one-a-<date>`):

> A Deep One of H. P. Lovecraft's "The Shadow over Innsmouth", a man-sized fish-frog creature, full body, standing upright on two
> human-like legs with broad flat webbed feet, in a symmetric A-pose, both arms held well away from the body, legs apart. Its form
> vaguely suggests the anthropoid: a lean, slick, hunched swimmer's body, not bloated, long arms that hang to the knees and end in long
> webbed paws, the fingers joined by skin webbing. Its head is the head of a deep-sea fish set low between the shoulders with no neck:
> prodigious bulging lidless eyes that never close, filmed over grey-white with no pupils; a wide downturned fish mouth with thin
> needle teeth; palpitating gill slits grown to ragged dark red frills at the sides of the neck. Skin greyish-green, shiny, wet and
> slippery, with a white belly; the ridge of its back scaly, coarse fish scales down the spine and over the shoulders. No more than
> four limbs. Grim realistic dark horror creature, not cartoon, not cute.

Negative prompt: `tail, fin, lizard, reptile, dinosaur, crocodile, digitigrade legs, pupils, cartoon, cute, toy, googly eyes, pond
frog, toad, smiling, friendly, muscular bodybuilder, clothing, armor, hair, tentacles, extra heads, extra limbs, wings, horns,
barnacles, base, pedestal`

## How it was made (Phase 9, 2026-12-07)

**Tripo** (text to model, family `hd`, `v3.5-20261108`, textured, the prompt and negative prompt above exactly; then a biped rig): two
generations of the same words (the brief's one more) and one rig.

- `s7-deep_one-a-20261207` (task `01a25126-35d8-75fa-ab3f-aefa9ceed5ce`): a toad with a lizard's tail and spines down the back, the
  "tail" and "toad" the negative prompt forbade; not used.
- `s7-deep_one-b-20261207` (task `01a25132-5264-78c3-85e5-f97974264f23`): **chosen.** A lean, hunched swimmer's body on long
  frog's legs, long webbed and clawed paws to the knees, a white scaled belly, the ridge of the back scaled, a fish-frog's head low on
  the shoulders with red frills at the neck. Its eyes came as round white balls, and the frill red on its left only.
- Its rig: `s7-deep_one-b-rig-20261207` (task `01a2513b-2d30-70df-a7f1-51c89212f6e5`). (The keys carry the brief's `s7-` and the
  creature's id, not the sheet's `s9-deep-one-a-<date>`.)

![the two candidates as Tripo made them: a (above), b (below, chosen)](deep_one_candidates.png)

**Changes by hand**:

1. **The skeleton** read from Tripo's rig into the biped kit (`J`, `tripo.Body.frame`), the skin Tripo's weights, Mother Hydra's
   module its template; the **jaw** (the hinge behind the mouth's corner, the chin under the snout), the **gills' frills** (`gillL`,
   `gillR`) and the **throat**, which Tripo's rig has not, added by hand, each taking the skin about it from the head and the jaw.
2. **The carriage**: crouched, the hips dropped and tipped forward (`CARRY`), the long paws hanging to the knees.
3. **The page**: brought to the pair's palette (`tripo_paint.kin`: greyish-green, held dull, the white belly kept), but for the reds of
   the frills and the mouth; the right frill given the left's colours (Tripo painted only the left red); the red crest Tripo painted
   down the back of the head brought to the hide with the rest (no fin); the eyes Tripo made as white balls filmed over a dead
   grey-white, no pupil, with a wet light, as the pair's. (Overtaken by the last section: the frills, the crest and the eyes are as
   Tripo painted them.)
4. **The mesh**: Tripo's HD body welded and collapsed by our own decimation (`mesh_ops.decimate`) to the standard budget.

**Numbers**: 5,000 / 2,500 / 1,150 triangles over three levels; 32 bones; a 256 px page, 63 texels to the metre, 47% of it used, no
triangle stretched past 1.97 of the median; 436,976 bytes; 17 clips (the triangles, the page and the bytes: overtaken by the last section). Its hurt shape is baked from the model (`hurt_bake.mjs deep_one`:
28 capsules, 12 clips).

## Clips

On Mother Hydra's, at a man's size: `idle` (300 frames: the breath through the frills, the gills palpitating on their chains, the
throat with them), `walk` and `run` (hops, both feet leaving the ground all but together and not quite in time, the long paws swung: "They
hopped irregularly"), `turn`, four hurts, `stagger`, `death` (it rears, drops onto all four and goes down flat on its belly), and its
seven blows. `guardBreak` and `parried` play `stagger` (`BORROWS`). Nothing of the body through itself on any frame (`selfhit.py`); the
gout is not followed by the gills' layer (`FOLLOW_SKIP`), which stands them out itself.

## Its blows (as built)

| move | frames | strikes on | the game's volume | what strikes (`STRIKES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `deep_rake` | 45 | 18 to 23 | reach 1.34 m, radius 0.41 m, arc 55..-30 | `clawR`, `palmR` | 2 cm outside (15 allowed): the claws at the sphere's edge as it comes round |
| `deep_drag` | 82 | 32 to 38, then carried back 38 to 52 | reach 1.03 m, radius 0.51 m, arc 40..-40 | palms | 33 cm inside |
| `deep_flail` | 36 | 22 to 28 | reach 1.08 m, radius 0.46 m, arc 45..-45 | claws, palms | 11 cm outside (15 allowed): the paws come down wide apart, each 30 degrees off the middle, and sweep the arc between them |
| `deep_flail_2` | 65 | 24 to 29, carried 18 to 29 | reach 1.03 m, radius 0.57 m, low | palms, feet, `belly` | 9 cm inside |
| `deep_hop` | 74 | 30 to 40, carried 3.45 m over 24 to 40 | reach 1.03 m, radius 0.51 m, low | palms, claws, `belly` | 9 cm inside |
| `deep_gout` | 81 | looses on 40 | a lobbed gout | `mouth` | 0 cm from where it leaves |
| `deep_bay` | 96 | sanity 44 to 66 | about it, 9.3 m | (`mouth`) | none |

## Invented in the build (to the list above; 5 and 6 overtaken by the last section)

5. **The right frill's red** (Tripo painted only the left), and the head's red crest taken back into the hide.
6. **The eyes' film** over Tripo's white balls, and their wet light.
7. **The crouched carriage**, the hopping walk and run, and the fall onto the belly.

## Proof

`build.py deep_one`: seams clean, every clip clear of itself. `check.py deep_one`: clean (two notes: `guardBreak` and `parried` borrow
`stagger`). `hurt_bake.mjs --check`: current. In the game (`creature_shots.mjs`, the model on the left, its old sprite on the right, the
investigator in frame):

![by the arena's moon: front, three quarters, left, back, right, three quarters behind](deep_one_turn_moon.png)

![by the investigator's lantern, the same six](deep_one_turn_lantern.png)

![its blows at the frames they strike on, the fight's volumes drawn (red: the blow's hit sphere; amber: its parts; green: where it is wounded): rake, drag, flail, flail_2, hop, gout, bay, row by row](deep_one_strike.png)

![in motion: its hopping walk, frame by frame](deep_one_acts.png)

Passes of looking: (1) **Under the moon**: a gaunt, hunched swimmer's body on long bent frog's legs, the long clawed paws hanging past
the knees, the fish-frog head low on the shoulders; greyish-green from behind, its front pale with the white belly. Lean where the
pair are heavy, but the same hide, the same head and the same pale front: kin at a man's size. (2) **By the lantern**: the front goes
silver-white, as Mother Hydra's does by the same lantern; the back and the frills keep their colour. (3) **The blows with the fight's
volumes**: the rake's claws come round at the sphere's edge, the drag's paws close in its middle, the flail's paws come down wide apart
across it, the flail's second half and the hop land on all four in their low spheres; the gout leaves the mouth; nothing through its
body. (4) **In motion**: the hopping walk reads as the tale's "hopped irregularly", the paws swinging low. Frightening? At a man's
height and in the dark, the long paws and the hunched, starved shape carry it; up close the eyes, round as Tripo made them, are the
least of it (filmed grey, they read dead rather than comic).

## What I could not judge

- **The eyes' shape.** Tripo made them round balls; the paint films them dead grey, but their roundness is a frog's, not a deep-sea
  fish's. A third generation was not mine to spend.
- **The webs.** The paws are long and clawed; the webbing is in the texture more than in the shape, as with the pair.
- **Its page** is 47% used (the build's own unwrap of Tripo's body).
- **Motion in play**: frame strips and stills only, no played fight; the summons' Deep One (the priest's) is this model.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## Its eldritch form (2026-12-24; its colours, triangles and page overtaken by the last section)

The author: "The deep one eldritch looks exactly the same like the normal one". It did: the variant named no model of its own, so the lean one was drawn
for both. Then: "don't take inspo from the 2d sprites", "only from the tale", and "you could just use the same deep one but remodel and texture it a little
bit in code without tripo". So it is the lean one's body, rig, weights and texture (nothing new was generated), remodelled in code; its asset is
`deep_one_eldritch`.

The lean one leans to the fish; the tale calls them "half ichthyic and half batrachian", "blasphemous fish-frogs", and this one goes the rest of the way
over to the frog. "Them things never died excep' they was kilt violent": it is one that has gone on growing.

| the tale says | this body has |
|---|---|
| "half batrachian"; "fish-frogs" | the trunk swollen and broad on a frog's haunches, the head as broad as the shoulders, a pouch at the throat |
| "sometimes on two legs and sometimes on four" | it squats on all four, goes by a toad's hops, and rears on its haunches to strike |
| "prodigious bulging eyes that never closed" | each ball half as big again and stood out of the head, a fish's wide pupil in a pale ring, catching a pale light (`EYE_LIGHTS`: the green of its 2D frames is not the tale's) |
| "palpitating gills" | the red frills stood out at the neck, moving at rest |
| "their long paws were webbed" | long wide paws, with webs of real skin between the fingers and the toes |
| "the ridges of their backs were scaly" | the back's scales raised into one keel, pale edges over dark |
| "greyish-green, though they had white bellies"; "shiny and slippery" | gone dark and mottled as a toad's; the hanging belly and the pouch white; Tripo's lights kept |

**How**: `tools/creatures/creatures/deep_one_eldritch*.py`. Each bone is given a stretch of its own along it and about it and carries its children out by it,
and every point of the skin goes as the bones that hold it go (`_shape`); then the belly, the pouch, the eyes, the gills and the keel are swollen where they
stand. The webs are the one new surface (`_webs`). Triangles 8,359 / 3,959 / 1,860, 32 bones, a 512 px page, 17 clips.

**Its blows** are the lean one's moves on the same frames, each keyed anew from the squat (`_blows`, `_cries`): the rake leans on one paw and sweeps the
other; the drag rears with both paws wide and claps them on the prey; the flail beats both down and it falls after them; the hop is a toad's leap; before
the gout and the bay the pouch swells. It dies on its back, the white belly up. The staging is invented to fit.

`check.py` is clean: what strikes is within the hit sphere on every active frame (at the worst 12 cm outside it, on the flail's second half; 15 allowed).

![the lean one (above) and the eldritch (below) by the arena's moon](deep_one_eldritch_turn_moon.png)

![by the investigator's lantern](deep_one_eldritch_turn_lantern.png)

![at the frames they strike on: rake, drag, flail, hop](deep_one_eldritch_strike.png)

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`deep_one`, 2048 px a side), on one sheet of 2048 × 2176: 769 texels
to the metre where the baked page had 72. The few triangles that no cut could put right, 5 % of its surface, wear a picture sampled anew from the original's
own colours (`deep_one_laid.jpg`). Cut along the picture's islands, its three levels have 12,207 / 5,644 / 2,718 triangles (they had 5,000 / 2,500 / 1,150);
shape, bones, clips and hurt shapes are as they were. The file is 996 kB (was 436). Put right on the generator's own picture, at its full size and no further
than this (`tools/creatures/mends/deep_one.py`): “their predominant colour was a greyish-green, though they had white bellies … At the sides of their necks
were palpitating gills” (The Shadow over Innsmouth). It came slate blue; its gills stay red, and those on its right, which the generator left in the dark, are
as red as those on its left.

`deep_one_eldritch` (its eldritch form) wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`deep_one`, 2048 px a side), on
one sheet of 2696 × 2048: 489 texels to the metre where the baked page had 85. The few triangles that no cut could put right, 14 % of its surface, wear a
picture sampled anew from the original's own colours (`deep_one_eldritch_laid.jpg`). Cut along the picture's islands, its three levels have 18,907 / 9,061 /
4,494 triangles (they had 8,359 / 3,959 / 1,860); shape, bones, clips and hurt shapes are as they were. The file is 1,891 kB (was 880). What no generator made
of it, 3 % of its surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its
full size and no further than this (`tools/creatures/mends/deep_one.py`): “their predominant colour was a greyish-green, though they had white bellies … At
the sides of their necks were palpitating gills” (The Shadow over Innsmouth). It came slate blue; its gills stay red, and those on its right, which the
generator left in the dark, are as red as those on its left.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing on the lean one is painted by code now: the greyish-green and the white of the belly are dyed into the picture, and what is red in it is left: the
frill on its left and the fronds that lie back from both sides of its head. Those on its right came nearly black, where no lamp of the generator's fell, and
the first dye took them for hide; since 2027-01-02 they are told by where they are, lit by a quarter more and as red as the left ones. The flap of skin beside
the left frill is the neck's green and no longer half the belly's white. The eyes are the generator's wet white balls, each with a small dark pupil; the painter's marks are dropped, for they stood above them. They are lit a little of
themselves (`LIT` in `deep_one_wear.py`), and the lantern's flash on them is the game's (`src/data/eyeLights.ts`, for both forms): a fish's eyes, which never
close.

The eldritch form wears the same picture, so it has the lean one's green and not the toad's dark blotches its page of 2026-12-24 had. Its painter makes only
what no generator did: the webs between its fingers and toes, and the eyes, a fish's wide pupil in a pale ring. Its flanks are swollen out of a strip of bare
skin that is narrow on the lean one and hidden by its arm; drawn out to a hand's breadth it was smooth and streaked. There the plated hide of its own back is
laid, its triangles carried round to the flank and drawn out to the strip's width (`deep_one_eldritch_wear.py`, `STRIP` and `HIDE`). A change to its shape
moves the strip, and the numbers there with it.

The edge between that hide and the white belly is asked height by height (`_edge`) and runs even. Its pupils are black with one wet light over the upper
edge: the smear that was in them was the small knob the generator made on each ball, which stood out past the ball its painter drew.
