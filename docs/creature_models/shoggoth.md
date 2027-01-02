# The Shoggoth and the Elder Shoggoth

Phase 13 on paper (2026-12-16; docs/CREATURE_REVIEWS.md §33); **decided** the same day ("Decided (2026-12-16, Phase 13)": two separate
assets `shoggoth.s7m` + `shoggoth_boss.s7m` via §13, Tripo HD bubble-cores + code-built pseudopods/morphs, greenish self-luminous
eye-pustules, standard §10 moveset at 5.45 power, three Elder Shoggoth blow reshapes ¶ and `shoggoth_train` kept; Phase 13b). The sheet
for both the standard greater Shoggoth (`shoggoth`) and its `bossVariant`, the **Elder Shoggoth** (`shoggoth#boss`).

- **Standard Shoggoth** (`src/data/entities/greater.ts`, `brute`, `voice: 'tekeli'`, `resist: ['slash', 'shot']`, `weak: ['fire']`,
  `gore: P('black')`): met in the realm's spawn table (`regions.ts`: weight 1) and at the Shoggoth's Tunnel (`poisBeyond.ts`). Nothing here
  changes a number in the game; its own moveset below is the one it was built with (`src/data/foeMovesGreater.ts`, under §10).
- **Elder Shoggoth** (`shoggoth#boss`, `bossVariant` in `src/data/entities/greater.ts`, middle band, `insightOnSight: 2`, no summons):
  fought in the `abyss` hall of the Elder City (`src/data/dungeonsDeep.ts`: `wide: true` = 48 m × 48 m, `elder` kit with `roof: 'open'`;
  `hallLore.ts`: five five-lobed pillars and a green glow `[0.52, 0.78, 0.44]`; `hallSetsEarth.ts`: a black rock tunnel mouth at its
  heart). Its blows' data live in `src/data/bossMovesDream.ts`; their §9 review is in docs/CREATURE_REVIEWS.md §33. Every `¶` is a
  proposed blow reshape for the author to decide.

## The tale's words

*At the Mountains of Madness* (*Astounding Stories*, Feb.–Apr. 1936), chapters VII, VIII and XI (read on literature.org and
yankeeclassic.com; exact URLs in docs/CREATURE_REVIEWS.md, "Quotations and sources (Phase 13)"). Quotations are short; the rest is in my
words with the chapter.

- **Form, size and protoplasmic substance** (VII, VIII, XI). The murals depict shoggoths as "normally shapeless entities composed of a
  viscous jelly which looked like an agglutination of bubbles, and each averaged about fifteen feet in diameter when a sphere" (VII).
  Later specimens "grew to enormous size and singular intelligence" (VIII) and were adapted "to land life" (VIII). In the subterranean
  tunnel, the survivor is "a terrible, indescribable thing vaster than any subway train—a shapeless congeries of protoplasmic bubbles,
  faintly self-luminous" (XI), a "nightmare, plastic column of fetid black iridescence" oozing "tightly onward through its fifteen-foot
  sinus, gathering unholy speed and driving before it a spiral, rethickening cloud of pallid abyss vapor" (XI), a "fetid, unglimpsed
  mountain of slime-spewing protoplasm" (XI).
- **Temporary eyes, mouths and pseudopods** (VII, XI). They have "a constantly shifting shape and volume—throwing out temporary
  developments or forming apparent organs of sight, hearing, and speech in imitation of their masters, either spontaneously or according
  to suggestion" (VII), "with myriads of temporary eyes forming and unforming as pustules of greenish light all over the tunnel-filling
  front that bore down on us" (XI).
