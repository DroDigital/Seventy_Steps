# The Unnamable

Built 2026-12-06 by docs/CREATURE_MODELS.md §12's method, to what was decided that day (docs/CREATURE_REVIEWS.md §8 and "Decided
(2026-12-06)" 6-7): a gelatinous mass that is mostly unseen, with eyes (six, one of them blemished) and the horns, the split hoof and
the clawed hands put out of it; no tentacles; the lash is the threshing, the boards are falling bricks and plaster, the maw ends in
the horns; and it is never seen whole: a part shows only as it strikes. The second body of the plan `soft` (after the Being from
Beyond), and the first that is never seen whole. Its files: `tools/creatures/creatures/the_unnamable*.py` (the body, its clay, its
carried clips, its blows, its page), `src/render/models/modelShows.ts` (what shows of it and when), `skinGhost` in
`src/render/shaders/skin.ts`, the numbers `UNSEEN` in `src/data/creatureFx.ts`, the test `tests/modelShows.test.ts`.

## The tale, the sprite and the model

**The tale's words** ("The Unnamable", written 1923, Weird Tales, July 1925):

> "It was everywhere—a gelatin—a slime—yet it had shapes, a thousand shapes of horror beyond all memory. There were eyes—and a
> blemish. It was the pit—the maelstrom—the ultimate abomination. Carter, it was the unnamable!"

> "...the marks of horns on his chest and of apelike claws on his back; and when they looked for prints in the trampled dust they
> found the mixed marks of split hooves and vaguely anthropoid paws."

> "...a beast with horns four inches long, but a face and jaw like yours and mine." ... "a blemished eye"

> "...a noxious rush of noisome, frigid air ... a piercing shriek just beside me ... I was knocked from my gruesome bench by a
> devilish threshing of some unseen entity of titanic size but undetermined nature ... the fall of loose bricks and plaster"

> "...gored or smothered"; "a vortex of withering, ice-cold wind"

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its shape | "a gelatin—a slime", "everywhere" | a blue heap with five tentacles | a heap of grey jelly, nine lumps melted together and sagging, slime run from it over the ground; no tentacles |
| its eyes | "There were eyes—and a blemish"; "a blemished eye" | six lit eyes | six eyes set in its skin, of different sizes, unlit; the largest filmed over (the blemish) |
| its shapes | "a thousand shapes"; the wounds name horns, a split hoof, apelike claws | | only those: two horns, one split hoof on a shank, two clawed hands, each a piece of its own put out of the mass on a root of jelly. No face, no jaw, no other shape |
| who sees it | "some unseen entity"; nobody sees it till the end | a faint sprite, plain as it strikes | never whole: the mass is a shimmer in the air whatever it does, the eyes and the shapes are not drawn at all, and a part shows only while its clip shows it |
| how it moves | "everywhere" | it bobs | it flows: its fore pours ahead and the rest is dragged after, no step, no print |
| how it strikes | "gored or smothered"; "threshing"; "ploughed and kicked" | tentacles lash | its fore closes over (smothered); its bulk threshes round with the hoof and the claws flung out of it; its horns gore |
| how it dies | | it fades | each shape thrust out of it in turn, the eyes opening and shutting, then a slime sinking flat (the line in data/bossDeathsWaking.ts, kept) |

No recorded line and no field note describes its look; none is changed.

## Sheet (§12.1)

**Size and capsule** (data/bodies.ts, unchanged): `blob`, scale 3.2: 2.24 m high, 1.152 m in radius. The mass stands 2.12 m at its
top lump and about 2.1 m across.

**Bones** (24): root; `bulk`, the middle of the mass, which every clip carries and turns; eight lumps on it (`base`, `foreL`,
`foreR`, `lip`, `back`, `sideL`, `sideR`, `top`), each heaving in its own time (`<lump>_at`); six eyes, each on the lump it is set
in and kin to any other lump its lids reach (`SET_IN`); and for each shape a bone and a root bone that moves as it does (`horns`,
`hoof`, `handL`, `handR` and their `...Root`), so a shape thrown out or swept round the mass tears nothing. The hoof and the hands
turn about the mass's middle; the horns about a point behind them. The shapes' clay does not touch the mass's (20 cm clear at rest).
The shapes are built at a man's and a beast's size and grown by 1.4 (`GROW`).

**Parts**: `bulk` (the mass but its fore), `mass` (its fore: `foreL`, `foreR`, `lip`), `eyes` (three), `eyesFore` (the three in its
fore), `horns`, `hoof`, `handL`, `handR`, `roots`. Anchors: `crown`, `core` (the middle of the unseen mass: the shriek and the wind
have no organ in the tale), `mawL`/`mawR` (the fore), `hornL`/`hornR`, `hoof`, `clawL`/`clawR`. `STRIKES`: the engulf and the rush by
the fore, the threshing by the hoof and both claws, the goring by both horns. Nothing is severed (`SEVER` empty: its death is its
own, no `gore`). No chains.

