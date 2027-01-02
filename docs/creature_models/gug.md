# 59. Gug

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `gug` · greater · `brute` · built (Phase 16b)

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx): “It was a paw, fully two feet
and a half across, and equipped with formidable talons. After it came another paw, and after that a great black-furred arm to
which both of the paws were attached by short forearms. Then two pink eyes shone, and the head of the awakened gug sentry,
large as a barrel, wobbled into view. The eyes jutted two inches from each side, shaded by bony protuberances overgrown with
coarse hairs. But the head was chiefly terrible because of the mouth. That mouth had great yellow fangs and ran from the top
to the bottom of the head, opening vertically instead of horizontally.” It rises “to his full twenty feet”; “gugs have no
voice, but talk by means of facial expression.” They “once reared stone circles in that wood and made strange sacrifices to
the Other Gods and the crawling chaos Nyarlathotep, until one night an abomination of theirs reached the ears of earth’s gods
and they were banished to caverns below.” In the fight with the ghasts “the great vertical mouth of the gug would
occasionally bite into one of their number”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Hairy, gigantic, black-furred; twenty feet | A black-furred giant. Frames 1152, 1169, 1163, 1169m, 1159, 1160. | Keep the black fur and the giant. 5.7 m drawn up (the tale’s twenty feet is 6.1); carried bowed, the crown at 5.2 m. |
| Each great arm forks at short forearms into two taloned paws | Four limbs | Two arms; each forks into two short forearms, 0.85 m on an upper arm of 1.5 m, each with a five-taloned paw some 0.8 m across. The forearm is one Tripo part laid four times, joined in code. |
| Pink eyes jutting two inches from each side, under hairy bony brows; a barrel head | Small pink eyes | The eyes stand out two inches from the sides of the head under knobbed furred ridges, each a bone of its own. The head, 1.2 m high, wobbles on the neck. |
| A vertical mouth, top to bottom of the head, great yellow fangs | A vertical mouth slit with a yellow glow | The head is split: its left half and its right open side to side, from crown to chin, yellow fangs meshing between them. No glow (the tale has none). |
| No voice; talk by facial expression | — | It never cries, not when it is struck nor when it dies. The face works instead: brows, eyes and the long mouth, in every clip. |

## Body and motion

**H / R / aim** 5.700 / 1.200 / 3.420 m. 900 HP, 200 poise, damage 34, speed 3 m/s, aura 1.5, sanity damage 5.
A giant biped that goes on all fours, “the creeping gug”, on the knuckles of its four paws, and rises to fight. The forked
forearms move as pairs, the two a little out of step: two paws reach together, close on one another, or stand side by side. At
rest the head wobbles, the eyes turn apart and the mouth works in silent expression. The turn is three heavy steps. A killing
cut takes the head, or a pair of forearms at the fork (`gore.ts`: sever, red). On death it falls forward onto its paws, then
onto its face. Its note in the bestiary (the one before had it “put out of the upper world for an offence no one will name”)
is in the tale’s words: *The gugs, hairy and gigantic, once reared stone circles in the enchanted wood, until an abomination of
theirs reached the ears of earth’s gods and they were banished to the caverns below. Their mouths open from crown to chin. They
have no voice.*

## §10 attacks

