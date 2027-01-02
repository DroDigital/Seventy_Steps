# Simon Orne

Phase 10 (2026-12-07; docs/CREATURE_REVIEWS.md §17): his sheet, and since Phase 10a his model (below, from "How he was made"). A horror of Providence, the fourteenth met
(`src/data/entities/named.ts`, `caster`, standing 25), fought on his burying ground in Salem (`world/places/orne.ts`, before the tomb
house, among his leaden jars); he calls the reanimated corpse (already modelled). His blows' data `src/data/bossMovesMiddle.ts`; their
review and the decisions are §17 and "Decided (2026-12-07, Phase 10)".

## The tale's words

"The Case of Charles Dexter Ward" (Weird Tales, 1941), read on hplovecraft.com and checked by a script against that text. The tale
gives nothing of his body: he is a name in records and letters. "Simon Orne lived in Salem until 1720, when his failure to grow
visibly old began to excite attention. He thereafter disappeared, though thirty years later his precise counterpart and self-styled son
turned up to claim his property." In Prague at the last, "the evil old man called Josef Nadek, who had dwelt in it alone ever since
anyone could remember"; his end, "the total wrecking of a house by night in the oldest quarter of Prague".

His craft, in his own letter to Curwen: "doe not call up Any that you can not put downe"; "Ask of the Lesser, lest the Greater shall
not wish to Answer". What Ward kept of his: "the Hutchinson cipher and Orne formulae and diagrams". The raising they all practise:
"call up the Shape of any dead Ancestour from the Dust".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| his body | nothing; "his failure to grow visibly old" | "a pale, white-faced bald man" | invented: a lean man of middle years who does not age, pale, the head shaven |
| his dress | nothing (Salem, about 1720) | "a black coat and black trousers", a brim | invented: the plain black of the early 1700s: a long coat, waistcoat, breeches, dark stockings, plain shoes; a low-brimmed black hat |
| his sword | nothing | | invented: a gentleman's smallsword at the hip, drawn in the fight |
| his jars | (his place's) the leaden jars of "Custodes" and "Materia" | | invented: a leather satchel of small leaden jars at his left side |
| his craft | "Orne formulae and diagrams"; "call up the Shape of any dead Ancestour from the Dust" | | the circle drawn with the sword's point; the dead raised out of strewn salts |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): humanoid at a sprite scale of 2.1: 1.89 m tall, 0.38 m in radius. He stands about
1.85 m with the hat.

**Body plan**: jointed, on the biped kit; the smallsword a part of its own in the right hand, its scabbard on the left hip; the satchel
a rigid part on the left hip.

**His model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `sword`, `swordTip` | part, anchor | the smallsword, right hand | `orne_thrust`, `orne_riposte` to `_3`, `orne_circle` (drawn with the tip) |
| `handL`, `palmL` | part, anchor | the left hand | `orne_salts`, `orne_fan`, `orne_flasks` (both hands), the summons' strewing |
| `satchel` | part | the left hip | every jar he takes from it |
| `mouth` | anchor | | the words over the salts; his recorded lines |
| `eyeL`, `eyeR` | anchors | | the eldritch glow |
| `coat` | cloth | the coat's skirts | his motion |

## His blows (as decided, §17)

All kept as invented, fitting (the tale shows nothing he does with his body), but one re-staged:

- `orne_salts`: two leaden jars thrown from the left hand.
- `orne_thrust`; `orne_riposte` to `_3`: the smallsword.
- `summon`: salts strewn from a jar, words over them, the dead man stands out of them.
- `orne_fan` (re-staged ¶): a handful of salts flung from the palm in a fan; no bolts.
- `orne_vanish`, then the thrust: gone, and back beside you.
- `orne_circle`: a diagram drawn in the air with the sword's point; the circle answers on the ground.
- `orne_flasks`: three flasks thrown high.

## Invented, fitting (the author's rule of 2026-12-07)

Almost all of him:

1. **His whole body and dress**: a lean, ageless man of Salem of middle years in the plain black of the early 1700s, the frames' pale
   face and shaven head, the low brim.
2. **The smallsword** and every blow of it.
3. **The satchel of leaden jars**, the jars thrown, the salts flung, the flasks.
4. **His motion**: a duellist's stance, upright and spare; every pose, gait and timing.

## Tripo

**Recommended: yes.** Text to model, family `hd`, `v3.5-20261108`, textured, a biped rig, our own decimation; the sword and the satchel
separated by hand. The prompt (to be sent exactly; key `s10-simon-orne-a-<date>`):

> Simon Orne, an ageless Salem wizard of the early eighteenth century from H. P. Lovecraft's "The Case of Charles Dexter Ward", full
> body, standing in a symmetric A-pose, arms held away from the body. A lean man of middle years who has not aged in a century, very
> pale white face, cold and composed, the head shaven, under a plain low-brimmed black hat. Dressed in the plain black clothes of New
> England about 1720: a long black coat to the knees, black waistcoat, black breeches, dark stockings, plain black shoes. A slender
> smallsword in its scabbard at the left hip, and a worn leather satchel holding small leaden jars at the left side. Grim realistic
> horror portrait, not cartoon.

Negative prompt: `cartoon, wizard robe, pointed hat, tricorn, pilgrim buckle hat, cape, magic glow, staff, wand, beard, long hair,
smiling, armor, pirate, base, pedestal`

## How he was made

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard), face limit 150,000; idempotency key
`s10-simon_orne-a-20261207`, task `01a25269-d511-7ca3-98c8-99bfed840d84`), exactly the sheet's prompt and negative prompt above.