**Morphs** (four, moving only the mass and its eyes): `quiver` (5 cm standing ripple, run on by the shader), `gather` (drawn in and
heaped: the pit its wind draws toward), `spread` (its fore thrown wide and over), `sag` (slumped to a slime).

**Never seen whole** (`unseen()`, written into the model's meta by build.py; read by `modelShows.ts`): `hidden` parts (`eyes`,
`eyesFore`, the four shapes) are not drawn unless a clip shows them; everything else is never more opaque than the stalker's shimmer
(`UNSEEN.shimmer` 0.2), whatever its look asks. A clip's showings are (part, in from, in by, out from, out by, how opaque); a part
comes and goes by at most `UNSEEN.ease` (9) of the way a second. Each part's opacity is written below zero into the row's part table
and read by `skinGhost`, so the skin between a part shown and the body unseen thins from one to the other. No format change.

| clip | what shows |
|---|---|
| idle, walk, run, turn, the four hurts, stagger, `unnamable_shriek`, `unnamable_boards`, `unnamable_rush`, the wind-up of `unnamable_maw` | nothing: a shimmer |
| `unnamable_engulf` | its fore and the eyes in it, in over frames 4 to 24, out by 72 |
| `unnamable_lash` | the hoof and both hands, in over 4 to 20, out by 64 |
| `unnamable_maw` then `unnamable_maw_shut` | the horns, in over the pull's last 26 frames, held through the goring, out by frame 46 of it |
| `phase` | all six eyes (frames 6 to 90), the horns a moment (0.8) |
| `arrive` | all six eyes (frames 14 to 104) |
| `death` | the horns, the hoof, the hands, each for some twenty frames in turn, the eyes twice; then the slime at 0.55 |

**Clips** (19): `idle` (3.5 s), `walk`, `run`, `turn`, four hurts, `stagger` (also `guardBreak` and `parried`, `BORROWS`), `death`,
`phase`, `arrive`, and its seven blows on the game's frames: `unnamable_engulf` (92 frames, hit 36 to 42), `unnamable_lash` (93, hit
34 to 46: the bulk thrown across and the limbs swept from behind round its right to before it, as the game's arc 180 to 0),
`unnamable_shriek` (70), `unnamable_boards` (88: it threshes in place, the marks laid at 32), `unnamable_rush` (114, hit 45 to 63),
`unnamable_maw` (81: it whirls once round as it draws) and `unnamable_maw_shut` (67, hit 6 to 12: the horns thrust out before it and tossed across, from its right to its left).

**What it lays**: nothing: no feet, no contacts, no print.

**Its page** (painted by `the_unnamable_paint.py`; its matter and its size are in the last section since 2026-12-28): grey slime, darker in its folds, clotted, wet where it faces up;
the shapes dark hide going to horn at their ends, the horns ringed; the eyes pale with a dark iris, the blemished one filmed. No
light of its own. Nothing is taken from the painted frames (their blue and their tentacles are what the decision outranks).

![its page as first painted in code](the_unnamable_page.png)

## Block-out (§12.2)

At 5, 10 and 25 m under the moon, drawn whole for the picture (`creature_shots.mjs ... blockout --whole`), beside the painted frames:

![the block-out](the_unnamable_blockout.png)

## Passes in the game (§12.5)

**Pass 1** (turn, whole and as the game draws it; each blow at its strike). Faults: as its fore closed over, the eyes set in the
fore stayed undrawn and left holes in it; the side eyes' lids lay across two lumps and passed into the one they did not ride (the
gate: 6 to 8 cm in walk, run, turn, death and the engulf). Mends: the fore's eyes are a part of their own (`eyesFore`), shown with
the fore; the two side eyes moved to sit in their own lumps, each eye kin to the lumps its lids reach and carried by them in their
share.

