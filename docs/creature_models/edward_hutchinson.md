# Edward Hutchinson

Phase 10 (2026-12-07; docs/CREATURE_REVIEWS.md §18): his sheet, and since Phase 10a his model (below, from "How he was made"). A horror of Providence, the fifteenth met
(`src/data/entities/named.ts`, `caster`, standing 26), fought in the ward of Castle Ferenczy (`world/places/hutchinson.ts`); he calls
the reanimated corpse (already modelled). His blows' data `src/data/bossMovesMiddle.ts`; their review and the decisions are §18 and
"Decided (2026-12-07, Phase 10)".

## The tale's words

"The Case of Charles Dexter Ward" (Weird Tales, 1941), read on hplovecraft.com and checked by a script against that text. The tale
gives nothing of his body. In Salem-Village: "Hutchinson had a house well out toward the woods, and it was not altogether liked by
sensitive people because of the sounds heard there at night. He was said to entertain strange visitors, and the lights seen from his
windows were not always of the same colour." At the trials: "fortie Witches and the Blacke Man were wont to meete in the Woodes behind
Mr. Hutchinson's house". In 1928, the master of Castle Ferenczy, with "a career already so long as to antedate all common memory".

His work, in his own letter: "Must digg deeper and have less Hearde"; "I have hadde 3 Talkes with What was therein inhum'd"; "It will
be ripe in a yeare's time to have up y e Legions from Underneath". His end: "a titan explosion in the Transylvanian mountains east of
Rakus, and the utter extirpation with all its inmates of the ill-regarded Castle Ferenczy".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| his body | nothing; "a career already so long as to antedate all common memory" | hidden | invented: a tall, gaunt man of no age, the face long and pale, a close-cut grey beard, deep-set eyes |
| his dress | nothing | "a long black hooded cloak with the face hidden", a cowl | the frames' long black hooded cloak, the hood up, the face in its shadow; under it the dark, plain clothes of an old-world nobleman of no clear century; a heavy ring |
| his hands | nothing | | long, pale; the light of his blows in them |
| his lights | "the lights seen from his windows were not always of the same colour" | | the light in his hands changes colour from blow to blow |
| his raising | "He whome I call'd up"; "have up y e Legions from Underneath" | | a leaden jar opened, the dead called |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): robed at a sprite scale of 2.2: 1.98 m tall, 0.44 m in radius. He stands about
1.95 m in the hood; the cloak's hem brushes the ground.

**Body plan**: jointed, on the biped kit; the cloak cloth on its own chains (as the priest's robe), the hood a part of the head.

**His model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `handL`, `handR`, `palmL`, `palmR` | parts, anchors | both hands | `hutchinson_bolt`, `_bolt_2`, `hutchinson_fan`, `hutchinson_ray`, `hutchinson_arc`, `hutchinson_castle` (raised), `hutchinson_fangs` (re-staged: the hand at the throat) |
| `hood` | part | the hood | his arrival (it falls into place); the face's shadow |
| `cloak` | cloth | the cloak | his motion; the step out of the dark |
| `mouth` | anchor | | the words over the jar; his recorded lines |
| `eyeL`, `eyeR` | anchors | in the hood's shadow | the eldritch glow, the only light of his face |

## His blows (as decided, §18)

- `hutchinson_bolt`, `_bolt_2` (kept, invented): a light from the right hand, then one of another colour from the left.
- `hutchinson_bat`, `hutchinson_fangs` (re-staged ¶): no bat and no teeth: he steps out of the dark beside you, and his hand strikes at
  the throat. Numbers kept, line rewritten.
- `summon` (kept): a leaden jar opened, the words, the dead man stands.
- `hutchinson_castle` (kept): both hands raised; the castle's fire and stone fall.
- `hutchinson_fan`, `hutchinson_ray`, `hutchinson_arc` (kept, invented): the lights of changing colour.

## Invented, fitting (the author's rule of 2026-12-07)

1. **His whole body and dress**: the frames' hooded cloak; the gaunt ageless face, the beard, the ring, the clothes under the cloak.
2. **Every blow of his hands**, and their light changing colour from blow to blow.
3. **The jar** he opens to call the dead; the step out of the dark.
4. **His motion**: slow and still, the cloak hanging straight; every pose, gait and timing.

## Tripo

**Recommended: yes.** Text to model, family `hd`, `v3.5-20261108`, textured, a biped rig, our own decimation. The prompt (to be sent
exactly; key `s10-edward-hutchinson-a-<date>`):

> Edward Hutchinson, an ancient wizard who has lived for centuries, from H. P. Lovecraft's "The Case of Charles Dexter Ward", full body,
> standing in a symmetric A-pose, arms held away from the body. A tall, gaunt man of no age wrapped in a long black hooded cloak that
> reaches the ground, the hood raised, his long pale face half in the hood's shadow, deep-set eyes, a close-cut grey beard. Under the
> open cloak, the plain dark clothes of an old-world nobleman of no clear century, a heavy ring on one long pale hand. Grim realistic
> horror portrait, not cartoon.

Negative prompt: `cartoon, monk, grim reaper, scythe, skull face, wizard pointed hat, staff, wand, magic glow, vampire fangs, bat,
cape collar, armor, smiling, base, pedestal`

## How he was made

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard), face limit 150,000; idempotency key
`s10-edward_hutchinson-a-20261207`, task `01a25269-ef42-7825-bbd8-3d26f45b8330`), exactly the sheet's prompt and negative prompt above.

