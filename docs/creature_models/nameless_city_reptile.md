# The Nameless City Reptile

Phase 14 on paper (2026-12-17; docs/CREATURE_REVIEWS.md §34): no model, no clip, no code, no Tripo generation until the author
decides; built the same day ("Built", below). A standard enemy of Pnakotus (`src/data/entities/lesser.ts:157`, `ambusher`,
`canonLooks: true`), met in the realm's spawn table (`regions.ts:103`: weight 3), at four places (`poisBeyond.ts`: The Nameless
City's Low Doors, The Crawlway Maze, The Mummies' Rest, plus `Archive` helpers), at two monuments (`monumentsDeep.ts:24-27`: The
Watchers' Platform, The Avenue of the Crawling Kings), patrolling ruins (`wanderers.ts:28`, `reptile_patrol`), and inside the
Archives of the Great Race (`dungeonsDeep.ts:52-64`: annex, shelves, gallery, deep, sill).

## The tale's words

Read in *"The Nameless City"* (Jan./Nov. 1921; Wikisource / Project Gutenberg AU; exact URLs in docs/CREATURE_REVIEWS.md, "Quotations and
sources (Phase 14)"). Quotations are short; the rest is in my words.

- **Size, posture and limbs**: *"In size they approximated a small man, and their fore legs bore delicate and evidently flexible feet
  curiously like human hands and fingers"*; *"with body lines suggesting sometimes the crocodile, sometimes the seal"*; built for
  exceptionally low passages (*"everybody crawled"*); *"crawling reptiles of the nameless city"*.
- **Head**: *"colossal and protuberant a forehead, yet the horns and the noselessness and the alligator-like jaw placed the things outside
  all established categories"*—flashing across comparisons with *"the cat, the bullfrog, the mythic Satyr, and the human being"*.
- **Attire and sound**: *"most of them were gorgeously enrobed in the costliest of fabrics, and lavishly laden with ornaments of gold,
  jewels, and unknown shining metals"*; in the wind-swept climax, *"a nightmare horde of rushing devils; hate distorted, grotesquely
  panoplied, half transparent devils"*.
- **Not in the tale**: glowing eyes, toad-like warty hopping, or sand-spit sorcery.

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body and head | croc-and-seal torso approximating a small man, colossal protuberant Jove-like brow, horns, noseless flat face, alligator jaw | "a squat tan, toad-like reptile with a wide mouth, hunched on four legs" (`quadruped`, `sand`, `scale: 1.8`, `eyes: 2`) | low-slung elongated crocodile-seal reptile fitting its 0.99 m low-ceiling capsule: bulging horned forehead, sunken noseless bridge, toothed alligator jaws, sinuous tail |
| its fore-hands | *"their fore legs bore delicate and evidently flexible feet curiously like human hands and fingers"* | four squat toad legs (`limbs` absent) | slender articulated five-fingered human-like forehands terminating its forelegs, gripping stone as it crawls and raking in `nameless_rend` |
| its attire (question 1) | *"gorgeously enrobed in the costliest of fabrics, and lavishly laden with ornaments of gold, jewels, and unknown shining metals"* | bare tan hide (`gear` absent) | **recommended (question 1)**: tattered ochre-and-violet desert priestly wrap and tarnished gold/electrum collar and bracers. *Alternative*: bare scaled reptile |
| its eyes | *"a race no man might mistake"* (no eye glow described) | `eyes: 2` | **no eye glow** (`EYE_LIGHTS.nameless_city_reptile = null`): pale tan eyes set deep below the horned brow (planned amber-gold with a slit pupil; the generator gave them none that is seen) |
| its blood | subterranean living/spectral ancients | `gore.ts:48`: `S('red')` | red blood (`S('red')`) |
| its field note | (the game's words) *"A crawling thing of the Nameless City, scaly, patient, as old as the desert. It lies in the low passages and moves only when you have gone in too far to turn."* | | matches the tale's low crawlways and patient subterranean ambushers accurately |

## Sheet

**Size and capsule** (`data/bodies.ts:13`, unchanged): `quadruped` (`[0.55, 0.30]`) at scale 1.8: **0.990 m tall, 0.540 m in radius**
(`sizeFactor = 1.0`, `OVER = 0`). Low-slung length runs ~1.45 m nose-to-tailbase inside the 1.08 m diameter capsule with the sinuous
5-bone tail curling cleanly behind within the envelope.

**Budget**: standard enemy — **5,000 / 2,500 / 1,150 triangles**, **one 256 px page**, at most **64 bones** (128 cap).

**Body plan**: `jointed`, unrigged Tripo HD body on **42 bones of our own** (brought with `tripo_body.py --ahead` after decimation):

- **Core, head and tail** (12 bones): `root`, `hips`, `spine`, `chest`, `neck`, `head` (domed horned brow & `hornL`/`hornR` tips), `jaw`
  (alligator-like hinged mandible), plus five tail bones `tail0`..`tail4` (sinuous counterbalance keeping within the horizontal profile).
- **Forelegs and human-like hands** (14 bones): `shoulderL/R`, `upperArmL/R`, `foreArmL/R`, `wristL/R`, `handL/R`, `fingersL/R`,
  `thumbL/R` (delicate five-fingered grasping fore-hands).
- **Hind seal-croc legs** (10 bones): `thighL/R`, `shinL/R`, `footL/R`, `toeL/R`, `heelL/R` (short splayed ambulatory/swimming limbs).
- **Panoply strips** (6 bones, question 1 recommended): `robeL/R` (draped collar/flank linen skirts) and `hemB0/1`, `sashL/R` (light cloth
  give under `CLOTH`, `CLOTH_DEPTH = 0.04`).

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `head`, `jaw`; `mouth` | parts, anchor | domed horned skull and toothed alligator jaws | `nameless_snap`, `nameless_hiss` (`mouth`), `SEVER` |
| `armL`, `armR`; `handL`, `handR` | parts, anchors | delicate five-fingered human-like forehands | `nameless_rend`..`_3`, `nameless_shard` (`handR`), `SEVER` |
| `legL`, `legR`; `footL`, `footR` | parts, anchors | splayed croc-seal hind legs | quadruped footfalls (`FEET.quadruped`), `SEVER` |
| `tail` (`tail0`..`tail4`); `tailTip` | part, anchor | sinuous scaly tail | idle sway, balance, `SEVER` |

**What never rests**: slow lateral rib-breathing; narrow alligator jaw parting slightly with flickering tongue; tail-tip twitching; human-like
fore-fingers flexing against the desert flagstone as it watches from low stone passages.

## Its blows (as in `src/data`, and as proposed under §10)

**As it stands in `src/data/entities/lesser.ts:159`**: `ambusher` (`HEAVY_STANDS` in `tests/standardFoes.test.ts:24`), striking three shared
library blows (`src/data/attacks.ts`):

- `bite` (windup 18, active 5, recovery 20, power 0.9, reach 1.1, radius 0.45, lunge 0.6)
- `lunge` (windup 28, active 10, recovery 34, power 1.3, reach 1.1, radius 0.55, lunge 4.2)
- `combo` → `combo_2` → `combo_3` (powers 0.8 + 0.8 + 1.5 = 3.1)

Total shared power: **5.3**.

**Proposed own moveset (¶ replaces the three shared blows; `src/data/foeMovesLesser.ts`)**: five opening blows (seven attacks with its
chain links) covering all three `WAS` bases (`bite`, `lunge`, `combo`) plus a hurled sandstone shard using its delicate forehands and a
rushing corridor wind-hiss on the mind. Powers to be verified by `tests/foeAfar.test.ts` and held in `tests/foeMovesetBudgets.ts` (**5.35**
vs 5.30 shared).

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `nameless_snap` | `bite` | quick close snap | whips head forward along the floor, snapping long alligator jaws | `0.85` | "the alligator-like jaw" |
| `nameless_tail` | `sweep` | wide tail whip | plants forehands low and whips curled scaly tail round (`[-85, 75]`) | `0.95` | crocodile-seal sinuous tail |
| `nameless_rush` | `lunge` | corridor ambush bound | flattens low and darts straight ahead with open jaws and splayed fore-claws | `1.15` | "a nightmare horde of rushing devils" |
| `nameless_rend` → `nameless_rend_2` → `nameless_rend_3` | `combo` → `combo_2` → `combo_3` | three-beat claw-and-bite frenzy | delicate left fore-hand rake, right fore-hand cross-slash, then leaping double-forehand & jaw clamp | `0.60 + 0.60 + 0.85` | "flexible feet curiously like human hands"; "hate distorted" |
| `nameless_shard` | `projectile` | from afar, on the body | snatches up a weathered desert sandstone fragment in `handR` and hurls it flat down the passage | `0.35` | invented, fitting: delicate human-like forehands, desert ruins |
| `nameless_hiss` | `roar` | from afar, on the mind | lifts horned domed skull, flares neck-folds, and vents a dry rushing hiss echoed by subterranean wind | sanity `0.45` | *"rushing wind"* and hissing reptilian ancients |

- **How it chooses** (`ambusher`): `nameless_snap`, `nameless_tail` and `nameless_rend` close; `nameless_rush` lunging down mid-corridor (`[2.2, 5.5]`);
  `nameless_shard` and `nameless_hiss` from afar (`[2.2, 13]`) so every range has two distinct reads.
- **Its budget**: total physical power **5.35** where shared blows had **5.3** (`+0.05`); no blow exceeds its library base; `nameless_hiss`
  windup ≥ 40 frames and sanity toll below `sanityDamage` (3).
- **Its tells**: `nameless_snap` coils neck back along floor; `nameless_rush` flattens low with hind legs cocked; `nameless_rend` raises
  slender left forehand; `nameless_shard` dips `handR` to the stone then winds back; `nameless_hiss` lifts its huge horned brow skyward.
- When built, it leaves `SHARED_STILL`.

**Severed** (`SEVER`): a killing cut may take `head`, `armL`, `armR`, `legL`, `legR`, or `tail`.

## Invented, fitting (the author's rule of 2026-12-07)

1. Exact scale-pattern blend between crocodile dorsal scutes and smooth seal-like flanks, plus pale sand-tan coloration (`palette: 'sand'`).
2. `nameless_shard` (physical sandstone fragment thrown with human-like fingers, no magic) and `nameless_hiss`.
3. Tattered desert linen fold placement and tarnished electrum collar design (if question 1's robed option is chosen).
4. Four hurts, `stagger`, and coiled death collapse.

## Page and paint

One 256 px page. Pale ochre-sand and weathered olive-tan reptilian scales (`MEAN_LUMA <= 0.34`, zero bloom white under moonlight), darker
charcoal-olive dorsal ridge scutes like a desert crocodile, pale buff ventral skin, dull ivory teeth and short brow-horns, small slit-pupilled
amber-gold eyes with wet specular glint only (**no glow**). If question 1's royal panoply is chosen, decayed cream-and-plum priestly linen
folds edged with tarnished green-oxidised gold wire and dull lapis beads (`MODEL_TONE_SHARE.nameless_city_reptile ~0.26`). (The
plan, and the page of 2026-12-17; what it wears now is told in the last section.)

## Tripo

**Recommended: yes.** Text to model, family `hd`, `v3.5-20261108`, textured, **unrigged** (42-bone quadruped-with-hands skeleton brought
with `tripo_body.py --ahead`), our own decimation to 5,000 / 2,500 / 1,150 triangles on a 256 px page. Up to five generations: keys
**`s14-nameless_city_reptile-a1-<date>` to `a5`**. Exact prompt (with question 1 royal robes):

> A crawling ancient reptile from H. P. Lovecraft's "The Nameless City", full body in low quadruped neutral symmetric crawling stance facing
> straight ahead, approximation of a small man's bulk stretched low along the ground. Body lines blending a scaly desert crocodile and a
> sleek seal, long flexible tail behind, forelegs ending in slender delicate human-like five-fingered hands planted on the floor, short
> splayed hind legs. Strange hybrid head with a colossal protuberant domed forehead, two short weathered horns, a flat noseless face,
> small unlit slit-pupil amber reptile eyes (NO glow), and a long toothed alligator-like jaw. Draped in tattered decayed cream-and-plum
> ancient royal fabrics and tarnished dull gold and lapis collar ornaments. Grim realistic cosmic desert horror, weathered ochres and sand,
> not cartoon, not cute.

Negative prompt: `glowing eyes, magic aura, biped upright lizardman, winged dragon, toad, barrel, modern clothing, weapon, shield, sand base,
pedestal, cartoon, cute, toy`

## Built (2026-12-17, Phase 14a; the triangles, the page and the bytes overtaken by the last section)

- **Tripo generation**: selected gen `a1` (`s14-nameless_city_reptile-a1-20261217`, task `01a28251-9f56-7b13-83a8-814b904eee98`, model
  `01a28252-7d1d-7f32-ab9d-018b94f3b545`, export `01a28254-2524-73a8-af71-cd26b4c28904`; HD `v3.5-20261108`, textured, unrigged, brought via
  `tripo_body.py --ahead x`). Straightened snout onto `+z`, lofted & broadened towering horned brow (`~0.87 m` crown inside `0.990 m`),
  flattened the upturned upper snout crest into a grim predatory profile, and curled tail smoothly behind hips in
  `tools/creatures/creatures/nameless_city_reptile_body.py`.
- **Skeleton, panoply, horns & model (`public/creatures/models/nameless_city_reptile.s7m`)**: `627,636` bytes, `5,000 / 2,500 / 1,150`
  triangles, `43` bones (`root`, spine, hinged alligator jaw, 5-bone curled tail, delicate 5-fingered fore-hands, splayed hind seal-croc
  feet, `shard` held sandstone prop under `SCALES` in `handR`, and 6 surface-contoured fluttering royal desert cloth strips [`robeL/R`,
  `hemB0/1`, `sashL/R`] under `CLOTH` draping flush `+1.5–1.6 cm` off skin + curved weathered ivory brow horns + tarnished gold/lapis
  collar medallions in `nameless_city_reptile_parts.py`), `256 px` page (`64` texels/m, worst pull `1.59`), `CADENCE = 2.8`, `18` clips
  (`991` frames, `0` warnings; expressive S-crawl `walk`/`run`, `-360 deg` full-body `nameless_tail`, distinct `nameless_rend_3`, `nameless_shard`
  prop reveal during windup & hide at launch frame `44`, flank-rolled `death`), `0.0–2.1 cm` rigid / `0.0–3.4 cm` cloth self-hit
  (`check.py` = `clean`), `35` baked hurt capsules (`32,717` bytes, `src/data/hurt/shapes/nameless_city_reptile.ts`).
- **Gameplay & FX**: wired into `src/data/entities/lesser.ts`; §10 moveset live in `src/data/foeMovesLesser.ts` (`5.35` power, leaves
  `SHARED_STILL`, new `'sandstone'` shot form in `src/data/shotForms.ts` & `src/render/shotShapesCast.ts`, `EYE_LIGHTS = null`,
  `MODEL_TONE_SHARE.nameless_city_reptile = 0.26`).
- **Proof sheets** (moon, lantern, acts, strike with hit volumes):
  `docs/creature_models/nameless_city_reptile_turn_moon.png`, `nameless_city_reptile_turn_lantern.png`,
  `nameless_city_reptile_acts.png`, `nameless_city_reptile_strike.png`.
- **Open notes for the author's eye**: royal mantle/shawl/sash strips follow `cloth_anchors(made_by.made().P)` (`+1.5–1.6 cm` outside torso
  scutes/flanks) so cloth drapes flush cleanly without floating twigs; `nameless_rend`/`nameless_rend_2` hit arcs are `[-55, 35]`/`[55, -35]`
  (`reach: 1.0`, `by: armL`/`armR`) so the physical left-then-right forehand sweep tracks the hit sphere cleanly; `death` self-hit check is
  advisory.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`nameless_city_reptile`, 2048 px a side), on one sheet of 2048 × 2264:
803 texels to the metre where the baked page had 67. The few triangles that no cut could put right, 4 % of its surface, wear a picture sampled anew from the
original's own colours (`nameless_city_reptile_laid.jpg`). Cut along the picture's islands, its three levels have 11,166 / 4,698 / 2,260 triangles (they had
5,000 / 2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 1,040 kB (was 516). What no generator made of it, 10 % of its
surface, is painted by its painter, at the new grain and in the colours of what it joins.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The painter makes what the repository set on the body: the strips of its robes, their three clasps, the two long horns and the stone it throws. The strips are
a wine-dark brocade figured and bordered in gold thread, dusty in the light and worn through to the weft in places; the clasps are tarnished gold with a sunk
lapis. They keep their own colours and are not matched to the hide beside them (`MATCHED`), and the stone never takes the picture of the hand it lies in
(`HANDMADE`). Hide, wrappings, collar, teeth and eyes are the generator's: sand and cream, slate-grey on the crown and the back. Neither the back's darkening
nor the ceiling on its light is laid on it any more.

Seen and left: it has two pairs of horns, for the stubs the generator gave it stand before the long ones. In the rest pose the clasps and the ends of the
strips stand off the back, and from the side a clasp is a thin gold line over the neck.
