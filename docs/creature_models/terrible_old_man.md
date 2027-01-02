# The Terrible Old Man

Phase 10 (2026-12-07; docs/CREATURE_REVIEWS.md §16): his sheet, and his model as built (below). A horror of Providence, the thirteenth met
(`src/data/entities/named.ts`, `caster`, standing 24), fought in the bottle room of the Old Captain's House in Kingsport
(`src/data/lairs.ts`); he calls the moon-bog wraith (already modelled). His blows' data `src/data/bossMovesFirst.ts`; their review and
the decisions are §16 and "Decided (2026-12-07, Phase 10)". His recorded lines (§1) are not changed.

## The tale's words

"The Terrible Old Man" (The Tryout, 1921), read on hplovecraft.com and checked by a script against that text. His body: "the tall,
lean, Terrible Old Man"; "his long white hair and beard"; to the robbers "a tottering, almost helpless greybeard, who could not walk
without the aid of his knotted cane, and whose thin, weak hands shook pitifully". At the gate: "the Terrible Old Man leaning quietly on
his knotted cane and smiling hideously". His eyes: "Mr. Czanek had never before noticed the colour of that man's eyes; now he saw that
they were yellow." What he was: "believed to have been a captain of East India clipper ships in his day".

His bottles: "many peculiar bottles, in each a small piece of lead suspended pendulum-wise from a string"; he talks to them, "addressing
them by such names as Jack, Scar-Face, Long Tom, Spanish Joe, Peters, and Mate Ellis, and that whenever he speaks to a bottle the
little lead pendulum within makes certain definite vibrations as if in answer". How he comes: "a soft tread or tapping on the walk
inside the gate". How those who came for him were found: "horribly slashed as with many cutlasses, and horribly mangled as by the
tread of many cruel boot-heels"; heard, "certain especially inhuman cries".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| his body | "the tall, lean, Terrible Old Man" | "an old white-haired man", short | tall and lean, stooped over his cane; very old, the skin thin and spotted |
| his head | "his long white hair and beard" | white hair, a beard, a brim | long white hair to the shoulders, a long white beard; bareheaded |
| his eyes | "now he saw that they were yellow" | | yellow, a dull old yellow, never blinking |
| his cane | "his knotted cane" | a cane | a knotted, dark cane, as tall as his hip |
| his hands | "thin, weak hands shook pitifully" | | thin, long, spotted; they shake in the first phase |
| his dress | (the tale names none) "a captain of East India clipper ships" | "a beige-grey coat and trousers" | invented: an old sea-captain's long dark coat of another century, worn and salt-stained, brass buttons gone green; beige-grey shirt and breeches under it |
| his bottles | "many peculiar bottles, in each a small piece of lead suspended pendulum-wise from a string" | | the arena's: the table of bottles, each with its lead on a string |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): humanoid at a sprite scale of 1.8: 1.62 m tall, 0.32 m in radius. Stooped, he
stands about 1.75 m, a little over the capsule as the Hound stands over its own (`model.over`); straightened in the second phase about
1.9 m (as built, 1.80 m: the body's full height; "What I could not judge"). No reach moves.

**Body plan**: jointed, on the biped kit, with a cane held in the right hand as a part of its own.

**His model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `cane` | part | the knotted cane, in the right hand | `oldman_cutlass` to `_3` (swung), `oldman_shipmates` (struck on the floor), `oldman_fog` (the tapping) |
| `caneTip` | anchor | the cane's foot | the shipmates' strike; the tread's start |
| `handL`, `palmL` | part, anchor | the left hand | the summons (it lifts a bottle), `oldman_pendulums` (it points) |
| `mouth` | anchor | in the beard | his words to the bottles; his recorded lines |
| `eyeL`, `eyeR` | anchors | the yellow eyes | the arrival; the eldritch glow |
| `coat` | cloth | the long coat's skirts | his motion |

## His blows (as decided, §16)

- `summon` (kept, re-staged): he lifts a bottle and names its man; the lead swings; the wraith comes.
- `oldman_tread` (replaces ¶ `oldman_bottle`, at its weight, `quake` narrow): the crew's boot-heels run along the floor at you.
- `oldman_cutlass` to `_3` (kept): the cane swung, and the glint of many blades along its arc.
- `oldman_pendulums` (kept, invented): the leads swing out of the bottles on the table.
- `oldman_fog` (re-staged ¶): no fog; the cane's tapping behind you, and he is there.
- `oldman_shipmates` (re-staged ¶): he strikes the floor with the cane; the crew's boot-heels come down on the marks.

## Invented, fitting (the author's rule of 2026-12-07)

1. **His dress**: the old sea-captain's long coat, the frames' beige-grey under it; bareheaded.
2. **The bottle lifted** to call his man; the leads swung out of the bottles as the pendulums.
3. **The crew** seen only as glints along the cane's arc, their boot-heels unseen.
4. **The tread** running along the floor.
5. **His straightening** at the phase change, the shaking gone from his hands; every pose, gait and timing.

## Tripo

**Recommended: yes.** Text to model, family `hd`, `v3.5-20261108`, textured, a biped rig, our own decimation; the cane separated by
hand into its part. The prompt (to be sent exactly; key `s10-terrible-old-man-a-<date>`):

> The Terrible Old Man from H. P. Lovecraft's tale, a very old retired sea captain of East India clipper ships, full body, standing in a
> symmetric A-pose, arms held away from the body, the right hand holding a knotted wooden walking cane upright. Tall and lean, a little
> stooped, so old that no one can remember when he was young: long white hair to the shoulders, a long white beard, thin spotted skin,
> thin long hands, unsettling dull yellow eyes. Dressed in a worn long dark sea captain's coat of the eighteenth century, salt-stained,
> its brass buttons gone green, over a beige-grey shirt and breeches and old boots. Bareheaded. Grim realistic horror portrait, not
> cartoon, not friendly.

Negative prompt: `cartoon, wizard, robe, pointed hat, hat, cap, pirate, eyepatch, parrot, hook hand, peg leg, smiling, friendly,
Santa, muscular, armor, sword, base, pedestal`

## How he was made (Phase 10, 2026-12-07)

**Tripo** (text to model, family `hd`, `v3.5-20261108`, textured, the prompt and negative prompt above exactly; then a biped rig): one
generation and one rig.

- `s10-terrible_old_man-a-20261207` (task `01a25269-a1dc-7a99-8eb1-11a0dd97b339`): **chosen.** A tall, lean old man in an A-pose, the
  long white hair falling from a bald crown to the shoulders, a long white beard, the face lined and thin, yellow-orange eyes; a long
  dark double-breasted coat to below the knee, worn through in holes, brass buttons, over a beige-grey waistcoat and shirt, a belt,
  breeches and tall dark boots; a knotted twisting cane in the right hand, its foot on the ground. His right eye came darker than his
  left, hardly yellow.
- Its rig: `s10-terrible_old_man-a-rig-20261207` (task `01a2526d-0718-7f0d-b2c4-9a0068410c2f`). (The keys carry the brief's `s10-`
  and the creature's id, not the sheet's `s10-terrible-old-man-a-<date>`.)

![the candidate as Tripo made it, front and side](terrible_old_man_candidate.png)

**Changes by hand**:

1. **The skeleton** read from Tripo's rig into the biped kit (`J`, `tripo.Body.frame`), the skin Tripo's weights; the fingers read from
   his left hand alone (the right's close on the cane); the **jaw** (the hinge before the ears, the chin in the beard) added by hand,
   taking the lower lip, the chin and the beard that hangs from it.
2. **The cane**, which Tripo's rig bound to the right hand's fingers, made a bone of its own (`cane`) held in that hand, its points
   given to it by their nearness to its line (`terrible_old_man_body.py`); `solve` turns it in his grip as little as it must to point
   at a `tip` channel, so its foot is set where he puts it and the hand above it moves (no flip as the hand turns over).
3. **The coat's skirts** taken off the thighs Tripo bound them to and hung on the garment's eight columns as Ephraim Waite's overcoat
   (`drape.py`), the breeches left on the legs; the legs' capsules a lean man's legs in breeches and boots within the coat.
4. **The page**: Tripo's own colours, but for his right eye, painted from his left mirrored, and both irises brought to a dull old
   yellow about a dark pupil, with a faint light of their own (`terrible_old_man_paint.py`).
5. **The carriage**: stooped over the cane (`CARRY`), the head brought up to look out from under the brow; the cane's head carried
   before his right hip, its foot on the ground; the left hand half closed at his side.
6. **The mesh**: Tripo's HD body welded and collapsed by our own decimation to a horror's budget.

**Numbers**: 14,000 / 6,800 / 3,000 triangles over three levels; 46 bones (the biped kit's, the coat's sixteen,
the jaw and the cane); a 1024 px page, 271 texels to the metre, 35% of it used, every triangle 0.64 to 1.67 of the median; 1,966,628
bytes; 21 clips. His hurt shape is baked from the model (`hurt_bake.mjs terrible_old_man`: 43 capsules, 15 clips).

## Clips

`idle` (480 frames: the stoop, a thin breath, the weight on the cane, the left hand shaking at his side, the head turning slowly to
look and the mouth working a little in the beard),
`walk` (short steps on the cane, its foot set down with the left foot and left behind as he goes on, the stoop rocking over each
foot), `run` (bent low and too quick for what he seems, the cane carried off the ground ahead: in the game a step aside, `evade`, plays
it), `turn`, four hurts, `speak` (the jaw working in the
beard), `stagger` (rocked back onto the cane, the head coming back at once to what struck him), `death` (he does not die: a step back
and down onto the cane, both hands on its head, bowed and still, held while the fog takes him), `arrive` (150 frames, bid by his scene,
`data/cutscenesMore.ts`: bent over a bottle at his left, the mouth working, as one who talks to his bottles; he turns his head, lifts it
and smiles), `phase` (120 frames: the stoop let go bone by bone and the tall lean man drawn up over the cane, kept so through the second phase: below, "Phase"), and his eight
blows. `guardBreak` and `parried` play `stagger`; `evade` plays `run` (`BORROWS`).

## His blows (as built)

| move | frames | what he does | the game's volume | what strikes (`STRIKES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `oldman_cutlass` | 45 | the cane drawn back to his left and swung round to his right, low and level | reach 1.3 m, radius 0.5 m, arc 90..-90, 33 to 39 | `caneTip`, `caneMid` | 28 cm inside |
| `oldman_cutlass_2` | 32 | back again, right to left | reach 1.3 m, radius 0.5 m, arc -90..90, 18 to 24 | `caneTip`, `caneMid` | 27 cm inside |
| `oldman_cutlass_3` | 82 | a long sweep low across, and held | reach 1.4 m, radius 0.6 m, arc 120..-120, 26 to 31 | `caneTip`, `caneMid` | 23 cm inside |
| `oldman_tread` | 96 | he leans on the cane and taps it, the tread runs out from it on 42 | a thin quake ring (`by: 'cane'`) | | none |
| `oldman_shipmates` | 90 | he strikes the floor with the cane on 34 | the marks about the investigator (`by: 'cane'`) | | none |
| `oldman_fog` | 51 | three taps of the cane, and he is behind you on 30 | (`by: 'cane'`) | | none |
| `summon` | 85 | the left hand lifted as with a bottle, and the mouth working, on 40 | the wraith | | none |
| `oldman_pendulums` | 99 | the left hand held out to the bottles, on 48 | the pendulums (`by: 'handL'`) | | none |

## Invented in the build (to the list above)

6. **The cane on a bone of its own** and set down where he walks; its tapping for the fog and its stroke for the shipmates.
7. **The arrival** (bent over a bottle, turning, the smile), **the bow onto the cane** where he would die, and the shaking of the hands.
8. **The eyes' faint light**; the right made as yellow as the left (2026-12-28: on the generator's own picture, no longer painted over from the left).

## Proof

Photographed in the game (`tools/creature_shots.mjs`, 2026-12-08), the model on the left, his old sprite on the right, the
investigator in frame by lantern:

![four sides and two quarters by moon](terrible_old_man_turn_moon.png)
![the same by the investigator's lantern](terrible_old_man_turn_lantern.png)
![each blow on a frame it strikes, with --volumes: his baked parts (green) and the game's volumes: cutlass, fog, pendulums, shipmates, tread](terrible_old_man_strike.png)
![motion strips: walk; the cutlasses (0, 20, 33, 45, 60, 75, 90); the shipmates (0, 20, 34, 45, 60); his fall (0, 20, 40, 60, 90)](terrible_old_man_motion.png)

**Look passes**: (1) he reads as himself at a glance, tall and stooped on the knotted cane, the long dark coat, the white hair and
beard; but by lantern his face, hair and beard ran into one white, no eye in it. (2) A shadowed hollow put about each eye under the
white brows (`terrible_old_man_paint.py`, `SOCKET`): close to, the yellow eyes sit in dark; at four metres by lantern the face is
still mostly white, his eyes a pixel (see below). The cutlass strip carries the cane round in its three cuts; the walk is an old
man's, the cane put down with the right foot.

## What I could not judge

- **His height.** The sheet asks about 1.75 m stooped and about 1.9 m straightened; the body Tripo made stands 1.8 m straight (`GROWN`),
  about 1.76 m stooped. Since 2026-12-21 he keeps his straightened carriage through the second phase (below, "Phase"), at the
  body's full made height, about 1.80 m, not 1.9: no bone's scale lengthens the body (`SCALES` swell a bone's own skin), and
  growing the whole body in the second phase is a thing the model player does not do. The author may judge whether 1.80 reads tall
  enough beside the stoop.
- **The coat** is open in front, as Tripo made it; its skirts hang as cloth, but how they swing in a fight I saw only in strips.
- **The cutlasses' glint** along the cane's arc is the game's own (`by: 'cane'` on the blows); I did not see it played.
- **His eyes at a distance**: by lantern, four metres off, the white of his face, hair and beard is lit almost flat; the eyes and
  their hollows read only close to.
- **Motion in play**: frame strips and stills only, no played fight.

## Phase (2026-12-21, the boss rework programme)

The tale: "the very old man ... tall, lean"; he is first seen stooped over the knotted cane, and his change is the old man letting
the stoop go. **Nothing bleeds**: he draws himself up, which wounds nothing (PHASE_CHANGES.md: blood only where the change wounds).

**The beats** (`terrible_old_man_fall.py`, 120 frames, built in his first stage and ending in his second's carriage):

| frames | beat |
|---|---|
| 0-24 | he leans onto the cane; the left hand comes over onto its head beside the right, the shoulders hunch; the hands' shaking swells (2.4 times its idle) |
| 10-34 | a shudder runs up the spine, chest, neck and head to the break |
| 34 | the break (`cry`): the hips drop 4.5 cm and the hunch deepens, the jaw drops; the vertebrae crack (`snd_crack` 42, 54) |
| 38-84 | the stoop lets go bone by bone, each on its own eased beat and each overshooting a little and settling: spine 38-60, hips 40-66, chest 44-70, neck 52-76, head 58-84 (the breath drawn on 56) |
| 46-60 | the shaking dies out; on 60 (`swap`) his hands are still and the second phase's clips take over under the act |
| 53-80 | the left hand leaves the cane, comes round before the coat and closes into a fist at his side, then opens |
| 64-88 | the cane's grip changes: lifted, the knuckles turned forward over its head, and set down hard on 88 (`snd_cane`) |
| 92-120 | the jaw sets in a thin smile (`snd_laugh` 96); he stands at his height |

**The second phase keeps the new body** (stage clips, `modelStages.ts`): `idle@1` (a deeper breath, a slow weight shift, the left
hand closing and opening at his side, no shaking), `walk@1` (`walk_up`: a longer upright stride, the cane carried a pace ahead),
`run@1`, `turn@1`, the hurts, `stagger@1` and his blows as `@1`; `death`, `oldman_pendulums` and `oldman_shipmates` play only in
the second phase and are built upright. The hurt shape is baked from the same clips (`swap` 60). The cutlasses' cane stays 23 to 30
cm inside the hit sphere upright (check.py), as it was stooped: his reach is unchanged.

**Sounds** (`CLIP_SOUNDS.terrible_old_man`): `creak` (12, the cane bearing his weight), `crack` (42 and 54, the spine), `breath`
(56), `cane` (88, set down), `laugh` (96). ElevenLabs v3, one take of two kept each (public/audio/CREDITS.md).

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so. (It was so until 2026-12-28.)

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`terrible_old_man`, 2048 px a side), on one sheet of 2304 × 2048: 779
texels to the metre where the baked page had 281. The few triangles that no cut could put right, 2 % of its surface, wear a picture sampled anew from the
original's own colours (`terrible_old_man_laid.jpg`). Cut along the picture's islands, its three levels have 28,374 / 11,306 / 5,584 triangles (they had
14,000 / 6,800 / 3,000); shape, bones, clips and hurt shapes are as they were. The file is 2,192 kB (was 2,058). Put right on the generator's own picture, at
its full size and no further than this (`tools/creatures/mends/terrible_old_man.py`): “Mr. Czanek had never before noticed the colour of that man's eyes; now
he saw that they were yellow” (The Terrible Old Man). The left came yellow; the right all but black, with one gleam of the same gold in it: it is raised to
the other's, its lids and its gleam as they were.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Its painter lays nothing on him now. The dull yellow it had painted over both eyes, the pupils and the shadow it put about each lay beside the generator's own eyes,
on his nose and his cheek. His eyes are the picture's, a deep orange gold under heavy brows; they have a little light of their own (`LIT` in
`terrible_old_man_wear.py`) and give back what falls on them (`src/data/eyeLights.ts`). The coat came nearly black on one side and a worn grey-brown on the other,
with blue in it behind; it is left so.