Far bracket 6.6–30 m (k 3.0). Total power **4.00**. Paws, the vertical mouth, a stone of the circles they once reared,
and the face that is its only speech.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `gug_talons` · sweep | 26/7/26 | 0.80 | The right arm’s two paws (`pawR` is both) go up spread beside its head, then rake across low, from its right, palms leading. Guard, or roll inside. |
| `gug_fists` · slam | 38/6/36 | 1.30 | The left arm’s two paws (`pawL`) go up over its head, shut, and pound the ground together. Roll aside as they lift. |
| `gug_seize` · seize | 32/6/10 | 0.70 | `pawR`: the two paws of the right arm close on you from either side… |
| `gug_jaws` · bite (link) | 22/6/38 | 0.60 | …and the vertical mouth (`jaws`: `jawL` and `jawR`) bites, side to side. Guard the grab, or roll before the paws close. |
| `gug_stone` · projectile | 56/1/44 | 0.60 | `pawL` tears up a standing stone and throws it flat (9 m/s, radius 0.6) from between its two palms (`palmL`, `at: [0.94, 2.91, 2.99]`). Step aside on the lift. |
| `gug_grimace` · gaze | 46/24/34 | 0 | The face speaks (`head`, from the `mouth`): brows climb, eyes swell, the long mouth opens (mind 0.45). Break the sight. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `gug_talons` | 0–7.5 | 1.40 | 0.50 | 0.35 | 90° to −30° | 0.00 |
| `gug_fists` | 0–7.2 | 1.30 | 0.75 | 0.15 | 0° to 0° | 0.00 |
| `gug_seize` | 0–5.4 | 1.10 | 0.55 | 0.30 | 30° to −30° | 0.00 |
| `gug_jaws` | link | 0.70 | 0.50 | 0.55 | 0° to 0° | 0.20 |

Reach and radius are the data’s; the game multiplies them by k = 3.0 (the talons reach 4.2 m, the fists land 2.25 m
wide) and travel by √k. Height is a share of the body’s, held to 0.3–1.3 m.

## Invented, fitting

The tale’s gug fights ghasts with its mouth and is mauled by them; the paws’ blows are what such paws do. The thrown stone
is from the stone circles they reared; the grimace on the mind is the tale’s speech by facial expression made a blow.
Grabbing and biting keeps the existing `seize` job.

Added by the build (2026-12-21): the creeping, on four sets of knuckles as the great apes go, and a lope when it is hurried;
both paws of a pair held up and spread beside the head before the rake; the pounding let down one fist a hair after the other;
the left pair stood on its knuckles to prop it while the right pair seizes and the mouth goes down, the wrench from side to side
with the teeth in and the chewing after; the strain that brings the stone's crown up out of the ground, and its turning over the
shoulder; the face shut and frowning over four knuckles before it opens, and the eyes rolled apart while it speaks; in the idle,
the heave to its full height with the left pair of paws worked upon each other, and the right pair's talons opened and drawn in;
in the death, the moment it stays on its four paws with the head hanging before one arm goes and then the other. The tale does
not count the talons: the paw’s five are Tripo’s.

## Page and paint

A greater enemy is a standard body (§13): one 256 px page. Paint the fur a deep brown-black, the palms and pads grey-pink, the
talons horn-yellow, the eyes a wet pink, the fangs yellow, the inside of the long mouth dark red.

Draft Tripo prompt for the gug

> One gigantic hairy black-furred humanoid giant, standing upright, a huge round head large as a barrel, two pink eyes
> jutting out from the sides of the head under bony brow ridges overgrown with coarse hair, a mouth that runs vertically
> from the top of the head to the chin, closed. Long heavy arms ending at the elbow. Neutral standing pose. No clothing
> or base.
>
> Parts: one short black-furred forearm ending in a broad paw with formidable talons, made to be used four times (two to
> an arm); one vertical mouth, open, with great yellow fangs.

## Built (Phase 16b, 2026-12-21)

Built and drawn under `?models` and `?spawn=gug`: the standard budget (5,000 / 2,500 / 1,150 triangles, 256 px page, 21 texels
to the metre), 66 bones, 16 clips, one morph (the stone put away), 0.65 MB. Three Tripo HD pieces below, none rigged by Tripo; how
they are cut, laid and joined, the skeleton, weights, clips and paint are this repository's (`gug.py` the tables, `_body`, `_paw`,
`_field`, `_face`, `_stone`, `_reduce`, `_skin`, `_solve`, `_paint`, `_life`, `_gait`, `_clips`, `_blows`, `_far`, `_fall`).

- **The body** (`gug_body.py`, `gug_field.py`). `a2` came as a great black ape. On a distance field its head is cut away to a
  dome of the shoulders and a short neck, and its forearms at the fork; its elbows are straightened, so that the great arm is
  long and what forks from it short, as the tale has it. The shoulders stand at 4.5 m. A fin the ape's hand had left on its left
  haunch is cut off.
