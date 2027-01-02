# 62. Hypnos

[Phase 16 attack review](../CREATURE_REVIEWS.md#62-hypnos) · `hypnos` · named horror · built (Phase 16c)

In [Hypnos](https://www.hplovecraft.com/writings/texts/fiction/hy.aspx) the sculptor meets his friend in a railway station:
“his slight black-clad body”, “deep lines in the face, wan and hollow-cheeked, but oval and actually beautiful; and touches of
grey in the thick, waving hair and small full beard which had once been of the deepest raven black. His brow was white as the
marble of Pentelicus, and of a height and breadth almost godlike”, and “immense, sunken, and wildly luminous black eyes”. In
the dreams “his face appeared to me, golden from a strange light and frightful with its weird beauty, its anomalously youthful
cheeks, its burning eyes, its Olympian brow, and its shadowing hair and growth of beard.” He dreads Corona Borealis, “whose
scintillant semicircle of stars”; the last night brings “a shaft of horrible red-gold light … which streamed only upon the
recumbent head”. What is left is a bust: “beauteous bearded face, curved, smiling lips, Olympian brow, and dense locks waving
and poppy-crowned”, and on its base “’ΥΠΝΟΣ”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Slight, black-clad | A pale man in a grey suit with a halo. Frames 1955, 1972, 1966, 1972m, 1962, 1963. | A slight man in black: a plain dark coat and trousers of the tale’s day, no halo (decision 6). |
| Oval wan face, youthful in the dream; a marble-white Olympian brow; thick waving hair and small full beard, raven touched with grey | No beard; violet glowing eyes in the attack frames | The dream’s face: youthful cheeks, a high white brow, thick waving dark hair greying, a small full beard. |
| Immense, sunken, wildly luminous black eyes | Violet glow | Black eyes, deep-set, painted wet and bright, no violet; and, 2027-01-01 (docs/EYES.md), a cold light in the black of them while their lids are up: "wildly luminous", "its burning eyes". |
| His hair and beard become snow-white as he ages | — | At 50% the hair and beard turn white (a second paint of the same body, not a second body). |
| “Poppy-crowned”, the bust that is left | — | Eight dark red poppies in his locks from the first: the one colour on him, and what his ring blow sheds. |

## Body, contact and motion

**H / R / aim** 2.070 / 0.414 / 1.242 m, `k` 1.09. 3,400 HP, 140 poise, damage 98 (recalibrated in this phase), speed 3.4
m/s, aura 3, sanity damage 10; `mind_thief`. A human rig, slightly built, kept upright and still as a statue between blows:
“a faun’s statue out of antique Hellas … brought somehow to life”. He moves little and drifts more than he walks; the coat’s
tails and the hair move on their own chains. Connect `eyes`, `brow`, `mouth`, `head`, both `hands` and the `crown` anchor
(the brow’s top, where the bust is poppy-crowned) to the blows in §62. Release beams from the `brow`, the poppies from the
`crown`, the vapours from the `mouth`. Asleep, the breast begins the turn and the head is brought round after it; hunted,
the head is there first. On a killing blow he chips (`gore.ts`: chip, dust), as marble does.

## Shots and phases

- `cutscenesDeep.ts` gives 3.2 / 2.8 / 2.4 s. The 0.2 s black fade is a long blink; at 1.6 s the eyes open on the
  close shot and must read as the tale’s black luminous eyes, without a glow (since 2027-01-01 with a cold light in the black: docs/EYES.md); the 3.6 s motes cross the face; named at
  5.7 s.
- Phase one keeps `time_skip` (“Of the progress of time we kept no record”). At 50% the hair and beard go white (“the
  thinning hair and beard of my friend had become snow-white”) and `camera_warp` joins. No new body: `phase`, below.
- His fall is his own (`death`, and `death@1` for the white-haired man) and made to `bossDeathsWaking.ts`, which sets him into
  white marble from the feet up, the face last, chips falling, the bust left: poppy-crowned, the lips smiling, the face the
  dream’s.

## Invented, fitting

The fight is the game’s; the eyes, the slumber’s “viscous, uncouth clouds or vapours”, Corona Borealis, the clocks (“Clocks—
time—space—infinity”), the red-gold shaft and “the chasm of sleep” are the tale’s, made blows. The poppies are the bust’s
crown. The coat’s cut is not described beyond black.

## Page and paint

Use the 1024 px page for the face: the marble-white brow against the dark hair, the wan cheeks, the beard, and the eyes’
wet black with a hard highlight painted in. Paint the hair twice (raven-grey and snow-white) on one page or two, for the
phase change (two pages, `base` and `white`). The clothes are flat black with a little grey at the folds. (So it was planned; what he
wears: the last section.)

## Reference synthesis (2026-12-22, Phase 16c)

About 240 candidates from DeviantArt, ArtStation and the Metropolitan Museum's open collection were looked at (kept in the
scratchpad, never committed). Few hands have drawn the tale's friend, so the pictures are of two kinds. **The tale's Hypnos, five
hands**: verreaux's *Hypnos Lovecraft*, *Hypnos Lovecraftian* and a third (closed eyes, a pointed dark beard, black hair standing
out from the head like roots with red poppies growing in it, a figured dark mantle in long straight folds); Astanael's *Hypnos,
Lord of Sleep* (hair rising like smoke over a wreath of poppies); shatteredXmind's *Hypnos* (a stone-grey smiling face framed in
dark locks over a plate with his name in Greek); christoskarapanos's *Hypnos* (a marble-blue skin, a frontal stillness, poppies
hanging from both hands); tomimt's *Hypnos* (a youth's profile, waving hair). **What the bust would be, six marbles by unknown
sculptors**, since the tale leaves "a godlike head of such marble as only old Hellas could yield": the Met's bearded man in
*Pentelic* marble (about 325 BCE), the bearded man of 350–325 BCE, the head of a god with hair springing off the brow (3rd–2nd
century BCE), the herm's head with deep-cut wavy locks, Zeus Ammon, and Herodotos (a name in Greek letters on the base). Left
out: lettered covers, AI pieces, card art, blurred thumbnails, the video games' Hypnos, Pokémon's, and hypnotists. Fewer than ten
hands draw the friend himself, so where they are silent the tale's words lead.

