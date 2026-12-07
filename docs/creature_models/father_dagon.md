# Father Dagon

The first colossus given a model (Phase 8, 2026-12-07): 11 m, jointed, fought beside Mother Hydra in the flooded temple
(systems/seaBosses.ts). His look and his blows are as decided on 2026-12-06 (docs/CREATURE_REVIEWS.md, "Decided (2026-12-06, Phase
8)"); what the tale does not give, and I made, is listed under "Invented, fitting" below. Sources:
`tools/creatures/creatures/father_dagon.py` (body), `_paint.py`, `_clips.py` (carried clips, the stoop, his words), `_blows.py` (the
arms' blows), `_body.py` (the whole body's), `_fall.py` (stagger, fall, coming, phase's change).

## The tale, the sprite and the model

"Dagon" gives him one paragraph: "Vast, Polyphemus-like, and loathsome, it darted like a stupendous monster of nightmares to the
monolith, about which it flung its gigantic scaly arms, the while it bowed its hideous head and gave vent to certain measured
sounds." His features are the carvings': "damnably human in general outline despite webbed hands and feet, shockingly wide and
flabby lips, glassy, bulging eyes, and other features less pleasant to recall."

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| the outline | "damnably human in general outline", "vast" | a hulking fish-headed body, dorsal spines, gills | a man's outline grown vast: 10.94 m to the crown standing straight, carried crouched (some 9.5 m), heavy in the trunk and the arms |
| the arms | "its gigantic scaly arms" | two great arms | two long heavy arms that hang wide of him to below the knee |
| the head | "bowed its hideous head" | a fish's head on no neck | a man's head on a thick short neck, carried forward and level, that bows |
| hands and feet | "webbed hands and feet" | clawed hands | four long fingers and a thumb with webs between, broad feet with a web fanned to the toes |
| the lips | "shockingly wide and flabby lips" | a wide mouth | wide heavy lips past the cheeks, the lower hanging, pale; a slack jaw that never rests |
| the eyes | "glassy, bulging eyes" (two: the carvings are of men) | two | two lidless balls standing out of their sockets, glassy, a round dark pupil |
| the skin | "scaly" | olive, paler down the front, purple blotches | scales all over (some 14 cm on the trunk and limbs, small and close on face, hands and feet), the frames' olive, paler and yellower down the front, the frames' dull purple in soft blotches |
| what is left out | nothing of spines, gills or a fish's head | spines, gills, fish's head | none of them (decided: the carvings' features and no others; not a gourd) |
| his acts | he slides into view, darts, flings his arms about the stone, bows, gives measured sounds | seven blows | the same seven blows, each staged on his body (below) |
| his voice | "certain measured sounds" | | the recorded lines stay; a `speak` loop works the lips and jaw under them |

## Sheet (§12.1)

**Size and capsule**: colossus, 11 m high, 3.3 m in radius, both kept. The model stands 10.94 m to the crown at rest.

**Bones**: a plantigrade biped (`biped.py`), 29 bones, designed in a man's measures and grown 6.27 times (`S`); what the tools hold to
a man's size is grown with him in his own module (the weights' reach, the clay's margin, the grid's step). Parts (sixteen): hips,
chest, head, jaw, each arm, forearm and hand, each thigh, shin and foot. Anchors: the eyes, muzzle, mouth, brow, crown, chest, each
palm, each hand's web (`webL`, `webR`: the middle of the webbed fingers), heels, balls, feet, knees. Nothing is severed (`SEVER = {}`:
he bows and goes down whole). One chain: the jaw, slack. Follow-through down the chest, neck and head.

**His page** (1024 px, painted in code, `father_dagon_paint.py`): as the table. Brought to the frames' own mean
(`REVIEWED_MATTER`). Nothing keeps its own light.

![his page](father_dagon_page.png)

**The budget**: a horror's (check.py has no colossus's row): 20,000 / 9,000 / 4,000 triangles; 1,878,532 bytes; 21 clips, 2,161
frames.

**Hurt zones**: the simulation's own three bands stay (data/assemblyShape.ts by his `assembly`, which he keeps beside `model`): legs
to 3.74 m, torso to 7.92 m, head above, at his axis; stooped, the head zone is a column 1.155 m before him, 4.5 m high, 2.64 m in
radius. The simulation does not read a model's parts for this, and none was added. The model serves the bands: carried, his head is
high and out of reach; stooped, the crown is at 3.2 m up and 3.55 m before him, the brow at 2.8 m up and 2.9 m before him: inside
the stooped head zone.

