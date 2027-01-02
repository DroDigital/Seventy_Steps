# The Horror at Martin's Beach

Phase 9, built (2026-12-07): **its body was generated with Tripo AI on the author's account** (text to model, task
`01a25125-55ef-723c-b264-30c613fdc788`, model `01a25126-3eb6-7621-b46b-c71420002c7c`; not rigged there: the skeleton is ours), from its
young's words grown, changed by hand and keyed here (`tools/creatures/creatures/martins_beach_horror*.py`). A horror of Innsmouth (`src/data/entities/named.ts`, `mind_thief`, the middle
band), fought on its own beach (`src/world/places/martins.ts`). Its blows and their review are docs/CREATURE_REVIEWS.md §14; its
blows' data `src/data/bossMovesMiddle.ts`.

## The tale's words

"The Invisible Monster" (Weird Tales, November 1923), by Sonia H. Greene and H. P. Lovecraft, the tale now called "The Horror at
Martin's Beach"; read on Wikisource and checked by a script against that text. The adult is never seen: the men on the rope call it
"the unseen leviathan". Its body is known only by its young:

> "The object was some fifty feet in length, of roughly cylindrical shape, and about ten feet in diameter. It was unmistakably a gilled
> fish in its major affiliations; but with certain curious modifications, such as rudimentary forelegs and six-toed feet in place of
> pectorial fins, which prompted the widest speculation. Its extraordinary mouth, its thick and scaly hide, and its single, deep-set eye
> were wonders scarcely less remarkable than its colossal dimensions".

And it was "an infant organism"; "He wondered what might be the acts and manifestations of an adult of the species of which the
fifty-foot creature had been the merest infant." At the height of the horror the narrator's fancy: "a single eye, equally alight, yet
with a purpose so revolting to my brain that the vision soon passed". What it does is told by the sea and the rope: "a sort of
stealthy, deliberate, menacing ripple which rolled in from the far skyline along the shimmering lane of reflected moonbeams"; "a cry of
death; a scream of anguish and despair"; "every struggler was irresistibly held in some mysterious bondage to the hempen line which was
slowly, hideously, and relentlessly pulling them out to sea"; "Slowly the tide advanced"; "a cloudburst whose drenching violence";
"what seemed to be a whirlpool far out in the path of the moonlight"; "the faint and sinister echoes of a laugh".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its kind | "unmistakably a gilled fish in its major affiliations" | "a dark teal giant sea-serpent worm" | a colossal gilled fish; **no serpent, no coil** (the "human snake" of the tale is the line of men) |
| its shape | "of roughly cylindrical shape" | | a long, roughly cylindrical trunk, thick through; its tail-end never seen |
| its legs | "rudimentary forelegs and six-toed feet in place of pectorial fins" | | two short, thick forelegs behind the head, where a fish has its fins, each with a broad six-toed foot; it rears its fore-part on them |
| its mouth | "Its extraordinary mouth" | | vast, wide and deep, the rope's end held in it |
| its eye | "its single, deep-set eye"; "a single eye, equally alight" | two eyes | **one** eye, deep-set in the brow, lit dimly from within |
| its hide | "its thick and scaly hide" | dark teal | thick, scaled, wet; the game's dark grey-teal (the tale names no colour) |
| its gills | "a gilled fish" | | great gill slits behind the head, opening as it breathes |
| how much is seen | "the unseen leviathan" | | only its fore-part, from the forelegs up, reared out of the flood; its length goes down under the floor behind it |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): serpent at a sprite scale of 7: 5.14 m tall, 1.75 m in radius. The young was ten
feet through; the adult's fore-part, 3.5 m across and reared 5 m out of the water, is greater, as it must be.

**Body plan**: jointed: a fish's spine of bones from the head down the trunk (the tail-end a chain, below the floor), a jaw, gills, the
eye, and two short forelegs of three bones each. The skeleton is ours, fitted by hand (Tripo's rig is a biped's). It comes up out of
the floor and goes down into it, as Father Dagon does.