The design keeps:

- **The brow.** "Of a height and breadth almost godlike": taller and broader than a man's, bare and white, the locks springing off
  it (the Hellenistic god, the Pentelic head). It is the first thing seen at any distance.
- **The locks.** Dense, deep-cut and waving to the nape (the herm, Zeus Ammon), standing off the head as if under water (verreaux,
  Astanael), and never quite at rest: in the dream they are "shadowing hair".
- **The poppies.** Dark red poppies growing in the locks (verreaux, Astanael), as the bust is "poppy-crowned". One colour on a
  figure of black and white; his ring blow sheds them.
- **The face.** The dream's: "anomalously youthful cheeks", oval, "beauteous", with the bust's "curved, smiling lips" (shatteredXmind).
  A smile that does not change through a fight is what makes it frightening.
- **The eyes.** Closed, they are the sleeper's of every picture; open, they are "immense, sunken, and wildly luminous black". He
  keeps them half shut and opens them wide on his gaze: paint and lids, no light.
- **The black.** One long black coat buttoned to the throat and falling in long straight folds (verreaux's mantle, cut as the
  tale's day would), so that only the head and the two long hands are pale.
- **The stillness.** He stands as a statue does (christoskarapanos), upright, the hands open, and moves as one moves in sleep.

## Tripo

Four generations and one rig, all settled: text to model, family `hd`, `v3.5-20261108`, textured; each prompt drawn from the
synthesis above and sent exactly as it stands here.

**Built, the black-clad body: `s16c-hypnos-a1-20261222`**, task `01a29c60-8a36-77d8-b8c4-ba42b2bdedcc`, model
`01a29c62-26a4-7a98-bd29-b9a3c92372b4`; rigged by Tripo as a biped, `s16c-hypnos-a1-rig-20261222`, task
`01a29c64-22ab-75f3-b7cd-0faac5c5ee6a`, model `01a29c65-cc00-76e0-b42d-d57bcf2975d5` (78 bones), GLB export
`01a29c66-b8b7-7941-82bd-736fde1f6e82`. The coat, the trousers, the shoes and the two hands are its own; its plainer head
was taken off at the collar.

> A tall, slight, unearthly man standing upright and still like an antique statue brought to life, dressed entirely in
> black. A long narrow black overcoat of the 1910s with a high standing collar, buttoned from the throat to the waist,
> close at the shoulders and chest, its skirts falling closed all round in long straight heavy folds to the middle of
> the shins; plain black trousers and black shoes below the hem. Only his head and two long slender hands are pale,
> white as marble. The head is a little larger than life: an oval, beautiful, eerily youthful face with smooth hollow
> cheeks, an extremely high and broad white Olympian forehead, a straight Greek nose, curved faintly smiling closed
> lips, huge deep-set black eyes half closed under heavy lids. Dense, thick, waving raven-black hair with touches of
> grey springs up off the brow and stands out from the head in deep-cut wavy locks down to the nape, like the hair of
> a Hellenistic marble god. A small, full, neat black beard. Arms hanging a little away from the body, elbows slightly
> bent, hands open with long separate fingers, palms turned to the thighs. Legs straight, feet a little apart.
> Symmetrical, facing front. Beautiful and frightening. Realistic, gothic horror.

Negative prompt: `halo, crown, wreath, flowers, hat, wings, glow, glowing eyes, violet, purple, white eyes, old man, wrinkles, bald, long beard, robe, cape, cloak, armour, tie, open coat, cane, weapon, book, pedestal, base, plinth, cartoon, chibi, muscular, hands in pockets, crossed arms, fists`

**Built, the head: `s16c-hypnos-head-p2-20261222`**, task `01a29c66-a5f5-76e0-95c4-3fd184153313`, model
`01a29c69-3ffc-7b18-8ae9-0e2a968f99e0`, GLB export `01a29c69-8195-7771-8153-bb76ae26a238`, not rigged: the marble faun,
black-eyed, with the archaic smile and the dense standing locks.

> Only the head and neck, the neck cut off flat at its base, no shoulders: the marble head of a young faun or a young
> Greek god of about twenty, dug out of a temple and brought to life. Skin perfectly white and smooth as polished
> Pentelic marble, no lines, no pores. An extremely high, very broad, bare, softly rounded Olympian forehead. A pure
> oval face, wide at the temples and tapering to the chin, with smooth, youthful, slightly hollow cheeks bare of hair,
> a straight Greek nose running in one line from the brow, fine black arched brows, and full curved pale lips closed
> in a faint, fixed archaic smile. Huge, deeply sunken, wide open eyes, entirely glossy liquid black from lid to lid,
> no white, no iris, with clean heavy eyelids. A dense crown of thick, short, tousled raven-black locks, deep-cut and
> curling like a Hellenistic statue of Dionysus or a faun, springing up and outward from the brow and standing out all
> round the head like dark flames, covering the ears, ending at the nape of the neck; a few threads of grey in it. A
> short, soft, curly black beard, close along the jaw and full only at the chin, with a slight thin moustache.
> Symmetrical, facing straight forward, level gaze. Beautiful, ageless, uncanny. Realistic, gothic horror, high
> detail.

Negative prompt: `long hair, hair to the shoulders, straight hair, parted hair, slicked back hair, big moustache, long beard, bushy beard, old, wrinkles, lines, shoulders, chest, bust base, pedestal, plinth, collar, clothes, crown, wreath, flowers, halo, hat, horns, wings, glow, white eyes, blue eyes, iris, closed eyes, tired, sad, open mouth, teeth, cartoon, broken nose, cracks, stray lines, missing parts, tilted head`

**Set aside, the first head: `s16c-hypnos-head-p1-20261222`**, task `01a29c61-1775-7a29-b693-5802419a4759`, model
`01a29c64-2895-75c8-a968-e742b065d887`: a strong one, with a tall bare brow, long waving hair and a moustache, but the face
of an icon and not of a faun.

> Only the head and neck of a man, the neck cut off flat at its base, no shoulders. An unearthly beautiful,
> frightening living face, as if a Hellenistic marble god had been given breath. Skin perfectly white and smooth like
> Pentelic marble. An extremely high, broad, bare Olympian forehead, taller than any man's. A long oval face with
> eerily youthful, smooth, slightly hollow cheeks, a straight Greek nose, fine black brows, and curved, closed,
> faintly smiling pale lips. Huge, deeply sunken, wide open eyes that are entirely glossy liquid black from lid to
> lid, with no white and no iris, heavy well-shaped eyelids. Dense, thick, waving raven-black hair touched with grey
> springs up off the brow and falls back in deep-cut separate wavy locks over the ears and down to the nape, standing
> out from the head all round. A small, full, neat, wavy black beard and moustache along the jaw and chin.
> Symmetrical, facing straight forward, level gaze. Realistic, gothic horror, high detail.

Negative prompt: `shoulders, chest, bust base, pedestal, plinth, collar, clothes, crown, wreath, flowers, halo, hat, wings, glow, white eyes, blue eyes, iris, closed eyes, wrinkles, old, bald, long beard, open mouth, teeth, ears pointed, horns, cartoon, broken nose, cracks, missing parts, tilted head`

**Built, the poppy (laid eight times): `s16c-poppy-p1-20261222`**, task `01a29c61-4da8-7560-b8b2-a3f8b1557c0b`, model
`01a29c63-346a-7b05-919c-4cc2e0f909fa`, GLB export `01a29c64-5bd5-7631-9f1d-21bf0a4b79c5`, not rigged.

> A single wild poppy flower, fully open, facing straight up, on a short thin curved green-black hairy stem that hangs
> straight down below it. Four large, thin, crumpled, overlapping petals of deep dark blood red, almost black at their
> bases, forming a shallow open cup, with a small round black-green seed head and a ring of black stamens in the
> middle. No leaves, no pot, no ground. Realistic, sombre, isolated object.

Negative prompt: `bouquet, several flowers, leaves, vase, pot, ground, base, rose, tulip, orange, pink, bright, cartoon, glow`

## Built (Phase 16c, 2026-12-22)

Built and drawn under `?models` and `?spawn=hypnos`: the horror's budget (13,792 / 6,800 / 3,000 triangles, two pages of
1024 px: 610 texels to the metre on the head, 540 on the hands, 200 to 250 on the black cloth), 106 bones, 39 clips (3,320
frames), nine shapes of the skin, 3.5 MB. Three Tripo pieces, above, are made one here; how they are cut, laid and joined,
and the skeleton, weights, clips and paint, are this repository's (`hypnos.py` the tables and the rig, `_body` the joining,
`_hands`, `_mouth`, `_crown` what is drawn again, `_skin` the weights, `_face` the shapes, `_paint` the two pages, `_hair`,
`_fingers`, `_room` what moves by itself or is kept clear, `_ways` how he is keyed, `_clips` the life, `_blows` and `_light`
the blows, `_fall` his wounds, his coming, his change and his end).