**The stoop**: a loop clip named `stoop` (120 frames: the bow held, breathing), mixed over whatever plays while systems/hurt.ts says
he is stooped (from a blow's `open` frame through its recovery and 24 frames more; a stagger; a parry). The machinery is the one
made for Mother Hydra (render/models/modelPlayer.ts `stoop`, modelViews.ts), shared. The bellow has no `open`: his head does not
come down in it, and systems/hurt.ts is unchanged.

## Clips (§8)

`idle` (480 f), `walk` (his wade, 110 f, a stride of 4.5 m), `run` (84 f, 6.6 m; he wades at his own 2.6 m/s and runs only above
2.8), `turn`, four `hurt_*` (30 f: he gives little), `stagger` (34 f; `guardBreak` and `parried` borrow it), `death` (80 f),
`arrive` (150 f, bid by his scene), `phase` (140 f, at his phase's change), `stoop` (loop), `speak` (loop), and his seven blows on
the game's frames.

## His blows (as decided)

No blow added, replaced or cut; **no number changed**: every window, reach, radius, arc, damage and frame count is the game's as it
was. Each now names its performer (`by`) and origin (`from`) in data/bossMovesDream.ts.

| blow | by / from | as the clip has it | worst gap |
|---|---|---|---|
| `dagon_arms` (84 f, hit 38..44, arc 110..-110) | `arms` / `palmR` | gathered at his right, the trunk low; both arms flung round him, the right hand from behind his right to before him (38..41), the left on from there out behind his left (41..44), the trunk turning 110 degrees after them | inside by 67 cm |
| `dagon_monolith` (95 f, hit 43..48) | `arms` / `palmR` | drawn up to his height, both arms raised over him; brought down together into the flood 6.2 m before him, his whole weight and then his head after them | inside by 3.07 m |
| `dagon_wake` (80 f, hit 32..40, arc 40..-40, reach 17.4 m) | `handR` / `webR` | down onto his left hand; the right arm's webbed hand swept flat through the flood from his right to his left, 10.7 m out, his whole length thrown after it (the hips 3.8 m forward of his feet) | inside by 20 cm |
| `dagon_tide` (110 f, wave at 56) | `chest` / `chest` | drawn up to his height, the arms lifted wide, held; his bulk let fall forward onto both hands on frame 56, the frame the wave leaves him | (no hit sphere) |
| `dagon_bellow` (90 f, mind 34..50) | `jaw` / `mouth` | the breath drawn; the head bowed, the arms half round before him as about the stone; the jaw opened and half shut in a measure, five beats across the window | (no hit sphere) |
| `dagon_wade` (114 f, carried 14.4 m over 44..68, hit 50..68) | `arms` / `chest` | the dart: squatted down into the flood through the wind-up, the face kept on the investigator; thrown low and long as he is carried, both arms out before him; caught on his hands | inside by 3.73 m |
| `dagon_breach` (98 f, hit 48..54, ring 19.7 m) | `chest` / `chest` | sunk to his arms in the flood; the whole trunk heaved up out of it, the arms flung up and out | inside by 9 m |

After each blow that opens him he is left bowed over his hands (the stoop), and gets up.

**Lines changed** (the tide's and the wade's as decided; the wake's and the bellow's because they were no longer true of what is
shown), in en, de, es, fr (data/lang/story/*/blows.ts):

- wake: "His webbed hand sweeps the flood at you, far out. Guard it, and come back in."
  reaches you, or leave the lane."
- bellow: "He bows his head and gives out measured sounds that take the mind. Steady yourself."
- wade: "He gathers low in the water, then darts at you, hard to stop. Step aside at the last."

## His phase's change, his coming, his fall

**Phase** (`phase`): the tale's sentence performed whole where he stands: the arms flung wide, brought round as about the monolith,
the head bowed, three measured openings of the lips, and up.

**Coming** (`arrive`, bid at 0.2 s of his scene, data/cutscenesBoss.ts; shots, words and timing unchanged): "With only a slight
churning to mark its rise to the surface, the thing slid into view above the dark waters": half down and still, the head bowed, as
the picture brings him up out of the floor; then the head lifted. A model now comes up out of the ground as a great body's
assembly did (one line in render/models/modelViews.ts: `look.appear`, `look.sink`).

**Fall** (`death`; data/bossDeathsDeep.ts unchanged: "He bows his head once more and goes down beneath the reef"): struck, the arms
come round before him once more, the head bows, he goes down onto his hands and holds, and the death's own sinking takes him under.

## Invented, fitting (the author's rule of 2026-12-07)

The tale gives the rise, the dart, the arms about the stone, the bowed head and the measured sounds. Everything else below is mine,
for the author to strike:

1. **His carriage**: crouched, the trunk leaning over bent legs, the arms hanging wide to below the knee, the head carried forward.
2. **The bow as a frog's squat**: stooped, he sits as a frog does, the knees thrown wide, both hands set in the flood between them,
   the head hung low before him. (The painted stoop is on all fours; with his hands outside the knees the arms passed through the
   thighs.)
3. **Idle**: three slow breaths of unequal length, the weight shifted from foot to foot, the slack lip falling on each breath, the
   webbed fingers opening and closing.
4. **The wade**: each foot lifted clear of the flood and set down broad, the trunk rolling over it; a run he never reaches alone.
5. **Hurts**: he gives little; a stagger rocks him back on his heels.
6. **`dagon_monolith`'s staging**: both arms raised and brought down together (the game had only "his whole weight").
7. **`dagon_wake`'s cause**: one webbed hand swept through the flood from a lunge onto the other hand.
8. **`dagon_tide`'s cause**: the fall of his bulk onto both hands.
9. **`dagon_breach`**: sunk to his arms, then heaved up with the arms flung up and out.
10. **The dart's wind-up**: the frog's squat with the face kept up, before the tale's dart.
11. **The bellow's measure**: five beats of the jaw, the arms half round before him (the tale has the bow and "measured" only).
12. **The fall's order**: arms round, bow, down onto the hands.
13. **`speak`**: the lips and jaw working under his recorded lines.
14. **The paint's detail**: scale sizes, the paler front, the webs paler than the fingers, pale lips, the pupils round.

## Proof (§13)

Idle under the moon: front, three-quarters, his left, his back (the arena's pillars stand in some views; the lens is 22 m off and
5 m up):

![four sides under the moon](father_dagon_turn_moon.png)

By the lantern, front and left:

![by the lantern](father_dagon_turn_lantern.png)

Beside the sprite at 15, 30 and 60 m, front and three-quarters (`blockout`):

![blockout](father_dagon_blockout.png)

Each blow at its strike with the fight's volumes drawn (rows: the arms at 38, 41, 44; the monolith at 34 and 43, the wake at 36;
the wake at 40, the wade at 50 and 68; the breach at 40 and 48):

![strikes](father_dagon_strike.png)

His acts from the front (the stoop; the fall at 30 and 80; the phase at 22, 46, 66; the tide at 40 and 56; the bellow at 42; his
coming at 40; the wade at 20):

![acts](father_dagon_acts.png)

`check.py father_dagon`: clean. Self-touch: the deepest 2.0 cm, on one frame of `dagon_arms` (the right hand and the right thigh,
brief; the gate allows it); every other clip 0.0 cm. Three passes of looking: (1) the scales read as pale spots, the eyes as dark
holes, the hands as fists, the sole lay 7.8 cm under the ground: scales made smaller and quieter, eyes larger, hands opened, sole
raised; (2) the eyes read as bright toy eyes: darkened to glass, the pupil widened; a stronger back and belly turned red and white
in the game's light: taken back; (3) as shown.

## What I could not judge

- **His colour in the game's light.** The page is the frames' olive; under the arena's moon he reads grey-olive and the purple
  blotches read reddish, where the sprite reads bright purple with a pale belly. I did not find why a model is lit so much duller
  than its sprite here, and left it.
- **Whether he reads as Dagon or as a great ape.** A man's outline was decided; at 30 m the scales are lost and the face is small.
- **The lunges against his hurt bands.** In `dagon_wake` and `dagon_wade` the body goes metres before the axis its bands stand on
  (the head 7 m out in the wake), so a blade can meet the picture and miss the band. The bands were not mine to move.
- **Motion in play.** I looked at still frames; no video, no fight played. The knees thrown wide over planted feet in the stoop,
  and the 0.3 s mix into it, I have not watched moving.
- **The temple.** Every picture is the arena; I did not look at him in the flood, nor at his scene's framings with a body of depth.
- **Balance.** `npm run audit` (tests/balance.test.ts) was not run; no number changed. He is not added to `RECALIBRATED`
  (data/bossPunish.ts): that changes the pair's fight and is the coordinator's call.