**Its model must have**: `jaw`, `mouth` (the rope leaves from it; the cry and the laugh), `eye` (the gaze: its own light), `gillL`,
`gillR`, `head`, `forelegL`, `forelegR` with `footL`, `footR` (its rearing and the sweep's landing), `spine1` to `spine6` (the sweep,
the going down), `rope` (a prop on its own chain from the mouth, drawn taut for the rope's blow). Its hurt shape baked from the model.

**Its blows** (as decided, docs/CREATURE_REVIEWS.md §14 and "Decided (2026-12-07, Phase 9)"):

| blow | verdict | staged on |
|---|---|---|
| `martin_eye` | kept | the single eye, lit, held on the investigator |
| `martin_rope` | kept | the rope snapped taut from its mouth along the sand |
| `martin_coils` | **re-staged**, numbers kept (its id may become `martin_sweep`) | its head and fore-body swung round through the shallows on the forelegs; its line rewritten |
| `martin_undertow`, `_burst` | kept | it sinks and the water follows it down; it heaves back up |
| `martin_spray` | kept | the storm's squall driven before it as it rears into the rain |
| `martin_breaker` | kept, re-staged in its picture | the ripple along the moon's lane |
| `flood`, `camera_warp` | kept | |

**Its arrival**: the ripple along the moon's lane, the cry, then the fore-part rearing out of the flood and the eye lighting. **Its
phase**: the moon goes under cloud and the thunder begins. **Its fall**: it goes down under the waves, its eye the last of it; the
last sound is the laugh.

## Invented, fitting (the author's rule of 2026-12-07)

1. Its whole body past the young's words: its size, its rearing on the forelegs, its length going down under the floor.
2. Its colour, the game's dark grey-teal.
3. The eye's dim light.
4. The rope held in its mouth and snapping taut at the investigator.
5. The sweep of its fore-body, the squall driven before it, the heave after the undertow, every timing of its clips.
6. **What Tripo added to the words** (as built): the rows of long pale teeth in the vast mouth, the knobs down its back, the rumpled
   hide over the gill folds; its dark blue-green (the game tones it to its realm from that, as Father Dagon's).
7. **The single eye's look**: set in a socket pressed into the middle of the brow, a yellow-green iris about a dark pupil, in a black
   ball (the tale gives the eye "single, deep-set" and "alight", not its colour or its pupil).
8. **The rope as a prop** on six bones, hung from the mouth to the sand in every clip and drawn taut only for its blow; 7 cm through.
9. **Its gait and its turn**: the forelegs drawn through the shallows one and then the other, the fore-body rolled over each.
10. **The stagger, the hurts, `speak`** (the vast jaw and the gills working to its cries and the laugh), and the death's rearing once
    before it goes down, the head lifted so the eye is the last of it.

## How it was made

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard), face limit 150,000; idempotency key
`s7-martins_beach_horror-a-20261207`, task `01a25125-55ef-723c-b264-30c613fdc788`), exactly the sheet's:

> The colossal sea creature of "The Horror at Martin's Beach" by Sonia H. Greene and H. P. Lovecraft, the adult of a deep-sea species
> whose infant was fifty feet long, full body seen from the side, lying straight. Unmistakably a gilled fish in its major
> affiliations: an immensely long, roughly cylindrical body, thick through, with a thick scaly hide; in place of pectoral fins two
> short, thick rudimentary forelegs ending in broad six-toed feet, on which it rears its fore-part; an extraordinary vast wide mouth;
> a single deep-set eye in the middle of the brow; great gill slits behind the head. Dark grey-green wet hide. Grim realistic dark
> horror creature, ancient and enormous, not cartoon, not cute.

Negative prompt: `two eyes, pair of eyes, tentacles, serpent, snake, dragon, coils, horns, wings, arms, hands, hind legs, extra legs,
fins, whale, shark, cartoon, cute, toy, base, pedestal`

**The candidate**: one generation, kept, not rigged (a fish takes no biped rig: the skeleton is ours). It is the tale's fish: long and
thick, the scaly hide, the gill folds behind the head, the vast mouth, two short forelegs with broad toed feet. Against the prompt it
gave **two eyes at the sides of the head**, a fish's, not "its single, deep-set eye", a tail fin, and a row of knobs down the back.
One Tripo task in all.

![the candidate as downloaded, front and left (no game light)](martins_beach_horror_candidate.png)

**What I changed by hand** (the body itself is Tripo's, decimated by our own welded decimation to 20,000 / 9,000 / 4,000 triangles,
Father Dagon's budget; `martins_beach_horror_body.py`):

1. **Its size and its lie**: grown to 4.75 m through at the back (the young "about ten feet in diameter"), moved back so the forelegs
   stand at the capsule's middle, and **cut behind 5.3 m**, where its trunk always lies under the floor (the tail fin is never seen:
   only the fore-part ever comes out of the flood, as the sheet asks).
2. **One eye, not two**: Tripo's two side eyes pressed back level with the cheek and painted over with the hide beside them; **one
   socket pressed 22 cm deep into the middle of the brow**, 36 cm across, and **the single eye painted in it**: a black ball, a
   sea-green iris with a vertical slit, a wet light, the rim darkened (`martins_beach_horror_paint.py`). Its iris keeps half the page's
   glow, the eye's dim light (the sheet's invention). (2026-12-07, Phase 9's fixes: the iris is painted on the socket's floor, within
   10 cm of its axis; it had been asked of the ball's face toward the brow's normal, which the floor, 6 cm behind the eye's middle,
   never turns, so the page carried no iris and the socket read as a black hole from every side.) (Overtaken by the last section: the eye
   is one of the generator's own two now.)
3. **The skeleton is ours**, fitted to the body by hand: a fish's spine of six bones from the shoulders back (`spine1` the fore-body
   to the head, `spine2` to `spine6` down the trunk under the floor), the head, a jaw (everything below the gape line, so the vast
   mouth opens), two gill flaps over the gill folds, and two forelegs of three bones each (foreleg, shin, foot). Each point of the
   body is weighted along the spine by where it lies, and to a leg, the jaw or a gill where it is one.