- **Voice** (XI). It imitates the dead Elder Things in a "sinister, wide-ranged piping—'Tekeli-li! Tekeli-li!'" (XI).
- **Slime and violence** (VII, XI). It slithers "over the glistening floor that it and its kind had swept so evilly free of all litter",
  leaving "freshly glistening and reflectively iridescent black slime" (XI). Its victims—the Elder Things and sled dogs—are left in a
  "headless, slime-coated fashion" (VII), "mauled, compressed, twisted, and ruptured", torn by "hellish tearing or suction" and "sucked to
  a ghastly headlessness" (XI).

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its substance and colour | "shapeless congeries of protoplasmic bubbles"; "fetid black iridescence"; "freshly glistening and reflectively iridescent black slime" | `blob`, `palette: 'ichor'`, `amorphous: true` | a wet, glossy, iridescent black-and-oil-slick mass of shifting protoplasmic bubbles and viscous folds, with subtle dark petrol-green and deep-violet sheen on bubble crests (never flat charcoal matte) |
| its eyes | "faintly self-luminous, and with myriads of temporary eyes forming and unforming as pustules of greenish light all over the tunnel-filling front" | `eyes: 12` (boss `16`), `glow: 'green'` | **greenish-yellow / void-green glowing eye-pustules** embedded across the bubbling front and flanks, swelling and sinking across morphs (one of the rare creatures where the tale itself demands self-luminous greenish light!) |
| its limbs and mouths | "throwing out temporary developments or forming apparent organs of sight, hearing, and speech"; "hellish tearing or suction" | amorphous blob (no drawn limbs) | heavy, glistening black protoplasmic pseudopods and temporary gaping suction-maws extruded from the bubbling bulk during attacks, drawn back into the mass at rest |
| its size | standard mural shoggoth: "about fifteen feet in diameter when a sphere" (~4.57 m); tunnel survivor: "vaster than any subway train" | standard `scale: 4.2` (**2.94 m tall, 1.512 m radius**); boss `scale: 9` (**6.30 m tall, 3.24 m radius**) | **recommended (question 5)**: **two separate models** via §13's `bossVariant.model.asset`—`shoggoth.s7m` (standard 2.94 m mass, 5k tris / 256 px) and `shoggoth_boss.s7m` (Elder Shoggoth 6.30 m towering subway-train mass, 14k–20k tris / 1024 px, richer pseudopods and morphs) |
| its motion | "oozed tightly onward ... gathering unholy speed"; "slithering over the glistening floor"; "constantly shifting shape and volume" | `brute` / `boss` | undulating, rolling protoplasmic surge—lower skirt oozing forward in travelling waves, bubbles rising and collapsing continuously (`quiver`/`quiver2`), elongating into a barreling plastic column for `shoggoth_train` |
| its voice and blood | "sinister, wide-ranged piping—'Tekeli-li! Tekeli-li!'"; "iridescent black slime" | `voice: 'tekeli'`, `gore.ts`: `P('black')` (`split`) | matches the tale closely |
| its field note | (the game's words) "A protoplasmic mass that makes eyes and mouths at will. They obeyed once. They remember obeying. They say one thing, over and over, and it is not a word you want to hear near." | | fits the tale closely |

## Sheet

**Size and capsules** (`data/bodies.ts`, unchanged):
- **Standard Shoggoth** (`shoggoth`): `blob` (`[0.7, 0.36]`) at scale 4.2: **2.94 m tall, 1.512 m in radius** (`k = 1.547`,
  `sqrt(k) = 1.244`). A rolling ~3.0 m wide, ~2.85 m high bubbling protoplasmic mound whose pseudopods stretch to ~2.8 m when lashing.
- **Elder Shoggoth** (`shoggoth#boss`): `blob` (`[0.7, 0.36]`) at scale 9: **6.30 m tall, 3.24 m in radius** (`k = 3.316`,
  `sqrt(k) = 1.821`). A colossal 6.3 m tall, ~6.4 m broad tunnel-filling wall of black bubbles and greenish pustules (fought in the Elder
  City's `abyss`, 48 m × 48 m with an open roof, so there is no ceiling clash). In `shoggoth_train` its `train` morph elongates it into a
  barreling horizontal column; in `shoggoth_pseudopods` its extruded black limbs reach 4–5 m past the hull.

**Budgets** (recommended two-asset split, question 5):
- **`shoggoth.s7m`** (standard greater enemy): **5,000 / 2,500 / 1,150 triangles**, **one 256 px page**, ~**52 bones** (≤ 128 cap), up to
  8 morphs.
- **`shoggoth_boss.s7m`** (Elder Shoggoth horror): **14,000 / 6,800 / 3,000 triangles** (or up to 20,000 as a colossal 6.3 m horror if
  extra bubble detail warrants it), **one 1024 px page**, ~**116 bones** (≤ 256 horror cap), up to **12 morphs**.

**Body plan** (`soft` + extruded pseudopods; question 6 compares Tripo HD core + code-built pseudopods/morphs vs wholly code-built `soft`
SDF/metaball mass):

- **Core protoplasmic body** (9 bones on standard; 13 on boss): `root`, `skirtF/B/L/R` (ground-hugging oozing rim waves), `base`, `mid`,
  `upper`, `crest` (plus radial flank swells `flankFL/FR/BL/BR` on the boss).
- **Extruded pseudopods** (6 chains of 5 bones = 30 bones on standard; 12 chains of 6 bones = 72 bones on boss): tucked tightly into the
  protoplasmic folds at rest (and scaled down when stowed via bone swell) and thrust rapidly outward like whip-thick viscous black
  tentacles for `tentacle_burst`, `grab` and `slam`.
- **Temporary eye-pustule clusters and suction-maw** (13 bones on standard; 31 on boss): `mawRing`, `mawUpper`, `mawLower`, `mawThroat`
  (forming the sudden toothless-or-serrated suction cavity on the front face for `shoggoth_maw` / `shoggoth_engulf` and vocal folds for
  `shoggoth_tekeli`), plus eye-blister nodes (`eye0`..`eyeN`) that bulge and pulse independently.
- **Morphs** (first morph named `quiver` so the world shader's continuous quiver drives it):
  1. `quiver`, `quiver2`: two phase-shifted bubbling/churning protoplasmic waves running continuously across all bubbles.
  2. `pustules`: dozens of greenish eye-pustules swelling violently out of the surface (for `shoggoth_eyes` / `shog_pustules`).
  3. `maw`: the front face folding deeply inward into a huge ribbed suction-gullet (for `shoggoth_maw` / `shoggoth_engulf`).
  4. `rear`: the whole bulk rising tall and top-heavy before crashing down (for `shoggoth_crush` / `shog_slam` and `shoggoth_ripple`).
  5. `train` *(boss)*: the mass compressing sideways and elongating horizontally into a barreling subway-train column (for
     `shoggoth_train`).
  6. `spread`: the protoplasm flattening and running out thin over the floor (for `death`, matching `bossDeathsWaking.ts` `motion: 'spread'`).

**Its models must have**:

| name | kind | where | used by |
|---|---|---|---|
| `mass` | soft body (morphs above) | the glistening black bubbling protoplasmic core | `shoggoth_crush`, `shoggoth_train`, `shoggoth_ripple`, `shoggoth_eyes`, `shog_slam`, `shog_pustules`, `death` |
| `pod0`..`pod5` *(boss `pod0`..`pod11`)*; `tip0`.. | parts (5–6 bone chains), anchors | temporary glistening black pseudopods extruded from the folds | `shoggoth_pseudopods`, `shoggoth_engulf`, `shog_lash`, `shog_lash_2`, `shog_engulf` |
| `maw`; `gullet` | part, anchor | temporary gaping suction-mouth & vocal folds on the front face | `shoggoth_maw` / `_burst`, `shoggoth_engulf`, `shoggoth_tekeli`, `shog_slime` (`gullet`), `shog_pipe` |
| `eyes0`..`eyesN` | lit parts/clusters | forming and unforming greenish self-luminous eye-pustules | `shoggoth_eyes`, `shog_pustules`, `arrive`, `phase`, `death` (snuffing out) |
| `front`, `skirt` | anchors | front prow of the mass; ground-level slime rim | `shoggoth_train` (`front`), `shoggoth_ripple` (`skirt`), slime wake |

**What never rests**: the entire protoplasmic surface bubbles and churns continuously (`quiver` + `quiver2` a quarter-cycle apart); the
greenish eye-pustules swell, blink/unform and reform across the front; the lower skirt oozes and ripples against the stone; short slick
pseudopod buds probe out and retract back into the black jelly.

## Its blows — Standard Shoggoth (`shoggoth`, §10 proposal)

**As it stands in `src/data/entities/greater.ts`**: four shared library blows (`src/data/attacks.ts`):
`tentacle_burst` (1.2), `grab` (1.4), `slam` (1.6), `aoe_ring` (1.3). Total shared power: **5.5**.

**Proposed own moveset (¶ replaces the four shared blows; `src/data/foeMovesGreater.ts`)**: six opening blows (seven attacks with its
chain link), covering all four `WAS` bases (`tentacle_burst`, `grab`, `slam`, `aoe_ring`) plus two blows from afar—a glob of black
iridescent slime (`spit`, physical) and its mocking `"Tekeli-li!"` piping (`roar`, mind). Powers are proposals to be verified by
`tests/foeAfar.test.ts` and held at **5.45** in `tests/foeMovesetBudgets.ts` at build.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `shog_lash` → `shog_lash_2` | `tentacle_burst` → `sweep` | quick two-beat pseudopod sweep | extrudes thick black pseudopods to whip right-to-left, then sweeps a broad protoplasmic fold back | about 0.65, then 0.75 | "throwing out temporary developments" |
| `shog_engulf` | `grab` | heavy close unblockable | splits its front into folding black pseudopods and a gaping suction-maw to envelop and tear | about 1.20 | "hellish tearing or suction"; "sucked to a ghastly headlessness" |
| `shog_slam` | `slam` | heavy crushing fall | heaves its viscous bulk high (`rear`) and crashes forward onto the floor | about 1.25 | "mauled, compressed, twisted, and ruptured" |
| `shog_pustules` | `aoe_ring` (`tight: true`) | close all-round burst | swells dozens of glowing green eye-pustules (`pustules`) and ruptures them outward in a close spray of black slime | about 1.00 | "myriads of temporary eyes forming and unforming as pustules of greenish light" |
| `shog_slime` | `spit` | from afar, on the body | heaves a gaping temporary orifice and spews an arc of black iridescent slime that pools on the stone | about 0.60 | "fetid, unglimpsed mountain of slime-spewing protoplasm"; "iridescent black slime" |
| `shog_pipe` | `roar` | from afar, on the mind | forms rippling vocal folds across its front and pipes a mocking, wide-ranged `"Tekeli-li!"` | sanity about 0.45 | "sinister, wide-ranged piping—'Tekeli-li! Tekeli-li!'" |

- **Its budget**: total physical power **5.45** against **5.5** shared; `shog_pipe` windup ≥ 40 frames and sanity toll below
  `sanityDamage` (8).
- **Severed** (`SEVER`): a killing cut splits off an extruded pseudopod clump (`pod0`..`pod5`) as black oily protoplasm (`P('black')`
  `split`).

## Its blows — Elder Shoggoth (`shoggoth#boss`, §9 review)

From `src/data/bossMovesDream.ts` (middle band, damage 60; phase 1: `shoggoth_pseudopods` 2, `shoggoth_engulf` 1, `shoggoth_crush` 1,
`shoggoth_eyes` 1, `shoggoth_maw` 1 [→ `shoggoth_maw_burst`], hook `darkness`; phase 2 below 50%: `shoggoth_pseudopods` 2,
`shoggoth_train` 2, `shoggoth_eyes` 1, `shoggoth_tekeli` 1, `shoggoth_ripple` 1, hook `darkness`). **Zero replaces, zero cuts**—every
single blow is deeply rooted in *At the Mountains of Madness*. Three geometry **reshapes ¶** are proposed because `blob` at scale 9
(`k = 3.316`, hull radius 3.24 m) inflates untightened reaches and radii far beyond the physical body:

- `shoggoth_pseudopods` (`tentacle_burst`, compiled W38[26]/A12/R42, p1.2 = 72 dmg, arc 100..-100, compiled `reach 7.96 m, r 2.32 m`):
  **reshape ¶** (question 7). Its active sphere sits from 5.64 m to 10.28 m—leaving a 2.4 m dead zone outside the 3.24 m hull and
  requiring 7 m pseudopods. Tightening `reach` (or `tight: true`) brings the sweep cleanly to extruded 4–5 m pseudopods covering from the
  hull outward. `by: 'pods'`.
- `shoggoth_engulf` (`grab`, compiled W40[32]/A6/R46, p1.4 = 84 dmg, unblockable, compiled `reach 4.64 m, r 2.98 m` -> 1.66–7.62 m):
  **kept.** Front folds and pseudopods sweep wide around a gaping suction-maw (`maw`) and snap shut. `by: 'pods'`.
- `shoggoth_crush` (`slam`, compiled W41[36]/A5/R47, p1.6 = 96 dmg, compiled `reach 5.31 m, r 3.98 m` -> outer edge 9.28 m): **reshape,
  lightly ¶** (question 7). A 6.3 m tall mass rearing and falling forward reaches ~7.5 m, not 9.3 m; tightening `radius` slightly (or
  `tight: true`) keeps the impact squarely under the falling mass. `by: 'mass'`.
- `shoggoth_eyes` (`aoe_ring`, compiled W39[30]/A6/R44, p1.3 = 78 dmg, compiled `reach 0, r 11.27 m`): **reshape ¶ (strongly recommended,
  question 7).** Without `tight: true`, the hit ring is **22.5 m across**—8 m of empty air past the 3.24 m hull! Adding `tight: true`
  scales by `sqrt(k)` to `r ≈ 6.19 m` (~3 m past the hull), matching swollen green eye-pustules erupting in a ring of black slime.
  `by: 'mass'`.
- `shoggoth_maw` → `shoggoth_maw_burst` (`vortex` W30/A46/R1, pull speed 3 over 33.16 m → `vortex_burst` W12/A6/R51, p1.5 = 90 dmg,
  already `tight: true`, `r 6.92 m`): **kept.** Front caves into a huge gaping suction-gullet (`maw`), drawing prey in, then snaps shut
  and bursts outward with pseudopods. `by: 'maw'`, `from: 'gullet'`.
- `shoggoth_train` (`charge`, compiled W49[40]/A24/R46, p1.5 = 90 dmg, `reach 3.98 m, r 3.98 m`, `lunge 21.85 m` in 30 frames = 43.7 m/s):
  **kept** (flag lunge distance/speed in the 48 m hall for the author's eye: question 7). Compresses into a barreling plastic column
  (`train` morph) driving pallid mist before it down the hall. `by: 'mass'`, `from: 'front'`.
- `shoggoth_tekeli` (`roar`, W20/A20/R40, sanity 8, range 39.79 m): **kept.** Temporary vocal folds ripple open across the bubbling front
  with glowing green eye-clusters flaring as it pipes `"Tekeli-li!"`. `by: 'maw'`, `from: 'gullet'`.
- `shoggoth_ripple` (`quake`, W34/A1/R48, p1.1 = 66 dmg, wave speed 16.39 m/s, width 1.46 m, reach 21.85 m): **kept.** The colossal mass
  heaves (`rear`) and slams flat onto the floor, sending a rapid oily shock-ripple outward. `by: 'mass'`, `from: 'skirt'`.
- hook `darkness` (both phases): **kept.** Perpetual subterranean blackness beneath the ice, where only the lantern and the shoggoth's
  faintly self-luminous greenish eye-pustules break the dark.

**Arrival, phase and fall** (`cutscenesRest.ts:152`, `bossDeathsWaking.ts:9`):
- `arrive`: `"Tekeli-li! Tekeli-li!"` echoes in the black; as the fade clears, green eye-pustules flare open one after another across the
  mass while the protoplasmic wall heaves forward (*"The tunnel is moving."*).
- `phase` (50%): the whole mass rears, dozens of new eye-pustules erupt across its crest, vocal folds open in a long piping cry, and it
  coils low into its barreling `train` posture.
- `death` (`order: 'cells', motion: 'spread'`, `sx: 1.5, sy: 0.4`): its green eyes burst and snuff out, bubbles rupture into streams of
  black oil, and the `spread` morph flattens the entire 6.3 m heap out thin across the stone over its 2.2 m black scar.

## Invented, fitting (the author's rule of 2026-12-07)

The tale gives its bubbling black iridescent protoplasm, faint greenish self-luminous eye-pustules, temporary limbs/mouths, piping
`"Tekeli-li!"` cry, subway-train rush, mist wake and suction-mauling; left to invent:

1. **Exact pseudopod counts and rest stowage**: 6 temporary pseudopods on the standard Shoggoth and 12 on the Elder Shoggoth, tucked
   into the folds at rest so the idle reads as a true shapeless bubble-congeries rather than an octopus.
2. **Temporary suction-maw shape**: a ribbed, puckered black protoplasmic cavity formed in the front face during `engulf`, `maw` and
   `tekeli`.
3. **Standard Shoggoth's `shog_slime` spit pool** (grounded in *"slime-spewing protoplasm"*) and the staging of its close blows, hurts,
   stagger and spreading collapse.

## Page and paint

One 256 px page (`shoggoth.s7m`) and one 1024 px page (`shoggoth_boss.s7m`). Deep wet obsidian-black and dark oil-brown protoplasmic
bubbles with slick, high-gloss specular ridges tinted faintly iridescent petrol-green and deep violet-slate along bubble rims (reading as
wet iridescent black slime by both moon and lantern, never flat black silhouette). Dozens of sunken-and-bulging eye-pustules across the
front and upper flanks painted pale sickly green-yellow with slit/pinpoint dark pupils, carrying the model's **only emissive light** (faint
greenish self-luminance, honouring *"faintly self-luminous, and with myriads of temporary eyes forming and unforming as pustules of
greenish light"*). Inside the temporary suction-maw: wet glistening black-crimson/purple-black folded flesh.

## Tripo (and code-built `soft` alternative — question 6)

Two paths are offered to the author in question 6:

- **Option A (*recommended*) — Tripo HD organic bubble-core + code-built pseudopods & morphs** (as the Dunwich Horror was built): gives
  far richer irregular protoplasmic bubble clusters, glistening folds and iridescent organic micro-detail than pure procedural spheres,
  while our code builds the 6/12 clean rigged pseudopods, suction-maw cavity and smooth `quiver`/`pustules`/`train`/`spread` morphs.
  Unrigged, family `hd`, `v3.5-20261108`, textured, up to five generations each:
  - Standard Shoggoth: keys **`s13-shoggoth-a1-<date>` to `a5`** (decimated to 5,000 / 2,500 / 1,150 tris, 256 px page).
  - Elder Shoggoth: keys **`s13-shoggoth_boss-b1-<date>` to `b5`** (decimated to 14,000 / 6,800 / 3,000 tris, 1024 px page).
- **Option B — Wholly code-built `soft` SDF/metaball bubble congeries** (like the Being from Beyond / Shunned House): zero Tripo
  generations, mathematically clean spherical bubble clusters and arbitrary morphs, at the cost of a more procedural/uniform silhouette.

**Standard Shoggoth prompt** (keys `s13-shoggoth-a1-<date>` to `a5`), to be sent exactly if Option A is chosen:

> A Shoggoth from H. P. Lovecraft's "At the Mountains of Madness", full body, heavy amorphous mound stance facing straight ahead. A
> terrifying shapeless congeries of viscous, glistening black protoplasmic bubbles and oily iridescent tar-like jelly fused into a heavy
> rolling mass about ten feet tall, broader at its oozing skirt base. Covered across its upper front and bubbling folds with dozens of
> irregular temporary eyes forming and unforming like swollen wet pustules of faint sickly greenish light, alongside half-formed puckered
> suction orifices and short emerging protoplasmic ridges. Subtle wet dark petrol-green and deep-violet oil-slick sheen over glossy black
> slime. Grim realistic Antarctic cosmic horror, deeply repulsive and alien, not cartoon, not cute.

**Elder Shoggoth prompt** (keys `s13-shoggoth_boss-b1-<date>` to `b5`), to be sent exactly if Option A and the two-model split are chosen:

> A colossal Elder Shoggoth from H. P. Lovecraft's "At the Mountains of Madness", full body, towering tunnel-filling wall of protoplasm
> facing straight ahead, twenty feet tall and equally broad. A monstrous, shapeless mountain of fused glistening black protoplasmic
> bubbles, heavy viscous tar-like folds, and thick emerging black slime ridges oozing across a wide flaring base. Studded across its vast
> surging front with myriads of mismatched temporary eyes bulging like wet pustules of faint greenish-yellow light, plus cavernous
> temporary folded suction-maws and clustered vocal blisters emerging from the black jelly. Wet, reflectively iridescent black oil-slick
> surface with subtle dark green and deep indigo sheen on bubble crests. Grim realistic cosmic horror colossus, terrifying and
> overwhelming, not cartoon, not cute.

Negative prompt (both): `human face, skeleton, skull, octopus legs, spider legs, dragon, demon, bright neon green slime, cartoon, cute,
toy, solid rock, crystal, sharp geometric spikes, clothing, weapon, base, pedestal`

## Built (2026-12-17, Phase 13b)

Two separate `.s7m` assets under §13 (`bossVariant.model.asset` in `src/data/entities/greater.ts`), shared procedural kit in
`tools/creatures/creatures/shoggoth_kit.py`:

### Standard Shoggoth (`public/creatures/models/shoggoth.s7m`, 2.94 m)
- **Tripo generation** (family `hd`, `v3.5-20261108`, textured, unrigged, exact prompt & negative prompt above):
  - **`s13-shoggoth-a1-20261217` (selected on 1st generation)** — task `01a28196-27db-7af1-93a7-53322da558e9`, model
    `01a28197-e5cd-7560-ab5b-13624444b076`, export `01a28198-6ea0-772c-81c0-8318ebef8592`; decoded via `glb_plain.mjs` +
    `tripo_body.py shoggoth --ahead x` into `tools/creatures/build/shoggoth/body.npz` (`1,019,400` points, `1,990,176` triangles,
    `2048 px` raw texture).
- **Geometry, skeleton, morphs & paint** (`shoggoth_body.py`, `shoggoth.py`, `shoggoth_paint.py`):
  - Voxel-closed unbroken protoplasmic mound (`2.92 m` tall in `2.94 m` capsule, `0.0 cm` off ground, **zero resting front maw
    crater or blotch**) rigged onto a **62-bone skeleton** (`≤ 128` cap): `root` + 9 core/skirt/flank bones + 5 suction-maw bones
    (`mawBase`, `mawLipU/D/L/R`) + concealed ribbed `mawThroat` (`scale = 0.05` at rest, expanding cleanly to `1.0` when
    `morph_maw` opens) + **16 3D bulging/blinking/unforming eye-pustules** (`eye0..eye15`, independent phase modulation & sequential
    death extinction) + **6 five-bone extruded pseudopods** (`podL0..L2`, `podR0..R2`, gradually extruded from tiny probing buds
    via `SCALES` `0.05..1.0` + exact dual-quaternion surface tracker, zero 1-frame `HIDES` pop; `712` total added tris).
  - **5,000 / 2,500 / 1,150 triangles** across 3 LODs (`8,650` tris total, `1,454,152` bytes), **256 px page** (`24` texels/m,
    `54%` used, density `0.76..1.71` of median, worst pull `1.56`), **6 morphs** (`quiver`, `quiver2`, smooth radial Gaussian
    `pustules`, `maw`, `rear`, `spread`) + **47 `SCALES` bones**.
  - Wet obsidian-black & petrol-green/slate oil-slick sheen with 3D eye meshes (eyes & concealed crimson `mawThroat` painted on
    dedicated parts; resting protoplasm surface unobstructed black bubbles; `MODEL_TONE_SHARE.shoggoth = 0.16` demo-gated in
    `src/data/creatureFx.ts`).
- **Clips, §10 moveset & hurt shape** (`shoggoth_clips.py`, `src/data/foeMovesGreater.ts`, `src/data/shotForms.ts`,
  `src/render/shotShapesLife.ts`, `src/data/creatureSounds.ts`, `src/data/lang/story/{de,es,fr}/blowsFoes.ts`):
  - **17 clips** (`idle`, `walk`, `run`, `turn`, `hurt_front/back/left/right`, `stagger`, `death`, `shog_lash -> shog_lash_2`,
    `shog_engulf`, `shog_slam`, `shog_pustules`, `shog_slime`, `shog_pipe`), **0.0 cm deepest self-hit on 16/17 clips (0.4 cm max on
    `shog_lash_2`) and `0.0 cm` across soft parts** (`check.py shoggoth` exits `clean`); `shog_slime` launches new unique
    **`'blister'`** shot form at `0 cm` from `gullet` on frame 44; `SHARED_STILL` entry removed; `5.45` total physical power verified by
    `tests/foeAfar.test.ts` (body `1071 -> 906`, mind `161.5 -> 158.7`).
  - Hurt shape baked to `src/data/hurt/shapes/shoggoth.ts` (`57` capsules, `25` ending on joints, `12` clips, `5,056` keys, `50,424`
    bytes baked, nearest part `0.76 m`).

### Elder Shoggoth (`public/creatures/models/shoggoth_boss.s7m`, 6.30 m)
- **Tripo generation** (family `hd`, `v3.5-20261108`, textured, unrigged, exact Elder Shoggoth prompt & negative prompt above):
  - **`s13-shoggoth_boss-b1-20261217` (selected on 1st generation)** — task `01a28198-6f98-7987-970e-de90548262c2`, model
    `01a2819a-6e2e-77aa-8366-95bf2e5055ef`, export `01a2819a-9415-7520-8a88-93af6fff8c29`; decoded via `glb_plain.mjs` +
    `tripo_body.py shoggoth_boss --ahead x` into `tools/creatures/build/shoggoth_boss/body.npz` (`1,037,163` points, `1,997,288`
    triangles, `2048 px` raw texture).
- **Geometry, skeleton, morphs & paint** (`shoggoth_boss_body.py`, `shoggoth_boss.py`, `shoggoth_boss_paint.py`):
  - Voxel-closed colossal unbroken mound (`6.25 m` tall in `6.30 m` capsule, `0.0 cm` off ground, zero resting maw hole) rigged onto
    a **117-bone skeleton** (`≤ 256` horror cap): `root` + 14 core/crest/flank/skirt bones + 5 suction-maw bones + concealed
    `mawThroat` + **24 3D bulging/blinking/unforming eye-pustules** (`eye0..eye23`) + **12 six-bone extruded pseudopods**
    (`podL0..L5`, `podR0..R5`, staggered probing buds at rest/locomotion & smooth `SCALES` `0.05..1.0` extrusion via
    `make_surface_tracker`; `1,624` total added tris).
  - **14,000 / 6,800 / 3,000 triangles** across 3 LODs (`23,800` tris total, `3,854,522` bytes), **1024 px page** (`45` texels/m,
    `42%` used, density `0.69..1.55` of median, worst pull `1.46`), **7 morphs** (`quiver`, `quiver2`, smooth Gaussian
    `pustules`, `maw`, `rear`, pronounced horizontal subway-column `train`, `spread`) + **97 `SCALES` bones**.
- **Clips, §9 reshapes ¶ & hurt shape** (`shoggoth_boss_clips.py`, `src/data/bossMovesDream.ts`, `src/data/bossMoves.ts`):
  - Applied all 3 §9 reshapes (`tight: true` on `shoggoth_eyes`, `shoggoth_pseudopods`, `shoggoth_crush`) + `by`/`from` across all 9
    boss blows (English tips preserved verbatim; `isFoeBlow` updated to `FOE_IDS.has(id)` and `mergeStoryTables` added in
    `src/data/lang/story/table.ts` so dual `shoggoth` + `shoggoth#boss` translation keys stay isolated).
  - **20 clips** (`idle`, `walk`, `run`, `turn`, `hurt_front/back/left/right`, `stagger`, `death`, `phase`, all 9 boss blows incl.
    `shoggoth_maw -> shoggoth_maw_burst`, `shoggoth_train`, `shoggoth_tekeli`, `shoggoth_ripple`), **0.0 cm deepest self-hit on 19/20
    clips (0.6 cm max on `shoggoth_crush`) and `0.0 cm` across soft parts** (`check.py shoggoth_boss` exits `clean`).
  - Hurt shape baked to `src/data/hurt/shapes/shoggoth_boss.ts` (`112` capsules, `61` ending on joints, `15` clips, `13,456` keys,
    `134,081` bytes baked, nearest part `1.44 m`).

### Proof pictures
- **Standard Shoggoth**:
  - Turn (moon): `docs/creature_models/shoggoth_turn_moon.png`
  - Turn (lantern): `docs/creature_models/shoggoth_turn_lantern.png`
  - Acts (`walk` 0/25 probing buds & eye blinks, `shog_lash` 14 mid-extrusion, `shog_pustules` 36 smooth domes, `shog_slime` 44 crimson `mawThroat`, `death` 79 snuffed eyes): `docs/creature_models/shoggoth_acts.png`
  - Strikes with hit volumes (`shog_lash`, `shog_slam`): `docs/creature_models/shoggoth_strike.png`
- **Elder Shoggoth**:
  - Turn (moon): `docs/creature_models/shoggoth_boss_turn_moon.png`
  - Turn (lantern): `docs/creature_models/shoggoth_boss_turn_lantern.png`
  - Acts (`phase` 44, `shoggoth_pseudopods` 18 mid-extrusion, `shoggoth_train` 61 horizontal column, `shoggoth_eyes` 42 smooth domes + 24 3D eyes, `shoggoth_maw` 64, `death` 79 snuffed eyes): `docs/creature_models/shoggoth_boss_acts.png`
  - Strikes with hit volumes (`shoggoth_pseudopods`, `shoggoth_crush`): `docs/creature_models/shoggoth_boss_strike.png`

### Notes for the author's eye
- Both models now extrude pseudopods smoothly via `SCALES` (`0.05..1.0`) along the exact dual-quaternion + morph surface normal from `make_surface_tracker`, with staggered gentle probing feelers in `idle`/`walk`/`run`/`turn` and zero 1-frame pop.
- Eye-pustules (`16` / `24` 3D meshes) form, blink, and sink cleanly beneath the protoplasm in loops and snuff sequentially to `0.045` in `death`; rest silhouettes keep an unbroken black-iridescent bubble surface until `maw` unfolds the concealed crimson `mawThroat`.
- In `shoggoth_boss_turn_*.png`, `front` (`panel 1`) and `back` (`panel 4`) sit near arena columns because of the 6.3 m boss's wide footprint; `q34`, `left`, `right`, and `q34b` show the unobstructed silhouettes beside its sprite.
- `guardBreak` and `parried` borrow `stagger`; `evade` borrows `run` (`shoggoth` only).

## Rework (2026-12-19, rework 7)

The author, on the model of 2026-12-17: "The Shoggoth should consistently resemble a gelatinous mass, as depicted in the reference
images, rather than appearing rigid (… where it lifts off the floor and exhibits stiffness at the base). Furthermore, the existing
tentacles should be modified to appear more natural, dynamic, and varied; currently, they resemble uniform 'spaghetti arms.'"

**The references** (docs/CREATURE_MODELS.md §6: only pictures that clearly show it, kept in the scratchpad, never committed): twelve
Shoggoths by twelve artists on DeviantArt: elgrimlock, BorjaPindado, Joshua-Wright, douzen, carloscara, JeffRussell, houserwx,
Nottsuo, Manzanedo, tomoki17, novablast and Eclectixx (each titled *Shoggoth* but houserwx's *Moss-Domed Lantern-Eye Shoggoth*).
What they share, and the design takes: a broad heaving mass that hugs the ground and spreads at its foot; eyes of every size, a few
great among many small; toothed mouths opening in the flesh; tentacles of every size, from whips to fat stubs, budding from the
mass and sinking back; a dark, wet skin with violet and green in its sheen.

**One part generated alone** with Tripo AI (text to model, family `hd`, `v3.5-20261108`, textured, one try, kept; key
`s13-shoggoth_boss-tentacle-20261219`, task `01a28cb8-7400-793d-be9d-3763f6f6d7c2`, model `01a28cb9-2bdc-717c-8c0b-f2d7ee574622`):

> A single straight protoplasmic pseudopod tentacle, laid out straight along its length, thick at the root and tapering to a blunt
> rounded tip. Glistening black protoplasm with an oily iridescent sheen of dark petrol green and violet, wet and gelatinous, with
> irregular soft folds, constrictions, swollen bulges and small greenish pustules along it. No suckers, no scales, no base, no ground.
> Lovecraftian shoggoth flesh, isolated object.

Negative prompt: `suckers, octopus, squid, scales, cartoon, base, pedestal, ground plane, curled, coiled, multiple tentacles`. Brought
unrigged: `tripo_body.py shoggoth_boss_tentacle --ahead y` (32,780 points, 59,890 triangles, round in section). The body is the one of
2026-12-17, downloaded again (export `01a2819a-9415-7520-8a88-93af6fff8c29`).

**What I did by hand**:

1. **The foot is planted** (`shoggoth_boss_body.py`). The skeleton is rooted on the belly, the core above it and the skirts under it,
   and the mass bones' weights fall to nothing at the floor over its lowest 1.1 m (`FOOT`). The top leans, heaves and lags; the foot
   keeps the ground and spreads. No side of it lifts in any clip (0.0 cm, every third frame of all twenty); the death and the train
   sink up to 35 and 31 cm under the floor, which hides it.
2. **It moves as jelly** (`shoggoth_boss_jelly.py`, over every clip). The chest and the crown follow the core as a damped spring, up
   to 16 degrees behind and past it; the spread squashes it; the foot sags the way it leans and oozes out in three slow lobes; the
   walk and the run surge the foot ahead under the leaning top (`sag_z`).
3. **Twelve pods, no two alike** (`shoggoth_boss_pods.py`). The tentacle is lightened and bent along each pod's line, its root sunk
   into the mass. Each has its own length (1.9 to 4.2 m), girth (its root 0.24 to 0.46 m in radius), taper, droop, sweep,
   swellings, twist and turns; half are mirrored, so no two show the same folds the same way. Its colour is the tentacle's own,
   brought to the mass's (`shoggoth_boss_paint.py`, four tenths of its own kept). A point's weights are read within its own piece,
   so a pod lying close to the mass never takes the mass's.
4. **They live.** Six lie out at rest, whips, middling arms and fat stubs about the mass, each feeling about at its own pace; the
   rest bud and sink at their roots, one after another. Out of a blow each comes a frame or two late or early and a little more or
   less out (`LATE`). Each writhes: a wave runs down it and turns about its line once a wave, nothing at its root or at its tip, so a
   blow's tip is where it was aimed. A pod pushed out of jelly is thick from the first: its girth rises faster than its reach (three
   quarters of its girth when half out, `thickness`). The collapse spares the pods (`spare`), so each keeps 380 to 660 triangles of
   the tentacle's folds; the top level is 16,000 triangles (was 14,000) to pay for it.
5. **The slam splashes.** In the crush and the maw's burst the front pods are flung out from under the falling top and drawn back
   after (`SPLASH`); left in, they were pinched in the fold.
6. **Eyes and mouths.** The eyes are sized 0.6 to 1.55, a few great among many small (they were all near one size). Five toothed
   mouths open in the flesh as a morph (`mouths`: a puckered hole, its lips pushed out) over a painted ring of teeth, gaping with the
   maw, in the stagger, the phase, the engulfing and the cry, and breathing in the idle. A violet sheen lies over the mass's rim
   light.

**Proof** (2026-12-19; `SELFHIT_JOBS=3 python3 -I tools/creatures/build.py shoggoth_boss --redo all`): 16,000 / 6,800 / 3,000 triangles,
the pods 6,060 of the first (were 3,363 of 14,000) and the mass 9,112; 117 bones; twelve morphs (`ooze`, `ooze2`, `sag_x`, `sag_z`
and `mouths` added); the page 43 texels to the metre, a triangle's density 0.66 to 1.53 of the median, the worst pull 1.47; twenty
clips, no warning, the seams held; the self-hit pass clean (the deepest touch 2.2 cm, in the crush; the death advisory, as for every
creature); 4,377,012 bytes. **check.py**: clean, 6.25 m tall in its 6.30 m capsule, its lowest point 0.2 cm under the ground at rest.
**hurt_bake**: 112 capsules as before, 156,864 bytes. The standard Shoggoth shares the kit: its morphs, moved, give the same
displacements to the last bit, and every other change of the kit is off for it, so its model is as it was.

In the game (`creature_shots.mjs shoggoth clip … --variant boss`; the model left, the sprite right): at rest from the quarter, the
left, the right and behind, its foot spread on the floor and its pods out, whips, arms and stubs:

![at rest from four sides](shoggoth_boss_jelly_rest.png)

The walk (the foot surging under the leaning top), the pseudopods at full reach, the crush slumping onto its foot, the train
stretched along the floor:

![the walk and three blows](shoggoth_boss_jelly_acts.png)


## Phase (2026-12-21, the boss rework programme; the Elder Shoggoth only)

The tale: "a shapeless congeries of protoplasmic bubbles, faintly self-luminous, and with myriads of temporary eyes forming and
unforming as pustules of greenish light", "forming apparent organs of sight, hearing, and speech", piping "Tekeli-li! Tekeli-li!". Its
change makes new organs: the mass draws itself in and sags, rears piping on the break, eyes erupt across its crest in waves, and new
mouths tear open in its flesh. **Black ichor only where the mouths tear** (`gore_<bone>`, out of the mass bone nearest each tear): the
eyes push out and the mass rears, which wounds nothing.

**The beats** (`shoggoth_boss_fall.py` `phase`, 150 frames, built on its first phase's carriage and ending in its second's):

| frames | beat |
|---|---|
| 0-38 | it gathers into itself and sags: the core sinks 34 to 38 cm and leans in, the foot spreads (`spread` 0.42 to 0.46), the pods drawn in (`snd_gather` 2) |
| 4-76 | a shudder builds through the core, the chest, the crown and the two crests (each two frames after the last) up to the break, and dies away through the rearing; the skin quivers with it |
| 34-50 | the maw (34-46) and the five old mouths (36-50) open; the maw's lips peel back (36-48) |
| 40 | the break (`cry`, `snd_tekeli`): it pipes |
| 40-138 | it rears, each part on its own beat: the rear's swell to 74, the core thrown back to 70 (the top 58 cm up), the chest to 76, the crown to 84; held, turning a little, to 102; it comes down, sagging once at 124, and settles into its second carriage |
| 48-76 | the first wave of eyes (`snd_erupt` 48): the front of the crest's six new eyes, left to right, each pushed out of the skin past its size in 7 frames and settling in 14 |
| 66-96 | the second wave (`snd_erupt` 66): the back's eight, right to left |
| 46-140 | the pustules swell under the erupting eyes (to 0.95 at 84) and fall back |
| 62, 74, 86 | three new mouths tear open, one after another (`snd_tear`): each its own morph (`tear0..2`), past its gape in 9 frames, settling half open; each wrenches the mass a little away from it, and spurts black ichor 2 and 7 frames after the tear |
| 66-150 | the pods thrash out as it rears (85% at 88), and are drawn back (45% at 108, 8% at 134) |
| 112 | `swap`: the second phase's clips take over under the act |
| 118 | `snd_settle`: the new bulk slumps |

**The second phase keeps the new body** (stage clips, `modelStages.ts`): the fourteen new eyes out (six of the old crest eyes, `2-5`,
`21`, `22`, which lie sunk through the first phase, and eight added, `eye24..31`: 125 bones), the three torn mouths 0.6 open and gaping
with the old ones (breathing once round each loop), the pustules at a fifth: `idle@1`, `walk@1`, `run@1`, `turn@1`, the hurts,
`stagger@1`, `shoggoth_pseudopods@1`, `shoggoth_eyes@1`. The engulfing, the crush and the maw are first-phase blows and are built once
in it; the train, the cry, the ripple and the death are second-phase only and are built once in it, under their own names. A closed
tear is painted faint, a scar rather than a mouth; the standard Shoggoth makes no tears, so its model is as it was. The hurt shape is
baked from the same clips (`swap` 112).

**Sounds** (`CLIP_SOUNDS.shoggoth`): `gather` (2, the mass heaving in on itself), `tekeli` (40, the piping on the break), `erupt` (48
and 66, the blisters bursting in each wave), `tear` (62, 74, 86, flesh ripping and the ichor's gush), `settle` (118, the bulk slumping).
ElevenLabs v3, one take of two kept each (public/audio/CREDITS.md).

**Remade from Tripo's files** (the build's cache is not kept): the body was fetched again from its 2026-12-17 export
(`01a2819a-9415-7520-8a88-93af6fff8c29`) and the tentacle exported again from its model (`01a28cb9-2bdc-717c-8c0b-f2d7ee574622`); both
came in with the counts above.

**Proof** (2026-12-21; `SELFHIT_JOBS=3 python3 -I tools/creatures/build.py shoggoth_boss --redo all`): 16,000 / 6,800 / 3,000
triangles, 125 bones, 31 clips, 2,297 frames, no clip warning, the seams held; the self-hit pass clear but for the death's advisory
notes (as before); 5,502,676 bytes (was 4,377,012: eleven more clips). **check.py**: clean (107 checks), 6.25 m tall in its 6.30 m
capsule, the train's deepest touch 1.9 cm. **hurt_bake**: 120 capsules, 21 clips, 24,208 keys, 235,997 bytes, its nearest part 1.43 m.
`npm run check`: 578 files, 5,830 tests passed. A first build put one new eye (`eye31`) on the root of the pod `podR3`, and the train
failed the self-hit gate (the pod 6.6 cm into the mass and 5.3 cm into the eye, the pustule dome rising under it); the eye was moved to
the back of the crest.

**What I could not judge**: how the sag at 30 to 40 reads in the fight (the mass comes down to about half its height, a jelly's
squash, deliberately more than the stagger's); whether the three tears, on the brow and the flanks, can be told from the five old
mouths at fighting distance in the cave's dark; and how the piping (1.9 s) sits over its own `tekeli` voice.

## Arrival (2026-12-23; the Elder Shoggoth only)

`arrive`, 372 frames, bid in the black after the first "Tekeli-li!" (`shoggoth_boss_arrive.py`): "a shapeless congeries of protoplasmic
bubbles, faintly self-luminous, and with myriads of temporary eyes forming and unforming". What the dark gives back is low and spread, with
no eye open in it; they open one after another, from the floor to the crest; it heaves itself up behind them till it fills the picture,
comes on in three surges with its limbs poured out along the walls, and pipes from every mouth.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## Its weight and its sounds (the great form) (2026-12-24)

Of its 11 blows (each phase's taken apart), 7 were quicker than a body of 6.3 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed:
`shoggoth_train` lands on frame 66 (was 49), `shoggoth_crush` lands on frame 56 (was 41), `shoggoth_maw_burst` lands on frame 22
(was 12).

Heard: the rush of a thing "vaster than any subway train"; the mass shouldering the air aside; and jelly coming down in one
slump.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`shoggoth`, `shoggoth_boss_tentacle_576` (576 px); 2048 px a side
where nothing else is said), on one sheet of 3072 × 2624: 291 texels to the metre where the baked page had 25. The triangles that no cut could put right, 20 %
of its surface, wear a picture sampled anew from the originals' own colours (`shoggoth_laid.jpg`). Cut along the pictures' islands, its three levels have
13,084 / 7,608 / 4,350 triangles (they had 5,000 / 2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 2,534 kB (was 1,229).
What no generator made of it, 7 % of its surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the
generator's own picture, at its full size and no further than this (`tools/creatures/mends/shoggoth.py`, `tools/creatures/mends/shoggoth_boss.py`): “myriads
of temporary eyes forming and unforming as pustules of greenish light”, “a nightmare, plastic column of fetid black iridescence” (At the Mountains of
Madness): its eyes came white and rose, its slime a navy blue. The whites go green, the blue some way to black. The violet is its sheen and stays, but no
stronger or lighter than the slime about it: it lay in crescents by the eyes and shone like a lamp under moon and lantern. The sole it was made standing on
came one flat pale grey, which showed round the foot of it as a thin light line: it is of the slime's black. Its pustules came an acid lime, one at its root
as broad as the mass's own great eyes: beside those they were another creature's. They are of the one greenish light now, and as light; and the violet in its
folds is a sheen, no stronger than the mass's (`SHEEN`).

`shoggoth_boss` (the great form) wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`shoggoth_boss`, 2048 px a side), on one
sheet of 4096 × 3824: 148 texels to the metre where the baked page had 44. The pieces laid on it many times, and the triangles that no cut could put right, 34
% of its surface, wear a picture sampled anew from the originals' own colours (`shoggoth_boss_laid.jpg`). Cut along the picture's islands, its three levels
have 29,075 / 14,734 / 7,602 triangles (they had 16,000 / 6,800 / 3,000); shape, bones, clips and hurt shapes are as they were. The file is 9,033 kB (was
5,859). What no generator made of it, 11 % of its surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the
generator's own picture, at its full size and no further than this (`tools/creatures/mends/shoggoth_boss.py`): “myriads of temporary eyes forming and
unforming as pustules of greenish light all over the tunnel-filling front” (At the Mountains of Madness): its eyes came the yellow and the rose of old ivory.
Its slime is black, and the lesser one's (`glistening`); the white of the backdrop had run into three clefts of its foot. Its pustules came an acid lime, one
at its root as broad as the mass's own great eyes: beside those they were another creature's. They are of the one greenish light now, and as light; and the
violet in its folds is a sheen, no stronger than the mass's (`SHEEN`).

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.
