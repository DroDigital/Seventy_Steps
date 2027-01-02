# 65. The Great Ones

[Phase 16 attack review](../CREATURE_REVIEWS.md#65-the-great-ones) · `great_ones` · great old one · built (Phase 16d)

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx): the carven face on Ngranek
shows “those long narrow eyes and long-lobed ears, and that thin nose and pointed chin, all spoke of a race that is not of men
but of gods”; “Stern and terrible shone that face that the sunset lit with fire.” Carter expects “an august circle of crowned
and haloed beings with narrow eyes, long-lobed ears, thin nose, and pointed chin”. They are “testy and capricious”, and the
“mild gods”. In [The Other Gods](https://www.hplovecraft.com/writings/texts/fiction/og.aspx) “the gods of earth visit
Hatheg-Kla in their ships of cloud, casting pale vapours over the slopes as they dance reminiscently on the summit”; Barzai
would “see the dancing forms of the gods that leap and howl in the moonlight”, until “upon the moon hath sunk an eclipse
foretold in no books”, and he cries “Merciful gods of earth, I am falling into the sky!”

| The tale says | The sprite says | The model does |
|---|---|---|
| Long narrow eyes, long-lobed ears, thin nose, pointed chin | One tall thin robed figure, gesturing. Frames 2335, 2352, 2346, 2352m, 2342, 2343. | Keep the one tall slim robed figure. The face is Ngranek’s: long narrow eyes, long-lobed ears, thin nose, pointed chin, stern (a head of its own from Tripo). |
| Crowned and haloed | Antler-like horns | A crown, not horns (decision 8). The halo is a thin ring behind the head, a rigid part with no light of its own. |
| They dance, leap and howl; ships of cloud; pale vapours | — | A dancer’s body: long limbs, the gown swinging. Cloud gathers at the hem when it is gone in it, and where it comes out. |

## Body, contact and motion

**H / R / aim** 4.219 / 0.600 / 2.850 m, `reachOf` 4.75, `k` 2.50. 4,650 HP, 1,200 poise, damage 56, speed 3.4 m/s, aura
4, sanity damage 10. A tall human rig with long arms, the gown on the garment’s eight columns, the mantle, the sash and the hair on chains, and
the crown and the halo on the head. It moves as a dance: weight on the toes, turns that carry through. The stamp falls
under the ball of its right foot, the reap under its right palm and fingers, the fall out of the cloud under the ball of
its left foot; `greatones_stamp` (4.0 m) and `greatones_reap` (4.5 m) reached past 2.5 m from a 0.6 m body, and the reshapes
in §65 brought them to the limbs. The turn is a dancer’s pivot. On a killing blow it chips
(`gore.ts`: chip, dust), as carved stone does.

## Shots and phases

- `cutscenesDeep.ts` gives 3.2 / 2.8 / 2.4 s. The gold fade at 0.1 s is the sunset on the face of Ngranek; the 0.6 s bell
  and motes; at 3.2 s the face in the close shot, stern and lit; named at 5.7 s.
- Its act (`arrive`) begins with the scene: it has been dancing already.
- At 50% `hidden_platforms` (“I am falling into the sky”). No second body: `phase`, below, and what both phases play made
  twice.
- `bossDeathsDeep.ts` sets them into grey stone, raises them 0.3 m, and a cloud stream carries them back to Kadath: their
  ship of cloud. Kept; the stone now takes it from the feet up (`sets`), and it is borne up as it goes (`death`).

## Invented, fitting

The mild gods of the tale never fight a man; the fight is the game’s. The leap, the dance, the cloud, the eclipse’s terror
in the sky and the stern face are the tales’, made blows. One figure stands for the “august circle” the game names; the
crown and halo are what Carter expected to see, and the tale does not say otherwise.

## Page and paint

The 1024 px page goes to the face first: smooth pale stone-grey skin with a warm cast, the long narrow eyes dark and unlit,
the long lobes of the ears. The gown a pale grey-white, going to a dusk violet at its hem (the sprite’s); the girdle and the
sash ochre (the sprite’s); a gold edge at the neck and the hem and an armlet on each arm; the crown and the halo’s ring
dull gold; the hair all but black.

## Reference synthesis (2026-12-22, Phase 16d)

About 700 candidates from DeviantArt, ArtStation and the Metropolitan Museum's open collection were looked at (kept in the
scratchpad, never committed). They are of three kinds. **The carven face on Ngranek, sixteen hands**: I2ebis (a smooth pale
face in a hollow like a hood, at sunset), Vasily Ermolaev (long and narrow in misty crags), shanarah, Artem Astaroth (a pale
hooded figure before a carved stone ring), Luigi Castellani, ITM-FFF, ArreumBastarum (sunset fire on it, the crags standing
over it like a crown), hellkitten0 (a long planed face with crags about the head), dark-precipice, jerrykimbro, MentalAbyss
(in profile, locks of rock falling from the brow), TikiFreaky (red in the sunset, a very long lobe, long narrow eyes), Y2KNW,
tekelili (blue, pointed, the lobes stretched to rings), OttoB63 (seen from below, haughty) and Darkalia. **The gods
themselves, six hands**: DiabloKrom's Nath-Horthath, Tamash, Zo-Kalar and Lobon (black hair, pale stern faces, a tall crown of
silver branches before a gold ring), Tillinghast23's Nath-Horthath (long narrow eyes, a thin nose), RyugaBoumera's Karakal
(whirling, an arm flung out), Astanael (a robed figure in a hoop of light), VonStreff and OliverInk (thin giants leaning over
Kadath in the storm). **How such a one would dance, old work by unknown sculptors**: the Met's marble maenads (pleated gowns
whirling about the legs, on the toes, a head thrown down), a Roman stucco panel (a figure in flight, its mantle streaming),
and archaic Greek maidens (close straight pleats, a fixed look). Left out: pieces marked as made by AI, saints and Buddhas as
such, elves, lettered covers.

