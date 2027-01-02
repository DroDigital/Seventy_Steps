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

**Its page** (painted by `brown_jenkin_paint.py`; its matter is told in the last section): the brown coat streaked and clumped, the spine darker, the belly
paler, grimed low; the face bare and grey, creased, the hands bare and much paler; the tail a dull ringed flesh, darker to its tip; the fangs
yellowish-white; the eyes dark, lit of nothing. Nothing keeps its own light but the fangs (since 2026-12-28).

**The budget**: a horror's, its headroom used (Phase 6b, 2026-12-05): 14,000 / 6,800 / 3,000 triangles; the tail and the four fangs
are 64 of the first, made by hand.

## Clips (§8)

Eighteen. **Carried**: `idle` (it sits up and rubs its face with its tiny hands, tittering), `walk` (its feet in a monkey's order, each
hind foot and then the other side's hand, as its paws are "more typical of a diminutive monkey than of a rat"; the rats walk a rat's),
`run` (that order quickened to an amble, a patter with a foot always down and no bound: the rats gallop), `turn` (a patter round in
the walk's order), four hurts (it cowers low, the lips drawn off the fangs, and turns its man's face aside, round over its shoulder
from a blow behind; the rats rear and squeal). It carries its flat face up, looking ahead, where a rat's snout goes low and
searching, at the rats' cadence (`CADENCE`). **Its own**: `stagger` (knocked flat on its belly and slewed round, the four hands
splayed on the floor), `death`, its blows below. A dart aside plays its run (`BORROWS.evade`). **Laid over whatever plays**:
`phase`, its second phase's coming: it sits up on its haunches and titters.

## Its blows (as decided)

Each on its move's frames from the game (`build/game.json`); what strikes is within 0.15 m of the game's hit sphere on every frame the
blow is open (check.py).

| blow | performed by | as the clip has it | worst gap |
|---|---|---|---|
| `jenkin_nip` | `mouth` | gathered low, a dart in and a bite at the ankle, and back | 7 cm out from it |
| `jenkin_hands` | `mouth`, its hands | a leap onto the leg; it clings and runs up the clothing on its tiny hands, and bites at the wrist's height | inside by 13 cm |
| `jenkin_gnaw`, `_2`, `_3` | `mouth` | three quick bites low, the head snapping from side to side | inside by 2 to 3 cm |
| `jenkin_heart` | `mouth` | it leaps and runs up the body to the chest and bites there: "something had eaten his heart out" | inside by 11 cm |
| `jenkin_scurry` | `mouth` | out of the wall, pattering across the floor at the investigator's feet (its run's amble), 5.5 m, at the end a bite | inside by 1 cm |

## Its fall

**Its fall** is the tale's (data/bossDeathsWaking.ts): "With one savage kick he sent the morbidity over the edge of the gulf and heard
it whimper on some level far below." Kicked, it rolls over onto its back, scrabbling with its tiny hands, and is still as the death's
treatment carries it over the brink into the dark; a few small bones are left.

## Proof (§13)

The four sides beside the sprite, idle, under the moon (`creature_shots.mjs brown_jenkin turn`); the model at the left of each frame,
the painted frames at the right. At a good-sized rat's size it is a small dark shape on the floor beside its frames' dog-sized beast:

![four sides under the moon](brown_jenkin_turn_moon.png)

The same by the lantern (`--light lantern`):

![four sides by the lantern](brown_jenkin_turn_lantern.png)

Close, the lens brought down to it (`clip idle --dist 0.9 --h 0.3 --aim 0.1`): the long brown coat, the small grey bearded face with
its fangs over the lip, the tiny hands, the naked ringed tail:

![close, four sides](brown_jenkin_close.png)

Its silhouette beside the sprite's at 5, 10 and 25 m (`blockout`): at 10 m a few pixels on the floor, at 25 m not to be seen, as a rat
in a dark garret is not; its titter and the rats about it tell where it is:

![at 5, 10 and 25 m](brown_jenkin_blockout.png)

Its blows at a frame they strike on, the game's volumes drawn (`strike <move> --volumes`, the lens lower and nearer: red the blow's
sphere, green the capsule it is struck by): the nip at the ankle; the hands, up the leg at the wrist's height; a gnaw; the heart, up at
the chest; the scurry's bite at its end. Its capsule stays on the floor while it climbs:

![its blows at their strike frames](brown_jenkin_strike.png)

Its acts, close (`clip`): sitting up to rub its face (idle, frame 60), its second phase's titter on its haunches (frame 30), and its fall,
kicked over onto its back, the hands scrabbling (frames 8, 24, 40):

![its acts](brown_jenkin_acts.png)

The killing blow (the cane's first light blow, `cut light1 --kill`; frames 2 to 70). The green motes are the Echoes the investigator
draws in:

![the killing blow](brown_jenkin_kill.png)

Its page as it was first painted (512 px, in code):

![its page](brown_jenkin_page.png)

**Size**: `public/creatures/models/brown_jenkin.s7m` is 1,823,280 bytes (756,482 gzipped): 13,985 / 6,799 / 2,999 triangles,
28 bones, 18 clips, one 1024 px page (rebuilt 2026-12-06, Phase 6b; before, 756,468 bytes and a 512 px page). `check.py brown_jenkin`
is clean and so is the self-hit gate: nothing passes through its own body on any frame of any clip, the deepest touch 1.4 cm (knocked
flat in the stagger, the right foreleg on its head); no bone turns more than 58° between two frames (the forelegs, folding under it as
it leaps for the chest). Its self-hit pass took about 45 minutes with four workers on a shared machine, the longest of all: at 14,000 triangles on a body 16 cm
long, every point lies within the 8 cm sought of most of its faces. It stands 0.163 m at its highest.

**Its balance** (`BALANCE_WRITE=1 npm run audit`, docs/BALANCE.md): at its standing (the fourth horror met) the bot's fight with it cost 0.36 of a life against a floor of 0.36. So (2026-12-05) its damage is 27 (from 24): 0.42 of a life.

## What I could not judge

Whether a rat-sized body reads at all at 10 m in a dark garret: it is meant to be hard to see, as the tale's is, and its titter and
the rats about it tell where it is. The tiny hands at that size by eye.

## The generator's own pictures, worn unbaked (2026-12-28)

It has a body built in code, so there is no generator's picture of it. Its painter lays matter cut from the pictures of other creatures over it
(`tools/creatures/wear_swatch.py`), as fine as its page was and in full colour, where that had a palette: `brown_jenkin_painted.jpg`, 1024 px a side.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

What the matter is (`brown_jenkin_paint.py`): the coat is from the flank of one of Ulthar's cats, brown, darker down the spine; the man's face is Charles Le
Sorcier's, gone grey and dull, with the coat's own hair hanging under it for the beard; his brow's skin is on the four tiny hands, and a zoog's warted tail on
the naked one. The hands are far paler than the coat, or they are lost in it. The fangs "glistened shockingly": they are lit (`GLISTEN`), before a darkened mouth
and beard, and because they are thinner than a dot of the game's picture each upper one is painted once more, broader and longer, on the lip and the beard right
behind it (`stroke`). The eyes are dark, and `src/data/eyeLights.ts` has no line for them. Seen and left: as it stands at rest the hind feet are a little
parted from the legs; that is the body's, and older than this picture.
