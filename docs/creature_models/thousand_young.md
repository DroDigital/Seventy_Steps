# The Thousand Young of Shub-Niggurath

Phase 11 on paper (2026-12-08; docs/CREATURE_REVIEWS.md §24): its sheet; built on 2026-12-10 ("How it was made", below). A standard enemy of Dunwich
(`src/data/entities/greater.ts`, `pack_hunter`, `canonLooks: false`, weak to fire), met in the realm's table (`regions.ts`: weight 2),
at the Altar on Sentinel Hill, the Round Mountain Stones (`poisWaking.ts`), the Whateley Cattle Barn (`monumentsWaking.ts`), the
Whateley Farmhouse (`lairs.ts`), and Sentinel Hill (`dungeonsWaking.ts`), and summoned by Wilbur Whateley in his first phase
(`named.ts`); it is also met later in the Black Wood. Nothing here changes a number in the game; the moveset below is the one it will
be built with (`src/data/foeMovesGreater.ts`, under §10).

## The tale's words

"The Whisperer in Darkness" (*Weird Tales*, 1931), read on hplovecraft.com. The tale names them only in the May-Eve chant on the
phonograph record and gives nothing of their body, voice, gait or harm:

> "Ever Their praises, and abundance to the Black Goat of the Woods. Iä! Shub-Niggurath! The Goat with a Thousand Young!"

And again in the hillside chant:

> "Iä! Shub-Niggurath! The Black Goat of the Woods with a Thousand Young!"