The face is well drawn; the dancer hardly at all, so for the body the tale's words lead. The design keeps:

- **The face of Ngranek.** Long and narrow, a high smooth brow, "long narrow eyes", "thin nose", "pointed chin", "long-lobed ears",
  "carved and polished", "haughty and majestic". It hardly changes while the body dances; that is what frightens.
- **The crown.** Not a jeweller's: a ring of tall, thin, uneven spires, as the crags stand over the face (ArreumBastarum, hellkitten0,
  DiabloKrom), in dull gold. At a distance it keeps the outline of the sprite's horns.
- **The halo.** One thin ring of the same gold standing behind the head, with no light of its own.
- **The dancer.** Four metres tall and very thin, long bare arms, long hands and feet, always on the toes; a gown of close pleats
  girdled high with an ochre sash (the sprite's), closed all round, that swings and flares as a dancer's does (the maenads); a light
  mantle from the shoulders (the sprite's small one, grown), frayed at the end like cloud; long dark hair, so that with its ring it
  reads as no saint and no Buddha.
- **"I am falling into the sky!"** At half its life the floor goes and everything it wears begins to fall upward: mantle, sash and
  hair stream over its head, the gown bells, its toes hang down and hardly touch, and the mild face "grown stern". It stays so.

## Tripo

Seven generations and two rigs, all settled, and one refused: text to model, family `hd`, `v3.5-20261108`, textured; each
prompt drawn from the synthesis above and sent exactly as it stands here. Two of the five tries a body may have, two of the
three a part may have for the head, one for each other part.

**Built, the gowned body: `s16d-great_one-a1-20261222`**, task `01a29e35-1760-76aa-83c3-47631b53b659`, model
`01a29e36-c1b7-715f-8fe7-c38ad27c39f0`; rigged by Tripo as a biped, task `01a29e3a-3cb7-7c32-897a-c8bb461081ef`, model
`01a29e3e-2f21-7ad8-9eb8-a4e4519d6f1a` (78 bones), GLB export `01a29e3e-5b22-7152-be39-075f37a4f456` (1,097,268 triangles).
The trunk, the arms, the hands and the skirt are its own; its head, which had six more faces round the back of it, was taken
off.

> One of the Great Ones, the gods of earth in H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", full body, standing
> upright, symmetric, facing front. An unearthly, immensely tall and extremely slender god-like dancer, neither man nor
> woman, ten heads tall, with a very long neck, narrow sloping shoulders, very long thin bare arms held a little away
> from the body, elbows slightly bent, and long slender open hands with long separate fingers. Dressed in one long
> sleeveless gown of fine, close, straight vertical pleats like the gown of an archaic Greek marble maiden, girdled high
> under the breast with a broad plain sash, the skirt falling closed all round, narrow, straight and full-length to the
> ankles, with a thin plain border at the hem. Long bare feet below the hem, side by side, a little apart. The head is
> small, long and narrow, a stern, haughty, beardless face like polished carved stone, a high smooth brow, long narrow
> dark eyes, a long thin nose, a small closed mouth, a pointed chin, the hair drawn smooth back from the brow and bound
> close to the skull. Skin smooth pale grey like stone, with a warm cast; the gown pale grey-white, its border a faint
> dull gold, the sash dull ochre gold. Majestic, uncanny, frightening. Realistic, gothic dark fantasy. No crown, no
> cloak, no base.

Negative prompt: `crown, halo, horns, wings, staff, weapon, book, cloak, cape, mantle, veil, hood, sleeves, open skirt, slit skirt, train, belt buckle, armour, jewellery, necklace, beard, long loose hair, topknot, bun, pointed ears, glow, glowing eyes, hands together, praying, crossed arms, fists, legs apart, shoes, sandals, high heels, large breasts, muscular, short, chibi, cartoon, pedestal, base, plinth`

**Built, the legs: the second body, in a tunic: `s16d-great_one-a2-20261222`**, task `01a29e35-c17a-74e3-8872-a9441fb3a85e`,
model `01a29e37-200c-700f-9da3-25b7d9cbf4aa`; rigged, task `01a29e3a-3f55-73a6-9192-865578b5944e`, model
`01a29e3d-97e9-735d-84c0-0ec9efaed6c1` (78 bones), GLB export `01a29e3d-ccb7-7881-986b-7c72a2f981b2` (934,716 triangles).
Only its wrapped shins and its bare feet, on their balls as a dancer stands, are worn, under the gown.

> A statue of an unearthly, immensely tall and extremely slender god-like dancer, full body, standing upright,
> symmetric, facing front, ten heads tall. Fully dressed in a plain, modest, long-waisted tunic of fine, close, straight
> vertical pleats that reaches down to just above the knees, closed all round, high at the neck, girdled high under the
> breast with a broad plain sash; below it long slender legs wrapped closely from the knee to the ankle in narrow bands
> of the same pale cloth, standing straight and well apart from each other, and long, narrow, high-arched feet with long
> separate toes pointing forward. Narrow sloping shoulders, a very long neck, very long thin arms held a little away
> from the body, elbows slightly bent, long slender open hands with long separate fingers. A small, long, narrow head
> with a stern, beardless face like polished carved stone, long narrow dark eyes, a long thin nose, a pointed chin, the
> hair bound close to the skull. Skin smooth pale grey like stone, the cloth pale grey-white, the sash dull ochre gold.
> Majestic, uncanny. Realistic, gothic dark fantasy. No crown, no cloak, no base.

Negative prompt: `crown, halo, horns, wings, staff, weapon, book, cloak, cape, mantle, veil, hood, sleeves, long skirt, train, armour, jewellery, necklace, beard, long loose hair, topknot, bun, pointed ears, glow, glowing eyes, hands together, crossed arms, fists, legs together, trousers, boots, shoes, sandals, high heels, muscular, short, chibi, cartoon, pedestal, base, plinth`

**Built, the head: the face of Ngranek: `s16d-great_one-head-p2-20261222`**, task `01a29e3a-3868-7379-b614-fb711b535f1d`,
model `01a29e3b-e36d-7528-aadd-5da6470b213e`, GLB export `01a29e3c-9b90-7347-b41a-2b45fc50e4e2`, not rigged (1,389,304
triangles). Its long ears came with it, so that no ear was made apart; its neck, far too long, was cut and drawn again.

> Only the head and long slender neck of an ancient stone statue of a stern god, the neck cut off flat at its base, no
> shoulders. A long, narrow, gaunt, elegant human-shaped face, neither man's nor woman's, in natural proportion from
> brow to chin, carved and polished: a high smooth brow, straight severe brows, long, very narrow, slightly slanting
> eyes, open and entirely black like slits of onyx with clean carved lids, a long thin straight nose, high sharp
> cheekbones, hollow cheeks, a small thin-lipped closed mouth turned a little down at the corners, and a small, narrow,
> finely pointed chin close under the mouth. Both ears are bare and fully visible, set flat to the head, each with an
> extremely long, narrow, hanging ear-lobe that reaches down level with the chin. Long, straight, heavy, dusky
> grey-black hair, parted by the ears, combed back smooth from the brow, lying entirely BEHIND the ears and falling
> straight down the back of the head and neck in long separate locks. Skin smooth pale grey polished stone with a faint
> warm cast. Symmetrical, facing straight forward, level gaze. Haughty, majestic, ageless, inhuman, frightening.
> Realistic, high detail.

Negative prompt: `long chin, huge chin, beard, spike, beak, cone, goatee, hair in front of the ears, hair over the ears, hidden ears, hair over the shoulders, smile, crown, halo, horns, veil, hood, helmet, topknot, bun, curls, bald, moustache, round face, wide eyes, white eyes, iris, glowing eyes, closed eyes, pointed ears, elf ears, earrings, jewellery, dot on the forehead, third eye, wrinkles, cracks, extra faces, shoulders, chest, collar, clothes, pedestal, bust base, plinth, cartoon, anime, young girl`

**Built, the crown: `s16d-great_one-crown-p1-20261222`**, task `01a29e35-6d0f-78b3-a64f-adf1f08ede97`, model
`01a29e37-7b55-72a4-84d1-9d68345ecde5`, GLB export `01a29e3a-43b8-7b66-9fbe-767d1cfbe8d8`.

> One tall ancient crown standing upright, empty, of dull dark old gold: a plain narrow round band at the bottom, open
> through the middle like a ring, and rising from it all the way round eleven tall, thin, separate spires, sharp and
> uneven like the crags of a mountain, some twice as tall as others, the tallest at the front and the back, each a
> little faceted like rough-hewn rock, leaning very slightly outward. No jewels, no cap, no lining. Worn, tarnished,
> majestic, a little frightening. Nothing else, no head, no cushion, no base. Realistic.

Negative prompt: `jewels, gems, pearls, velvet, cap, lining, cross, fleur-de-lis, leaves, curls, head, skull, person, cushion, stand, pedestal, base, glow, silver, bright yellow, cartoon`

**Built, the halo: `s16d-great_one-halo-p1-20261222`**, task `01a29e35-7091-7e93-9bd1-f6ef7bffd05f`, model
`01a29e36-a6ab-7892-aa4f-abd58bc4838f`, GLB export `01a29e3a-4574-7b2d-9414-f228caf3250d`.

> One single large, thin, flat circular ring, standing upright on its edge and seen from the front as a perfect circle,
> completely open and empty in the middle, like the halo behind the head of a god in an old carving. The band of the
> ring is narrow and flat, about a twentieth of the ring's width, of dull, dark, old hammered gold, with a faint worn
> line of small cut marks running round its front face. Rigid metal, tarnished. Nothing else: no figure, no head, no
> rays, no spokes, no stand, no base. Realistic.

Negative prompt: `disc, plate, filled centre, spokes, rays, sun, wheel, crown, wreath, laurel, jewels, finger ring, chain, stand, pedestal, base, glow, light, neon, person, head, cartoon`

**Built, the mantle and the ends of the sash: `s16d-great_one-mantle-p1-20261222`**, task
`01a29e35-7416-7129-ae93-8f725afe149b`, model `01a29e38-0692-7596-8fbf-736a5d289530`, GLB export
`01a29e3a-471c-72a7-8d79-f727d20abdb5`. It came closed all round and with sleeves: its back half, with the torn lower end,
is the mantle; two torn strips of its front are the sash's ends.

> One long, light, empty mantle of fine pale cloth hanging by itself in the air as if from two shoulders, with nobody
> inside: a plain cloak worn only on the back, narrow and gathered in small folds along its top edge, falling straight
> down in long soft vertical folds and slowly widening toward the bottom, about three times as long as it is wide, open
> at the front, slightly curved round the back of an unseen wearer. The lower end is worn thin and torn into long, soft,
> uneven, tapering rags like the trailing edge of a cloud. Pale grey-white cloth with a faint cold cast, thin, no
> pattern. Nothing else: no person, no hood, no collar, no clasp, no hanger, no stand, no base. Realistic.

Negative prompt: `person, body, head, hood, collar, sleeves, dress, robe, belt, clasp, brooch, hanger, mannequin, stand, base, pattern, fur, feathers, wings, red, blue, black, ghost, cartoon, closed front`

**Set aside, the first head: `s16d-great_one-head-p1-20261222`**, task `01a29e35-1b01-7833-8f50-322701dc237c`, model
`01a29e37-67da-7244-929e-ad4a06b3bdbc`: the chin a long spike down to the collar, the ears hidden in the hair.

> Only the head and long neck, the neck cut off flat at its base, no shoulders: the head of a god of earth, the same
> face that is carved on Mount Ngranek in H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", as if living stone. A
> very long, narrow, hollow-cheeked face, neither man's nor woman's, carved and polished, stern, haughty, majestic and
> terrible. A high, smooth, sloping brow; straight severe brows; long, very narrow, slanting eyes, open and entirely
> dark, like slits of black onyx, with clean carved lids and no white; a long, thin, straight nose with narrow nostrils;
> high sharp cheekbones; a small thin-lipped closed mouth turned a little down at the corners; a long pointed chin, with
> no beard. Ears set close to the head with extremely long, thick, hanging lobes that reach down to the line of the jaw.
> Long, straight, heavy, dusky grey-black hair, combed back smooth from the brow behind the ears and falling straight
> down the back of the head and neck in long separate locks like folds of rock. Skin smooth pale grey stone with a faint
> warm cast. Symmetrical, facing straight forward, level gaze. Beautiful, ageless, inhuman, frightening. Realistic, dark
> fantasy, high detail.

Negative prompt: `smile, crown, halo, horns, veil, hood, helmet, topknot, bun, curls, snail curls, bald, beard, moustache, round face, wide eyes, white eyes, iris, glowing eyes, closed eyes, pointed ears, elf ears, earrings, jewellery, dot on the forehead, third eye, wrinkles, cracks, shoulders, chest, collar, clothes, pedestal, bust base, plinth, cartoon, anime, young girl`

**Refused by Tripo: `s16d-great_one-legs-p1-20261222`.** Asked for the lower half of the dancer alone, legs and feet cut off
at the waist, its content check turned the prompt down (`moderation_rejected`) and nothing was made. It was dropped, not
reworded and not sent again: the legs are the second body's.

## Built (Phase 16d, 2026-12-22)

Built and drawn under `?models` and `?spawn=great_ones`: the horror's budget (13,510 / 6,799 / 3,000 triangles, one page of
1024 px, 105 texels to the metre over the whole of it, most of them on the face and the hands), 131 bones, 33 clips (3,802
frames), five shapes of the face, 2.8 MB. Six Tripo pieces, above, are made one here; how they are cut, laid and joined, and
the skeleton, weights, clips and paint, are this repository's (`great_ones.py` the tables and the rig, `_body`, `_cloth`,
`_hair`, `_regalia` and `_shells` the joining, `_hands`, `_mouth`, `_face` what is drawn again and what moves in it, `_skin`
the weights, `_air` what hangs and streams, `_feet` how it stands, `_charts` and `_paint` its page, `_ways` how it is keyed,
`_clips` the life, `_blows` the blows, `_fall` its wounds, its coming, its change and its end).