**The candidate**: one generation, kept. A tall, gaunt old man in a long black hooded cloak to the ground, worn and dull, the hood up,
the long pale face with its deep-set eyes in the hood's shadow, wide bell sleeves hanging from the arms, a heavy ring on one long hand.
Tripo gave him **a long grey beard**, not the close-cut one the sheet asked: kept (it is grim, not comic, and a second generation would
have been for a beard alone). **Rigged** by Tripo as a biped (key `s10-edward_hutchinson-a-rig-20261207`, task
`01a2526b-bf95-7cc4-9421-10f0050b27c8`). Two Tripo tasks in all.

![the candidate as downloaded: front, left, back, the face (no game light)](edward_hutchinson_candidate.png)

**What I changed by hand** (the body itself is Tripo's, decimated by our own welded decimation, `mesh_ops.py`, to 14,000 / 6,800 /
3,000 triangles; never Tripo's Smart Mesh):

1. **The skeleton fitted to the body** (the author's rule): the biped kit's bones where Tripo's rig put its joints (`J` in
   `edward_hutchinson.py`), the skin Tripo's weights, and **a jaw** by hand (the lower lip and the beard under it), for his recorded
   lines and the words over the jar.
2. **The cloak hung as cloth**: Tripo bound the cloak's skirts to the legs; they are hung on the garment's eight columns (`drape.py`, as
   the priest of Dagon's robe), so the legs walk inside it and the game's cloth swings it; his legs' capsules are a lean man's legs
   within it.
3. **The sleeves on bones of their own** (`sleeveL`, `sleeveR`, on the forearms; the part `sleeves`, soft cloth to the self-hit gate):
   the wide sleeves Tripo made hang under the arms of its T, 0.38 m deep. Each is turned, frame by frame, about the upright only
   (`_hung` in `edward_hutchinson.py`): it lies along its forearm as it did in the T and hangs straight down from it whichever way the
   arm is carried, as cloth does, not swung up into his body with the arm. And they are **taken up** (`_gathered`): each sleeve's
   cloth below 1.4 m raised by half its fall and made a quarter narrower, so the bells clear his breast and thighs when the hands come
   before him (Tripo's hung to his knees). The cloak's skirts below 0.5 m flare out to the hem, which lies over his feet as a
   cloak to the ground does (Tripo's fell straight to the toes: a stride came through it), raised 3 cm off the ground.
4. **The hood on a bone of its own** (`hood`, on the head; the dark cloth above the brow and behind the skull, by colour), the sheet's
   `hood` part.
5. **His pallor and the hood's shadow** (on the baked page; not laid on the picture he wears since 2026-12-28): the living pink Tripo gave the hands and face taken half out ("long, pale"), and the face
   darkened toward the hood's rim and under the brow, so it lies in the hood's shadow.
6. **A faint light in the deep-set eyes** (0.34 of the page's glow; other eyes since 2026-12-28, see the last section), the only light of his face (the sheet's `eyeL`/`eyeR`).
7. **His colour is his page's** (`OWN_MATTER`).
8. **His beard lies on his breast**: the jaw (which carries the long beard) is kin to the chest (`sk.kin`, as Charles le Sorcier's
   beard), so the self-hit gate does not count the beard laid on the breast as he bows; his bows are kept shallow all the same.

## Clips (§8)

Twenty-two. **Carried**: `idle` (8 s; tall and very still, the hooded head a little bowed and turned slowly from side to side, the long
pale hands held before him and the wide sleeves hanging from them; only the fingers move, slowly), `walk` (slow and even, the cloak
hanging straight, swung only by his knees), `run` (long strides, the trunk hardly moved, the hands kept before him), `turn`, four
hurts (the hooded head turned aside, and back). **His own**: `stagger` (`guardBreak` and `parried` borrow it; `evade` the run), `death`
(both hands clutched before the heart as the fire takes it; then he rears, the arms flung out wide and the hooded head thrown back, and
is held so for the fire that bursts from him), `arrive` (his scene bids it at 0.1 s, with the ash: he is bowed in it, the cloak drawn
close about him by both hands, and rises to his height as it clears, the arms opening; the hood comes up about the face as he looks at
you on the thunder), `phase` (both long hands raised before him, palms up, the light between them changing colour as the fingers close
on it), `speak` (the bearded jaw slow, the hooded head nodding slowly and deeply on his words), and his blows below.

## His blows (as built)

Each on its move's frames from the game (`build/game.json`); what strikes is within 0.15 m of the game's hit sphere on every frame the
blow is open, and what is thrown leaves his hand within 0.15 m of where the simulation looses it, on that frame (check.py). No number
changed; `hutchinson_bat`'s line rewritten (out of the dark, the hand at the throat; no bat, no teeth), and each blow's `by`/`from`
named (`data/bossMovesMiddle.ts`). His lights are drawn each in its blow's own colour (`data/shotForms.ts` `hues`: the first bolt
amber, the second a pale blue, the fan red; `render/boltViews.ts` reads the blow off him as the light leaves him): "the lights seen
from his windows were not always of the same colour".

| move | frames | when | the game's volume | what strikes or leaves him (`STRIKES`, `LOOSES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `hutchinson_bolt` | 47 | looses on 34 | one light, 13 m/s (amber) | `palmR` | 0 cm from where the simulation looses it |
| `hutchinson_bolt_2` | 59 | looses on 14 | one light, 13 m/s (pale blue), 0.6 of the power | `palmL` | 0 cm |
| `hutchinson_bat` | 47 | gone on 26, then the hand | up to 31 m | (the cloak) | none |
| `hutchinson_fangs` | 78 | 32 to 37 (he steps in on the blow) | reach 1.25 m, radius 0.47 m, arc 10..-10 | `nailsR`, `palmR` | 0 cm: the nails at the sphere's edge, at the throat's height |
| `hutchinson_castle` | 82 | marks on 30, they fall 48 later | six flames and stones of 1.7 m within 6.1 m | (both hands raised) | none |
| `hutchinson_fan` | 89 | looses on 42 | four lights (red) in a 30° fan, 12 m/s | `palmR` | 0 cm |
| `hutchinson_ray` | 107 | the line drawn on 60 | a ray 26.5 m long | (`palmR`, the hands joined) | none |
| `hutchinson_arc` | 130 | sweeps 44 to 88 | a beam 18.4 m long, 0.6 m wide, from 110 on his right to 40 on his left | (`palmR`) | none |
| `summon` | 81 | calls on 40 | the dead man, from the jar's dust | (the jar) | none |

The step out of the dark (`hutchinson_bat`): the cloak drawn close by both hands, the hooded head turned down into it; gone on 26; and
beside you, bent toward you, the right hand drawn back by his shoulder and hooked, the left before him (`out_of_dark`). The hand at the
throat (`hutchinson_fangs`): from there the right hand driven at the throat, the nails high in the sphere (1.2 m), his weight after it;
the hand closed there and held, then drawn back into the cloak. No bat and no teeth. The arc's beam: the right hand at arm's length
carried round from his right to his left, the trunk turned after it (so the sleeve hangs before him, not over his body), and brought
back before him. The fan: the right hand gathered before his right side, and flung open backhand to his right. The ray: the palms held
apart before his breast, the light between them, then thrust out and opened. The summoning: the right hand drawn from the breast of the
cloak, the leaden jar held high before him, the left hand on its lid; the lid turned off, and the jar tipped: the dust of the dead let
fall before him as he speaks the words.

## Invented in the build (to the list above)

5. **The colours of his lights** (`data/shotForms.ts` `hues`): the first bolt amber, the second a pale blue, the fan red; the ray and
   the arc keep the beam's own light. The light is still drawn as the linked iron his lights have been (`chainlink`), only tinted.
6. **His sleeves and hood on bones of their own**, the sleeves hung upright from the forearms.
7. **The staging of every blow, rite and fall** as listed in the clips above.
8. **The cloak's hem flared** over his feet (`_gathered`): Tripo's fell straight to his toes, so a stride came through it.


## Proof (§13)

**The build** (`SELFHIT_JOBS=1 python3 -I tools/creatures/build.py edward_hutchinson`): 14,000 / 6,800 / 3,000 triangles (23,800), 48
bones, 22 clips, no clip warning, the page a triangle's density 0.64 to 1.73 of the median; the model
`public/creatures/models/edward_hutchinson.s7m`, 1,814,932 bytes. **check.py**: clean, 72 checks; nothing inside on any clip (the
deepest touch 1.4 cm, `summon`, the hands about the jar; the cloth pressed 3.6 cm at most, the sleeves in `hutchinson_ray`, but for a
brief 4.6 cm of the hem on a foot in `run`, a note); the nails or the palm within the hit sphere on every open frame of
`hutchinson_fangs` (6 cm inside at the worst); the two bolts and the fan each leave the palm 0 cm from where the simulation looses
them. **The game's cloth** (tests/modelDrapeBuilt.test.ts) keeps his legs inside the cloak in every clip. **hurt_bake**: 46 capsules,
16 clips, 3,969 keys, 38,374 bytes (`src/data/hurt/shapes/edward_hutchinson.ts`).

Four sides and the two quarters beside the sprite, idle, by the moon (`creature_shots.mjs edward_hutchinson turn`; the model at the
left of each frame, the sprite at the right): tall and gaunt in the long black hooded cloak to the ground, the long pale hands held
before him:

![four sides under the moon](edward_hutchinson_turn_moon.png)

By the lantern (`--light lantern`), the investigator in frame:

![four sides by the lantern](edward_hutchinson_turn_lantern.png)

Nearer (a crop of the front, moon and lantern): the long face in the hood's shadow, the beard dark on the breast, the eyes two faint
points; the hands the palest thing about him:

![nearer, moon and lantern](edward_hutchinson_close.png)

His blows at a frame they loose or strike on, the game's volumes drawn (`strike <move> --volumes`; red the blow's sphere, green the
capsules he is struck by): the first bolt, the second, the cloak drawn about him as he goes into the dark, the hand at the throat,
the castle's call, the fan, the ray and the arc:

![his blows](edward_hutchinson_strike.png)

His motions (`clip`): the walk from the left, `arrive` (bowed in the ash, wrapped, rising), `phase` (the light between the hands)
and `death` (the hands to the heart, then reared, the arms flung wide):

![walk, arrive, phase, death](edward_hutchinson_acts.png)

**Looked at twice** (the turns and the nearer crop; then the blows and the motions): he reads as a tall old man in a hooded black
cloak, grim and still, the face hidden but long and pale; nothing of a bat or of teeth about him. The sleeves, taken up, hang as bells
from the forearms and no longer reach his knees. The hem flared over his feet reads as cloth lying on the ground.

**What I could not judge**: the colours of his lights at the game's distance: `shotLook` gives each blow its hue (checked in the
browser: amber, pale blue, red), but in the strike pictures the links and their trails read a cream white under the cast's glow and the
volumes, so whether the change of colour reads in play is for the author's eye; whether the long beard Tripo gave him (kept) is right
for the man; how the flared hem looks under the game's cloth when he runs.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`edward_hutchinson`, 2048 px a side), on one sheet of 2048 × 2376: 699
texels to the metre where the baked page had 259. The few triangles that no cut could put right, 1 % of its surface, wear a picture sampled anew from the
original's own colours (`edward_hutchinson_laid.jpg`). Cut along the picture's islands, its three levels have 22,496 / 9,868 / 4,468 triangles (they had
14,000 / 6,800 / 3,000); shape, bones, clips and hurt shapes are as they were. The file is 1,949 kB (was 1,814). What no generator made of it, 9 % of its
surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size and no
further than this (`tools/creatures/mends/edward_hutchinson.py`): “a career already so long as to antedate all common memory” (The Case of Charles Dexter
Ward): the deep sockets under his hood held two smears of the flesh about them. In each is an old man's eye, the white yellowed and the iris filmed. Nothing
else of him is touched.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

What his painter (`edward_hutchinson_paint.py`) still lays is black cloth, and nearly all of it is the cloak's hem, where it was flared, and the mouths of the
sleeves, where they were gathered: there the picture would have been drawn out. His face, his beard and his hands are the picture's alone: the pallor and the
hood's shadow that the painter laid on them are not worn. Nor are its two lights (`DROPPED` in `edward_hutchinson_wear.py`), which stood on his cheeks: the eyes
the mend draws are lit in their own colours instead, the balls and not the lids (`LIT`), and are still the only light of his face. They are no light in the mist:
`src/data/eyeLights.ts` has no line for him, for the tale gives his eyes none. Seen and left: by moon the eyes are hardly found from before him, and the back of
the hem has black slits and streaks where the painted cloth meets the picture, which show only without the game's light.
