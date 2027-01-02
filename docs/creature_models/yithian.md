# The Yithian

**Remodelled 2026-12-24**, asked for by the author ("Please refine the new Yithian 3D model, as the current version appears rudimentary"): the body,
its bones, its page and all eighteen clips are new, and are told in the section "The remodel"; what it has worn since 2026-12-28 is told in the last section.
What stands before "The remodel" is Phase 14's: the tale's
words, the capsule, the blows and their numbers hold; its budget, its body plan, its page, its prompt and "Built" are the first body's, kept as history.

Phase 14 on paper (2026-12-17; docs/CREATURE_REVIEWS.md §36): no model, no clip, no code, no Tripo generation until the author
decides; built the same day ("Built", below). A greater enemy of Pnakotus and the Pale Lattice (`src/data/entities/greater.ts:37`,
`caster`, `canonLooks: true`), met in Pnakotus's spawn table (`regions.ts:103`: weight 2) and Pale Lattice (`regions.ts:149`: weight
2), at four places (`poisBeyond.ts:23-34` Archive of Cylinders, Polyps' Pit; `monumentsDeep.ts`: Vaulted Hall;
`monumentsDream.ts:42-44`), at outer-dark crystal rings (`poisOuter.ts:30`), and in the Archives of the Great Race
(`dungeonsDeep.ts:56-62`: catalogue, machines, down-stair). *(Ally variant `yithian_archivist`, `src/data/entities/allies.ts:43`,
shares this species anatomy and is saved for the allies-last phase per §15.)*

## The tale's words

Read in *"The Shadow out of Time"* (June 1936 *Astounding Stories*; Gutenberg AU / aetherealengineer.com; exact URLs in
docs/CREATURE_REVIEWS.md, "Quotations and sources (Phase 14)"). Quotations are short; the rest is in my words.

- **Cone trunk and dimensions**: *"enormous, iridescent cones, about ten feet high and ten feet wide at the base, and made up of some ridgy,
  scaly, semi-elastic matter"*.
- **Four apex members**: *"From their apexes projected four flexible, cylindrical members, each a foot thick, and of a ridgy substance like
  the cones themselves"* — **two** ending in **enormous claws or nippers** (clicked/scraped together as speech, and carrying their
  *"camera-like weapons which produced tremendous electrical effects"*); **one** ending in **four red trumpet-like appendages** (feeding
  organs); and **one** terminating in the head:
- **Head globe**: *"an irregular yellowish globe some two feet in diameter and having three great dark eyes ranged along its central
  circumference. Surmounting this head were four slender grey stalks bearing flower-like appendages, whilst from its nether side dangled
  eight greenish antennae or tentacles."*
- **Locomotion and speech**: *"walked by the expansion and contraction of a viscous layer attached to their vast, ten-foot bases"* (fringed
  with a *"rubbery, grey substance"*); *"made a curious clicking sound with their claws"* (*creatureSounds.ts:156*: `'click'`).
- **Not in the tale**: glowing blue/violet magic orbs, two identical stalk-heads, or legs/feet (`FEET.cone = null`).

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its cone trunk & base | *"enormous, iridescent cones, about ten feet high and ten feet wide at the base... ridgy, scaly, semi-elastic... viscous layer... rubbery, grey substance"* | *"cone-shaped, ridged cream body"* (`cone`, `bone`, `scale: 3.4`) | tall (3.23 m ≈ 10.6 ft) horizontally ringed, ridgy, faintly iridescent cream-olive elastic cone terminating in a rippled viscous grey-buff undulating foot-ring (`morph_ripple`/`ripple2`; base diameter ~1.75 m inside 0.884 m radius capsule—see capsule compromise below) |
| its four apex members | **2** huge claw/nipper stalks + **1** 4-red-trumpet feeding stalk + **1** yellowish three-eyed globe stalk | *"with claws and two stalk-like heads"* (026_yithian) | **strictly all four canonical apex members**: left & right thick flexible stalks ending in massive articulated chitin-grey **pincers/nippers**; rear/side stalk branching into **four flaring red trumpet mouths**; front-upper neck stalk holding the **irregular yellowish globe** |
| its head globe & eyes | irregular yellowish 2-ft globe, **three great dark eyes**, **four grey flower-stalks** on top, **eight greenish tentacles** below | `eyes: 3` (spread over twin sprite heads) | one irregular matte ochre-yellow globe with **3 great dark glossy ink-black eyes** spaced around its equator (`EYE_LIGHTS.yithian = null`: wet glint only, zero glow), crowned with 4 grey-stalked flower-like palps and fringed below with 8 slender greenish tendrils |
| its weapon | *"camera-like weapons which produced tremendous electrical effects"* | no handheld device in sprite; `shotForms.ts:74: 'helix'` | small archaic geometric **camera-like copper/brass/graphite lens-projector** clasped between `clawR`'s pincers (`weapon` anchor), raised for `yith_bolt` (`'helix'`) and `yith_beam` |
| its locomotion | *"expansion and contraction of a viscous layer attached to their... bases"* | gliding cone (`FEET.cone = null`) | peristaltic wave morphs (`ripple`/`ripple2` + basal skirt bones) undulating across the rubbery grey base; silent sliding glide (`FEET.cone = null`) |
| its blood | *"deep-greenish ichor"* | a pale sap (`S('pale')`) until 2026-12-24 | a deep green of its own (`data/gore.ts` `S('green')`; the author: "yithian blood should be like the tale") |

