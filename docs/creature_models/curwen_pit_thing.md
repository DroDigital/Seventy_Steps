# The Thing in Curwen's Pits

Phase 10 on paper (2026-12-07; docs/CREATURE_REVIEWS.md §21), built since (below: "How it was made"). A horror of Providence
(`src/data/entities/named.ts`, `stationary_horror`, `canonLooks: false`, no standing of its own), met in the pit room of Curwen's
Catacombs (`src/data/dungeonsWaking.ts`, room `pits`) on the way to Joseph Curwen. Its blows' data `src/data/bossMovesMiddle.ts`; their
review and the decisions are §21 and "Decided (2026-12-07, Phase 10)".

## The tale's words

"The Case of Charles Dexter Ward" (Weird Tales, 1941), read on hplovecraft.com and checked by a script against that text. Its well:
"the brick-faced top of a cylindrical well perhaps a yard and a half in diameter and devoid of any ladder"; "He knew that what he had
seen could never climb up the slippery walls". What Willett sees: "something dark was leaping clumsily and frantically up and down at
the bottom of the narrow shaft"; "that sound of blind, futile scrambling and slippery thumping". What they are: "It was like some of
the carvings on the hellish altar, but it was alive. Nature had never made it in this form, for it was too palpably unfinished. The
deficiencies were of the most surprising sort, and the abnormalities of proportion could not be described."; "entities which Ward
called up from imperfect salts". How they live: "Whatever the things were, they could not lie down in their cramped spaces; but must
have crouched and whined and waited and feebly leaped". Their teeth: "the sound of crunching teeth".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "too palpably unfinished"; "the abnormalities of proportion could not be described" | "a pinkish-tan lumpy mound" | a lumpy trunk, crouched, too big for its well, unfinished: one shoulder high, the other missing |
| its colour | "something dark" | pinkish-tan | old flesh gone dark grey, dusted bluish-grey with the salts it was raised from; the frames' pink only in the wet folds |
| its mouth | "the sound of crunching teeth" | "a gaping hole on top" | the frames' hole on top as its mouth, ringed with teeth |
| its limbs | "deficiencies were of the most surprising sort" | "tentacles at its base" | three limbs never finished, of unequal length: one too long and boneless at the end, one with a half-made hand, one a stump |
| its eyes | nothing | three eyes | three, one set wrong: the two of its face, and one more in the raw flesh of its throat |
| how it goes | "leaping clumsily and frantically up and down"; "crouched and whined and waited and feebly leaped" | | it leaps in place in its well; it never climbs out |
| its field note | (the game's words) "One of them is not a failure, which is why it is chained." | | reported, not changed: no chain in the tale |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): blob at a sprite scale of 2.4: 1.68 m tall, 0.86 m in radius. It shows from its
well's mouth to its chest, about 1.5 m; leaping, about 2.3 m.

**Body plan**: jointed limbs on a `soft` trunk. The trunk is the generated mesh, its skin weighted to a short spine of our own; the
three limbs on chains of their own (the long one boneless at its end, its last joints a soft chain).

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `trunk` | part | the lumpy body | `pit_reach` (it leaps), the idle (leaping in place) |
| `mouth`, `teeth` | anchor, part | the hole on top, its ring | `pit_reach` (the teeth after the limb); the whine and the yelps |
| `limbLong`, `limbHand`, `limbStump` | parts (chains) | the three limbs | `pit_reach` (the long limb seizes), `pit_thrash` (all three flail) |
| `tipLong`, `palmHand` | anchors | the long limb's end, the half-made hand | the reach's origin |
| `eyeA`, `eyeB`, `eyeC` | anchors | the eyes set wrong | the eldritch glow |

## Its blows (as decided, §21)

- `pit_reach` (kept): it leaps up in its well and the long limb seizes; the teeth after.
- `pit_thrash` (kept): its unfinished limbs flailed round the well's mouth.
- No cry blow: its whining is its idle, its yelps its arrival.

## Invented, fitting (the author's rule of 2026-12-07)

The tale says it cannot be described; so almost all of it:

1. **Its whole body**: the trunk, the limbs' number and lengths, the mouth on top, the eyes set wrong (on the frames, where they do not
   part from the tale).
2. **Its colour** (dark, dusted with the salts) and its ring of teeth.
3. **Its motion**: leaping in place as its idle, the feeble crouch, every timing.

## Tripo

**Recommended: yes.** Text to model, family `hd`, `v3.5-20261108`, textured; no Tripo rig (no kit fits it): our own skeleton fitted by
hand; our own decimation. The prompt (to be sent exactly; key `s10-curwen-pit-thing-a-<date>`):

