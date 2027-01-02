# 87. Nasht and Kaman-Thah

[Phase 21 review](../CREATURE_REVIEWS.md#phase-21-decisions) · `nasht_kaman_thah` · ally · `ally` · built (Phase 21c, 2026-12-24)

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) opens with them. They
are “the bearded priests Nasht and Kaman-Thah, whose cavern-temple with its pillar of flame lies not far from the gates
of the waking world”. Carter “descended the seventy steps to the cavern of flame and talked of this design” to them.
“And the priests shook their pshent-bearing heads and vowed it would be the death of his soul.” They tell him “that not
only had no man ever been to unknown Kadath, but no man had ever suspected in what part of space it may lie”. Even an
army of ghouls would rather go the long way round than “pass the priests Nasht and Kaman-Thah in the cavern of flame”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Two priests, always named together | Two robed men side by side, one cream, one brown | **Keep both, in one file**, the cream one Nasht, the brown Kaman-Thah. |
| “Bearded” | Grey beards | Keep. Nasht’s long and white, Kaman-Thah’s short and iron-grey. |
| “Pshent-bearing heads” | Hoods | **The hoods go and each wears the pshent**, the double crown: the tall white bulb set in the red cap with its high back and its curl. |
| The “pillar of flame” | — | The pillar answers them. Its fire is what they strike with; they have no staff and no torch. |

## Body and motion

**H / R / aim** 2.160 / 0.480 / 1.296 m, the pshents’ 0.35 m included: two men of 1.8 m. 1,200 HP, 120 poise, damage 26,
speed 2.6 m/s, no blood. The capsule is one man wide; they stand shoulder to shoulder, half a step apart front to back,
each a little to his side of the middle, as the sprite has them. About 90 bones: two spines, four arms with hands, four
robe chains each, two beards, two pshents on their heads. Connect `nasht`, `kaman`, `palmNasht`, `palms`.

They are never in step. One listens while the other speaks; both shake their heads, one just after the other: that is
the idle, and it is the tale’s. They walk slowly, robes to the ground, hands in their sleeves, and take them out only to
work. The turn passes through both, the inner one first. The step (`nasht_step`) folds them into one upright tongue of
fire and opens them out of another. Neither falls alone: struck down, one kneels, the other kneels to him, and the flame
takes both.

Field note today: “priests of Ulthar's Temple of the Elder Ones, who know the way to the Onyx Castle and will say if
asked politely”. That is another temple (Atal’s, in Ulthar), and they say the opposite. Proposed: *Nasht and Kaman-Thah,
the bearded priests of the cavern of flame, at the foot of the seventy steps. They will tell you that no man knows where
unknown Kadath lies, and that to look for it will be the death of your soul.* Their spoken and recorded lines are not
touched.

The game’s figure for the talk (`render/npcFigures.ts`, a staff) goes when the model stands there.

## What they must not be taken for

- **Nyarlathotep** (§82): “crowned with a golden pshent that glowed with inherent light”. Phase 20 gives him the one lit
  double crown in the game, and it must stay the only one. The priests’ are cloth and leather, dull white and brick red,
  worn soft at the edge, never gold and never lit.
- **The Ancient Ones** (§78): mitres, pale swathings, no faces, sceptres. **’Umr at-Tawil** and **the High Priest**:
  covered. The priests’ faces are bare, brown, lined and kind.
- **The Daemon Pipers** (§79), the other two-in-one body, stand one behind the other. These stand side by side.

## Proposed §10 attacks

They strike with nothing in their hands and never close. Five attacks, no blow of the body and no chain: the written
exception, since they are priests, hold off at 5–10 m, and the tale gives them a fire and no weapon.

| Move and base | Frames W/A/R | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `nasht_flame` · projectile | 44/1/36 | 0.90 | `nasht` opens a hand and a tongue of the pillar’s flame goes from `palmNasht`, unhurried. |
| `nasht_pillar` · great_mark | 48/1/40 | 0.75 | `kaman` lifts both arms and a pillar of flame stands up where the enemy is. |
| `nasht_ward` · aoe_ring | 38/6/34 | 0.90 | They turn back to back and lower their hands, and a ring of low fire opens round them. For whatever has come too near. |
| `nasht_palms` · wind_push | 40/8/30 | 0.40 | Four palms come up together, `palms`, and what is before them is put gently back, as they would turn a dreamer round. |
| `nasht_step` · teleport | 24/1/22 | 0.00 | The flame takes them and sets them down behind the one they walk with, as today (`allyTrail.ts`). |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `nasht_ward` | 0–2.2 | 0.00 | 1.90 | 0.40 | 180° to −180° | — |
| `nasht_palms` | 0–3.3 | 2.00 | 1.00 | 0.60 | 45° to −45° | — |