Because the tale describes nothing of them (`canonLooks: false`), the game's own original design governs (`docs/SPEC.md`: explicitly
original, **not** the tabletop RPG's tall bipedal tree-trunk "Dark Young"). Every visual and combat detail below is listed under
"Invented, fitting".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | nothing (only the epithet "a Thousand Young") | "a low black creature on thick, trunk-like legs, with tentacles rising from its back and a row of pale dots on its front" | invented, following the game's original low quadruped: a broad, low, rubbery black quadruped on four thick trunk-like cloven-hoofed legs |
| its front and eyes | nothing | "a row of pale dots on its front" (`eyes: 6`) | a blunt, eyeless-looking black fore-face with a curved horizontal row of six small lidless pale eye-spots across its brow and a wide tooth-lined horizontal maw hidden low underneath |
| its tentacles | nothing | "tentacles rising from its back" (`tentacles: 4`) | four thick, ropy, muscular black tentacles rising along the dorsal ridge, curling forward and lashing outward |
| its hide | nothing | `palette: 'rubber'`; field note "black, rubbery, cloven-footed, ropy with tentacles" | wet, thick, wrinkled black rubbery hide with dark bark-like creases along the shoulders and legs, glistening faintly in the dark |
| how it goes | nothing | `quadruped` | low, heavy quadruped stride on four cloven trunk-legs, rearing its forequarters to trample and charging low |
| its field note | (the game's words) "The Thousand Young of the Black Goat: black, rubbery, cloven-footed, ropy with tentacles. They are the Goat's brood, and the woods' answer to the farmer who cuts a tree." | | kept; its weakness to fire is the game's |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): `quadruped` (`[0.55, 0.3]`) at a sprite scale of 3.2: **1.76 m tall, 0.96 m in
radius**. The low quadruped bulk stands about 1.45 m at the arched shoulders (about 1.72 m to the raised dorsal tentacles' arch), about
1.9 m long from blunt brow to haunch—fitting cleanly inside the capsule so baked hurt parts lie exactly where the body is drawn.

**Budget**: standard enemy — 5,000 / 2,500 / 1,150 triangles, one 256 px page, at most 64 bones.

**Body plan**: jointed quadruped with four dorsal tentacle chains, on bones of our own (`limbed` skeleton laid on the unrigged Tripo
body, brought with `tripo_body.py --ahead`: spine/pelvis/chest/head/jaw, four three-bone trunk-legs ending in cloven hooves, and four four-bone dorsal tentacle
chains — roughly 38 bones in all).

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `jaw`, `mouth` | part, anchor | the wide low horizontal maw under the blunt brow | `young_snap`, `young_ichor`, `young_bleat` |
| `hoofFL`, `hoofFR`, `hoofBL`, `hoofBR` | parts, anchors | the four thick cloven trunk-feet | `young_trample`, `young_trample_2`, `young_charge`, the quadruped gait |
| `tent0`..`tent3` | parts (4-bone chains) | the four ropy tentacles rising from the dorsal ridge | `young_lash`, the idle writhe, flinches |
| `tip0`..`tip3` | anchors | the four tentacle tips | `young_lash`'s wide sweep |
| `brow` | anchor | the broad blunt front with the six pale eye-spots | `young_charge`'s impact |
| `eye0`..`eye5` | anchors | the row of six pale dots across the brow | faint pale wet sheen; eldritch glow if ever added |

## Its blows (as in `src/data`, and as proposed under §10)

**As it stands in `src/data/entities/greater.ts`**: it strikes three shared library blows (`src/data/attacks.ts`):

- `charge` (melee, windup 30, active 18, recovery 36, power 1.5, reach 1.2, radius 0.8, lunge 8)
- `bite` (melee, windup 18, active 5, recovery 20, power 0.9, reach 1.1, radius 0.45, lunge 0.6)
- `tentacle_burst` (melee, windup 30, active 12, recovery 30, power 1.2, reach 2.2, radius 0.7, arc [120, -120])

Total shared power: **3.6**.

**Proposed own moveset (¶ replaces the three shared blows; `src/data/foeMovesGreater.ts`)**: six opening blows (seven attacks with its
chain link: a quick close blow, a heavy close blow, a chain of two, a gap-closing charge, and two from afar). All six are invented and
fitting (`canonLooks: false`). Powers are proposals to be verified by `tests/foeAfar.test.ts` and held by `WEIGHS` in
`tests/foeMovesetBudgets.ts` at build; frames and hit spheres are set on the clips so every blow strikes where its limb or maw travels.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `young_snap` | `bite` | quick close blow | darts its low blunt front forward and snaps its wide hidden maw shut | about 0.65 | invented, fitting |
| `young_lash` | `tentacle_burst` | heavy close blow | braces on all four trunk-legs while all four dorsal tentacles uncoil and whip wide across the front | about 1.1 | invented, fitting: "tentacles rising from its back" |
| `young_trample`, then `young_trample_2` | `combo`, then `combo_3` | chain of two at close quarters | slams one heavy cloven forefoot down, then rears onto its hind legs and crashes both fore-hooves onto the ground | about 0.55, then 0.85 | invented, fitting: "thick, trunk-like legs", "cloven-footed" |
| `young_charge` | `charge` | closes the gap | drops its pale-dotted brow low, tucks its dorsal tentacles back, and charges heavily on its cloven hooves | about 1.1 | invented, fitting |
| `young_ichor` | `spit` (a lob with a brief pool) | from afar, on the body | hunkers low and retches a black rubbery gout of ichor from the maw under its front, lying briefly as a slick pool | about 0.45 | invented, fitting (`gore.ts`: `P('black')` pool) |
| `young_bleat` | `roar` | from afar, on the mind | lifts its blunt front, gapes the maw, and lets out a wet, guttural goat-like bray out of the dark woods | sanity about 0.35 | invented, fitting: "the Black Goat of the Woods" |

- **How it chooses** (`pack_hunter`): the snap, the lash and the trample close; the charge to close the gap; the ichor and the bleat
  from afar, each in its turn, never twice running. Every shared base in `WAS` (`charge`, `bite`, `tentacle_burst`) keeps its job
  directly.
- **Its budget**: total physical power about **4.7** where its old shared blows had **3.6** (in line with the Deep One's 2.3 → 4.0 and
  the winged hybrid's 3.0 → 4.55); no blow exceeds its library base; the bleat's sanity toll stays well below `sanityDamage` (5).
- **Its tells**: the snap's shoulders bunched back; the lash's four dorsal tentacles coiling high before sweeping wide; the trample's
  hoof lift and heavy rear; the charge's lowered brow and scraping hooves; the ichor's retching heave (wet heave as its sound tell);
  the bleat's gaping maw and throat swell (low choked inhale as its sound tell).
- When built, it leaves `SHARED_STILL`.

**Severed** (`SEVER`): a killing cut may take a dorsal tentacle, a trunk-leg below its knee with its hoof, or the head and jaw
(a standard enemy needs a part a killing cut can take).

## Invented, fitting (the author's rule of 2026-12-07)

The tale gives only the epithet "the Black Goat of the Woods with a Thousand Young" and nothing of their look, voice or harm. Everything
below is invented, fitting the game's original low-quadruped design (and deliberately apart from the tabletop RPG's bipedal "Dark
Young"):

1. **Its whole body and palette**: a low, broad, black rubbery quadruped on four thick trunk-like cloven-hoofed legs, four ropy black
   dorsal tentacles rising from its back, a blunt eyeless-looking front with a curved row of six lidless pale eye-spots across the brow
   and a wide tooth-lined horizontal maw hidden low underneath.
2. **Its voice**: a low, wet, guttural goat-like bleat and heavy hoof-thuds.
3. **Every blow** (`young_snap`, `young_lash`, `young_trample`/`_2`, `young_charge`, `young_ichor`, `young_bleat`) and the black ichor
   shot/pool form (`gore.ts`: `P('black')`).
4. **Its motion**: the heavy four-legged gait, the idle writhe of the dorsal tentacles, the rear to trample, the flinches, stagger and
   collapse onto its belly.

## Tripo

**Recommended: yes.** Generated with Tripo AI, text to model, family `hd`, `v3.5-20261108`, textured, **unrigged** (Tripo's rig is a
biped; our own quadruped-and-tentacle skeleton, the body brought with `tripo_body.py --ahead`), our own decimation to 5,000 / 2,500 / 1,150 triangles; the row of six
pale dots on the blunt front verified or painted by hand on the 256 px page. The prompt (to be sent exactly; key
`s11-thousand_young-a-<date>`):

> An original Lovecraftian eldritch woodland quadruped beast, full body, standing low and heavy on all four legs in a neutral stance,
> facing straight ahead. A squat, broad, monstrous black rubbery creature about shoulder-height to a man, supported on four thick
> tree-trunk-like legs ending in heavy split cloven hooves. Thick, wet, wrinkled jet-black rubbery hide with dark bark-like folds.
> Rising from the ridge of its back are four long, thick, ropy black muscular tentacles curving upward and slightly out. It has no neck
> and no normal animal head: its front is a blunt, broad, featureless black mass bearing a single horizontal curved row of six small
> pale whitish eye-spots across the upper brow, and a wide horizontal tooth-lined slit mouth hidden low beneath the front edge. Grim
> realistic dark horror creature, terrifying, not cartoon, not cute.

Negative prompt: `bipedal, standing on two legs, tall tree monster, goat head, horns, fur, wool, antlers, deer, dog, bull, rhino,
spider, crab, bright glowing neon eyes, colourful, green leaves, moss, cartoon, cute, toy, base, pedestal`

## How it was made (Phase 11, 2026-12-10; its page and its triangles overtaken by the last section)

**Tripo** (text to model, family `hd`, `v3.5-20261108`, textured, the prompt and negative prompt above): both generations of the two
allowed.

- `s11-thousand_young-a-2026-12-10` (task `01a26191-be14-736f-99fc-165839557484`): a squat black beast with a bulldog's muzzle and
  buck teeth; it read near-comic beside the sheet's "never cute or ridiculous", so it was set aside.
- `s11-thousand_young-b-2026-12-10` (task `01a26210-1310-7086-ac39-8906ea45f9df`), **chosen**: a low, broad, wet black rubbery
  quadruped on four thick legs, a blunt lipped front with the maw's slit low under it, pale spots on the brow and four ropy tentacles
  on its back (two arching out over the flanks, two hooked forward over the brow). Not rigged by Tripo (its rig is a biped); exported
  as glb and brought by `tripo_body.py thousand_young <glb> --ahead x` (0.82 m high, 1.0 m deep as made).

**Changes by hand** (`tools/creatures/creatures/thousand_young*.py`):

1. **The size**: grown so the inner tentacles' arch stands at 1.72 m (`GROWN`), the sheet's height; the shoulders then stand about
   1.45 m, the body about 2.1 m from brow to rump.
2. **The skeleton**: its own, 38 bones laid on the body (`thousand_young.py`): hips, spine, chest, head and a **jaw**; four legs of
   four bones (shoulder blade, upper arm, forearm, hoof; thigh, shin, cannon, foot); four tentacles of four bones each.
3. **The weights** by region (`thousand_young_body.py`): each tentacle, each leg, the blunt front and the trunk; a point is weighted
   to the bones of its own region by how near it lies to each. The flanks are the trunk's alone (a swung leg does not drag them); the
   shanks' inner faces below 0.36 m are their own legs' (the belly sags to 0.29 m between them but is never wider than 0.2 m); the
   maw's lower lip and chin under the slit are the jaw's.
4. **The page** (`thousand_young_paint.py`): Tripo's colours taken down to a wet black hide (a little shading in the folds); the
   maw's slit darkened from corner to corner round the blunt front (0.6 m across); six pale spots, 7 cm across, laid in a curved row
   across the brow with a dark rim each and faintly aglow, so the row reads from a distance.
5. **The mesh**: Tripo's HD body collapsed by our own decimation (`mesh_ops.py`) to a standard enemy's budget, more texels to the head
   and jaw (`DENSITY`).
6. **The tentacles grown** (2026-12-11, `thousand_young_grow.py`; the author: "the tentacles read small"): Tripo made them about 6 to 8
   cm thick and 0.6 to 0.77 m long, ropes beside the bulk. Each is thickened about its own line (the outer pair 1.3 times, the inner
   1.45) and the outer pair, hanging free over the flanks, drawn out 1.3 times (so 1.7 times as thick), growing in from where each has
   left the back; the growth fades to nothing along the skin where a tentacle meets skin not its own and is relaxed over it, so nothing
   tears. Its joints are moved with it. The inner pair's arch, the body's height, rises 4 cm (1.76 m).
7. **The teeth** (2026-12-11, `thousand_young_maw.py`; the author: "the maw is narrower than the sheet's and no teeth show"; the
   sheet's "wide horizontal tooth-lined slit mouth"): a jagged row of 13 pale fangs along the upper lip on the head, hanging over the
   lower lip, and 12 along the lower lip on the jaw, rising between them, from corner to corner round the front: 4.5 cm at the corners,
   up to 8 cm ahead, each a little unlike the next; 100 triangles of every level's. They bare when it gapes.

**Numbers**: 5,000 / 2,500 / 1,150 triangles over three levels (the fangs' 100 in each); 38 bones; a 256 px page, 49 texels to the
metre, every triangle 0.67 to 1.79 of the median; 486,992 bytes; 17 clips; 1.76 m tall in its 1.76 m capsule. Its hurt shape is baked from the model
(`hurt_bake.mjs thousand_young`: 35 capsules, 12 clips).

**As built, the names differ from the table above**: the tentacles are the parts `tentacleL`, `tentacleR` (the two out over the
flanks) and `curlL`, `curlR` (the two hooked over the brow), not `tent0`..`tent3`; their tips are the anchors `tipL`, `tipR`,
`curlTipL`, `curlTipR` (and `tipMidL`, `tipMidR`, `curlTipMidL`, `curlTipMidR` a bone short of them); the hooves are the anchors
`hoofFL`, `hoofFR`, `hoofBL`, `hoofBR` on the parts `foreL`, `foreR`, `hindL`, `hindR`; the eyes are `eye0`..`eye5`.

## Clips

`idle` (270 frames: the bulk heaving wetly, the front lowered to a scent on its left, the tentacles lifted as if tasting the air, all four writhing slowly), `walk` (56: a heavy four-beat
walk, the bulk rolling over the legs), `run` (22: a lumbering gallop, the back folding as the hind come up behind the fore), `turn`
(40), four hurts (20 each), `stagger` (34: rocked back, the tentacles thrashing), `death` (80: struck half up with the maw wide and the
tentacles flung high, then the legs splay and it sinks onto its belly, a last twitch, held), and its seven blows. `guardBreak` and
`parried` play `stagger` (`BORROWS`). Every clip keeps its hooves where they are set: the legs stand all but straight as made, so
the bulk sinks on them as far as a hoof needs (`reachable`, at most 12 cm).

## Its blows (as built)

| move | frames | what it does | the game's volume | what strikes (`STRIKES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `young_snap` | 43 | the shoulders bunched back (the tell), the maw gapes, then the blunt front darts in low and the maw snaps shut | reach 1.3 m, radius 0.42 m, at 0.74 m, 18 to 23 | `mouth`, `muzzle` | 17 cm inside |
| `young_lash` | 76 | braced, the four tentacles coil high (the tell), then the bulk heaves forward and the right tentacle whips across its front from its right, the left on out to its left | reach 1.5 m, radius 0.8 m, at 1.3 m, arc 100..-100, 32 to 44 | the four tentacles' tips and the outer two's middles | 10 cm outside |
| `young_trample` | 38 | the right forehoof lifted and held (the tell), then slammed down ahead, the bulk lunging after it | reach 1 m, radius 0.5 m, at 0.35 m, 24 to 30 | `hoofFR` | 4 cm outside |
| `young_trample_2` | 73 | it rears on its hind legs, both forehooves high, and crashes down on both a breath late | reach 1.25 m, radius 0.75 m, at 0.35 m, 30 to 35 | `hoofFL`, `hoofFR` | 14 cm inside |
| `young_charge` | 90 | the brow drops and the tentacles lie back, a forehoof scrapes the ground twice (the tell), then it gallops in with its brow low and is pulled up heavily | reach 1.2 m, radius 0.75 m, at 1.14 m, 34 to 52, carried 7 m | `brow`, `muzzle` | 29 cm inside |
| `young_ichor` | 83 | it hunkers low and heaves (the tell), then lurches a step forward, the front up and the maw wide, and retches the gout | a lobbed gout of black ichor (`ichor`), loosed from `mouth` on 44, a pool of 1.3 m for 3 s | (`mouth`) | at the mouth |
| `young_bleat` | 104 | the front lifted and the throat swelling (the tell), then the maw wide, the tentacles flung up and the head shaking as it brays | a call to the mind, 52 to 74 | (`mouth`) | none |

**Blow changes** (from the library base each is built on, or from the paper's proposal; the author may overturn any):

1. **(blow change)** `young_snap`: reach **1.3** (the bite's 1.1; at 1.15 with an arc straight ahead it was the ghoul's snap in shape,
   `tests/bossMovesets.test.ts`), radius 0.42 (0.45), at 0.42 of its height (0.74 m, where the maw is), power 0.65 (0.9).
2. **(blow change)** `young_lash`: windup and recovery 32 (the burst's 30), reach **1.5** and arc 100..-100 (2.2 and 120..-120: as far
   as its tentacles reach), radius 0.8 (0.7), at 0.8 of its height (1.3 m), power 1.1 (1.2).
3. **(blow change)** `young_trample`: reach **1.0**, its arc straight ahead ([0, 0]) and at 0.2 of its height (the combo's 1.3,
   80..-60 and 0.6): the hoof slams where it lands; windup 24, recovery 8, power 0.55.
4. **(blow change)** `young_trample_2`: windup 30 and recovery 38 (the combo's last 34 and 36), reach 1.25, radius 0.75 (1.5, 0.8),
   lunge 0.9 (1.4), power 0.85 (1.5).
5. **(blow change)** `young_charge`: windup 34 (30), recovery 38 (36), at **0.65** of its height (the charge's 0.5: where its lowered
   brow is; at 0.5 it was the Rhan-Tegoth's throne charge in shape), radius 0.75 (0.8), carried 7 m (8), power 1.1 (1.5).
6. **(blow change)** `young_ichor`: windup 44 (the spit's 32), its gout at **7 m/s** (9; at 8 it was the festival's retch in shape),
   radius 0.32 (0.35), its pool **1.3 m** for 3 s (the paper's 1.1; the spit's 1.3 for 4 s), power 0.45 (0.7).
7. **(blow change)** `young_bleat`: windup **52** (the roar's 24; at 46 it was the festival's shriek in shape), active 22 (12),
   range 2.4 to 9 (0 to 12), sanity 0.35 (1).
8. **(blow change)** the tips of the lash, the ichor and the bleat were shortened to stay under 120 characters
   (`tests/deathNotes.test.ts`), their German, Spanish and French with them.

Its total physical power is 4.7 (`WEIGHS`; its shared blows had 3.6).

**Where it is struck**: its baked parts (35 capsules) lie on its drawn body on every frame of every clip. **Severed** (`SEVER`): a
killing cut may take the head (the jaw with it), any of the four tentacles, or a leg.

**Its sounds** (`creatureSounds.ts`, synthesized, no recorded voice): the beast's set it had, and now a sound for each blow: the maw's
snap, the tentacles' whip, the hoof's thud and the rearing crash's boom, the charge, the retch (a wet heave in the throat as its tell)
and the bray (a growl drawn in first).

## Invented in the build (to the list above)

5. **The staging of its idle**: the wet heave of the bulk, the front lowered to a scent, the tentacles lifted tasting the air.
6. **Its death**: struck half up, the tentacles flung high, then sinking between its splayed legs onto its belly, a last twitch.
7. **The lash's order**: the right tentacle whips across first, then the left, the bulk heaved forward into the stroke; the two curls
   hooked over the brow are drawn back out of the outer tentacles' way.
8. **The ichor's lurch**: a step forward with the front thrown up as the gout leaves the maw.
9. **The charge's two scrapes** of the right forehoof, and the trample's held hoof, as tells.
10. **The fangs' number, lengths and jagged row** (the sheet gives "tooth-lined" alone), and the eye-spots' faint glow.
11. **The tentacles' girth and the outer pair's length**, beyond what Tripo made.

## Proof

Photographed in the game (`tools/creature_shots.mjs`, 2026-12-11, from a scratch copy that does not press `h`), the model on the
left, its old sprite on the right:

![four sides and two quarters by moon](thousand_young_turn_moon.png)
![the same by the investigator's lantern](thousand_young_turn_lantern.png)
![each blow on a frame it strikes, with --volumes: its baked parts (green) and the game's hit sphere (red): snap 21, lash 38, trample 27, trample_2 33, charge 43, ichor 46, bleat 63](thousand_young_strike.png)
![motion strips from its left: walk (0 to 49); the lash (0, 22, 30, 34, 38, 41, 44, 56); the trample's second blow (0, 12, 24, 30, 33, 36, 48, 66); its death (0, 10, 20, 32, 42, 50, 60, 80)](thousand_young_motion.png)

**Look pass**: by moon and lantern it reads as a low, heavy black thing on four thick legs, broader and darker than its sprite,
the four thick tentacles on its back hooked like horns against the sky, the row of pale spots and the fanged maw plain across its
front even by moon. The walk rolls the bulk over the legs, the lash coils and whips, the trample rears
and crashes, it dies sinking onto its belly.

## What I could not judge

- **Its feet are toed, not cloven**: both generations gave clawed, toed feet; the sheet's cloven hooves were not made, and are not
  painted (the hooves are named for the blows only).
- **The maw's lips** are Tripo's, closed: the slit is drawn (since 2026-12-28 by the generator alone) and fanged, not cut open, so it reads wide and toothed but shows no
  hollow until the jaw gapes.
- **The right curl's hooked end** hangs nearly on the brow and is left as made there (the growing fades out above it), so it thins
  at its very end.
- **The eye-spots' glow** is the sheet's "if ever added": faint, and the author's to take away (`_pale` in `thousand_young_wear.py`).
- **Three creases are allowed** to the self-hit pass (`kin`): the upper arm to the spine and the forearm to the chest (the legs rise
  out of the barrel's underside and the elbow tucks under its overhang) and the shin to the hips (the hock under the haunch).
- **Motion in play**: frame strips and stills only, no played fight and no video.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`thousand_young`, 2048 px a side), on one sheet of 2048 × 2304: 498
texels to the metre where the baked page had 54. The few triangles that no cut could put right, 5 % of its surface, wear a picture sampled anew from the
original's own colours (`thousand_young_laid.jpg`). Cut along the picture's islands, its three levels have 10,987 / 5,400 / 2,820 triangles (they had 5,000 /
2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 1,017 kB (was 486). Put right on the generator's own picture, at its full
size and no further than this (`tools/creatures/mends/thousand_young.py`): “The Black Goat of the Woods with a Thousand Young!” (The Whisperer in Darkness):
it came grey. The tale says no more of them; the sheet gives them six lidless pale spots in a row across the brow, and the generator's own there were too
small to be seen but from an arm's length: they are as they were, grown.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Of what its painter (`thousand_young_paint.py`) made only the 25 fangs are still its own, a stained ivory: they lie so near the lips that they were taken for the
hide, and `thousand_young_wear.py` tells them apart. Its six spots are not laid (`DROPPED`), for they stood beside the generator's. The spots that are seen are
the generator's, grown in the picture itself to about three times as wide, on the black they are sunk in, and they alone are lit, in their own colours
(`LIT`). Two bare knobs of hide under them, which shone like a second pair of eyes, are dulled (`BALLS` in the mend).