> A thing raised from imperfect salts in a well beneath a farmhouse, from H. P. Lovecraft's "The Case of Charles Dexter Ward": an
> unfinished creature that nature never made, too palpably unfinished, its proportions wrong. A crouched, lumpy, misshapen trunk with
> one shoulder high and the other missing; on top of it a gaping round mouth ringed with teeth; three limbs never finished, of unequal
> length: one long and boneless at its end, one ending in a half-made hand, one only a stump. Three small eyes set in the wrong places.
> Dark grey old flesh, dusted bluish-grey like ash, wet pink in the folds. Starved and pitiful and horrible. Grim realistic horror
> creature, not cartoon.

Negative prompt: `cartoon, cute, symmetric, octopus, squid, tentacle monster, worm, slime, chain, collar, armor, human face, head,
horns, wings, tail, base, pedestal`

## How it was made

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard); keys `s10-curwen_pit_thing-a-20261208` and
`s10-curwen_pit_thing-b-20261208`, tasks `01a25439-b417-786b-9e88-3df27083b6bf` and `01a2543d-3035-7103-b2bd-4ceed125cbb4`), exactly
the sheet's prompt and negative prompt above. No Tripo rig: two Tripo tasks in all.

**The candidates**: two generations. **a, kept**: a crouched, lumpy, starved thing, its hide dark grey dusted bluish-grey with the
pink of old flesh in its folds, a great round mouth ringed with teeth, two round eyes over it, two long thin arms ending in clawed
hands. **b**, not used: a lean, ghoulish crouching figure with a near-human skull face, a gaping jaw and two bulging eyes, strings of flesh over its shoulders and stray spines and tails (too finished, too near a man and a ghoul, and the negative's `human face`, `head` and `tail` in it). Tripo made **a** with two arms, a face and two
eyes, not the sheet's three limbs and eyes set wrong; the hand changes below make it the sheet's.

![the candidate kept, as downloaded: left, front, right, back (no game light)](curwen_pit_thing_candidate.png)

**What I changed by hand** (the body itself is Tripo's, brought in unrigged with its face to +z, `tripo_body.py --ahead=x`, and
decimated by our own welded decimation, `mesh_ops.py`, to 14,000 / 6,800 / 3,000 triangles with the lip and the stump, a horror's
budget and 1,024 px page; never Tripo's Smart Mesh):

1. **Unfinished** (`curwen_pit_thing_body.py`): its left shoulder raised and its left forearm and hand drawn out to nearly twice
   their length (the long limb, boneless at its end: its last two joints a soft chain the game swings, `CHAINS`); its right
   shoulder sunk and its right hand shrunk toward the wrist (the half-made hand); its two round eyes pressed back into the hide
   and painted over (the hollows stay; since 2026-12-28 the eyes are seen in them again); its haunches drawn in to fit the well.
2. **Its mouth on top**: the whole tipped back 38 degrees about its haunches, so the mouth gapes up out of the well; grown to 2.3 m
   as made and sunk so that it shows from the well's mouth to its chest (1.49 m above the floor).
3. **The third limb** (`curwen_pit_thing_stump.py`; since 2026-12-29): made of nothing but its own generated body, by the author's rule
   that a creature's extra parts are the generator's: its right leg once more, two thirds as large, grown out of its right flank below the
   shoulder it lacks: a knee whose raw flesh has the beginnings of an eye and of lips in it, and under that a shank and a foot that stopped
   growing at half of that size ("deficiencies were of the most surprising sort"). The leg's root is drawn together and sunk into the
   flank; 640 triangles, on a bone of its own (`stump`). Until then it was a tapered lump of rings built in code
   (117 triangles), which in the generator's picture stood out as a pale, faceted stone on its breast.
4. **The well**: "the brick-faced top of a cylindrical well", made by hand on the root (which never moves): a ring of brick 0.76 to
   1.0 m in radius and 9 cm high, its shaft's face going down into a black mouth (a disc just above the floor, so the floor drawn
   under it does not show in its well); 252 triangles. A little wider than the tale's yard and a half: the body is bigger than its
   well, and pressed into it.
5. **Its eyes set wrong**: three small eyes, milky and yellowed, painted where eyes should not be (`eyeA` high on its left of the
   crown, `eyeB` and `eyeC` low together on its right flank), with a faint light of their own (0.22 of the page's glow). Overtaken
   since 2026-12-28: these three marks are let go. Its eyes are the two Tripo made in its face, open again, and one more in its
   throat (the last section).
6. **Its colour**: Tripo's texture, held darker and its blue dulled toward grey, the pink in the folds kept ("something dark");
   its colour is its page's (`OWN_MATTER`). Since 2026-12-28 the texture is worn as it was made, neither darker nor duller.
7. **The skeleton is ours** (`curwen_pit_thing.py`): a short spine (`pith`, the haunches; `hulk`, the trunk; `crown`, with the
   mouth), the lower jaw (`maw`), the long limb's five bones (`longA`..`longE`), the hand's three (`handA`..`handC`) and the stump's
   one: 14 bones. The trunk's skin is weighted in level bands by height as it stands, the limbs' by where each point lay as made.
8. **Its rest pose stands raised** out of the well (never drawn), all of it above the floor; the carried pose lets it down 0.72 m
   into the well (`SUNK`). Its entity's `model.over` is 0.53 m for that rest pose.
9. **The limbs kept out of the bricks**: in every pose each limb bone is turned up about its head just so far that none of its skin
   is in the lip (`over_lip`), so the limbs lie over the rim and never through it.

## Clips (§8)

Fifteen. **Carried**: `idle` (8 s; it crouches in its well and whines, the jaw quivering on the whine, the throat heaving; it turns
its mouth up toward the light and waits, then crouches and feebly leaps, and falls back, the limbs flopping), `walk` (its gait is its
"blind, futile scrambling": the long limb and the hand clawing at the lip by turns, the body heaving a little), `run` ("leaping
frantically up and down": the leaps high, the limbs thrown out), `turn` (the trunk wrung round in the well, the limbs dragged after),
four hurts (each a flinch down into the well). It never goes anywhere: footless, no footfall marked. **Its own**: `stagger`
(`guardBreak` and `parried` borrow it: knocked down into its well, the limbs jerked up off the floor, and heaved back up), `death` (a
last feeble leap, and it falls back and slumps over the rim, the limbs gone slack on the floor, the mouth open; the treatment sinks it
from there), `arrive` (crouched, its mouth shut, whining; it turns the mouth up toward you and yelps three times, leaping a little on
each), `phase` (it leaps frantically, higher each time, the limbs slapping the floor, and gapes), `speak` (the jaw to its whine and
yelps, the crown thrown up on each), and its blows below.

## Its blows (as built)

Each on its move's frames from the game (`build/game.json`); what strikes is within 0.15 m of the game's hit sphere on every frame the
blow is open (check.py). No number and no line changed; each blow's `by` (and the reach's `from`) named in `data/bossMovesMiddle.ts`.

| move | frames | when | the game's volume | what strikes (`STRIKES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `pit_reach` | 82 | 36 to 42 | reach 1.8 m, radius 0.5 m, height 1.0 m, arc 30..-30 | `tipLong` (the long limb's end); `foreLong`, `mouth`, `chin` | 23 cm inside |
| `pit_thrash` | 70 | 28 to 40 | reach 2.4 m, radius 0.7 m, height 0.84 m, arc 100..-100 | `tipHand`, `palmHand` (28 to 31), `tipLong`, `foreLong` (32 to 40); `stumpEnd` | 1 cm outside (15 allowed) |

The reach: it crouches down into its well with the long limb drawn up and back over its shoulder, leaps (0.46 m), and the limb is
flung out over the rim and lashed across before it from its right to its left, the trunk wrung round after it; the teeth snap after it
as it falls back (`chin`, `mouth`, 47 to 55). The thrash: it heaves itself up in the well's mouth with its limbs raised, wrung to its
left; the half-made hand strikes at its right first, then the trunk is wrung hard to its right, the long limb drawn out wide at its left
and swept round at the sphere and on to its left and behind; the hand is carried round with the trunk and flung on up and out, the stump beats at the air, and the long limb comes down on
the floor at its left. The limbs are thrown straight at the sphere's middle by a channel of their own (`longAim`, `handAim`: the share
and the point, each bone swung the shortest way from where its keys hold it).

