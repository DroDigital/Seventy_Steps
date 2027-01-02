# 56. Wamp

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `wamp` · lesser · `pack_hunter` · built (Phase 16b)

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) gives the wamps one clause: the
ghouls of the waking world “do no business in the graveyards of upper dreamland (leaving that to the web-footed wamps that are
spawned in dead cities)”. Web feet, birth in dead cities and the graveyards’ business are all the tale has.

| The tale says | The sprite says | The model does |
|---|---|---|
| Web-footed | A brown spider-frog body on eight legs, orange webbed feet, yellow eyes. Frames 438, 463, 453, 463m, 449, 450. | Keep the sprite’s low brown body and its eight webbed legs (the tale does not count them). The webs are wide and orange-brown. |
| Spawned in dead cities; the graveyards’ business | — | Grave-earth caked on the belly and the webs. It digs and eats as a carrion thing; nothing else is claimed. |

## Body and motion

**H / R / aim** 0.715 / 0.390 / 0.429 m. 100 HP, 12 poise, damage 12, speed 4 m/s, aura 0.2, sanity damage 1.
A low body slung between eight legs, each ending in a spread web. It goes in frog-hops at a run and in a quick low scuttle
at a walk, the webs slapping. At rest the throat pulses and two legs at a time lift and settle. The turn is a ripple of the
legs. A killing cut takes the head or a leg (`gore.ts`: sever, red). On death the legs fold under it. Its note in the
bestiary (the one before had it hunt “the lanes beyond the Enchanted Wood”, which has no source): *Web-footed, spawned in
dead cities. The ghouls of the waking world leave the graveyards of upper dreamland to the wamps. No one who describes one
agrees on its shape.*

## §10 attacks

Far bracket 2.4–10 m. Total power **0.90**. A small carrion-biter’s blows, light, made to come in a pack.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `wamp_snap` · bite | 18/5/18 | 0.15 | It lays its head over on its cheek and the `jaws` snap low and to the side. Guard. |
| `wamp_slap` · slam | 30/5/28 | 0.20 | It rears and slaps a wide `webR` flat on you, a wet print. Step back as it rears. |
| `wamp_hop` · lunge | 26/10/32 | 0.17 | A long frog-hop of 3.6 m, all `webs` out. Roll aside as it crouches. |
| `wamp_gnaw` · combo | 20/6/6 | 0.08 | The `jaws` worry one way… |
| `wamp_gnaw_2` · combo_2 | 14/6/10 | 0.08 | …the other… |
| `wamp_gnaw_3` · combo_3 | 26/8/32 | 0.12 | …and tear forward. Guard twice and roll the tear. |
| `wamp_muck` · spit | 44/1/38 | 0.10 | `webL` digs up grave-muck and flings it (8 m/s, lobbed, from `palmL`: `at: [0.34, 0.67, 0.63]`), and it lies where it lands (radius 1.2, 3.5 s). Leave the muck. |
| `wamp_croak` · roar | 40/20/34 | 0 | The `throat` swells in a croak from the `mouth` (mind 0.30). Close in. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `wamp_snap` | 0–1.7 | 0.95 | 0.35 | 0.50 | 30° to −10° | 0.50 |
| `wamp_slap` | 0–1.9 | 1.05 | 0.55 | 0.25 | 0° to 0° | 0.60 |
| `wamp_hop` | 1.8–5 | 0.80 | 0.50 | 0.45 | 0° to 0° | 3.60 |
| `wamp_gnaw` | 0–2.5 | 0.95 | 0.40 | 0.50 | 40° to −40° | 0.50 |
| `wamp_gnaw_2` | link | 0.95 | 0.40 | 0.50 | −40° to 40° | 0.30 |
| `wamp_gnaw_3` | link | 1.00 | 0.45 | 0.40 | 0° to 0° | 1.00 |

## Invented, fitting

Everything but the webs and the graveyards: the tale names the wamps and does not describe them. The eight legs, the low
brown body, the orange webs and the yellow eyes are the sprite’s; the grave-muck, the hop and the croak follow from web feet
and graveyards. Its cry is a croak since its blows came in (`creatureSounds.ts`), no longer a yelp.

Added by the build (2026-12-21): the pale throat sac, blown out as great as the head for the croak; the head laid over on one
cheek before the snap, as a toad eyes a worm; the mouthful gulped down after the snap and after the tear; the web pressed and
dragged on the ground after the slap; two strokes of digging before the muck is flung; the front webs scrabbling for a hold
in the stagger; a death stiff on spread webs before the legs give way one after another, the webs curling shut like a dead
spider’s feet and one of them twitching last. It has no teeth: neither the tale nor the frames give it any.

## Page and paint

It wears the pictures of its two generated bodies (the last section): the hide and the legs a dull earth-brown, the webs a
brighter orange-brown, the throat pale, the eyes and the mouth yellow as they came.

Draft Tripo prompt for the wamp