## Sheet

**Size and capsule** (`data/bodies.ts:18`, unchanged): `cone` (`[0.95, 0.26]`) at scale 3.4: **3.230 m tall (~10.6 ft), 0.884 m in radius**
(`k = 1.700`, `sqrt(k) = 1.304`). *(Note on capsule proportion: Lovecraft's literal 10 ft wide base is 3.05 m diameter, whereas the
simulation capsule diameter is 1.768 m (`r = 0.884 m`); keeping the flared basal skirt at ~1.72 m wide inside the cone honors the heavy
ridged skirt silhouette cleanly inside the entity's physical collision bounds without clipping walls or failing hurt-capsule tolerances.)*

**Budget**: standard enemy — **5,000 / 2,500 / 1,150 triangles**, **one 256 px page**, at most **128 bones**.

**Body plan**: `soft`, Tripo HD organic cone body + code-built/refined four apex members, three-eyed globe organs, and camera-like
electrical projector on **68 bones of our own** (brought with `tripo_body.py --ahead`):

- **Cone trunk and viscous base** (9 bones): `root`, `base` (with 4 basal skirt ripple bones `skirtF/B/L/R`), `coneLo`, `coneMid`, `coneHi`,
  `apex`.
- **Two nipper-claw stalks** (16 bones, 8 each): `armBaseL/R` → `stalkL/R0..2` → `wristL/R` → `pincerAL/R`, `pincerBL/R` (enormous curved
  claws that click together for speech and grip the camera-weapon in `clawR`).
- **Four-trumpet feeding stalk** (9 bones): `trumpBase` → `trumpStalk0..2` → 4 flared `trumpet0..3` mouths + `mouthTip`.
- **Yellowish head globe + appendages** (26 bones): `neck0..2` → `headGlobe` (with 4 slender grey `flower0..3` crown stalks and 8 drooping
  greenish `tendril0..7` of 2 bones each).
- **Camera-like weapon** (2 bones): `weapon` (child of `wristR`, metallic lens-box with aperture emitter `muzzle` aligned cleanly for
  `'helix'` bolts and beam).
- **Morphs** (4 morphs): `breathe`, `quiver`, `ripple`, `ripple2` (travelling viscous basal contraction waves without geometry intersection).

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `headGlobe`, `headStalk`; `gazeEye` | parts, anchor | irregular yellowish globe with 3 great dark eyes & apex tendrils | `yith_probe` (`gaze`), `SEVER` |
| `armL`, `armR`; `clawL`, `clawR` | parts, anchors | foot-thick ridgy stalks with giant nipper pincers | `yith_nip`, `yith_clamp`, clicking speech, `SEVER` |
| `trumpetStalk` | part | 1-ft stalk terminating in 4 red trumpet organs | autonomous sinuous feed-sway, `SEVER` |
| `weapon`; `muzzle` | part, anchor | archaic camera-like brass/dark-metal electrical projector in `clawR` | `yith_bolt` (`'helix'`), `yith_beam`, `yith_arc` |

**What never rests**: peristaltic rubbery basal wave rippling continuously around the skirt; slow clicking open-and-shut of left & right
pincers; gentle independent swaying of the four-trumpet stalk and the 4 crown flower-stalks + 8 green under-tendrils.

## Its blows (as in `src/data`, and as proposed under §10)

**As it stands in `src/data/entities/greater.ts:39`**: `caster` (`shotForms.ts:74: 'helix'`), striking three shared library blows
(`src/data/attacks.ts`):

- `projectile` (windup 40, active 1, recovery 38, power 0.9, range `[4, 18]`, speed 13)
- `beam` (windup 52, active 1, recovery 40, power 1.4, range `[5, 22]`, shot 24)
- `sweep` (windup 22, active 6, recovery 22, power 1.0, reach 1.3 [2.21 m], radius 0.5 [0.85 m])

Total shared power: **3.3**.

**Proposed own moveset (¶ replaces the three shared blows; `src/data/foeMovesGreater.ts`)**: six opening blows (no chain links) covering all
three `WAS` bases (`projectile`, `beam`, `sweep`) plus a double-nipper clamp, a short close electrical discharge from the camera-projector,
and a mind-probing three-eyed gaze with clicking claws (`yithian` has `sanityDamage: 4`). Raising `3.3` to **4.10** matches `elder_thing`
(`3.1 → 4.10`) cleanly in `tests/foeAfar.test.ts` and `tests/foeMovesetBudgets.ts`.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `yith_bolt` | `projectile` | from afar, lightning coil | aims archaic camera-weapon (`muzzle`) in `clawR`, looses `'helix'` lightning bolt | `0.65` | *"camera-like weapons which produced tremendous electrical effects"* |
| `yith_beam` | `beam` | heavy sustained lightning ray | plants broad cone base, aligns camera aperture with both claws, fires long ray | `0.95` | *"tremendous electrical effects"* |
| `yith_nip` → `yith_nip_2` | `sweep` → `sweep` | two-beat giant-claw sweep | whips right massive pincer-stalk across, then left back (`clawR` then `clawL`) | `0.55 + 0.55` | *"two of them were enormous claws or nippers"* |
| `yith_clamp` | `seize` | close twin-claw crush | lunges apex forward, snapping both giant pincers shut together | `0.65` | giant pincers (guardable `seize` so heavy hit stays fair) |
| `yith_arc` | `aoe_ring` | close electrical overload | vents tight close crackle around cone (`range: [0, 2]` → `3.40 m`, `radius: 2.54 m` tight) | `0.75` | electrical weapon defense against crowding |
| `yith_probe` | `gaze` | from afar, on the mind | cranes parchment-ochre 3-eyed globe forward, blossom cups flaring, claws clicking rapidly | sanity `0.50` | Great Race mind-study & *"curious clicking sound with their claws"* |

- **How it chooses** (`caster`): `yith_bolt`, `yith_beam` and `yith_probe` at range `[3.2, 18]` (scaled `[5.44, 30.60 m]`); `yith_nip`
  (`[0, 3.6]`), `yith_clamp` (`[0, 3.5]`) and `yith_arc` (`[0, 2]`) when engaged up close.
- **Its budget**: total physical power **4.10** where shared blows had **3.3**; no blow exceeds its library base; `yith_probe` windup ≥ 36
  frames and sanity toll well below `sanityDamage` (4).
- **Its tells**: `yith_bolt`/`yith_beam` steady `clawR`'s brass/iron camera lens cleanly toward target; `yith_nip` draws `armR` wide back;
  `yith_clamp` spreads both nippers wide; `yith_arc` lowers cone and angles camera downward; `yith_probe` extends irregular 3-eyed globe
  forward with all 4 fluted blossom cups flared.
- When built, it leaves `SHARED_STILL`.

**Severed** (`SEVER`): a killing cut may take `headGlobe`, `clawL`, `clawR`, or `trumpetStalk`.

## Invented, fitting (the author's rule of 2026-12-07)

1. Exact conical spiral-ridge relief, tarnished bronze/graphite geometry of the *"camera-like"* projector box, and the capsule-fit 1.72 m
   base diameter (preserving Lovecraft's proportions vertically while honoring `0.884 m` radius bounds).
2. `yith_clamp`, `yith_arc`, and `yith_probe` mental-examination tells.
3. Heavy sagging backward collapse of the apex members over the deflated cone in `death`.

## Page and paint

One 256 px page. Horizontally ribbed, faintly iridescent cream-buff and pale lichen-olive/bronze-slate cone flesh (`palette: 'bone'`,
`MEAN_LUMA ~0.30` so pale ridges stay crisp without moonlit bloom), darkening to damp slate-grey along the viscous basal undulating layer;
chitinous dark grey-brown pincer claws (`clawL/R`) with weathered edge wear; four deep dull-crimson fleshy trumpet tubes; matte saffron-buff
irregular head globe studded with three glossy obsidian-black irises (**no glow**, `EYE_LIGHTS.yithian = null`, `MODEL_TONE_SHARE.yithian ~0.24`),
pale ash-grey flower crown stalks, dull sea-green hanging neck tendrils, and dark tarnished brass/iron camera projector.

## Tripo

**Recommended: yes (cone trunk donor) + code-enforced four apex organs & camera projector** (same proven pipeline as `elder_thing`: Tripo
frequently confuses the 2 claws + 4-red-trumpet stalk + 3-eyed yellow globe if asked to sculpt all fine appendages at once). Text to model,
family `hd`, `v3.5-20261108`, textured, **unrigged**, 5,000 / 2,500 / 1,150 triangles, 256 px page, keys **`s14-yithian-a1-<date>` to
`a5`**. Exact prompt:

> A Great Race Yithian cone-body core from H. P. Lovecraft's "The Shadow out of Time", neutral symmetric upright form facing straight
> ahead. Enormous ten-foot conical trunk made of heavily ridged, horizontal-ringed, semi-elastic iridescent cream-olive and pale grey-tan
> leathery skin tapering cleanly upward from a wide flared basal skirt fringed in dark grey rubbery viscous flesh. Truncated apex neck
> socket clean and ready for modular tentacles, matte organic relief, subtle petrol iridescence in crevices. Grim realistic cosmic horror,
> archaic alien biology, not cartoon, not cute, no human face.

Negative prompt: `eyes, tentacle arms attached, tentacles, glowing crystals, magic aura, bright neon, snake, worm, octopus, sleek metal
robot, sci-fi armor, stone base, pedestal, cartoon, cute`

## Built (2026-12-17, Phase 14a)

- **Tripo generation**: selected gen `a1` (`s14-yithian-a1-20261217`, task `01a2825a-b70d-7df6-a506-5d986043350e`, model
  `01a2825c-6ebe-7770-9b41-532f49b64b5b`, export `01a2825d-5565-7340-bc8a-3f02900774c0`; HD `v3.5-20261108`, textured, unrigged, brought via
  `tripo_body.py --ahead x`) as the organic leather texture & radial surface relief donor (`<= +/-2.2 cm`) for the broad ringed `1.70 m`
  cone trunk (`~1.72 m` base diameter inside `0.884 m` capsule radius).
- **Skeleton, four apex members & model (`public/creatures/models/yithian.s7m`)**: `911,932` bytes, `4,990 / 2,500 / 1,150` triangles, `57` bones
  (`root`, `base` + `skirtF/B/L/R` + `coneLo/Mid/Hi` + `apex`, twin foot-thick S-curved ridgy claw stalks terminating in heavy serrated
  clicking crab pincers [`clawL/R`], one heavy dorsal-rear stalk branching into 4 widely splayed manifold recessed dull-crimson trumpets
  [`trumpets`], one muscular front neck stalk topped by the irregular bumpy parchment-ochre 3-eyed cranium [`head`] with 4 S-curved fluted
  ash-grey blossom cups [`flowers`] and 8 heavier drooping sea-green tendrils [`tendrils`], plus 2× enlarged archaic gunmetal-iron & antique
  brass camera electrical projector [`weapon` in `yithian_parts.py`]), `256 px` page (`43` texels/m, worst pull `1.53`), `PLAN = 'soft'`
  (`FEET.cone = null`) with `5` elastic morphs (`breathe`, `quiver`, quadrature peristaltic `ripple`/`ripple2`, plus slumped/bulged `deflate`
  on death), `18` clips (`1,008` frames incl. `26`-frame `evade`, `0` warnings; `muzzle` aligned within `13 cm` of bolt launch on frame `42` of
  `yith_bolt`), `0.0 cm` rigid / `0.0 cm` soft self-hit (`check.py` = `clean`), `51` baked hurt capsules (`53,928` bytes,
  `src/data/hurt/shapes/yithian.ts`).
- **Gameplay & FX**: wired into `src/data/entities/greater.ts`; §10 moveset live in `src/data/foeMovesGreater.ts` (`4.10` power, leaves
  `SHARED_STILL`, keeps `'helix'` electrical shot, `yith_arc` tightened to `range: [0, 2]` matching its tight shock radius,
  `EYE_LIGHTS.yithian = null`, `MODEL_TONE_SHARE.yithian = 0.24`).
- **Proof sheets** (moon, lantern, acts, strike with hit volumes):
  `docs/creature_models/yithian_turn_moon.png`, `yithian_turn_lantern.png`, `yithian_acts.png`, `yithian_strike.png`.
- **Open notes for the author's eye**: converted the 4 trumpet mouths and 4 crown blossom cups into closed recessed manifold cups in
  `yithian_body.py` with `CLOSED = ()` and verified full balanced manifold volumes across LOD 0/1/2 on re-shot PNGs; `yith_nip`/`yith_nip_2`
  `by` aligned cleanly to right-then-left arcs; `death` self-hit check is advisory (`head`/`tendrils` `5.6 cm` graze on frame `40` during slump).

## The remodel (2026-12-24; its page and its triangles overtaken by the last section)

### Why the first was crude

A lathe's cone with four code-built limbs on it: the limbs ended in primitives, the page was painted in code over the relief of one Tripo cone, and the
whole stood on 4,990 triangles and 256 px. The rule since is that no part is modelled in code. So every part of this one is a piece Tripo made, wearing the
texture Tripo gave it; code lays them, joins them and moves them.

### The tale, read again

*"Immense rugose cones ten feet high, and with head and other organs attached to foot-thick, distensible limbs spreading from the apexes"*; the limbs *"were
sometimes contracted almost to nothing, and sometimes extended to any distance up to about ten feet"*; *"the clicking or scraping of their enormous claws"*;
they moved *"by the expansion or contraction of a viscous layer attached to their vast, ten-foot bases"*.

| the tale | the model |
|---|---|
| a rugose, iridescent cone on a vast base, fringed with a rubbery grey stuff | one Tripo cone widened to 1.80 m at its fringe, its own folds kept; the fringe is eight lengths, each its own bone, and creeps |
| four flexible, cylindrical members, foot-thick, ridgy like the cone | one ringed tube laid four times out of the apex and made one skin with the cone |
| contracted almost to nothing, extended to any distance | no elbows: each limb is a curve whose joints are laid evenly along whatever length a clip asks, thinner as it is drawn out |
| two enormous claws or nippers | each a great jaw and a toothed one that shuts on it, .74 m |
| four red, trumpet-like appendages | four trumpets, open to a dark throat, that spread and close |
| an irregular yellowish globe, three great dark eyes along its middle | the globe .62 m through, its three eyes ahead, **no glow**, a wet point of light in each |
| four slender grey stalks with flower-like appendages; eight greenish antennae below | four flowers that turn, eight feelers, no two moving alike |
| camera-like weapons | a riveted box of iron and brass with a lens, clamped on the right limb behind the claw |

### What was chosen

- **The weapon is clamped astride the right limb, behind the claw**, not held in it: both nippers stay free for the blows, and the lens looks out over the claw.
- **The head leans to its right and the trumpets to its left**, so that from ahead all four members are seen at once.
- **10,920 / 4,900 / 2,000 triangles and one 512 px page, 81 bones, 18 clips**, over a standard enemy's 5,000 and 256: twenty organs on four members, each seen
  against the sky. The budgets are floors (docs/DECISIONS.md, "No ceilings on quality").
- **The page is Tripo's own** (`yithian_paint.py`, `tripo_colours.py`): each piece's colours found again where it was laid, the light the generator painted into
  them evened out, one brightness for all of the hide so that cone and limbs do not part at the join. Laid over: a little more of the hide's own sheen, for
  the night's one light shows less of it than the generator's did; the fringe's grey; a point of light in each eye and a glint in the lens.
- **Its fight is unchanged**: the six blows, their numbers and their ranges are as `src/data/foeMovesGreater.ts` has them.

### Its movement

- *Standing* it studies what is before it: the globe is drawn out to a thing, held, turned a little on its side and taken back; the left nipper opens, waits
  and clicks to twice; the trumpets feel round behind. Under all of it the cone breathes, the fringe creeps and something is swallowed along the limbs.
- *Under way* the fringe goes under it in steps, from the back forward, and the globe is carried level, as a hand carries a full cup.
- *Struck* it snatches its limbs in and lets them out again one at a time. *Out of the way of a blow* it contracts nearly to a stump.
- *`yith_nip`, `yith_nip_2`*: one long limb whipped across and then the other, drawn thin by the reach, the open jaws leading the way it is swung.
  *`yith_clamp`*: both shot out and shut on what is between, which is dragged in and shaken. *`yith_arc`*: the whole top wound round and let go, the two
  nippers flung opposite ways so that between them they go all the way round.
- *`yith_bolt`*: levelled by the right limb, sighted along by the globe, worked by a click of the left nipper; the shot shunts the limb back. *`yith_beam`*:
  both nippers steady it, the cone braces, the globe is turned from the light. *`yith_probe`*: the three eyes alone, drawn out and held before a mind.
- *Death*: the limbs are shot up to their length, then the cone empties from the top and they come down on it one after another, the globe last.

### Invented, fitting

The looks and the clicks between two of them; what is swallowed; the clamp the weapon sits in; the evade by contraction; the turn of `yith_arc`; the emptying of the
death. The base stays 1.80 m across and not ten feet, for its capsule's sake, as before.

### Its pieces, made with Tripo AI on the author's account (2026-12-24)

Text to model, family `hd`, `v3.5-20261108`, textured, unrigged. Thirteen generations: a first try and up to two retries a piece.

| piece | key | task | model | |
|---|---|---|---|---|
| cone | `r1-yithian-cone-b1-20261224` | `01a2a75f-f489-78a6-8959-d670f4b8c74f` | `01a2a762-2870-72a6-9ea5-4775c86a5e34` | **kept** |
| head | `r1-yithian-head-p1-20261224` | `01a2a75f-f7e0-70e6-87bd-cfa2245e34ea` | `01a2a761-7e0d-7e7f-9b90-667aa42bc39d` | five eyes |
| head | `r1-yithian-head-p2-20261224` | `01a2a766-426f-7ed6-a057-53ca1143698a` | `01a2a767-c114-7728-8fa9-2635336d891c` | **kept** |
| claw | `r1-yithian-claw-p1-20261224` | `01a2a760-267f-732b-9c68-667e74186ee3` | `01a2a762-3463-7542-a644-96725b36b90c` | **kept** (two of its three jaws) |
| claw | `r1-yithian-claw-p2-20261224` | `01a2a766-3ec4-70a8-b257-f1726afe897f` | `01a2a767-8082-7988-b634-f98c2215c1a9` | a whole lobster |
| claw | `r1-yithian-claw-p3-20261224` | `01a2a769-11b1-72c4-8ea1-0589467489ef` | `01a2a76b-3664-7e9a-a170-d226cd26559e` | a horned ring |
| limb | `r1-yithian-limb-p1-20261224` | `01a2a760-29d1-74f9-8843-28692bda5acd` | `01a2a761-8e80-7243-bcc1-38a96fba9117` | hollow beneath |
| limb | `r1-yithian-limb-p2-20261224` | `01a2a766-4c51-7d15-85b2-ef81609d4b47` | `01a2a768-5174-7ad9-9892-e49f029e3509` | lobes that run lengthwise |
| limb | `r1-yithian-limb-p3-20261224` | `01a2a76a-caeb-73cb-8a01-c50e5ab1205a` | `01a2a76b-ef8f-7141-a873-c282de994f5a` | **kept** |
| trumpet | `r1-yithian-trumpet-p1-20261224` | `01a2a760-5413-70cd-8e42-0b7101fa2c73` | `01a2a761-b534-742b-8e51-395c50465a34` | **kept** |
| flower | `r1-yithian-flower-p1-20261224` | `01a2a760-5771-7d41-aad6-256af89569a8` | `01a2a761-d891-7f1f-8ef4-1f228b708eed` | **kept** |
| weapon | `r1-yithian-weapon-p1-20261224` | `01a2a760-7ffa-7c92-a1a1-f3d50b92fb61` | `01a2a762-b032-7f1a-99fd-42f8fac8ab27` | **kept** |
| feeler | `r1-yithian-feeler-p1-20261224` | `01a2a760-8382-7a8e-b3bc-7ea4b0b37ede` | `01a2a761-8096-71ff-abff-044fa29456ff` | **kept** |

To build it again, export each kept model as a GLB and bring it in (docs/TOOLS.md, `tripo_body.py --ahead x`) as `tools/creatures/build/yithian_<piece>/body.npz`: `cone`,
`head2`, `claw`, `limb3`, `trumpet`, `flower`, `weapon`, `feeler`.

### The prompts

**`r1-yithian-claw-p1-20261224`**

> One enormous nipper claw of an alien being, the end of a tentacle, alone: two massive curved horny pincer jaws, an upper and a lower,
> almost the same size, set opposite each other and held wide open so that a clear gap is seen between them from root to tip. Each jaw is
> thick at the root, curves like a sickle and ends in a blunt worn hook, its inner edge a row of uneven rounded crushing teeth. The horn
> is dark brown-black and grey, ridged, chipped and pitted like an old lobster claw or a rhinoceros beetle's horn, paler and worn at the
> tips. The two jaws grow out of a swollen muscular collar of ridgy, scaly grey-olive hide with deep ring folds, which narrows to a short
> thick cylindrical stump cut off flat at the back. The claw points straight ahead along its length. No arm, no hand, no fingers.
> Realistic creature sculpture, highly detailed, isolated object.

Negative: `crab, lobster, whole animal, legs, body, hand, fingers, thumb, eyes, mouth, face, teeth of a shark, closed claw, pedestal,
base, statue, metal, robot, cartoon, cute, toy, glowing`

**`r1-yithian-claw-p2-20261224`**

> One single giant pincer, like the great crusher claw of an old lobster, alone, with exactly two jaws and nothing else: one thick upper
> jaw and one thick lower jaw of nearly equal size, facing each other and held wide open like a pair of tongs, with one clear empty gap
> between them. Both jaws are massive, curved, blunt-hooked at the tip, with a row of low rounded knobs along the inner edge. Dark brown-
> black and slate-grey horn, ridged, chipped, scarred and pitted, worn pale cream at the tips and edges. Behind the jaws a swollen round
> wrist of grey-olive wrinkled leathery hide folded in deep rings, cut off flat at the back. The whole piece lies straight along one line:
> wrist, then the two open jaws pointing straight ahead. Realistic creature sculpture, highly detailed, isolated object.

Negative: `third claw, three jaws, extra pincers, small claws, second claw, whole lobster, crab, legs, arm, elbow, hand, fingers, thumb,
sharp fangs, teeth, eyes, mouth, face, closed claw, pedestal, base, statue, metal, robot, cartoon, cute, toy, glowing`

**`r1-yithian-claw-p3-20261224`**

> One single giant pincer by itself, a huge nipper of dark grey-brown horn, standing upright on a short thick round stalk, its two jaws
> pointing up and opened in a wide V. Exactly two jaws: a thick heavy curved lower jaw and a slimmer curved upper jaw hinged beside it at
> a swollen knuckle, both bending toward each other at the points like a pair of pliers, blunt uneven teeth along the inner edges, a clear
> wide gap between them. Old, chipped, ridged horn with growth lines, pale worn tips and edges, cracked at the hinge. Under the knuckle a
> cuff of wrinkled rubbery grey-green hide in thick rings, cut off flat at the bottom. Realistic creature prop sculpture, extremely
> detailed, isolated object.

Negative: `whole animal, lobster, crab body, scorpion, insect, legs, tail, antennae, shell body, second claw, pair of claws, three jaws,
fingers, hand, human, eyes, face, mouth, metal tool, robot, machine, closed claw, pedestal, base, statue, cartoon, cute, toy, glowing`

**`r1-yithian-cone-b1-20261224`**

> The trunk alone of a colossal alien being, one of the Great Race of Yith from H. P. Lovecraft's "The Shadow out of Time": a single
> enormous upright cone of living flesh, as wide at its base as it is tall, its sides sweeping inward in one smooth concave curve from a
> very broad spreading foot to a blunt, rounded, closed top. The hide is ridgy, scaly and semi-elastic: dozens of uneven overlapping
> horizontal folds and wrinkles run round it like the rings of an old tree fern, thick and sagging low down, fine and tight near the top,
> broken by long vertical creases, small rough scales, pits and old scars. All round the foot hangs a thick rubbery grey fringe, a ruffled
> muscular skirt of soft folded lobes, like the foot of a giant sea snail, spread flat and wet on the ground. Iridescent grey-olive hide
> with a faint sheen of violet and petrol green, pale cream along the crests of the folds, dark in the creases. No limbs, no head, no
> eyes, no mouth. Ancient, heavy, living, realistic creature sculpture, highly detailed. Isolated object, symmetrical upright stance.

Negative: `eyes, face, head, mouth, teeth, arms, tentacles, legs, claws, horns, volcano, mountain, tree, shell, seashell, tent, dress,
fabric, hat, vase, pedestal, stone base, statue, rope, hole at the top, crater, cartoon, cute, toy, glowing, crystals, robot`

**`r1-yithian-feeler-p1-20261224`**

> A single slender fleshy feeler of an alien being, laid out straight along its length, thick and slightly bulbous at its root and
> tapering steadily to a soft rounded tip, about ten times as long as its root is wide. Sea-green and grey-green skin, glistening, with
> fine close ring wrinkles all the way along, small pale nodules in two rows down its underside, darker green mottling on its upper side,
> the tip a little paler and swollen like a snail's horn. The root end cut off flat. Living muscle. No suckers, no eyes, no mouth, no
> claw. Realistic creature anatomy, highly detailed, isolated object.

Negative: `suckers, octopus, snake, head, eyes, mouth, leaves, plant, vine, curl, coil, spiral, pedestal, base, statue, cartoon, cute,
toy, glowing`

**`r1-yithian-flower-p1-20261224`**

> A single slender grey sense stalk of an alien being, laid out straight along its length: a thin smooth ringed fleshy stalk, a little
> thicker at its root, ending in one flower-like organ, an open cup of six thick fleshy petal-shaped lobes spread wide like a sea anemone
> or a carrion flower, their edges curled and frilled, with a wrinkled, ribbed, hollow heart. Ash-grey skin, the inner faces of the lobes
> dusky mauve and pale grey with fine dark veins. The flower is about four times as wide as the stalk. The root end of the stalk is cut
> off flat. Flesh, not a plant: no leaves. Realistic creature anatomy, highly detailed, isolated object.

Negative: `leaves, green, garden flower, rose, vase, pot, soil, roots, eyes, mouth, teeth, face, body, pedestal, base, statue, cartoon,
cute, toy, glowing, metal`

**`r1-yithian-head-p1-20261224`**

> The head alone of an alien being of the Great Race of Yith from H. P. Lovecraft's "The Shadow out of Time": an irregular, lumpy,
> yellowish globe of living flesh, slightly wider than it is tall, like a swollen gourd or a great pale sea urchin without spines. Three
> enormous dark glossy eyes, round and black and wet, each a third as wide as the globe, are set side by side around the front of its
> middle, one facing straight ahead and one on either side, each bulging from a thick wrinkled fleshy lid. The hide between them is
> wrinkled, pitted and warty, dull parchment yellow and ochre with brown creases and faint olive stains. The top is a low crown of four
> small round fleshy knobs, the underside is puckered in folds like the underside of a mushroom around a short thick stump of a neck. No
> mouth, no nose, no ears, no hair. Intelligent, ancient, utterly inhuman, realistic creature sculpture, highly detailed. Isolated object,
> symmetrical, facing front.

Negative: `human face, nose, mouth, teeth, lips, ears, hair, skull, body, shoulders, arms, tentacles, horns, spider, insect, frog,
pumpkin, pedestal, base, statue, cartoon, cute, toy, smiling, glowing, iris, white of the eye, coloured pupils, robot`

**`r1-yithian-head-p2-20261224`**

> The head alone of an alien being: an irregular, lumpy, yellowish globe of living flesh, slightly wider than it is tall, like a swollen
> gourd. It has exactly three eyes and no more: three enormous dark glossy eyes, round, black and wet, each a third as wide as the globe,
> all three on its front half in one level row, one in the middle facing straight ahead, one to its left and one to its right, each
> bulging from a thick heavy wrinkled lid that half hoods it. The whole back half of the globe is blind: only bare wrinkled hide, pitted
> and warty. Dull parchment yellow and ochre hide with brown creases and faint olive stains, sagging folds under the eyes. The top is a
> low crown of small round fleshy knobs, the underside is puckered in folds round a short thick stump of a neck. No mouth, no nose, no
> ears, no hair. Ancient, intelligent, utterly inhuman, realistic creature sculpture, highly detailed. Isolated object, facing front.

Negative: `four eyes, five eyes, six eyes, eyes on the back, eyes all around, human face, nose, mouth, teeth, lips, ears, hair, skull,
body, shoulders, arms, tentacles, horns, spider, insect, frog, pumpkin, pedestal, base, statue, cartoon, cute, toy, smiling, glowing,
iris, white of the eye, coloured pupils, robot`

**`r1-yithian-limb-p1-20261224`**

> A single thick flexible cylindrical limb of an alien being, laid out straight along its length, about six times as long as it is thick,
> almost the same thickness from end to end, only a little thicker at its root. It is made of ridgy, scaly, semi-elastic hide: uneven
> overlapping ring folds pressed close together like the trunk of an elephant or a contracted earthworm, some folds swollen and sagging,
> some pinched tight, with fine scales, long shallow muscle cords under the skin, warts and old scars. Grey-olive hide with a faint sheen
> of violet and petrol green, pale cream along the crests of the folds, dark in the creases. Both ends cut off flat. No suckers, no hand,
> no claw, no head, no mouth, no eyes. Realistic creature sculpture, highly detailed, isolated object.

Negative: `suckers, octopus, snake head, worm head, eyes, mouth, teeth, hand, fingers, claw, curl, coil, spiral, pedestal, base, statue,
pipe, hose, machine, cartoon, cute, toy, glowing`

**`r1-yithian-limb-p2-20261224`**

> A thick round trunk of living flesh standing perfectly upright and straight like a column, alone, about six times as tall as it is
> thick, fully round on every side, the same all the way round, a little thicker at its foot than at its top. It is one flexible muscle in
> ridgy, scaly, semi-elastic hide: uneven soft overlapping ring folds pressed close together like the trunk of an old elephant, some folds
> swollen and sagging, some pinched tight, fine scales, long shallow muscle cords under the skin, old scars. Grey-olive hide with a faint
> sheen of violet and petrol green, pale cream along the crests of the folds, dark in the creases. Both ends cut off flat. No suckers, no
> hand, no claw, no head, no mouth, no eyes. Realistic creature sculpture, highly detailed, isolated object.

Negative: `flat underside, belly, hollow, caterpillar, slug, larva, beads, pearls, suckers, octopus, snake head, worm head, eyes, mouth,
teeth, hand, fingers, claw, bend, curve, curl, coil, spiral, tree bark, roots, pedestal, base, statue, pipe, hose, machine, cartoon, cute,
toy, glowing`

**`r1-yithian-limb-p3-20261224`**

> A very tall thin perfectly straight round column of living rubbery hide, like the trunk of an elephant standing straight up on end or a
> huge earthworm stretched upright, seven times as tall as it is thick, the same thickness from bottom to top. All its folds run round it:
> about thirty horizontal ring-shaped ridges stacked one above another like the bellows of an accordion, each ridge a little uneven,
> overlapping the next like a scale, with fine wrinkles in the grooves between. Grey-olive leathery skin with a faint oily green and
> violet sheen and pale worn crests. Round on every side, front and back the same, both ends cut off flat. Realistic creature sculpture,
> extremely detailed, isolated object.

Negative: `vertical grooves, vertical ridges, lobes, bundle of tubes, tree trunk, bark, short, squat, flat underside, hollow, mouth,
teeth, eyes, face, head, snake, caterpillar legs, warts, beads, suckers, curved, bent, coiled, tapering, pedestal, base, statue, machine,
pipe, cartoon, cute, toy, glowing`

**`r1-yithian-trumpet-p1-20261224`**

> A single red trumpet-shaped feeding organ of an alien being, laid out straight along its length: a slender fleshy tube, ringed with fine
> wrinkles, that widens slowly and then flares at its end into a broad open bell like the mouth of a trumpet or a pitcher plant, its soft
> thick rim rolled back and slightly ruffled, uneven, wet. The inside of the bell is hollow and deep, lined with rows of small fleshy
> ridges running down into a dark throat. Dull crimson and dark blood-red flesh, darker purple veins along the outside, paler pink at the
> rolled rim, brownish at the root. The root end is a plain round stump cut off flat. Living muscle, not metal, not a flower with separate
> petals. Realistic creature anatomy, highly detailed, isolated object.

Negative: `brass, metal, musical instrument, valves, gramophone, petals, leaves, stem, plant pot, teeth, eyes, face, tongue, body,
pedestal, base, statue, cartoon, cute, toy, glowing`

**`r1-yithian-weapon-p1-20261224`**

> An ancient alien electrical weapon shaped like an old box camera, made a hundred and fifty million years ago by a pre-human race: a
> heavy oblong case of tarnished dark bronze and black iron with thick bevelled edges and rows of round rivets, its sides cut with rows of
> small curving hieroglyphs. From the middle of its front a short stout barrel sticks out in three stepped rings, like the lens of an old
> camera, ending in a deep dark round glass lens. Behind the lens ring two thick coiled copper windings stand on the top of the case
> beside a row of three black ceramic insulators. At the back a stout ridged grip bar made for a great claw, not for a hand. Heavy, worn,
> scratched, green corrosion in the corners, realistic, highly detailed, isolated object.

Negative: `gun, pistol, rifle, trigger, tripod, strap, modern camera, digital camera, screen, buttons, text, letters, logo, hand, person,
neon, glowing, cartoon, cute, toy, pedestal, base`

## Its weight and its sounds (2026-12-24)

Of its 7 blows (each phase's taken apart), 2 were quicker than a body of 3.2 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `yith_nip`
lands on frame 29 (was 22), `yith_clamp` lands on frame 29 (was 24), `yith_nip_2` lands on frame 17 (was 16).

Heard: "the clicking or scraping of their enormous claws", which is its speech, and the viscous layer it glides on. A cone that
glides on its base lands nowhere.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`yithian_cone`, `yithian_head2_768` (768 px), `yithian_limb3_960`
(960 px); 2048 px a side where nothing else is said), on one sheet of 2944 × 3008: 434 texels to the metre where the baked page had 94. The pieces laid on it
many times, and the triangles that no cut could put right, 50 % of its surface, wear a picture sampled anew from the originals' own colours
(`yithian_laid.jpg`). Cut along the pictures' islands, its three levels have 28,944 / 10,923 / 4,597 triangles (they had 10,915 / 4,834 / 1,976); shape,
bones, clips and hurt shapes are as they were. The file is 3,818 kB (was 1,849). Put right on the generator's own picture, at its full size and no further
than this (`tools/creatures/mends/yithian.py`): “enormous, iridescent cones”, “the scaly, rugose, iridescent bulk” (The Shadow Out of Time). It came pale and
grey on one side and dark and blue on the other: one creature all round now, the blue shared out, and the petrol, the violet and the brass of its own folds on
every side of it. “four flexible, cylindrical members, each a foot thick, and of a ridgy substance like the cones themselves”: the cone's sheen along their
ridges, fainter. “enormous claws or nippers”: black horn as it came, the light on its ridges and along its edges a little stronger. “eight greenish antennae
or tentacles”: its rot holes, black, healed over. “camera-like weapons which produced tremendous electrical effects” (The Shadow Out of Time): what strikes is
found in the dark by the brass of its edges and the blue in its glass. The iron between them is a little lighter than it came.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Of its painter's marks (`yithian_paint.py`) one is still laid: the small blue light in the weapon's glass. The wet points in the three eyes are the gleams
the generator gave them, and are not lit. The sheen of the hide, which the painter laid over the baked page, is in the pictures of the cone and the limb
themselves now (`_cone`, `_limb` in the mends), on the crests of their folds.

Seen and left: from behind by moon the sheen is dark; the flowers are a darker violet than the old page had them. The plates and the glass of the Mi-Go's
machines are cut from this weapon's picture (`whisperer_paint.py`), and the archivist wears the cone, the limb, the claw and the feeler: look at them too when
one of these is mended.