## Invented in the build (to the list above)

4. **The well's lip and its black mouth**, made with the model (the sheet asks a well; the tale's words).
5. **The long limb's length** (drawn out of Tripo's left forearm), **the half-made hand** (Tripo's right, shrunk) and **the third
   limb** (Tripo's right leg over again, dwarfed), its place and its length.
6. **The third eye's place**, in its throat, and the faint light of all three: the frames give three; the tale none.
7. **The staging of every blow, rite and fall** as listed in the clips above; the lip's bricks, their colour and courses.

## Proof (§13)

**The build** (`SELFHIT_JOBS=1 python3 -I tools/creatures/build.py curwen_pit_thing`): 13,999 / 6,799 / 2,999 triangles, the lip's and
the stump's 369 among the first level's (23,797 over the three levels), 14 bones, 15 clips, a 1,024 px page at 137 texels to the metre,
a triangle's density 0.62 to 1.76 of the median, the worst pull 1.42, no clip warning; the model
`public/creatures/models/curwen_pit_thing.s7m`, 1,825,804 bytes. **check.py**: clean, 51 checks; nothing inside on any clip (the
deepest touch 0.8 cm, in `run`). **hurt_bake**: 13 capsules, 9 clips, 2,077 keys, 20,266 bytes (`src/data/hurt/shapes/curwen_pit_thing.ts`).

**Built again on 2026-12-29** with the third limb of its own flesh: 14,521 / 7,323 / 3,523 triangles, the trunk's own mesh as large as it
was (the lip's and the limb's 891 among the first level's); 14 bones, 15 clips, no clip warning; **check.py**: clean. What it wears stands
in the last section.

Four sides and the two quarters beside the sprite, idle, by the moon (`creature_shots.mjs curwen_pit_thing turn`; the model at the
left of each frame, the sprite at the right): the mouth gaping up out of the black well, the brick lip, the long limb laid over the rim
before it, the half-made hand gripping the floor at its right:

![four sides under the moon](curwen_pit_thing_turn_moon.png)

By the lantern (`--light lantern`), the investigator in frame:

![four sides by the lantern](curwen_pit_thing_turn_lantern.png)

Its blows at frames they strike on, the game's volumes drawn (`strike <move> --volumes`; red the blow's sphere, green the capsules it
is struck by): the reach (30, 36, 39, 42, 48) and the thrash (22, 28, 31, 33, 40):

![its blows](curwen_pit_thing_strike.png)

Its motions (`clip`, from a quarter, five to a row in order): `idle` (0, 150, 250, 262, 276: the crouch, the feeble leap, the fall back), `run` (the frantic
leaps), `arrive` (14, 66, 78, 98, 118: hunched and whining, then the yelps), `phase` (18 to 104) and `death` (0 to 80):

![idle, run, arrive, phase, death](curwen_pit_thing_acts.png)

**Looked at three times** (the turns by moon and lantern; then the blows and the motions, and a near look at the face in check.py's
light; then the turns and the blows again on the build as it stands, the pictures above):
it reads as a dark, starved, unfinished thing gaping up out of a pit, the teeth the first thing seen; not comic. Under the arena's
moon its dark grey goes deep blue (the page itself is a near-neutral dark grey, 0.17 to 0.18). **Could not be judged**: how it reads
in Curwen's pit room in the dungeon (only the arena and the shots' world were seen); the long limb's soft end as the game swings it
(`CHAINS`: the shots hold no spring); the treatment's sink at death (`move: y -0.5`) takes the well's lip down with the body; the three
painted eyes are small at the game's resolution (a few pixels each), the pressed-back hollows of Tripo's two eyes still read as sockets. (The eyes are
others since 2026-12-28: the last section.)

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`curwen_pit_thing`, 2048 px a side), on one sheet of 2048 × 2972: 409
texels to the metre where the baked page had 144. The few triangles that no cut could put right, 4 % of its surface, wear a picture sampled anew from the
original's own colours (`curwen_pit_thing_laid.jpg`). Cut along the picture's islands, its three levels have 23,834 / 11,929 / 5,815 triangles (they had
14,521 / 7,323 / 3,523); shape and clips are those of its third limb built anew for it on 2026-12-29. The file is 2,017 kB (was 1,869). What no generator made
of it, 24 % of its surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its
full size and no further than this (`tools/creatures/mends/curwen_pit_thing.py`): “Nature had never made it in this form, for it was too palpably unfinished.
The deficiencies were of the most surprising sort, and the abnormalities of proportion could not be described” (The Case of Charles Dexter Ward): one eye more
opens in the raw flesh of its throat, where no eye should be.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Only the well is its painter's now: the ring of brick and the black mouth in it. The third limb lies where the right leg lies on the picture and wears that
leg's skin. Lit of themselves, and faintly, are the wet red of the two eyes in its face and of the one in its throat.

Seen and left: its back and the outer sides of its arms are a paler blue-grey than "something dark" asks; the pink and the near-black are on its front.