- **The body** (`hypnos_body.py`). Tripo's coated body loses its head at the high collar and is given the faun's, a little
  larger than life, whose thick neck is slimmed and goes down into the collar as a column of its own. The coat came open
  down the front: it is lapped over and closed, so that nobody looks through it at his legs. All of it is drawn again from
  its distance fields and brought to triangles piece by piece, so that the face and the hands have their share. The highest
  poppy stands at 2.08 m, the locks at 2.04.
- **The hands** (`hypnos_hands.py`) are drawn again on a finer grid from the pale part of Tripo's body, the fingers cut
  apart down to the web; the right is the left's mirror. Three bones to each finger (`hypnos_fingers.py`), since fingers
  that drift one after another are half of what moves in him while he sleeps.
- **The mouth** (`hypnos_mouth.py`). Tripo closed the lips in one skin, and the tale has them part "as if for a scream too
  frightful to be uttered". They are cut apart along their own line and a dark pocket sewn in behind; no teeth are made, and
  none seen.
- **The crown** (`hypnos_crown.py`). The one poppy is drawn again as a thin two-faced sheet laid on that flower's own
  surface, and set eight times in the locks above the brow and round the head, each turned, tilted and sized its own, each
  on a bone of its own. They nod, they close as his eyes close (`furl`) and they break open with his ring blow. The locks
  under them are pressed down.