4. **The rope**, a prop made in code (`rope_mesh`: a tube of eight sides, 7 cm through, 240 triangles beyond the budget), on its own
   chain of six bones from the mouth: posed hanging from the mouth to the sand on every frame, unless a clip draws it taut (the rope's
   blow).
5. **Its colour is its picture's** (`OWN_MATTER`): Tripo's dark blue-green, wet, kept.

![its page (1024 px, shown at half)](martins_beach_horror_page.png)

## Clips (§8)

Twenty. **Carried**: `idle` (8 s; reared on its forelegs, the slow breath, the gills opening on the draw), `walk` and `run` (its
heave: the forelegs drawn through the shallows one and then the other, the fore-body rolled over each, the trunk swung under the flood
behind), `turn` (the forelegs stepping round, the fore-body leading), four hurts (a flinch laid over whatever plays). **Its own**:
`stagger` (`guardBreak` and `parried` borrow it; `evade` the run), `death` (it rears once, the jaw wide, and goes down under the floor,
the head lifted so that the eye is the last of it), `arrive` (low in the flood, then the fore-part rearing out of it, the jaw opening on
its cry at 96), `phase` (it rears into the thunder and cries out), `speak` (the vast jaw working, the gills with it, to its cries and
its laugh), and its blows below. The rope hangs from its mouth to the sand in every clip but the rope's blow.

## Its blows (as built)

Each on its move's frames from the game (`build/game.json`); what strikes is within 0.15 m of the game's hit sphere on every frame the
blow is open (check.py). No number changed: `martin_coils` is `martin_sweep` (its id, its staging and its line), at the same weight.

| blow | what strikes (`STRIKES`) | as the clip has it | the worst frame (check.py) |
|---|---|---|---|
| `martin_eye` (112 f) | its eye | the fore-body lifted and held still, the one eye on the investigator | no hit sphere |
| `martin_rope` (88 f, hit 36..42, reach 4.8 m) | `rope_end`, `rope_mid` | the head drawn back and up, the rope lifting off the sand; snapped forward, the rope drawn taut from its mouth along the sand at the investigator | 7 cm outside the surface (15 allowed): the rope reaches the sphere's near side |
| `martin_sweep` (88 f, hit 34..46, arc 160..-40, reach 4.1 m) | `muzzle`, `chin`, `mouth`, `eye` | gathered round to its right; the head and fore-body swung down through the shallows from behind its right across before it to its left, lunging after it on the forelegs; carried on past | 38 cm inside |
| `martin_undertow` (91 f) | (the pull) | the head drawn up, the jaw open; it sinks, and the water follows it down, the top of the head the last above the floor | no hit sphere |
| `martin_undertow_burst` (77 f, hit 20..26, round it, 6.5 m) | `mouth`, `chin`, `footL`, `footR`, `hump` | from under the flood it heaves back up and rears | 4.24 m inside |
| `martin_spray` (80 f, hit 32..40, arc 80..-80, reach 5.5 m) | `mouth`, `muzzle`, `chin` | reared into the rain at its right, and the squall driven before its open mouth across from its right to its left | 12 cm inside |
| `martin_breaker` (106 f, the ripple at 53) | (the wave) | reared high, and brought down on the flood: the ripple goes out from it | no hit sphere |

## Proof (§13)

Its sides and quarters beside the sprite, idle, under the moon (`creature_shots.mjs martins_beach_horror turn --gap 8 --dist 18 --h 3.5
--aim 2.5`, the lens stood back for its size): the model at the left of each frame, the painted frames at the right. The fore-part
reared on its two short forelegs, the trunk going down under the floor behind, the vast mouth and the gill folds, the rope hanging
from the mouth to the sand. The arena's pillars stand before it from the front in these (the frontal is below, on a clear heading):

![its sides under the moon](martins_beach_horror_turn_moon.png)

The same by the lantern (`--light lantern`), the investigator in frame for its size:

![its sides by the lantern](martins_beach_horror_turn_lantern.png)

Its one eye from the front (`clip idle --view front --gap 6 --yaw -0.524`, the lens at 10 m and 3.2 m up, then at 6.5 m and 3.6 m
up; 2026-12-07): the sea-green iris and its slit deep in the socket in the middle of the brow, over the vast mouth and the rope:

