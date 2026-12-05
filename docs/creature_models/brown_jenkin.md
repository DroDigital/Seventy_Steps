# Brown Jenkin

Phase 6 (docs/CREATURE_MODELS.md §15), by §12's method and its decided table (docs/CREATURE_REVIEWS.md §5, decided 2026-12-05: the
author's "go" to all seven): Keziah's familiar, the tale's rat-thing at a good-sized rat's size and not its painted frames' shaggy
beast as big as a dog. It comes out of the walls to her aid when she is half spent. Its files:
`tools/creatures/creatures/brown_jenkin*.py` (the body, its tail, its clips, its blows, its page), its blows' data in
`src/data/bossMovesFirst.ts`, its death's in `src/data/bossDeathsWaking.ts`.

## The tale, the sprite and the model

**The tale's words** ("The Dreams in the Witch House", written 1932, Weird Tales, July 1933):

> "...no larger than a good-sized rat ... it had long hair and the shape of a rat, but its sharp-toothed, bearded face was evilly
> human while its paws were like tiny human hands."

> "It had hellishly long, sharp, canine teeth"; "its yellowish-white fangs glistened shockingly"; "four tiny hands of demoniac
> dexterity".

> "...the furry thing ran up the dreamer's clothing to his shoulders and then down his left arm, finally biting him sharply in the
> wrist just below his cuff."

Its bones: "the long, brownish hairs", "a miniature, monstrously degraded parody of a human skull", paws "more typical of a
diminutive monkey than of a rat". Its frames make it a shaggy beast as big as a dog with a man's bearded face and a rat's clawed feet:
the size and the claws are not the tale's, and by §3 the tale outranks them.

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its size | "no larger than a good-sized rat" | as big as a dog | a good-sized rat: 0.165 m at the shoulder, about 0.27 m from nose to rump, and its tail as long again |
| its coat | "long hair and the shape of a rat", "the long, brownish hairs" | shaggy | a long, shaggy brown coat, darker down the spine, greyer under the belly, matted in clumps, tufts along the back |
| its face | "sharp-toothed, bearded face was evilly human", a skull "a miniature ... parody of a human" | a bearded man's face | a small, flat human face under a round skull: a brow, a nose, a lip drawn back, a beard below; bare and grey |
| its teeth | "hellishly long, sharp, canine teeth", "yellowish-white fangs" | | four fangs, the upper two long, down over the lip, yellowish-white |
| its paws | "like tiny human hands", "four tiny hands of demoniac dexterity" | a rat's clawed feet | four tiny bare hands, fingers and a thumb, at the ends of all four legs; no claws |
| its tail | (the tale gives none past "the shape of a rat") | | a rat's naked tail, ringed with scales |
| its voice | "a kind of loathsome titter" | | its sounds; its idle sits up and rubs its face, tittering |

## Sheet (§12.1)

**Size and capsule** (data/bodies.ts): quadruped, scale 0.3: 0.165 m high. Its capsule is a long low body (`sprite.body`: 0.55 of its
height high, 0.9 of its scale wide, 0.27 m), a rat's length from nose to tail, so the cane's arc finds it on the floor
(tests/reach.test.ts).

**Bones**: the rats' jointed quadruped (`rat_swarm.py`) at 1.1 of its size, with a flat face where the rat has a snout and a chin
where it has a jaw, and a tiny hand of two fingers and a thumb at each paw and foot. Five bones of the tail, swung by a chain. Parts
as the rat's. Anchors besides the eyes and muzzle: `mouth` (between the fangs, what bites), the four hands. Its gait cycles are capped
at the rats' 6 a second (`CADENCE`).

**Its page** (512 px, painted in code, `brown_jenkin_paint.py`): the brown coat streaked and clumped, the spine darker, the belly
greyer, grimed low; the face and the hands bare and grey, creased; the tail a dull ringed flesh, darker to its tip; the fangs
yellowish-white; the eyes dark, lit of nothing. The coat brought to the frames' own mean. Nothing keeps its own light.

**The budget**: a horror's, at its low end: 8,200 / 4,000 / 1,800 triangles; the tail and the four fangs are 64 of the first, made by
hand.

## Clips (§8)

Eighteen. **Carried**: `idle` (it sits up and rubs its face with its tiny hands, tittering), `walk` and `run` (a rat's patter, its
legs at the rats' cadence), `turn`, four hurts. **Its own**: `stagger`, `death`, its blows below. A dart aside plays its run
(`BORROWS.evade`). **Laid over whatever plays**: `phase`, its second phase's coming: it sits up on its haunches and titters.

## Its blows (as decided)

Each on its move's frames from the game (`build/game.json`); what strikes is within 0.15 m of the game's hit sphere on every frame the
blow is open (check.py).

| blow | performed by | as the clip has it | worst gap |
|---|---|---|---|
| `jenkin_nip` | `mouth` | gathered low, a dart in and a bite at the ankle, and back | 7 cm out from it |
| `jenkin_hands` | `mouth`, its hands | a leap onto the leg; it clings and runs up the clothing on its tiny hands, and bites at the wrist's height | inside by 13 cm |
| `jenkin_gnaw`, `_2`, `_3` | `mouth` | three quick bites low, the head snapping from side to side | inside by 2 to 3 cm |
| `jenkin_heart` | `mouth` | it leaps and runs up the body to the chest and bites there: "something had eaten his heart out" | inside by 11 cm |
| `jenkin_scurry` | `mouth` | out of the wall, pattering across the floor at the investigator's feet, 5.5 m, at the end a bite | 2 cm out from it |

## Its fall

**Its fall** is the tale's (data/bossDeathsWaking.ts): "With one savage kick he sent the morbidity over the edge of the gulf and heard
it whimper on some level far below." Kicked, it rolls over onto its back, scrabbling with its tiny hands, and is still as the death's
treatment carries it over the brink into the dark; a few small bones are left.

## Proof (§13)

Pending: the pictures are taken once the model is built.

**Size**: `public/creatures/models/brown_jenkin.s7m` is 755,352 bytes (418,168 gzipped): 8,185 / 3,999 / 1,799 triangles, 28 bones,
18 clips, one 512 px page. `check.py brown_jenkin` is clean and so is the self-hit gate: nothing passes through its own body on any
frame of any clip, the deepest touch 0.5 cm (in the scurry); no bone turns more than 57° between two frames (the forelegs, folding
under it as it leaps for the chest). It stands 0.163 m at its highest.

**Its balance** (`BALANCE_WRITE=1 npm run audit`, docs/BALANCE.md): at its standing (the fourth horror met) the bot's fight with it cost 0.36 of a life against a floor of 0.36. So (2026-12-05) its damage is 27 (from 24): 0.42 of a life.

## What I could not judge

Whether a rat-sized body reads at all at 10 m in a dark garret: it is meant to be hard to see, as the tale's is, and its titter and
the rats about it tell where it is. The tiny hands at that size by eye.