- **The bones**: the kit's biped; three to each finger; the collar, which gives with half the neck's bend; eight columns of
  two for the coat's skirts, hung as cloth by the game (`drape.py`; their ring gives to 0.4, so that a knee lifts its own
  column and not its neighbours' too); ten locks of two and a beard of two, swung with next to
  no weight, as if he stood under water; eight flowers.
- **The face** (`hypnos_face.py`), nine shapes: `lids` (they stand half way in his sleep), `wide` (the eyes start open past
  their own opening), `hollow` (cheeks, temples and what lies under his eyes sunk), `whiten` (the locks and the beard drawn
  in and thinned, while the page behind them turns), `fear` (the fixed smile gone), `round` (for his speech), `brow`,
  `furl`, `breath`. No light was added to the eyes, black, wet and set deep, until 2027-01-01 (docs/EYES.md): they have a cold one now, none while he sleeps.
- **Two carriages.** *Asleep*: upright, the weight a little on his right leg, the head set level and inclined a hair, the
  hands hanging open. *Hunted* (from half his life): the knees given, the trunk bowed over them, the shoulders up about his
  ears, the head thrust forward and low, the hands half up before him. What both phases play is made twice (`<clip>@1`).
- **Its motion, asleep.** He sways as weed does in deep water, the head sinks and comes up again, a hand drifts out from his
  side, and once in the round his right is drawn up by the wrist, as if something in the dream had it, and let go; the face
  never stirs. The walk (1.16 m a cycle) and the run (1.94 m) go breast first and level, the head and the hands left behind
  in the air, the toes trailing.