![its eye from the front](martins_beach_horror_eye.png)

Its four blows that strike, at three frames each, the game's volumes drawn (`strike <move> --volumes`): the rope drawn taut along the
sand at the investigator; the sweep of the head and fore-body through the shallows from its right to its left; the burst up out of the
undertow, round it; the squall driven before its open mouth:

![its blows at their strike frames](martins_beach_horror_strike.png)

Its acts (`clip`): `arrive` at 0, 60, 96, 120 and 149 (low in the flood, rearing out of it, the cry at 96); `death` at 0, 20, 40, 60
and 79 (it rears once, the jaw wide, and goes down, the head and eye the last of it):

![its acts](martins_beach_horror_acts.png)

Its moves (`clip`): the heave of the walk from its left, the phase's rearing into the thunder, the breaker brought down on the flood:

![its moves](martins_beach_horror_moves.png)

Strips of the sweep and the rope against the sprite (`video <move>`, four frames a second) were looked at and are not kept: the sweep
swings the head and fore-body round through the shallows and on past; the rope lifts off the sand and is drawn out along it at the
investigator. At four frames a second the snap itself falls between frames, and the sprite's serpent stands behind a pillar.

**Size**: `public/creatures/models/martins_beach_horror.s7m` is 2,163,456 bytes (933,422 gzipped): 19,960 / 9,000 / 3,999 triangles
and the rope's 240, 23 bones, 20 clips (1,940 frames), one 1024 px page (49 texels to the metre, density 0.55 to 1.78 of the median,
28% of the page used). `check.py martins_beach_horror` is clean, and so is the self-hit gate: nothing of it goes through its own body
in any clip (0.0 cm). Its parts are the head, the jaw, the fore-body, the trunk (the root with it, so each part has one root:
`tests/modelGore.test.ts`), the gills, the forelegs, the feet and the rope. Its hurt shapes: 22 capsules over 14 clips
(`src/data/hurt/shapes/martins_beach_horror.ts`, `hurt_bake.mjs --check` current).

## What I could not judge

- **Its page** is in some 2,300 small charts (Tripo's own seams, kept), 28% of the page used: 49 texels to the metre on so large a
  body; the hide reads as hide at the game's distance, but nearer it is soft.
- **Its height**: reared, the top of it stands 4.4 m (the fore-body's hump behind the head; the head's crown 4.2 m), under the
  sprite's 5.1 m reared neck. Rearing it further does not lift it (2026-12-07): it rears about a point under its shoulders by its feet
  (`PIVOT`), and its highest parts lie behind that point, so a steeper `REAR` lowers them (4.25 m at -34 degrees, 4.03 m at -44);
  only lifting the whole body off its feet or a longer foreleg would, and the tale gives it short ones. I left it lower.
- **The eye from the front**: a clean frontal is above (2026-12-07). From the investigator's own height, below the brow, the socket's
  lower rim hides part of the iris; it shows the more as the lens rises.
- **Motion** only in strips and still frames: the heave of its walk and the breaker's weight on the flood I could not see at speed.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## Its weight and its sounds (2026-12-24)

Of its 7 blows (each phase's taken apart), 4 were quicker than a body of 5.1 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed:
`martin_undertow_burst` lands on frame 39 (was 20), `martin_sweep` lands on frame 51 (was 34), `martin_spray` lands on frame 45
(was 32).

Heard: the hawser drawn taut under it, the swell about it as it moves, its back breaking the water, the undertow drawing back.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`martins_beach_horror`, 2048 px a side), on one sheet of 2048 × 2288:
159 texels to the metre where the baked page had 53. The few triangles that no cut could put right, 0.7 % of its surface, wear a picture sampled anew from the
original's own colours (`martins_beach_horror_laid.jpg`). Cut along the picture's islands, its three levels have 24,536 / 13,172 / 6,614 triangles (they had
19,960 / 9,000 / 3,999); shape, bones, clips and hurt shapes are as they were. The file is 1,511 kB (was 2,166). What no generator made of it, 2 % of its
surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size and no
further than this (`tools/creatures/mends/martins_beach_horror.py`): “its single, deep-set eye” (The Horror at Martin's Beach), and “a single eye, equally
alight”: it came with two, at its sides. One of them is set in the socket of the brow, larger, its iris alight; the hide has closed over the places of both.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The painter has only the rope left: three strands laid round one another, tarred dark between them ("the hempen line"). The eye it had painted, sea-green with an
upright slit, is laid nowhere now. The one in the brow is lit in its own yellow-green (`LIT` in `martins_beach_horror_wear.py`) and burns pale besides
(`src/data/eyeLights.ts`).