> One low brown carrion creature with a squat frog-like body and eight thin legs, each ending in a wide webbed foot,
> yellow eyes, a wide closed mouth, a pale throat sac. Damp skin crusted with dark earth on the belly. Standing on all
> eight legs, head level. No clothing or base.

## Built (Phase 16b, 2026-12-21)

Built and drawn under `?models` and `?spawn=wamp`: the standard budget (5,000 / 2,500 / 1,150 triangles, 256 px page, 83 texels
to the metre), 56 bones, 18 clips, no morphs, 0.64 MB. Two Tripo HD bodies below, neither rigged by Tripo; how they are cut, laid
and joined, the skeleton, weights, clips and paint are this repository's (`wamp.py` the tables, `_body`, `_legs`, `_solve`, `_clips`,
`_blows`, `_far`, `_fall`, `_paint`).

**The body** is the toad `a3`: closed on a grid as a distance field, its six clawed legs cut off along the trunk's own girth and
the stumps closed smooth, the few small fangs opened away (a rolling ball that fits the jaws and not a tooth), a curl taken off its
chin; then slung clear of the ground, its back arched in a low hump with the head hung before it (`wamp_body.py`).
**The legs** are eight copies of the webbed leg `p2`: its top came out as a bird's head and is cut off; the web and the ankle are
carried whole, only turned and sized, and the straight column is drawn out along the line of each leg, up to a knee that stands
above the back and down to a hip sunk 4.5 cm in the flank (`wamp_legs.py`). The pairs differ in size, bearing and which way round
the web is, and the right side has small differences of its own. The trunk and each leg are nine closed shells. **The bones**: a
trunk of three, the head, snout, jaw and throat sac, and for each leg a thigh, a shin, a foot and three rays of the web.

**Its motion** is solved leg by leg from hip to ankle (`wamp_solve.py`): a web lies flat on the ground or is carried in the air by
its shin, is lifted if any of it would go under, and bends no further than 66° from its shin (twist 48° at the most, in the
death). No web moves as a plate: it peels off heel first, cups as it lifts, opens and slaps down. The idle breathes and pumps the
throat, peers in a toad's starts and lifts two legs at a time; the walk is a low scuttle, the ripple running from the hindmost leg
to the foremost; the run is frog-hops of 1.6 m, landing front to back with the belly going on down; the turn is a ripple round.
The four hurts throw the trunk one way and snatch the legs on the side struck. Guard break and parried borrow the stagger.