- **Its motion, hunted.** "Frantic in his fear", he looks up over his shoulder "at the sky as if hunted by some monstrous
  thing therein", the hands shake and the fingers start one by one. He walks bent and quick, one step shorter than the
  other, and runs low, his hands clawing a way through the air. He turns in small starts, the head first, once in the round
  thrown up at the sky, the shoulders dragged after it, the hands trailing and the skirts last.
- **Its blows, asleep.** *The eyes*: the head sinks and the lids with it; the head still low, they lift slowly and all the
  way by 28, and he leans to you and does not blink. *The drift*: a breath, and he goes slack where he stands; gone on 26,
  he is there bent over you, and as he straightens the crown opens on 30–36. *The slumber*: the head goes back on a long
  breath, the hands drawing it up him, and he breathes it out low from 46, easing it from him. *The crown*: one hand and
  then the other goes up over his head and draws its half of the semicircle of stars, and from 44 both bring it down. *The
  hours*: both arms go up to twelve; then one swings round fast and the other hardly moves, a quarter past twelve at 46.
- **Its blows, hunted.** *The eyes*: he turns from what hunts him and seizes on you, both hands out, imploring. *The drift*:
  sleep takes him against his will, his hands fly to his head, and he tears himself out of it by the crown. *The shaft* "of
  horrible red-gold light" falls on his head from the north-east on frame 5, flings it back and holds him under it; the brow
  comes down onto the game's own line (1.37 m, against 1.35) and it goes out of him on 44, and again from his other side on
  32. *Its turn*: he is bent double and stepped round under it from 130 degrees on his right to 130 on his left (46–102),
  one foot always on the ground, his left foot's ball the pin, the right set down behind him, under his hips, to push him
  round, the brow leading. *The abyss*: his hands draw all there is in
  to him, one after the other, and he falls asleep standing with his palms laid one over the other on his breast, as the
  dead are; and he wakes: the eyes, the mouth and the arms fly open on 14–20.
- **His arrival** (`arrive`, 320 frames): asleep on his feet; the lids lift on the close shot at frame 84, black behind
  them; the head comes slowly up and round to you and one hand opens. He speaks with his own lips (`speak`), slowly, as from
  a sleep.
- **The change of phase** (`phase`, 150 frames, no blood). His eyes close and his head bows; from 18 something takes him in
  his sleep, a tremor runs up from the fingers and the poppies close; at 60 the eyes and the lips fly open on a scream that
  does not come. From 64 the white runs out from the temples through hair and beard, the cheeks sink and the lines form: "It
  is hideous to see wrinkles form and hair whiten almost before one's eyes". He brings his hands up and sees them, sags, and
  draws himself up the hunted man. What plays under it is the sleeper's until frame 100, bent over his hands, and the
  hunted man's from there (`swap`).
- **His death** (80 frames, for the dark man and the white). He goes down on his right knee, on his left, and back on his
  heels, his hands come to rest open on his thighs, the face is lifted, the eyes close, and the smile and the youth come
  back: "young with the youth that is outside time". From 44 he is a kneeling statue, and the marble climbs him. As what is
  under it falls away the head tips forward off the neck, comes down, and stands upright on the ground before him by 78,
  poppy-crowned: the bust.
- **Invented, to fit**: the poppies worn while he lives; the wrist that something draws up in the dream; the arms as a
  clock's hands; the palms laid as the dead's; the head's fall. His arms are kept off his own head, breast and legs in every
  clip (`hypnos_room.py`).
- `check.py` is clean. Said to be loose: `crown`, for the poppies lie in the hair and nod against it; said to be cloth:
  `coat`, the skirts. No wrist bends past 74° or twists past 66° with its forearm in any clip.