- **The paws** (`gug_paw.py`). `forearm p1` is laid four times, elbow to elbow in a narrow V, the outer (A) and the inner (B) of
  a pair each other's mirror, so that they face one another as two hands do and can shut palm to palm; the field, on a grid of 2
  cm, melts them into the arm. Tripo gave the hand two stray talons out of its back (cut) and curled the others over it: its
  best one is measured, turned to hook toward the palm, and set in every finger as a shell of its own.
- **The head** (`gug_face.py`) is `p3`, a closed shell sunk on the neck. Its two halves turn apart about the back of the head
  and rest nearly shut. The four great fangs stand where Tripo put them; smaller ones of the same shape are laid along both
  edges at different heights, so that they pass between one another. The eyes are Tripo's, set out by the tale's two inches.
- **The bones**: a trunk of three with a belly that swings, a neck, the head with a half, an eye and a brow to each side; on
  each side a blade, a great arm of two bones, a fork that turns the pair as one, two forearms, and to each paw a hand, a thumb
  and three fingers of two bones (the last two fingers go together); legs, feet, toes; the stone.
- **How the arms are solved** (`gug_solve.py`): a clip says where the middle of a pair is, which way its palms face, how far its
  two palms turn to one another and how wide the V stands, or lets the pair hang and trail; a pair that bears weight is stood on
  its knuckles level with the ground. No wrist bends past 61° or twists past 76° with its forearm outside the death (68° and 81°
  there, for a moment).
- **Its motion**: it stands bowed with the head thrust forward, and the face never rests. The walk is 1.95 m a cycle on four
  sets of knuckles, each hind foot followed by the pair of its own side, the inner paw down a little after the outer; the run is
  a lope of 3 m, both hind feet and then both pairs. It turns upright, the head first, the arms swung out after. A wound runs
  through it late and wide. Setting off it goes down onto its paws, and stopping it gets up off them, over half a second
  (`SETTLE`). Guard break and parried borrow the stagger.
- **Its blows** are in `src/data/foeMovesGreater.ts`; the game wounds at 1.3 m at most, so each bows it down to you. The rake
  holds both paws up at 6 m, palms to you, until frame 20, and comes round palms first on 26–33. The fists stand 6.8 m up at 34
  and strike the ground on 38–44, knuckles down. The seizing shuts palm to palm on 32–38 and runs on into the bite: the head
  rears, the halves come open, and the whole trunk is let down behind it on 22–28. The stone, 2.1 m long (the sphere the thrown
  one hits with is as wide), breaks the ground between the paws while they strain, 15–22, is lifted from there between two flat
  palms, stands over the shoulder by 42 and leaves them on 56. The grimace: the face shut over four knuckles, then open from
  crown to chin over 46–70.
- **Its death**: it rears without a sound, the legs give, it comes down on its four paws at 35 and stays there; the right arm
  goes at 52, the left at 54, and it falls on its face by 62; the head rolls over on its cheek and the mouth falls open.