- **The body** (`great_ones_body.py`). The gowned dancer (`a1`) gives the trunk, the bare arms with their armlets and the
  hands; the barefoot one (`a2`) the wrapped shins and the feet, under the gown; the face of Ngranek (`head-p2`) is set on in
  place of the dancer's own, its long neck shortened and the throat drawn again into the breast without a seam. The breast is
  flattened to a dancer's, neither man's nor woman's; the forearms and the hands are longer than a man's. It stands 4.2 m to
  the top of its hair and 4.8 m to the highest spire of its crown.
- **The face** (`great_ones_face.py`, `great_ones_mouth.py`): "those long narrow eyes and long-lobed ears, and that thin nose
  and pointed chin". The lips, shut in one skin by Tripo, are cut apart and a dark pocket sewn in behind; Tripo's two strands
  of each long lobe are grown together into one; the hairline is drawn again. Five shapes: `lids`, `stern`, `mirth`, `round`,
  `breath`.
- **Its cloth** (`great_ones_cloth.py`), single sheets whose insides are drawn dark: the gown from the belt to the ankles as
  Tripo's own hangs, closed all round, but flared, its folds deepened and its hem lifted off the feet; the mantle from both
  shoulders, its sleeves left off; two torn strips of the same mantle as the ends of the sash.