The pages are Tripo's textures found again on the joined skin, each shell from the body it was drawn from. The marble is
laid at 0.55 of Tripo's light and the whitened hair no paler: by the investigator's lantern at 2.6 m a paler face burnt to
pure white with a glow about it, the eyes, the moustache and the beard lost in it, and the tale's friend has no halo. Marble
`#6c6b68`, its lights `#82807d`; the locks `#11110f` with grey lights of `#3d403e`; the coat Tripo's own black, twice as
light at a fold's edge, so that it parts from the night; the hands `#4f4e4a` to `#706e6a`; the poppies `#54040f`, `#78161f` where they
take the light, black at the heart; the eyes black, with one wet glint of Tripo's own, and the lids' edges of the marble.
The second page differs only in the hair, the beard and the brows (`#656564`, lights `#9d9d9c`) and in the lines of his age.
No glow and no violet. (These colours are the baked pages'; what he wears now, and his eyes' light: the last section.)

## Proof (drawn offline from the built model; without the game's light, its marble and its cloth)

- ![Hypnos asleep and hunted, from all round](hypnos_turn.png)
- ![His face in both phases, at the gaze, speaking, waking and in the change; his hands](hypnos_face.png)
- ![What he does when he strikes nothing: standing, walking, running, turning, staggered, stepping aside, struck; asleep, then hunted](hypnos_clips.png)
- ![Every blow, eight frames each](hypnos_blows.png)
- ![The change of phase](hypnos_phase.png)
- ![His fall: the dark man from two sides, the white one](hypnos_death.png)

## Proof, from the running game

By moon and by lantern under the Dreamlands' sky, beside his sprite; each blow at the frame it strikes or looses on, with
its effects; the change of phase, a wound and his fall. (The green wisps over a fallen horror are the game's sign for all
of them, and the dark blocks behind are the arena's own.)

![Hypnos in the running game](hypnos_game.png)

## Its own texture again (2026-12-24; overtaken by the last section)

The head, the hands and the poppies wore Tripo's own colours already. The coat does now: the black Tripo gave it, a little warm, its
folds drawn apart as before (it was a neutral black of ours, and stood blue by moon). Each piece is told by its whole connected
shell now: point by point, the skirt under his fingertips could be taken for the hand and stood bone white.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`hypnos`, `hypnos_head_1408` (1408 px), `hypnos_poppy_256` (256
px); 2048 px a side where nothing else is said), on one sheet of 2048 × 3456: 842 texels to the metre where the baked page had 297. For his white hair it
wears `hypnos_white` and `hypnos_head_1408_white` and `hypnos_laid_white` over them. The few triangles that no cut could put right, 4 % of its surface, wear a
picture sampled anew from the originals' own colours (`hypnos_laid.jpg`). Cut along the pictures' islands, its three levels have 35,916 / 12,590 / 5,948
triangles (they had 13,792 / 6,800 / 3,000); shape, bones, clips and hurt shapes are as they were. The file is 3,719 kB (was 3,478).

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

While he sleeps all of him is the generator's as it came, mended nowhere: the marble a good deal lighter than the 0.55 it was held at, which the game's
light for such a picture now takes care of (`PICTURE_LIGHT`), the locks raven, the poppies dark red, the coat's black with its folds as they were painted.
The inside of his mouth alone is the painter's. The eyes are black with no light in the picture; the cold light in them is the game's
(`src/data/eyeLights.ts`, `burn`), and his lids take it with them.

For the hunted man the painter still paints both heads, and what changes from the one to the other is carried over to the original (`wear_skins.py`): hair,
beard and brows white, the brow and the cheeks creased and sunk. This gives the white hair a picture of its own. Three things of it were set by looking,
and a change to the one asks for a look at the others. Half of the white goes by the painter's own soft light (`_whitened` in `hypnos_wear.py`), for wholly
white the locks came as hard as foil and the lantern made one patch of them. The shade between the locks is held up (`_aged` in `hypnos_paint.py`), or he
is grey from behind, not "snow-white". And the hairs at the edge of brows, beard and hairline are taken in by place (`_fringed`), with the ears, the neck
and the mouth left out (`_no_hair`): they had stood as a dark fringe about the white.

Seen and left: coarse steps at the beard's edge on his left cheek, which show only from a few centimetres; the white beard lies rather flat on the cheek by
the lantern.