**Pass 2** (the blows from further off, the arrival, the fall). Faults: the first pictures were framed too near to hold the shapes
flung out of it; at 8 m the arrival's eyes are a few texels. Mends: the proof's blows are taken from 6.5 m, the eyes from 3.4 m (the
arrival's own shots stand at 1.8 to 2.8 m). Before any picture the rush had shown its fore dimly; it shows nothing now, as its line
says ("It rushes the length of the room, unseen").

**Pass 3** (the proof below). The mass is a shimmer on every side; the fore, the hoof and hands, and the horns each come plain as
their blow strikes and go; the eyes stand alone in the shimmer at the arrival and the phase's turn. Left, not mended: see "What I
could not judge".

## Proof (§13)

As the game draws it, idle, four sides and two quarter views under the moon (the model at the left, the painted frames at the right):

![as the game draws it](the_unnamable_turn_moon.png)

The same drawn whole, for this sheet alone (`--whole`; the game never draws this):

![drawn whole, for the sheet](the_unnamable_turn_whole.png)

Its blows at their strike, the game's volumes drawn (`strike ... --volumes --dist 6.5`): the engulf (40), the threshing (38, 46),
the goring as it first was (`unnamable_maw_shut`, 8: the burst's sphere all round it, since reshaped, below), the rush (50) and the shriek (22), the last two showing nothing:

![its blows at their strike](the_unnamable_strike.png)

Its eyes at the arrival (`arrive`, frame 50) and as its phase turns (`phase`, 46):

![the eyes](the_unnamable_eyes.png)

Its fall (`death`, frames 5, 15, 28, 62): the horns, then the hoof, the hands, then the slime:

![its fall](the_unnamable_fall.png)

**Size and load**: `public/creatures/models/the_unnamable.s7m` is 1,746,410 bytes (729,582 gzipped): 12,000 / 6,000 / 2,800
triangles, 24 bones, 19 clips, four morphs, one 1024 px page. `check.py the_unnamable` is clean; the self-hit gate with it: the
deepest touch is 0.9 cm (`unnamable_maw`), 1.5 allowed, every other clip 0.0. The gate measures little of this body: all its lumps
and shapes hang from `bulk`, two joints or fewer apart, and only an eye against a lump it is not set in is measured.

## Mended after the author's reading (2026-12-06)

**The goring is the horns'** (reshaped, docs/CREATURE_MODELS.md §9). `unnamable_maw_shut` was the library's burst: all round the
body, reach 0, radius 3.91 m, height 0.67, with the burst's ring. It is now a volume before the body, carried across by the horns:
reach 2.28 m, radius 1.63 m, height 1.3, arc 45 to -45 (from its right to its left over the hit's six frames), so its far edge is
where the burst's was (3.91 m) and nothing behind or beside the body is harmed. Wind-up (6), hit window (6 to 12), damage (59),
poise (78) and the pull before it are as they were. The clip turns the heap to carry the horns along the arc (`gore`, `toss`), and
`check.py` holds both horn tips inside the game's volume on every frame of the hit. The pictures follow the data: the telegraph is a
sector before it, the ring burst is gone (a swing's streaks instead). Its line ("...then roll as its horns come.") stays true.
It is easier than it was: one who circles out of its front during the pull is not struck. No number was moved to answer that.

Above: frames 6, 9, 12 with the game's volume drawn; below: from before and above it, frames 4, 7, 9, the sector on the ground:

![the goring, reshaped](the_unnamable_gore.png)

**The falling bricks, seen.** `unnamable_boards` photographed with its marks about the investigator (`creature_shots.mjs ... strike
unnamable_boards --marks --frames 60,76,81,84,92,100`): the five rings, brick and plaster pieces coming down over each in its last
24 frames, then the pieces thrown low and the dust standing. Mended on seeing it: the pieces were a few specks (now three a frame
and larger); the burst was drawn twice and lit the floor (one burst, unlit: fallen brick lights nothing).

![the falling bricks](the_unnamable_bricks.png)

## What I could not judge

- Whether the reshaped goring leaves the second phase too light: a narrower hit is easier, and only the audit's balance run says by how much.
- The bricks' telegraph rings are bright cream on the dark floor (the plaster's colour through the game's telegraph): readable, but they glow more than plaster would.
- The horns are 1.4 times a beast's, not "four inches": "gigantic bestial forms" was read over the diary's line. If they should be
  small, `GROW` is one number.
- Whether a shimmer of 0.2 with nothing else is fair to fight: the telegraphs, the lines and the sounds carry the wind-ups of the
  shriek, the bricks and the rush, as before; the engulf, the threshing and the goring show their part from early in the wind-up.
- The hurts and the stagger show nothing (the strict reading of "a part shows only as it strikes").
- The sound of the threshing (`rip`, for the library's `whip`) and of the bricks (`rattle`) were chosen unheard.
- No video was taken; the easing of a part's coming and going was judged from stills alone.

## The generator's own pictures, worn unbaked (2026-12-28)

It has a body built in code, so there is no generator's picture of it. Its painter lays matter cut from the pictures of other creatures over it
(`tools/creatures/wear_swatch.py`), at 347 texels to the metre where there were 174: `the_unnamable_painted.jpg`, 2048 px a side.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

What the matter is (`the_unnamable_paint.py`): the jelly is a moon-beast's wet folds, and where it is thickest the clotted slime on the breast of one of the Other
Gods, both gone grey. The hands and the shank are that god's creased flank; then comes horn: Lilith's ringed horn is wound about the two horns (`wound`), and a
gug's claws are on the fingers and the split hoof. The six eyes are three of Rhan-Tegoth's, each rolled its own way (`LOOKS`) and a little of the jelly's grey
in their lids; over half of the largest lies the blind white of a flying polyp's, the blemish. They are wet and have a gleam in them, and nothing of it is lit.
The hands, the shank and the hoof are lighter than the slime they come from would be (`DARK`, `WALL`), for by moon their creases were lost. A change to
the body needs only its painter run again: no picture has a place of its own on it.