- **Its hair** (`great_ones_hair.py`): the curtain that fell behind the head is cut off and laid again in seven long locks,
  five down the back and one before each shoulder.
- **Crown and halo** (`great_ones_regalia.py`): a band of old gold with uneven spires like the crags of its mountain, and a
  thin plain ring behind the head; each a rigid part on a bone of its own, neither lit.
- **The bones**: the kit's biped; three to each finger; the ball and the toes of each foot; the gown on the garment's eight
  columns (`drape.py`), hung as cloth by the game; four columns of four in the mantle, two of three in the sash, seven locks
  of four, a lobe of the ear on each side; the crown, the halo; and a light at each eye, of no size but in the glance.
- **It stands on the balls of its feet**, always (`great_ones_feet.py`): each foot is keyed by the print of its ball and never
  by its heel.
- **Two carriages.** *The mild dancer*: the weight on one leg, one hand borne up before the breast, the mantle, the sash and
  the hair hanging plumb, the corners of the mouth a little up. *Falling into the sky* (from half its life): the feet clear of
  the ground and hanging, the left arm borne up as if by the wrist, the right held out over whoever stands there, the head
  bent down on them, stern; mantle, sash and hair stream straight up over the crown, which floats a hand above the hair, and
  the gown bells and ripples. What both phases play is made twice (`<clip>@1`).
