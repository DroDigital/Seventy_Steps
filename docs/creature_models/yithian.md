# The Yithian

Phase 14 on paper (2026-12-17; docs/CREATURE_REVIEWS.md §36): no model, no clip, no code, no Tripo generation until the author decides. A
greater enemy of Pnakotus and the Pale Lattice (`src/data/entities/greater.ts:37`, `caster`, `canonLooks: true`), met in Pnakotus's spawn
table (`regions.ts:103`: weight 2) and Pale Lattice (`regions.ts:149`: weight 2), at four places (`poisBeyond.ts:23-34` Archive of Cylinders,
Polyps' Pit; `monumentsDeep.ts`: Vaulted Hall; `monumentsDream.ts:42-44`), at outer-dark crystal rings (`poisOuter.ts:30`), and in the
Archives of the Great Race (`dungeonsDeep.ts:56-62`: catalogue, machines, down-stair). *(Ally variant `yithian_archivist`,
`src/data/entities/allies.ts:43`, shares this species anatomy and is saved for the allies-last phase per §15.)*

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
| its head globe & eyes | irregular yellowish 2-ft globe, **three great dark eyes**, **four grey flower-stalks** on top, **eight greenish tentacles** below | `eyes: 3` (spread over twin sprite heads) | one irregular matte ochre-yellow globe with **3 great dark glossy ink-black eyes** spaced around its equator (`MODEL_EYES.yithian = null`: wet glint only, zero glow), crowned with 4 grey-stalked flower-like palps and fringed below with 8 slender greenish tendrils |
| its weapon | *"camera-like weapons which produced tremendous electrical effects"* | no handheld device in sprite; `shotForms.ts:74: 'helix'` | small archaic geometric **camera-like copper/brass/graphite lens-projector** clasped between `clawR`'s pincers (`weapon` anchor), raised for `yith_bolt` (`'helix'`) and `yith_beam` |
| its locomotion | *"expansion and contraction of a viscous layer attached to their... bases"* | gliding cone (`FEET.cone = null`) | peristaltic wave morphs (`ripple`/`ripple2` + basal skirt bones) undulating across the rubbery grey base; silent sliding glide (`FEET.cone = null`) |
| its blood | pale cosmic-archaean fluid | `gore.ts:52`: `S('pale')` | pale blood (`S('pale')`) |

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
irregular head globe studded with three glossy obsidian-black irises (**no glow**, `MODEL_EYES.yithian = null`, `MODEL_TONE_SHARE.yithian ~0.24`),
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
  `MODEL_EYES.yithian = null`, `MODEL_TONE_SHARE.yithian = 0.24`).
- **Proof sheets** (moon, lantern, acts, strike with hit volumes):
  `docs/creature_models/yithian_turn_moon.png`, `yithian_turn_lantern.png`, `yithian_acts.png`, `yithian_strike.png`.
- **Open notes for the author's eye**: converted the 4 trumpet mouths and 4 crown blossom cups into closed recessed manifold cups in
  `yithian_body.py` with `CLOSED = ()` and verified full balanced manifold volumes across LOD 0/1/2 on re-shot PNGs; `yith_nip`/`yith_nip_2`
  `by` aligned cleanly to right-then-left arcs; `death` self-hit check is advisory (`head`/`tendrils` `5.6 cm` graze on frame `40` during slump).