The data’s own reach; the game scales it by `k`. `nasht_flame` picks 2.8–18, 10 m/s, radius 0.36; `nasht_pillar` picks
2.8–16, 1 mark under the target, radius 1.2, falling 44 frames after; `nasht_palms` picks 0–3.3, push 3 m; `nasht_step`
picks 6–30. `k` is 1.137. The mark look `flame` exists. `allyTrail.ts` asks for a move named `teleport`; it must ask for
a move whose base is, or they will no longer step after the investigator down the stairs (`tests/cavernPriests.test.ts`,
`tests/slumberRealm.test.ts`).

## Invented, fitting

Which is which, their ages and the cut of their robes. That the pillar’s fire obeys them. That they fight at all. That Nasht
is the younger, and how they catch and hold one another.

## Page and paint

Each man and the crown wear Tripo AI's own pictures (the last section). Undyed cream cloth and walnut brown wool, hems singed;
one brown skin for both, white beard and iron-grey, crowns of brick red and dull white. Two Tripo bodies and one pshent, laid
twice.

Studied for the crown: the [drawing](https://en.wikipedia.org/wiki/Pschent) of the pshent’s two parts, and the granite
head of Amenhotep III there, for how it sits on a brow.

## Tripo

Six generations settled and a seventh refused: text to model, family `hd`, `v3.5-20261108`, textured, unrigged; each prompt sent
exactly as it stands here. Two men and one crown, laid twice.

**Nasht, built: `s21c-nasht-a2-20261224`**, task `01a2a91d-5812-7101-a451-d741847268a4`, model
`01a2a91e-ce91-769e-bc58-4e441f6b531d`: lean, brown, lined and kind, the long white beard, the cream robe.

> A rigging reference model of one very old, gentle, learned man of ancient Egypt, full figure, standing upright,
> facing straight ahead, perfectly left-right symmetric. He is tall and thin with narrow sloping shoulders, about
> seven and a half heads high. His skin is dark brown, dry and deeply lined; his face is long and hollow-cheeked with
> a high domed brow, heavy sad eyelids, thin raised white eyebrows, a long narrow nose and a calm, kind, sorrowful
> look; mouth closed. A long soft white beard, thin and wavy, falls to the middle of his breast. His head is
> completely shaved and bare. He wears one simple ancient collarless tunic-robe of heavy undyed cream wool with a
> plain round neck opening close to the throat, falling straight and loose in long vertical folds from the shoulders
> to the ground, a narrow plain cloth sash at the waist, the hem scorched brown; wide straight sleeves to the wrist.
> His arms are lowered, slanting down and out from the shoulders at forty-five degrees, hands level with his hips and
> clear of the robe, bare thin old brown hands open and relaxed with four separate fingers and a thumb, palms facing
> his thighs. Bare brown toes in plain sandals show under the hem. Grim realistic, sculptural, quiet dignity. Nothing
> in his hands, nothing on his head, no base.

Negative prompt: `hood, cowl, monk, friar, wizard, collar, shawl, scarf, cape, open coat, hat, crown, turban, headscarf, hair on top, angry, frowning, scowl, fierce, muscular, broad shoulders, young, pale skin, european, staff, stick, torch, book, jewellery, necklace, rings, gold, embroidery, pattern, armour, buckle, short robe, bare legs, raised arms, arms straight out, T-pose, palms up, hands in sleeves, folded hands, praying, closed fists, arms touching body, head turned, twisted, walking, open mouth, glowing eyes, two people, stone base, pedestal, stand, cartoon, cute, toy`

**Kaman-Thah, built: `s21c-kaman-a2-20261224`**, task `01a2a91d-5bac-705f-8d72-35b914e876eb`, model
`01a2a91f-b1f4-7b8e-b5f7-0de493475b62`: two of him came side by side; the one on the left is used. He came pale, and his robe a
violet black (see the page, below).

> A rigging reference model of one stout, gentle, elderly learned man of ancient Egypt, full figure, standing upright,
> facing straight ahead, perfectly left-right symmetric. He is heavy and round, with a full belly and thick round
> shoulders, about seven heads high. His skin is dark brown and weathered; his face is broad and full-cheeked with a
> wide forehead, soft heavy eyelids, raised grey eyebrows, a broad nose, deep smile lines and a calm, kind, patient
> look; mouth closed. A short full iron-grey beard, curly and close to the jaw. His head is completely shaved and
> bare. He wears one simple ancient collarless tunic-robe of heavy dark walnut-brown wool with a plain round neck
> opening close to the throat, falling straight and loose in long vertical folds from the shoulders to the ground, a
> narrow plain dark cloth sash at the waist, the hem scorched black; wide straight sleeves to the wrist. His arms are
> lowered, slanting down and out from the shoulders at forty-five degrees, hands level with his hips and clear of the
> robe, bare broad brown hands open and relaxed with four separate fingers and a thumb, palms facing his thighs. Bare
> brown toes in plain sandals show under the hem. Grim realistic, sculptural, quiet dignity. Nothing in his hands,
> nothing on his head, no base.

Negative prompt: `hood, cowl, monk, friar, wizard, dwarf, collar, shawl, scarf, cape, open coat, hat, crown, turban, headscarf, hair on top, long beard, white beard, angry, frowning, scowl, fierce, muscular, young, pale skin, european, staff, stick, torch, book, jewellery, necklace, rosary, rings, gold, embroidery, pattern, armour, buckle, short robe, bare legs, raised arms, arms straight out, T-pose, palms up, hands in sleeves, folded hands, praying, closed fists, arms touching body, head turned, twisted, walking, open mouth, glowing eyes, two people, stone base, pedestal, stand, cartoon, cute, toy`

**The pshent, built of two: `s21c-pshent-p1-20261224`**, task `01a2a919-8060-7ead-b806-f3f136ac65a1`, model
`01a2a91a-e9b9-7c77-b901-4339e1eaaa1b`: the cap and the bulb.

> One ancient Egyptian double crown, the pshent, on its own, whole and empty, standing upright, seen as a museum
> piece, left-right symmetric, its front facing straight ahead. The outer part is the red crown of the north: a close
> round cap that would sit low on the brow and cover the back of the head, flat-topped and flaring slightly outward,
> with one tall flat narrow panel rising straight up at the back, and one thin stiff curl springing forward and up
> from the front, rolled at its tip like a fern. Set inside it stands the white crown of the south: one tall smooth
> bulging cone like a skittle, narrowing upward to a small round knob at the top. The cap and its back panel are dull
> brick-red painted leather, cracked and rubbed pale at the edges; the tall bulb is dull off-white stiffened linen,
> stained and yellowed with age. Matt, worn, plain, old. A single isolated object. Realistic, not cartoon. No head
> under it and nothing beneath it.

Negative prompt: `head, face, person, mannequin, bust, statue, gold, metal, shiny, polished, jewels, cobra, snake, uraeus, vulture, feathers, horns, sun disc, ankh, hieroglyphs, stripes, nemes headdress, blue, glowing, strap, chin strap, beard, stand, stone base, pedestal, cushion, cartoon, cute, toy`

**and `s21c-pshent-p2-20261224`**, task `01a2a91d-5f15-7e5d-ad99-ca6f34a213ce`, model
`01a2a91f-6980-73bf-aada-fa17d877ec0f`: the cap’s high back, which the first take did not have.

> A single empty hollow hat, an ancient ceremonial cap made of two pieces, one set inside the other, resting level by
> itself, left-right symmetric, its front facing straight ahead. The outer piece is a short round drum-shaped cap of
> dull brick-red painted leather, open underneath like an upturned bowl, its flat rim flaring slightly outward at the
> top; at the back of the drum one tall flat narrow red leather panel stands straight up, three times as high as the
> drum; at the front one thin stiff reed-like curl of the same leather springs forward and up and rolls into a small
> spiral at its tip. From the middle of the drum rises the inner piece, a tall smooth plump bulb of dull off-white
> stiffened linen, shaped like a bowling pin, narrowing to a small rounded knob, a little taller than the red back
> panel. The leather is cracked and rubbed pale at the edges, the linen stained and yellowed with age. Matt, plain,
> worn, old. Realistic. One object only, nothing under it, nothing inside it.

Negative prompt: `head, face, eyes, ears, nose, neck, person, mannequin, bust, statue, sculpture of a man, beard, chin, gold, metal, shiny, jewels, cobra, snake, vulture, feathers, horns, sun disc, ankh, hieroglyphs, stripes, blue, glowing, strap, ribbon, belt, stand, stone base, pedestal, cushion, cartoon, cute, toy`

**Refused before it was made: `s21c-pshent-p3-20261224`**, for want of credits on the service: a last try for the thin curl in
front, which neither take had. **So the crowns have no curl.**

> An empty Egyptian pshent, the double crown of Upper and Lower Egypt, as a separate theatre costume piece, hollow,
> with an open round hole underneath where a wearer's head would go. Left-right symmetric, facing straight ahead. The
> red crown wraps around the white crown and fits it closely with no gap: a smooth deep cap that slopes outward as it
> rises from the brow band to a flat upper edge at the front and sides, and at the back rises in one piece into a tall
> narrow upright spire, straight and flat, nearly as high as the white crown. Out of it swells the white crown, a tall
> smooth egg-shaped bulb, widest just above the red edge and tapering in one long curve to a small rounded knob. A
> thin curl springs from the foot of the white bulb in front, slants forward and upward, and rolls into a small
> spiral. The red is dull brick-brown painted leather with a fine dry crackle, worn pale along its edges; the white is
> dull ivory linen, yellowed and stained. Matt, plain, very old. Realistic museum replica. Only the crown.

Negative prompt: `head, face, eyes, ears, nose, mouth, neck, person, pharaoh, mannequin, bust, statue, beard, chin strap, bucket, box, bowling pin, bottle, gap between the parts, bright red, glossy, wrinkled, crumpled, gold, metal, jewels, cobra, snake, vulture, feathers, horns, sun disc, ankh, hieroglyphs, stripes, blue, glowing, ribbon, stand, stone base, pedestal, cushion, cartoon, cute, toy`

**Not used: `s21c-nasht-a1-20261224`**, task `01a2a919-7cb0-7b9d-bf97-dfe64ebb258a`, model
`01a2a91a-ed09-721a-880c-9edfe98b18f4`: a stern, broad wizard.

> A rigging reference model of one old bearded priest of a cavern temple in a dream, full figure, standing upright in
> a neutral A-pose, facing straight ahead, perfectly left-right symmetric. A tall lean man of seventy, about seven and
> a half heads high, with a lined, weathered brown face, kind and grave, deep-set dark eyes under white brows, a
> straight nose, mouth closed, and a long full white beard that hangs down over his breast in the middle. His bald
> head is bare. He wears one long plain robe of heavy undyed cream wool with a coarse weave, falling in long soft
> vertical folds from the shoulders straight to the ground, gathered by a plain narrow cord at the waist, its hem a
> little singed and brown; long wide sleeves, open at the wrists. Both arms are held out at forty-five degrees well
> away from the robe, the sleeves hanging clear of the body, and end in bare old brown hands, open and relaxed, four
> separate fingers and a thumb each, palms facing inward. The toes of plain leather sandals show under the hem. Grim
> realistic, sculptural, dignified, not cartoon. Nothing in his hands, nothing on his head, no base.

Negative prompt: `hood, hat, crown, turban, headscarf, hair on top, staff, stick, torch, book, scroll, jewellery, necklace, rings, gold, embroidery, pattern, cape, cloak, armour, belt buckle, short robe, bare legs, hands in sleeves, folded hands, praying hands, closed fists, arms touching body, arms straight out, T-pose, head turned, twisted, walking, sitting, open mouth, smile, wizard, santa claus, glowing eyes, wings, two people, thin sticks, stone base, pedestal, stand, cartoon, cute, toy`

**Not used: `s21c-kaman-a1-20261224`**, task `01a2a919-b298-7525-bc3e-30c3994edd39`, model
`01a2a91b-3ac5-7393-952b-7aff9ae5cfa0`: a pale Western friar, stern.

> A rigging reference model of one bearded priest of a cavern temple in a dream, full figure, standing upright in a
> neutral A-pose, facing straight ahead, perfectly left-right symmetric. A stout, broad, thickset man of sixty, about
> seven heads high, with a round belly under his robe, a broad, lined, weathered dark brown face, grave and patient,
> heavy iron-grey brows over dark eyes, a strong broad nose, mouth closed, and a short thick square-cut iron-grey
> beard close to the jaw. His bald head is bare. He wears one long plain robe of heavy walnut-brown wool with a coarse
> weave, falling in long soft vertical folds from the shoulders straight to the ground, tied by a plain dark cord at
> the waist, its hem singed darker; long wide sleeves, open at the wrists. Both arms are held out at forty-five
> degrees well away from the robe, the sleeves hanging clear of the body, and end in bare broad brown hands, open and
> relaxed, four separate fingers and a thumb each, palms facing inward. The toes of plain leather sandals show under
> the hem. Grim realistic, sculptural, dignified, not cartoon. Nothing in his hands, nothing on his head, no base.

Negative prompt: `hood, hat, crown, turban, headscarf, hair on top, long beard, white beard, staff, stick, torch, book, scroll, jewellery, necklace, rosary, crucifix, rings, gold, embroidery, pattern, cape, cloak, armour, belt buckle, short robe, bare legs, hands in sleeves, folded hands, praying hands, closed fists, arms touching body, arms straight out, T-pose, head turned, twisted, walking, sitting, open mouth, smile, wizard, dwarf, friar, glowing eyes, wings, two people, thin sticks, stone base, pedestal, stand, cartoon, cute, toy`

## Built (Phase 21c, 2026-12-24)

Drawn under `?models` and `?spawn=nasht_kaman_thah`: 4,996 / 2,496 / 1,148 triangles, one 256 px page, 108 bones, 15 clips, 669 kB. The skeleton, weights and clips are this repository’s
(`tools/creatures/creatures/nasht_kaman_thah*.py`, `priests_*.py`).

- **Two men, each solved by himself** (`priests_rig.py`): each has his own frame, spine, arms, hands and robe, and his feet
  stay on the ground where they were set however he turns.
- **The bodies.** Tripo hung their sleeves against their robes and their beards on their breasts: both are parted, so an arm
  can leave the robe and a head can shake. Their skirts are hollowed, let down to the ground, and hang as cloth in the game;
  the sandalled feet are pieces of their own.
- **The page is Tripo’s own textures**, baked with every highlight. Laid over them: the dark painted between sleeve and robe
  takes the cloth beside it; Kaman-Thah’s skin is brought to Nasht’s brown, one people and one temple, and his robe to walnut;
  the two takes of the crown are one red; the whites are let down as a whole, or the moon burnt them out. Never gold, never lit.
  (Since 2026-12-28 nothing is baked and the whites are as they came: the last section.)
- **How they move.** Nasht speaks and Kaman-Thah nods; both shake their heads, the elder a little after; then Kaman-Thah
  speaks. They walk with their hands in their sleeves and take them out only to work, and put them back. Struck, the one who was
  not struck looks to the other; rocked, Nasht catches Kaman-Thah under the arm.
- **Their end.** Nasht’s knees go; Kaman-Thah turns, kneels to him and takes hold of him; and the flame takes both.

What is not as the paper had it: the four palms are picked from 0 to 3.3 m, where the blow comes to, not 4; the flame of their step
is the game’s own fire and not a shape of theirs; there is no curl on the crowns; and they have 108 bones, not 90. The game’s
figure for the talk keeps its staff until the model stands there.

## Proof pictures (photographed in the running game)

- [nasht_kaman_thah_turn.png](nasht_kaman_thah_turn.png): their four sides by moon and by lantern, and beside their sprite
- [nasht_kaman_thah_clips.png](nasht_kaman_thah_clips.png): speaking, shaking their heads, walking, struck, rocked, dying
- [nasht_kaman_thah_blows.png](nasht_kaman_thah_blows.png): the five blows at the frames they strike

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`nasht_1536` (1536 px), `kaman`, `pshent1_640` (640 px),
`pshent2_896` (896 px); 2048 px a side where nothing else is said), on one sheet of 2432 × 3584: 643 texels to the metre where the baked page had 62. The few
triangles that no cut could put right, 10 % of its surface, wear a picture sampled anew from the originals' own colours (`nasht_kaman_thah_laid.jpg`). Cut
along the pictures' islands, its three levels have 15,356 / 6,616 / 3,242 triangles (they had 4,996 / 2,496 / 1,148); shape, bones, clips and hurt shapes are
as they were. The file is 1,464 kB (was 669). Put right on the generator's own picture, at its full size and no further than this
(`tools/creatures/mends/nasht_kaman_thah.py`): His linen robe is one cream all round, but for its singed hem: under both arms, and behind his beard, stood a
black and ragged blotch like a burn. His face, his hands and his feet as brown as the other's, every line of them kept; his habit let up out of the black to a
brown, its folds as they came. “their pshent-bearing heads”: the high back of the crown in the cap's own red, not a crimson beside it.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing on either man is painted in code now: what the painter had laid over the old page is done on the pictures. The whites of wool, beards and crowns are no
longer let down; how brightly a body in its generator's picture takes the moon and the lantern is held for all of them in one place (`PICTURE_LIGHT` in
`src/data/creatureFx.ts`).

One mend more than the paragraph above says: the plain shins Nasht's feet stand on wore the shadow under his hem, all but black, and where a step or a stagger
pushed one through the linen it stood there as a black slit. Above the hem they are of the linen's colour (`_shins` in `mends/nasht_kaman_thah.py`).

Seen and left: in a step and in the stagger a shin still goes through his robe, a soft grey patch on it. That is a fault of the movement, of leg and cloth, and
not of the picture.