- **Severed**, each on the killing cut: the head; either pair of forearms at the fork.
- `check.py` is clean with nothing said to be loose or soft: what touches does so for a few frames. What strikes is inside the
  hit sphere on every active frame (the rake's talons by 11 cm at the least, the others by half a metre and more), and the palms
  are where the stone leaves (0 cm).

The page is Tripo's three textures found again on the joined skin and brought to one hide: fur `#2f251f` with lights of `#685545`,
the ape's broad pale places taken out of it; palms and pads `#a28078`; talons `#d6b054`, darker at the root; fangs `#e2c86c`; eyes
`#e07e8c`, veined `#9c2e3a`, with a black pupil; the mouth `#5e1012`, dark in the throat. The stone is grey rock (`#747470`) with
pale lichen at its crown and earth on its foot. No glow. (The pink light of its eyes is the game's, since 2027-01-01: docs/EYES.md.)

### Tripo

Six generations; all `hd`, `v3.5-20261108`, text to model, textured, unrigged.

**Built, the trunk, legs and upper arms: `s16b-gug-a2-20261221`**, task `01a29a63-08b2-78f2-bb0b-c0bc8d0eb7dd`, model
`01a29a66-0055-76ee-8037-70a7169f8874`, GLB export `01a29a6a-bbd9-7582-a8f4-5ec3f52674b2` (asked for without a face or forearms,
it came with an ape's of both, cut in code). Set aside: `s16b-gug-a1-20261221` (task `01a29a5e-9cba-7a7c-86ba-a9b8e325a7be`,
model `01a29a61-6bf6-76f3-8d82-189ee677d609`: a jaw that opens up and down, a nose, one forearm to an arm).

> The body of a gug from H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", standing upright in a neutral stance
> facing straight ahead, symmetric. One gigantic, massively heavy, black-furred giant, broad as a house: a huge deep chest
> and belly, thick sloping shoulders, two thick pillar-like legs set well apart on broad flat feet with blunt horn-yellow
> claws. Its whole body is covered in SHORT, dense, coarse, deep brown-black fur lying flat against the skin, so that its
> outline is smooth and heavy like a gorilla's or a bear's in summer coat. Two great arms are held out away from the body
> and END AT THE ELBOW in plain rounded furred stumps: there are no forearms and no hands. On a short thick neck sits one
> plain round barrel-shaped head covered in the same short fur, with no face at all: no eyes, no nose, no ears and no
> mouth. Grim realistic cosmic horror, not cartoon. No clothing, no base.

Negative prompt: `long shaggy fur, spiky tufts, forearms, hands, fingers, face, eyes, mouth, teeth, nose, muzzle, ears, horns, tail, clothing, armour, weapon, stone base, pedestal, cartoon, cute, toy`

**Built, the forearm and paw (laid four times): `s16b-gug-forearm-p1-20261221`**, task `01a29a63-4b03-7378-ab65-5939c55da66c`,
model `01a29a65-838a-7727-9776-70629d3a6600`, GLB export `01a29a6a-bf20-7a06-8095-1dc634f76e96`.

> One single forearm and paw of a gug from H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", on its own, hanging
> straight down. One short, thick forearm covered in short coarse deep brown-black fur, cut off flat and round at the
> elbow, widening into ONE ENORMOUS BROAD PAW as wide as the forearm is long: a broad flat furred back, a bare grey-pink
> leathery palm with thick pads, four thick blunt separate fingers and one short thumb, spread a little apart and slightly
> curled, every one ending in a single long, curved, formidable horn-yellow talon. A single isolated creature part. Grim
> realistic cosmic horror, not cartoon. No body, no upper arm, no second paw, no base.

Negative prompt: `body, head, shoulder, two hands, foot, leg, human hand, glove, long shaggy fur, blood, gore, bone, bracelet, glowing, stone base, pedestal, stand, cartoon, cute, toy, plush`

**Built, the head: `s16b-gug-head-p3-20261221`**, task `01a29a75-9f28-792a-8f49-4987453da829`, model
`01a29a78-aa20-7c26-9adb-af8eb8b393b4`, GLB export `01a29a7a-fa13-7c1c-94d8-77b954ef2f62`. Set aside:
`s16b-gug-head-p1-20261221` (task `01a29a63-0c12-7129-95a9-46fc061e47ac`, model `01a29a66-a779-7385-8184-93a8f3b365ec`: a ball
of fur with smooth yellow rims for a mouth) and `s16b-gug-head-p2-20261221` (task `01a29a6d-802a-78b3-83f6-31c9cd5154dd`, model
`01a29a70-fe46-7dd7-be47-7af230b829dd`: a skull with a snout, an upper jaw and a lower).

> The head of a gug from H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", on its own, symmetric, facing straight
> ahead. One great heavy head as big as a barrel, taller than it is wide, built like a huge clam standing upright on its
> edge with its hinge at the back of the head: its two halves are a LEFT CHEEK and a RIGHT CHEEK, both covered in coarse
> matted black fur that lies flat like a bear's. Where the two cheeks meet, down the whole middle of the face from the
> crown to the chin, runs ONE LONG VERTICAL MOUTH, hanging a little open sideways. Wrinkled black gums line the left cheek
> and the right cheek, and out of them grow long curved crooked dull yellow fangs of different lengths, pointing across
> the gap at each other and meshing like the teeth of a bear trap; behind them a dark red wet throat. High on the outer
> side of each cheek a wet pink eye with a small dark pupil bulges outward, under a thick knobbly brow ridge overgrown
> with coarse black hair. No nose, no snout, no ears. A short thick furred neck below, cut flat. Grim realistic cosmic
> horror, not cartoon. A single isolated head. No body, no base.

Negative prompt: `skull, bare bone, nose bone, nose, nostrils, snout, muzzle, beak, horizontal mouth, upper jaw, lower jaw, tongue, smooth yellow rim, round ball, pom-pom, spiky fur, gorilla, ape, lion, wolf, human face, ears, horns, eyes at the front, glowing eyes, body, shoulders, arms, pedestal, stone base, cartoon, cute, toy, plush`

## Proof sheets (drawn offline from the built model, the earth laid over what is under it; the ring is the hit sphere)

- [gug_turn.png](gug_turn.png): the carried pose, front, left, back, three-quarter, top
- [gug_paws.png](gug_paws.png): close: the head at rest, front and left, and open in the grimace; a pair hanging; the pair
  raised before the rake, and in it; the right pair shut on what it seizes; the left pair on the stone
- [gug_clips.png](gug_clips.png): the idle, the walk and the run from its left, the turn, the stagger, the four hurts
- [gug_blows.png](gug_blows.png): the rake (6–33) from the front and from three quarters, the fists (15–60), the seizing
  (12–48), the bite (9–46)
- [gug_stone.png](gug_stone.png): frames 11–72, into the ground, the stone's crown up between the paws, lifted, over the
  shoulder, thrown (loosed on 56)
- [gug_grimace.png](gug_grimace.png): frames 10–80, down onto four knuckles, the face shut, open, closing
- [gug_death.png](gug_death.png): frames 9–80, reared, down on its paws, on its face; the lowest row from its left

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## Its weight and its sounds (2026-12-24)

Of its 6 blows (each phase's taken apart), 5 were quicker than a body of 5.7 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `gug_fists`
lands on frame 63 (was 38), `gug_jaws` lands on frame 38 (was 22), `gug_talons` lands on frame 40 (was 26).

Heard: "gugs have no voice", so it has none here: its breath, its talons, the jaws that meet from side to side, the stone it
wrenches up, and the fists on the ground.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`gug`, `gug_head_1152` (1152 px), `gug_arm_704` (704 px); 2048 px
a side where nothing else is said), on one sheet of 3968 × 4080: 210 texels to the metre where the baked page had 23. The pieces laid on it many times, and
the triangles that no cut could put right, 43 % of its surface, wear a picture sampled anew from the originals' own colours (`gug_laid.jpg`). Cut along the
pictures' islands, its three levels have 14,114 / 8,159 / 3,624 triangles (they had 5,000 / 2,500 / 1,150); shape, bones, clips and hurt shapes are as they
were. The file is 1,481 kB (was 651). What no generator made of it, 8 % of its surface, is painted by its painter, at the new grain and in the colours of what
it joins. Put right on the generator's own picture, at its full size and no further than this (`tools/creatures/mends/gug.py`): “hairy and gigantic”, and met
in the dark of the Vaults of Zin: its pelt stays black, but no side of it is lost in the night. Its toes' talons stay. “That mouth had great yellow fangs”:
the yellow of its talons. Its fur, the blackest of it, came next to nothing, and behind quite: it is still the blackest. “both of the paws were attached by
short forearms” to that arm, and are of the same black fur. The palms, the bare thumb and the talons are as they came.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.
