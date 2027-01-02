# The Innsmouth hybrid

Phase 9 on paper (2026-12-07; docs/CREATURE_REVIEWS.md, "Phase 9 on paper: Innsmouth"): its sheet, built the same day ("How it was
made", below). A standard enemy of Innsmouth (`src/data/entities/lesser.ts`, `skirmisher`), met in the realm's table, in the Waite
House, in Y'ha-nthlei, at its places and in the tide procession. It is the "Innsmouth look": a townsman of the Marsh blood, still a
man, going toward the Deep Ones' kind. Nothing here changes a number in the game; the moveset below is the one it was built with
(`src/data/foeMovesLesser.ts`, §10).

## The tale's words

"The Shadow over Innsmouth" (1936), checked by a script against the text. The one hybrid the tale draws whole is Joe Sargent, the
bus-driver:

> "He was a thin, stoop-shouldered man not much under six feet tall, dressed in shabby blue civilian clothes and wearing a frayed golf
> cap." "He had a narrow head, bulging, watery-blue eyes that seemed never to wink, a flat nose, a receding forehead and chin, and
> singularly undeveloped ears. His long thick lip and coarse-pored, greyish cheeks seemed almost beardless except for some sparse
> yellow hairs". "His hands were large and heavily veined, and had a very unusual greyish-blue tinge. The fingers were strikingly
> short in proportion to the rest of the structure, and seemed to have a tendency to curl closely into the huge palm."

Of him besides: "the odd, deep creases in the sides of his neck"; "dull, expressionless face"; "as if peeling from some cutaneous
disease"; "a few straggling yellow strands upon a grey scabrous surface"; "peculiarly shambling gait"; "his feet were inordinately
immense". Of the look in general, the ticket agent: "queer narrow heads with flat noses and bulgy, starry eyes that never seem to
shut"; "Rough and scabby, and the sides of the necks are all shriveled or creased up. Get bald, too, very young." Its stages, Zadok:
"children as ud look human at fust, but later turn more'n more like the things"; of old Captain Marsh's kin, "Can't shet his eyes no
more, an' is all aout o' shape. They say he still wears clothes". The narrator: "changes invoking osseous factors as basic as the shape
of the skull", and at the last, "the mirror definitely told me I had acquired the Innsmouth look".

The hunt for the narrator is the hybrids': "lanterns bobbing in the darkness, and horrible croaking voices"; "crouching, shambling
gait"; "doglike sub-humanness of their crouching gait"; "One man moved in a positively simian way, with long arms frequently touching
the ground"; "croaking and jabbering in some hateful guttural patois". At his door: "a firm knock came at my outer door"; "the knocking
was repeated—continuously, and with growing insistence"; "Instantly the outside knocking became a violent battering"; "the besiegers
had brought some ponderous object into play as a battering-ram"; and before it, "the lock of my door was being tried—cautiously,
furtively, tentatively—with a key".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "a thin, stoop-shouldered man not much under six feet tall" | "a gaunt, pale-green humanoid" | a thin, stooped man about 1.85 m, the long arms hanging forward |
| its head | "a narrow head, bulging, watery-blue eyes that seemed never to wink, a flat nose, a receding forehead and chin, and singularly undeveloped ears" | "a flat fish-like face" | the tale's face: narrow, the eyes bulging and unwinking, flat-nosed, chinless, the ears small; a long thick lip; no fish's head |
| its neck | "the odd, deep creases in the sides of his neck" | | the deep creases where gills will be; nothing open yet |
| its skin | "coarse-pored, greyish cheeks"; "as if peeling"; "a grey scabrous surface" | pale-green | grey and coarse, scabbed and peeling in patches, near-bald with sparse yellow strands |
| its hands and feet | "large and heavily veined", "greyish-blue", the short fingers curled into "the huge palm"; "inordinately immense" feet | | large blue-grey hands, the fingers curled in; immense feet in broken shoes |
| what it wears | "shabby blue civilian clothes", "a frayed golf cap" | "a long olive coat, trousers and boots" | **the tale's**: a shabby blue suit gone shapeless, a frayed cap, broken shoes. The frames' coat is set aside |
| how it goes | "peculiarly shambling gait"; "crouching, shambling gait"; "long arms frequently touching the ground" | stands upright | a crouching shamble, the knuckles touching down when it runs |
| its stages | "look human at fust, but later turn more'n more like the things" | the eldritch frames: "stooped, grey-blue-skinned" | the base at Sargent's stage; its eldritch skin the far stage (below) |
| its field note | (the game's words) "A man to the waist and something else about the eyes: the Innsmouth look, the wide unblinking stare, the skin gone rough." | | kept: it agrees with the tale |

**Its stages.** Two are built: the base, Sargent's (above); the eldritch skin, the far stage the tale names ("Can't shet his eyes no
more, an' is all aout o' shape"), by a morph of the same body: the skull flattened back, the eyes grown to the Deep One's, the neck's
creases opened to gills, the fingers webbed, the skin gone the kin's greyish-green, the clothes the same. No stage chosen per
creature.

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): humanoid at a sprite scale of 2.1: 1.89 m tall, 0.378 m in radius; "not much
under six feet tall" fits.

**Body plan**: jointed, on the biped kit, its clothes skinned to the body as the people's are; the cap rigid on the head. The skeleton
fitted to the generated body by hand.

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `handL`, `handR` | parts | the large hands | the cuff (right), the seize (both), the knock (right) |
| `palmL`, `palmR` | anchors | the palms | the seize; `palmL` where the lantern leaves |
| `knuckleR` | anchor | the curled fist | the cuff, the knock |
| `shoulderL` | anchor | the left shoulder | the battering |
| `lantern` | prop part | in the left hand | carried; flung by `hybrid_lantern` |
| `mouth`, `jaw` | anchor, part | | the jabbering |
| `head`, `eyeL`, `eyeR` | | | the eldritch morph, the glow |

## Its moveset

It struck the library's sweep, grab and chain (5.5 of power). It will have six blows of its own, kept near that toll.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `hybrid_cuff` | `sweep` | quick blow | the huge hand, the short fingers curled in, swung across | about 0.9 | "seemed to have a tendency to curl closely into the huge palm" |
| `hybrid_seize` | `grab` | heavy blow, no guard holds it | both large hands close on the prey and hold it | 1.4 | the hunt: "lanterns bobbing in the darkness"; the hands, "large and heavily veined" |
| `hybrid_knock`, `_2`, then `hybrid_batter` | `combo`, `combo_2`, `combo_3` | chain of three | two firm knocks of the fist at the prey, then its whole weight thrown in at the shoulder | about 0.7, 0.7, then 1.4 | "a firm knock came at my outer door"; "with growing insistence"; "Instantly the outside knocking became a violent battering" |
| `hybrid_lantern` | `projectile` (a lob) | from afar | the lantern it carries, flung underhand | about 0.4 | "lanterns bobbing in the darkness" (the throw invented) |
| `hybrid_jabber` | `roar` | on the mind, from afar | it croaks and jabbers at the prey | sanity about 0.4 | "croaking and jabbering in some hateful guttural patois" |

- **How it chooses** (`skirmisher`): the cuff, the seize and the knock close; the lantern and the jabber from afar, each in its turn;
  never twice running.
- **Its budget**: about 5.6 where the old set had 5.5, as the cultist's own blows kept the cultist's.
- **Its tells**: the cuff's hand drawn back; the seize's two hands raised; the knocks' fist cocked twice, then the shoulder dropped;
  the lantern swung back; the jabber's jaw working.

## Invented, fitting (the author's rule of 2026-12-07)

1. **The lantern thrown** (the tale gives the lanterns, not a throw), and the lantern carried in its left hand.
2. **The knock and the battering turned on the investigator's body**, not a door.
3. **The far stage's morph** (the tale gives the stage, not its look but "all aout o' shape"): the flattened skull, the open gills, the
   webbed fingers, from its kind's body.
4. **Its broken shoes and the suit's colour gone shapeless**; every pose, gait and timing of its clips.

## Tripo

**Recommended: yes**, from Sargent's words, textured; the skeleton fitted by hand; the far stage made by hand as a morph of that body,
not a second generation, so the two stages share one body. Its skin brought toward the kin's grey only, not their green. The prompt
(key `s9-hybrid-a-<date>`):

> A man of Innsmouth with "the Innsmouth look" from H. P. Lovecraft's "The Shadow over Innsmouth", full body, standing in a symmetric
> A-pose, arms held away from the body, legs apart. A thin, stoop-shouldered man not much under six feet tall, dressed in shabby
> shapeless blue civilian clothes of the 1920s and a frayed golf cap, broken old shoes on inordinately immense feet. A narrow head,
> bulging watery-blue eyes that never wink, a flat nose, a receding forehead and chin, singularly undeveloped small ears, a long thick
> lip; coarse-pored greyish cheeks, almost beardless but for sparse yellow hairs; the skin rough and scabby, peeling in patches; odd
> deep creases in the sides of the neck. Large heavily veined hands with a greyish-blue tinge, the fingers strikingly short and curled
> into the huge palms. Dull expressionless face. Grim realistic horror, not cartoon, not cute.

Negative prompt: `fish head, gills, fins, tail, scales, webbed hands, tentacles, cartoon, cute, toy, smiling, friendly, muscular
bodybuilder, armor, modern clothing, hood, robe, coat, base, pedestal`

## How it was made (Phase 9, 2026-12-07)

**Tripo** (text to model, family `hd`, `v3.5-20261108`, textured, the prompt and negative prompt above exactly; then a biped rig): two
generations of the same words (the brief's one more) and one rig.

- `s7-innsmouth_hybrid-a-20261207` (task `01a25126-5868-7d66-9b8d-e200befd37a3`): a cartoon's man in a T-pose, a round pink face and
  bright eyes, feet of a common size; not used.
- `s7-innsmouth_hybrid-b-20261207` (task `01a25129-0f62-7359-86f2-c60b644d7fd1`): **chosen.** Thin and stooped in shapeless blue
  work clothes and a frayed cap, a narrow head with bulging blue eyes, a flat nose, a receding chin, scabbed greyish cheeks and sparse
  yellow hairs, large hands, and broken shoes on immense feet. Its ears came large.
- Its rig: `s7-innsmouth_hybrid-b-rig-20261207` (task `01a25132-863a-77bc-b55a-45e164e95b2d`). (The keys carry the brief's `s7-` and the
  creature's id, not the sheet's `s9-hybrid-a-<date>`.)

![the two candidates as Tripo made them: a (above), b (below, chosen)](innsmouth_hybrid_candidates.png)

**Changes by hand**:

1. **The skeleton** read from Tripo's rig into the biped kit (`J`), the skin Tripo's weights; the **jaw** added by hand. The cap is
   Tripo's, skinned to the head (it moves with it as a rigid part would).
2. **The ears** drawn in to the head (`_ears`): Tripo made them large where the tale's are "singularly undeveloped".
3. **The lantern** in the left hand (`innsmouth_hybrid_lantern.py`, 160 triangles): a tin hurricane lantern of the time, its wire bail
   in the hand, a cap, a smoked amber globe and a tank, rigid on a bone of its own that hangs from the hand by the bail whatever way the
   hand turns, and swings on a chain; put away by a morph of its own (`stowed`) once it is thrown.
4. **The page**: Tripo's living pink skin greyed ("coarse-pored, greyish cheeks"), its bright blue clothes dulled to a worn
   grey-blue and darkened ("shabby blue"), the yellow hairs kept, the bright blue eyes faded to a watery one with a wet light. The **eldritch skin** (the far
   stage) is the same body repainted: the skin gone to its kind's greyish-green, darker and mottled, the eyes paler and larger.
   (So until 2026-12-28; what both skins wear now is in the last section.)
5. **The mesh**: Tripo's HD body welded and collapsed by our own decimation (`mesh_ops.decimate`) to the standard budget.

**Numbers**: 4,990 / 2,500 / 1,150 triangles over three levels; 30 bones; a 256 px page, 70 texels to the metre, 48% of it used, no
triangle stretched past 1.85 of the median; 517,220 bytes (two skins, one morph); 17 clips. Its hurt shape is baked from the model
(`hurt_bake.mjs innsmouth_hybrid`: 27 capsules, 12 clips).

## Clips

`idle` (300 frames: the stoop, the breath, the lantern hanging still), `walk` (a shamble: the trunk rolled over the foot that takes
it and dropped on each, the head bobbing forward, the free hand swinging loose, the lantern bobbing on its bail: "a certain shambling
gait"), `run`, `turn`, four hurts, `stagger` (thrown back, the lantern swinging wide), `death` (its knees give and it pitches forward on
its face, the lantern put down before it), and its seven blows. `guardBreak` and `parried` play `stagger`, `evade` plays `run`
(`BORROWS`). Nothing of the body through itself on any frame (`selfhit.py`; the lantern is held to the cloth's measure).

## Its blows (as built)

| move | frames | strikes on | the game's volume | what strikes (`STRIKES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `hybrid_cuff` | 45 | 18 to 23 | reach 1.15 m, radius 0.42 m, arc 60..-35 | `knuckleR`, `palmR` | 22 cm inside |
| `hybrid_seize` | 82 | 32 to 38 | reach 1 m, radius 0.55 m, arc 35..-35 | palms | 35 cm inside |
| `hybrid_knock` | 34 | 22 to 28 | reach 1.1 m, radius 0.42 m, arc 10..-10 | `knuckleR` | 22 cm inside |
| `hybrid_knock_2` | 30 | 16 to 22 | the same | `knuckleR` | 22 cm inside |
| `hybrid_batter` | 73 | 30 to 35, carried 1.2 m over 24 to 35 | reach 1 m, radius 0.6 m | `shoulderL`, `belly` | 3 cm inside: the left shoulder, dropped, carried into the sphere with the whole weight |
| `hybrid_lantern` | 89 | looses on 48 | a lobbed lantern | `palmL` | 0 cm from where it leaves |
| `hybrid_jabber` | 94 | sanity 44 to 64 | about it, 9 m | (`mouth`) | none |

The lantern is carried in the left hand and thrown from `palmL` (`data/foeMovesLesser.ts`: `by: 'handL', from: 'palmL'`), as the parts
table says (it said `palmR` until the quick fixes of 2026-12-07). From the frame it leaves (48) to the throw's end the lantern in the
hand is put away (the morph `stowed`, every point of it drawn into the bail's top in the hand): the shot is the lantern then.

## Invented in the build (to the list above)

5. **The lantern's shape** (a tin hurricane lantern) and its hanging by the bail.
6. **The shamble** as walked, the knock's cocked fist drawn back wide of the face between the knocks, the battering's dropped shoulder,
   the underhand swing of the lantern, the fall.
7. **The far stage as a repaint** of the same body (not a morph): its kind's greyish-green, mottled, the eyes paler and larger.

## Proof

`build.py innsmouth_hybrid`: seams clean, every clip clear of itself. `check.py innsmouth_hybrid`: clean (three notes: `guardBreak`,
`parried` and `evade` borrow). `hurt_bake.mjs --check`: current. In the game (`creature_shots.mjs`, the model on the left, its old
sprite on the right, the investigator in frame):

![by the arena's moon: front, three quarters, left, back, right, three quarters behind](innsmouth_hybrid_turn_moon.png)

![by the investigator's lantern, the same six](innsmouth_hybrid_turn_lantern.png)

![its blows at the frames they strike on, the fight's volumes drawn (red: the blow's hit sphere; amber: its parts; green: where it is wounded): cuff, seize, knock, knock_2, batter, lantern, jabber, row by row](innsmouth_hybrid_strike.png)

![in motion: its shamble, frame by frame](innsmouth_hybrid_acts.png)

Passes of looking: (1) **Under the moon**: a thin, stooped man not much under six feet, the shoulders rounded and the head thrust
forward under the frayed cap, the arms long with the big pale hands curled, the feet immense in broken shoes; Sargent from the tale
across the road, beside its old sprite in the frames' olive coat. The moon pushes the clothes' blue up: the paint was dulled once
more after the first pass (the cloth greyed three quarters of the way and darkened), and a third time in the quick fixes of 2026-12-07
(greyed nine tenths of the way to a worn grey-blue, the paint's cloth now about 0.23, 0.24, 0.26); under the arena's moon the figure
still goes blue, but the face and the cap with it: the moon's light, not the cloth's. (2) **By the lantern**: the face goes grey and
the hands the tale's greyish-blue; the suit is a faded workman's grey-blue, plainly cloth, its folds kept; the yellow hairs at the
nape catch. The tin lantern hangs from its bail in the left hand in every view. (3) **The blows with the fight's
volumes**: the cuff's and the knocks' fists reach the sphere's edge, the seize's two hands close in its middle, the batter goes in
shoulder first with the hips low (its heels down, fixed in this build), the lantern swings up underhand and leaves as the shot (the one
in the hand gone from that frame: the row is its frames 44, 48 and 52), the jabber is a cry with no sphere; nothing through its body. (4) **In motion**: the shamble is stiff-kneed and short-stepped, the
shoulders rolling, the hands carried in front: the tale's "shambling", not a monster's lope. Frightening? As a man it is only wrong:
the stoop, the unwinking eyes and the hands. The fright is in its far stage and in its numbers, which is the tale's.

## What I could not judge

- **The clothes' blue under the moon.** Dulled three times, now a worn grey-blue on the page and by the lantern; the arena's moon
  still blues the whole figure (face and cap too). A fourth dulling would lose "blue" by the lantern; in the town's fog and lamplight
  it may sit right. (Since 2026-12-28 the cloth is the generator's own blue with about a third of its colour taken out.)
- **The far stage** is a repaint of the same body (invented item 7), not the gills, webbed fingers and the changed head the sheet
  allows for. Seen only in stills by the paint, not in a played fight.
- **The lantern put away** at the frame it is thrown and back in the hand as the next clip begins (over the blend into it, it grows
  from the hand): seen in stills, not in a played fight.
- **Motion in play**: frame strips and stills only, no played fight.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`innsmouth_hybrid`, 2048 px a side), on one sheet of 2048 × 2168: 897
texels to the metre where the baked page had 81. For its eldritch skin it wears `innsmouth_hybrid_eldritch` and `innsmouth_hybrid_laid_eldritch` over them.
The few triangles that no cut could put right, 3 % of its surface, wear a picture sampled anew from the original's own colours (`innsmouth_hybrid_laid.jpg`).
Cut along the picture's islands, its three levels have 10,455 / 4,678 / 2,262 triangles (they had 4,990 / 2,500 / 1,150); shape, bones, clips and hurt shapes
are as they were. The file is 926 kB (was 517). What no generator made of it, 3 % of its surface, is painted by its painter, at the new grain and in the
colours of what it joins. Put right on the generator's own picture, at its full size and no further than this (`tools/creatures/mends/innsmouth_hybrid.py`):
“bulging, watery-blue eyes that seemed never to wink”, “coarse-pored, greyish cheeks” with “some sparse yellow hairs”, “a grey scabrous surface”; his hands
“had a very unusual greyish-blue tinge”; he goes “dressed in shabby blue civilian clothes”. It came rosy, with a red bruise under one eye, eyes like blue
lamps, and a suit as blue as the day it was sewn. The colour alone is turned: each pore and scab, the yellow hair, the rents and the patches are as they were.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

His painter paints the lantern and the other skin. **The lantern** is tin, dull and pitted, its iron that of a Leng man's spear (`wear_swatch.py`), rusted in
the seams and worn bright along the rims; the globe is smoked black to its shoulder, the flame stands low in it behind the guard's wires, and it is lit.

**The far stage has a picture of its own.** All his bare flesh, face, neck and hands, is the Deep One's greyish-green hide, laid in the light and the wrinkles
his own has, and over the eyes is a pale film like a dead fish's. Hair, cap and clothes are the first skin's. After a change to `mends/innsmouth_hybrid.py` it
must be dressed again, for it is made from that picture.

**The eyes** are the generator's, turned from blue lamps to a pale watery blue, and are lit a little of themselves on both skins; the white marks the old
painter laid over them for a gleam were blots, and are dropped (`innsmouth_hybrid_wear.py`). In the lantern's light they shine as a fish's do and never close
(`shine`, `lidless` in `src/data/eyeLights.ts`).