**Its blows** are in `src/data/foeMovesLesser.ts`. The snap sinks low, lays the head on its left cheek and darts in along the
ground, then snatches the head back up. The slap rears on the hind legs with the palm of the right front web to you, and falls
behind it, palm down. The hop crouches, lets all eight legs go at once and lands on spread webs. The gnaw worries from its right to
its left, back again, then sinks and tears forward. The muck: the left front web digs twice, closes on the clod, swings up beside
the head and flings it over (loosed on frame 44). The croak: it gulps air, rises on its front legs and pumps the sac up under its
chin (the `throat` bone's own scale, no morph), the mouth open over frames 40–60. Severed, each on the killing cut: the head, and
any leg at the hip. `check.py` is clean; in the death the folded webs lie pressed into the belly and
each other (to 7.5 cm, judged by eye).

The page is one cloud of both bodies' own colours read where they were laid, brought to one dull earth-brown (`#745539`), the
webs a thin orange-brown (`#7c5030`, toes `#905e38`), the sac pale, the eyes a flat yellow (`#dcb42c`) in a dark rim, grave-earth
caked dark on the belly, under the webs and up the shins. No glow. (Overtaken by the last section.)

### Tripo

Three generations of five for the body, two for the leg; all `hd`, `v3.5-20261108`, text to model, textured, unrigged.

**Built, the trunk and head: `s16b-wamp-a3-20261221`**, task `01a29a6d-4db8-7478-b7b5-cd7cdf0101c3`, model
`01a29a6f-5aa4-7281-a8cb-2f25ec2a2a90` (low, flat and level as the sprite is; it came with six clawed legs and a few fangs, cut in
code). Set aside: `s16b-wamp-a1-20261221` (task `01a29a5e-442d-7bc1-bb5d-58bf58517139`, model
`01a29a60-0a13-7980-a615-03e48c026cbb`: two legs, claws) and `s16b-wamp-a2-20261221` (task `01a29a63-01a5-7824-a119-586106e1a7c9`,
model `01a29a65-16e1-7739-bdc8-89bd18aa8569`: eight legs, but the body sits up like a ball on thin legs, the toes small and without
a web).

> A wamp from H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", full body, seen whole, facing straight ahead,
> symmetric. One EIGHT-LEGGED creature creeping low over the ground: a huge flat brown toad stretched long like a crocodile,
> its body HORIZONTAL and level from head to rump, its humped back the highest thing on it, its belly almost touching the
> ground. The broad flat toad's head is carried LOW at the front, lower than the back, looking straight ahead, with a very
> wide mouth slightly open, two small yellow eyes and a pale loose throat. EIGHT thick, strong, bent frog's legs, four in a
> row along its left side and four in a row along its right side, all the same, each clear of the next. Every leg ends in
> one HUGE WEBBED FOOT as wide as the head, like a giant duck's foot, spread flat on the ground: long toes fanned out with
> orange-brown skin stretched between them to their tips. Eight big webbed feet. Damp rough dull earth-brown skin crusted
> with dark grave earth. Grim realistic dark-fantasy creature, not cartoon. No base.

Negative prompt: `sitting up, upright body, round ball body, two legs, four legs, six legs, biped, thin legs, stilts, small feet, separate thin toes, crab, lobster, shell, hairy legs, tail, claws, teeth, fur, horns, wings, glowing eyes, stone base, pedestal, ground, cartoon, cute, toy`

**Built, the leg (laid eight times): `s16b-wamp-leg-p2-20261221`**, task `01a29a6d-5128-7725-b1ef-55e1f4e75184`, model
`01a29a6f-280a-7e02-a79f-e72a1cd17cfe` (a broad pleated web on blunt toes). Set aside: `s16b-wamp-leg-p1-20261221` (task
`01a29a63-9e32-74da-9dae-8f1dea818cd3`, model `01a29a64-be62-7859-a569-57494d44c192`: a man's sort of foot, its toes apart and
nailed, no web).

> One single hind leg of a giant bullfrog, on its own, seen whole. The lower end is one HUGE WEBBED FOOT, very wide and
> flat, spread on the ground like a duck's paddle: five long toes fanned out, thin orange-brown skin stretched tight between
> all of them right to their round blunt tips, so that the whole foot is one broad ribbed fan. From the heel of the foot a
> lean sinewy shin rises to one high bent knee, and from the knee a thicker rounded thigh runs back down and inward, ending
> smoothly closed. Damp, rough, dull earth-brown frog's skin, dark grave earth caked on the web. A single isolated creature
> part. Grim realistic dark fantasy, not cartoon. No body, no second leg, no base.

Negative prompt: `human foot, human toes, toenails, claws, talons, separate toes without skin, body, head, two legs, pair of legs, whole frog, hoof, bird, blood, gore, bone, fur, hair, shoe, swim fin, stone base, pedestal, stand, glowing, cartoon, cute, toy`

## Proof sheets (drawn offline from the built mesh, page and clips, lit a quarter to a third brighter than `check.py` lights them)

- [wamp_turn.png](wamp_turn.png): the idle's first frame, front, left, back, three-quarter, top
- [wamp_webs.png](wamp_webs.png): close: the face; a web lifted and cupped in the idle; webs in the scuttle; the slap's raised
  palm
- [wamp_clips.png](wamp_clips.png): the idle, the scuttle, the frog-hop from its left, the turn from above, two hurts, the
  stagger
- [wamp_blows.png](wamp_blows.png): the snap (12–28), the gnaw's three (16–26, 14–20, 20–40), the slap (14–46), the hop (19–41)
- [wamp_muck.png](wamp_muck.png): frames 12–50, two strokes of digging, the scoop, the web up beside the head, the fling (loosed
  on 44)
- [wamp_croak.png](wamp_croak.png): frames 14–74, the gulp, the sac pumped up, the mouth open on it, spent
- [wamp_death.png](wamp_death.png): frames 6–80, stiff, giving way, belly down, the webs curled shut (the last from above)

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`wamp`, `wamp_leg_640` (640 px); 2048 px a side where nothing
else is said), on one sheet of 2688 × 3280: 881 texels to the metre where the baked page had 86. The triangles that no cut could put right, 30 % of its
surface, wear a picture sampled anew from the originals' own colours (`wamp_laid.jpg`). Cut along the pictures' islands, its three levels have 24,954 / 7,206
/ 3,438 triangles (they had 5,000 / 2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 1,973 kB (was 644). Put right on the
generator's own picture, at its full size and no further than this (`tools/creatures/mends/wamp.py`): One beast of one hide with its legs; its warts, its
yellow mouth and its eyes as they came. Its throat hangs in a shade that was painted into it, where the night has shade enough: it is as light as the lips,
for it is by the pale throat and the jaws over it that the thing is found, and they are what bites. “the web-footed wamps”: its webs are all the tale has of
it, and are to be seen: a brighter brown than the leg, and that no darker than the trunk it bears.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing of it is painted in code now. The grave-earth its painter caked on the belly, the webs and the shins is not laid over the pictures, nor is the flat
yellow of the eyes: they are the generator's, lit a little of themselves to be found in the dark (`LIT` in `wamp_wear.py`). It has no light in
`src/data/eyeLights.ts`.

Where the six legs it was generated with were cut off, its own hide from between two of them on the same flank is laid over the stumps (`STUMPS`): there the
picture would else be drawn in from the rim to a point.