- **Its motion, the dancer.** "They dance reminiscently on the summit under a clear moon": it sways to a measure it alone
  hears, the left hand floats up, is looked after and sinks; and once in the round it rises on its toes, makes the ring of the
  old dance before it, turns in it a little one way and the other, and comes down. It walks on one line (2.2 m a cycle), and
  when it comes on "will prance and jump with antique mirth": from foot to foot by leaps (3.8 m), the arms going up by turns.
  It turns as a dancer does, the eyes there first.
- **Its motion, fallen.** It rides the air under the sky that has hold of it, is tugged up by the left wrist and let down, and
  bends its face on you to one side and the other. It goes over the ground without touching it (2.8 m a cycle, 3.6 m in
  haste), the legs hung behind.
- **Its blows** are figures of the dance; from half its life the same ones are done by a body the sky lets fall and plucks up
  again. *The stamp* (reshaped): it gathers, goes up on one foot, and leaps, and one bare foot comes down on 44 under all of
  it (41–46). *The reap* (reshaped): wound up to its right, it springs and goes round to its left in the air, the right arm
  held out low as a scythe, palm first (36–42), its face kept on you as a dancer keeps hers. *The cloud*: it stoops to the
  vapours at its hem, gathers them up in both arms and spins up into them; gone on 30, it is over another place, high in its
  cloud, and *comes down* with one leg stretched before it (41–51). *The dance*, the mild god's alone: three springing steps
  round, a leap, and both feet and both hands come down on 44, and the ground answers in rows. *The stars*, the stern one's:
  it draws itself small, is flung open to the sky with its mouth wide, closes its hands on what it finds there and hauls it
  down; "upon the moon hath sunk an eclipse" while they fall. *The glance*: the head bowed and the lids shut; it comes up at
  its right, the eyes open, and "the sunset" goes out of them over all that stand below, from one end to the other (48–92).