**The candidate**: one generation, kept. A pale, cold, shaven face of middle years under a low black brim; a long black coat to below the
knee over a waistcoat, breeches, dark stockings and plain shoes; a worn leather satchel on a strap over the left shoulder, and a hilt in
a scabbard at the left hip. Nothing cute or comic in it. **Rigged** by Tripo as a biped (key `s10-simon_orne-a-rig-20261207`, task
`01a2526b-6109-72a0-a301-e75225c71dbc`). Two Tripo tasks in all.

![the candidate as downloaded: front, left, back, the face (no game light)](simon_orne_candidate.png)

**What I changed by hand** (the body itself is Tripo's, decimated by our own welded decimation, `mesh_ops.py`, to 14,000 / 6,800 /
3,000 triangles; never Tripo's Smart Mesh):

1. **The skeleton fitted to the body** (the author's rule): the biped kit's bones where Tripo's rig put its joints (`J` in
   `simon_orne.py`, read by `tripo.Body.frame`), the skin Tripo's weights (`tripo.Fitted`), and **a jaw** Tripo's rig has not (the
   lower lip and chin under the thin mouth), for his recorded lines and the words over the salts.
2. **The coat hung as cloth**: Tripo bound the coat's skirts to the legs; they are hung on the garment's eight columns (`drape.py`, as
   Ephraim Waite's coat), so the legs stride inside it and the game's cloth swings it; his legs' capsules are a lean man's legs within
   it (`clay`), not the coat's width.
3. **The satchel on a bone of its own** (`satchel`, on the hips), soft cloth to the self-hit gate. Tripo hung it at his **right** hip
   (the sheet asked the left); kept where Tripo put it, so his left hand goes across his body to it for every jar.
4. **The smallsword drawn**: Tripo's hilt in the scabbard at his left hip is pressed back into the scabbard's mouth (`_sheathed`),
   and a smallsword is made by hand in his right fist (`simon_orne_sword.py`: pommel, wound grip, shell guard and knuckle-bow, a
   three-faced blade 0.8 m long; 172 triangles on a bone `sword`, which the clips turn in the fist by a channel of its own so the
   point goes where each blow needs it).
5. **His pallor**: Tripo painted his face and hands a living pink; the pink was taken most of the way out to a cold white ("a pale,
   white-faced" man, the frames'), on the face and hands only. (Since 2027-01-02 it is done in the generator's own picture: the last section.)
6. **A faint cold light in the eyes**, so they read under the brim (the sheet's `eyeL`/`eyeR`). It was a mark of the painter's; it
   is the eyeballs of his picture now (the last section).
7. **His colour is his page's** (`OWN_MATTER`), as the other Tripo bodies'.

## Clips (§8)

Twenty-three. **Carried**: `idle` (8 s; he stands upright and spare, the drawn smallsword held low before him in his right hand, its
point toward the ground ahead, the point drifting a hair; he regards what is before him, coolly, the chin a little up), `walk` (a
gentleman's walk, the coat's skirts swung by his knees, the point kept down), `run` (a fencer's quick advance, the trunk upright, the
left hand back for balance), `turn`, four hurts (he gives little; the head comes back at once). **His own**: `stagger` (`guardBreak`
and `parried` borrow it; `evade` the run), `death` (down on his right knee, the sword's point set in the ground and his weight on it,
the left hand to the earth, the head bowed under the brim: the names come off him from there), `arrive` (his scene bids it at 0.2 s: he
reads over his open left hand, the head bowed over the formula, and looks up at you, composed, before he is gone and back twice),
`phase` (the left hand across to the satchel, a handful of salts shaken into the palm, and he looks at you over them), `speak` (a thin
mouth, never wide, clipped; the head turned slowly through his words, the chin up), and his blows below.

## His blows (as built)

Each on its move's frames from the game (`build/game.json`); what strikes is within 0.15 m of the game's hit sphere on every frame the
blow is open, and what is thrown leaves his hand within 0.15 m of where the simulation looses it, on that frame (check.py). No number
changed; `orne_fan`'s line rewritten (salts, not bolts), and each blow's `by`/`from` named (`data/bossMovesMiddle.ts`).

| move | frames | when | the game's volume | what strikes or leaves him (`STRIKES`, `LOOSES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `orne_salts` | 85 | looses on 40 | two jars, 6° apart, 12 m/s | `palmL` | 0 cm from where the simulation looses them |
| `orne_thrust` | 77 | 31 to 37 (he steps in 25 to 37) | reach 1.8 m, radius 0.55 m, arc 10..-10 | `swordTip`, `swordMid` | 2 cm outside (15 allowed): the point at full stretch |
| `orne_riposte` | 43 | 31 to 37 | reach 1.3 m, radius 0.5 m, arc 40..-40 | the same | 28 cm inside |
| `orne_riposte_2` | 32 | 18 to 24 (the lunge, 12 to 24) | reach 1.7 m, radius 0.5 m, straight on | the same | 3 cm inside |
| `orne_riposte_3` | 77 | 26 to 31 | reach 1.4 m, radius 0.6 m, arc 90..-90, low (0.76 m) | the same | 9 cm inside |
| `orne_fan` | 91 | looses on 44 | five grains of salt in a 36° fan, 12 m/s | `palmL` | 0 cm |
| `orne_vanish` | 49 | gone on 28, then the thrust | up to 30 m | (none) | none |
| `orne_circle` | 82 | marks on 30, they burn 44 later | six circles of 1.2 m on a ring 2.8 to 3.2 m about you | (the sword's point) | none |
| `orne_flasks` | 102 | lobs on 46 | three flasks over 40°, pools of 1.3 m | `palmL` | 0 cm |
| `summon` | 81 | calls on 40 | the reanimated corpse | (`palmL`, the jar) | none |

His left hand goes to the satchel by way of a point before him (`simon_orne_arts.py` `to_bag`: forward first, then across the coat's
front to the flap at his right hip), and comes down from before him by way of a point at his side (`aside`): straight from one to
the other it passed through his thighs and his breast. The sword's cuts keep the fist before him and turn the trunk after the point
(`simon_orne_blows.py` `_low`), so the point lies within the hit sphere and the fist never crosses his body; the beat's end and the
lunge's end are held out from him (the lunge's end with the blade up behind his right shoulder, the low cut's start). The vanishing:
his left arm drawn up across his face as he turns in on himself, then out to his side and into the guard.

## Invented in the build (to the list above)

5. **The sword's turn in his fist**: a channel of its own (`sword`), so the point goes where each blow needs it.
6. **The salts as burning grains** (`orne_fan`'s look, `salts` in `data/shotForms.ts`, `render/shotShapesCast.ts`): a loose
   handful of eleven grey grains strung out along each flight, burning; his jars stay the leaden urns his other throws are drawn as.
7. **The coat's skirts laid out** behind his knelt heel, beside the knelt shin and over the forward knee as he goes down.
8. **The staging of every blow, rite and fall** as listed in the clips above.

## Proof (§13)

**The build** (`SELFHIT_JOBS=1 python3 -I tools/creatures/build.py simon_orne`): 14,000 / 6,800 / 3,000 triangles and the sword's 172
(23,792 over the three levels as written), 47 bones, 23 clips, the page a triangle's density 0.60 to 1.74 of the median (the hilt
pressed into the scabbard's mouth by a quarter, `_sheathed`, so its slivers keep their texels), no clip warning; the model
`public/creatures/models/simon_orne.s7m`, 1,887,780 bytes. **check.py**: clean, 84 checks; nothing inside on any clip (the deepest
touch 1.5 cm, `orne_vanish`, the left arm across the face; the coat pressed 3.1 cm at most, kneeling in `death`); the salts, the fan
and the flasks each leave the left palm 0 cm from where the simulation looses them. **hurt_bake**: 45 capsules, 17 clips, 5,148 keys,
48,846 bytes (`src/data/hurt/shapes/simon_orne.ts`).

Four sides and the two quarters beside the sprite, idle, by the moon (`creature_shots.mjs simon_orne turn`; the model at the left of
each frame, the sprite at the right): the low black brim, the pale shaven face, the long black coat to below the knee, the drawn
smallsword low before him and the satchel at his right hip:

![four sides under the moon](simon_orne_turn_moon.png)

By the lantern (`--light lantern`), the investigator in frame:

![four sides by the lantern](simon_orne_turn_lantern.png)

Nearer (a crop of the front, moon and lantern): the face a cold white under the brim, the eyes' light a point in it; the hands pale
at the cuffs:

![nearer, moon and lantern](simon_orne_close.png)

His blows at a frame they strike or loose on, the game's volumes drawn (`strike <move> --volumes`; red the blow's sphere, green the
capsules he is struck by): the salts, the thrust, the three ripostes, the salts flung in the fan, the vanishing, the circle's marks
and the flasks. The point is within each sphere; the jar, the grains and the flasks leave the left palm:

![his blows](simon_orne_strike.png)

His motions (`clip`): the walk from the left, `arrive` (reading over his open hand, then looking up), `phase` (the hand to the
satchel, the salts shaken into the palm) and `death` (down on his right knee, the point in the ground):

![walk, arrive, phase, death](simon_orne_acts.png)

**Looked at twice** (the turns and the nearer crop; then the blows and the motions): he reads as a gentleman of an old century,
spare and upright, never comic; the sword reads at the game's resolution as a thin bright line, the satchel as a dark lump at the
hip. Under the moon the brass of the hilt and the satchel's buckle catch a few warm pixels on the hands' side.

**What I could not judge**: whether the satchel at his right hip (where Tripo put it, not the sheet's left) reads wrong to the author;
whether the salts' eleven grains read as salts and not as sparks at a distance; how the coat's skirts swing in the game's cloth when
he kneels.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`simon_orne`, 2048 px a side), on one sheet of 2048 × 2096: 861 texels
to the metre where the baked page had 291. The few triangles that no cut could put right, 0.9 % of its surface, wear a picture sampled anew from the
original's own colours (`simon_orne_laid.jpg`). Cut along the picture's islands, its three levels have 21,123 / 9,042 / 3,952 triangles (they had 13,992 /
6,800 / 3,000); shape, bones, clips and hurt shapes are as they were. The file is 1,502 kB (was 1,887). What no generator made of it, 1 % of its surface, is
painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size and no further than
this (`tools/creatures/mends/simon_orne.py`): The generator closed the one eye of him upon a pink blank and left the other a smear of four pale blots. He that
was “Simon Orne” in Salem and has not aged since (The Case of Charles Dexter Ward) looks at whom he meets: under the lids that are there each eye has its
white, a cold grey iris and a light in it. He is to have a "pale white face, cold and composed" (docs/creature_models/simon_orne.md), and it came the pink of
a man in health, his hands a raw red: the pink is taken most of the way out of face, neck and hands, and no wrinkle, shade or gleam of them with it.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Of what his painter does only the smallsword is worn: blade, shell, bow and pommel a dull steel, the grip bound in dark cord. The dressing is told that the
sword is the repository's own (`HANDMADE` in `simon_orne_wear.py`), for his fist is closed about it, and it had taken the colour of the skin beside it. The two
pale marks the painter laid for eyes stood on and beneath the real ones, and are dropped; the eyeballs in his picture, and not the lids, are lit of themselves
so that they are found under the brim.

His face, neck and hands had kept the pink the generator gave them; since 2027-01-02 most of it is taken out, in the picture itself and by its hue alone, so that
he is pale as he was before, with every wrinkle and shade still there. He has no light of the eyes
in `src/data/eyeLights.ts`.