- **Its arrival** (`arrive`, 440 frames, begun with the scene). It has been dancing since before there were men to see it: its
  back half to you, it comes slowly round in seven small steps, the arms in their ring, the face finding you before the rest
  does; on the last note it stops, and only breathes. It speaks with its own lips (`speak`): "the voices of earth's gods are
  high and wild".
- **The change of phase** (`phase`, 164 frames, no blood). "The gods of earth are grown stern." The dance stops in it and it
  looks up; all that hangs on it lifts from its ends; its heels go up, and it holds itself down by its own gown in both fists,
  shuddering harder; at 62 it is torn off the ground with a howl, falls upward, and is caught; and hangs there for the rest of
  the fight. What plays under it is the dancer's until frame 116 (`swap`). The platforms open under you in the same moment: "I
  am falling into the sky!"
- **Its death** (80 frames). Struck double; then the sky's hold on it is a gentle one. It is borne up by the breast, the head
  gone back and the eyes closing, one arm fallen behind it lower than the other and the feet after it, and is still from 44.
  The game sets it in the grey stone of Ngranek from the feet up (`sets`), raises it, and a cloud takes it home
  (`src/data/bossDeathsDeep.ts`).
- **Its light and its air** (`src/data/blowAir.ts`, `beamStyles.ts`): the glance leaves the eyes in rays, in the sunset's own
  colour, and comes down on the line it sweeps; pale vapour gathers at the hem before it is gone and stands where it was and
  where it comes; the moon, her light and the sky's colours go before the stars fall and come back after the last.
- **Invented, to fit**: the blows' figures, the acts, and what the sky does to it for the rest of the fight; the floating
  crown; the locks before the shoulders, which rise as the sprite's horns stood; the wrapped shins and the armlets; that it is
  neither man nor woman.
- `check.py` is clean. Said to be loose: the `mantle`, the `sash`, the `hair`, the `crown` and the `halo`, which lie on it and
  on one another; said to be cloth: the gown's hem.

The page is Tripo's textures found again on the joined skin, each shell from the body it was drawn from, and brought to one
god's colours: the skin a smooth pale stone with a warm cast, `#746e65` at its lightest and darker down the arms; the gown
`#211d26` in its folds to `#716d6e` on their ridges, a violet dusk toward the hem (`#4a424f`), the mantle to `#858489`; the
sash and the girdle ochre, `#734e24`; the gown's edges, the armlets, the crown and the ring old gold, `#6e562d`; the hair
`#262221`; the lips `#54433d`, the eyes `#080606`. It was darkened twice after the first looks in the game: by the moon and by
the investigator's lantern a paler stone burnt to white. No light but the glance's.

## Proof (drawn offline from the built model; without the game's light, its stone and its cloth)

- ![The dancer and the god in the sky, from all round](great_ones_turn.png)
- ![The face in both phases, the lids shut, the howl, its mirth, speaking; the hands](great_ones_face.png)
- ![What it does when it strikes nothing: standing, walking, running, turning, struck, staggered; the dancer, then the god in the sky](great_ones_clips.png)
- ![Every blow, eight frames each](great_ones_blows.png)
- ![Its coming and the change of phase](great_ones_phase.png)
- ![Its end](great_ones_death.png)

## Proof, from the running game

By moon and by lantern under the Dreamlands' sky, beside its sprite; each blow at the frame it strikes or looses on, with its
effects; the change of phase and its end. (The dark blocks behind are the arena's own.)

![A Great One in the running game](great_ones_game.png)

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## Its weight and its sounds (2026-12-24)

Of its 11 blows (each phase's taken apart), 8 were quicker than a body of 4.2 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed:
`greatones_dance` lands on frame 83 (was 44), `greatones_stamp` lands on frame 66 (was 41), `greatones_descent` lands on frame
51 (was 41).

Heard: the wind of their cloud, their howl, and stone feet that come down as one.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`great_ones_1792` (1792 px), `great_ones_head_768` (768 px),
`great_ones_legs_1664` (1664 px), `great_ones_mantle`, `great_ones_sash_1280` (1280 px), `great_ones_crown_384` (384 px), `great_ones_halo_320` (320 px); 2048
px a side where nothing else is said), on one sheet of 3840 × 3992: 356 texels to the metre where the baked page had 142. The few triangles that no cut could
put right, 15 % of its surface, wear a picture sampled anew from the originals' own colours (`great_ones_laid.jpg`). Cut along the pictures' islands, its
three levels have 26,686 / 14,051 / 6,290 triangles (they had 13,510 / 6,799 / 3,000); shape, bones, clips and hurt shapes are as they were. The file is 3,090
kB (was 2,767). Put right on the generator's own picture, at its full size and no further than this (`tools/creatures/mends/great_ones.py`): Her gown is "pale
grey-white, going to a dusk violet at its hem", as the vapours are they dance in (docs/creature_models/great_ones.md): it came brown there with dust. Its
border, "a faint dull gold", was gold before and grey behind: it is gold all round. Her arms and her breast are of the face's stone. And it was painted lit
from her left and ahead: on her right and behind it hung in a brown shade, half as light, and by moon near black beside the white mantle. It is one cloth all
round, each pleat as deep as it came. Her girdle and the rings on her arms are gold all round as well: behind they had come as brown as the cloth. Its hair is
"all but black"; it came grey behind. The skin is "pale grey like stone with a warm cast": the left half of the face came in a blue shade, half as light as
the other, and the rest so white that by a lantern nothing of the face was left but its eyes. And it has "straight severe brows", which were carved and had no
colour: "stern and terrible shone that face". Behind and under the jaw, where strands of its hair had hung and left their shade, it has the skin of its own
cheek. Her feet are of the same stone as her hands: they came whiter. Above the bands the shade of the tunic's hem lay on her legs, nearly black: a knee that
the gown's folds let through stood in it as a slit. There they are of the gown's own colour. It goes to the gown's dusk at its torn ends. On her right
shoulder one fold lies over another, and the edge between the lit one and the shaded came ragged on her: there alone the two are brought nearer one another.
The sash's two hanging ends were cut from the mantle's cloth; they are of the girdle's dull gold, as light as that, and their folds as deep as its.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.
