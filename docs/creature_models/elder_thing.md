# The Elder Thing

**Its body today: "Rebuilt from its two originals (2026-12-28)", at this page's end.** What stands before it is how it was planned and first built; its skeleton,
its blows and the tale's words hold still. What its pictures are now, and its numbers, stand in the last section.

Phase 13 on paper (2026-12-16; docs/CREATURE_REVIEWS.md §32); **decided** the same day ("Decided (2026-12-16, Phase 13)": five folding
serrated wings of 5 bones each, five-sided molecular-disturbance emitter prop, §10 moveset at 4.10 power, Tripo HD core with code-enforced
5-fold symmetry on 78 bones; Phase 13a); **built 2026-12-16** (`public/creatures/models/elder_thing.s7m`). A greater enemy of the
Mountains of Madness (`src/data/entities/greater.ts`, `skirmisher`, `cooldown: [70, 120]`, `voice: 'piping'`, `resist: ['blunt']`,
`model: { asset: 'elder_thing', over: 0.25 }`), met in the realm's spawn table (`regions.ts`: weight 2), at the Wrecked Camp and the
Sculptured Hall (`poisBeyond.ts`), at all three monuments (`monumentsDeep.ts`: the Five-Pointed Tower, the Bridged Towers, the Cluster of
Needles), and throughout the Elder City (`dungeonsDeep.ts`: arcade, deep_stair, hatchery, warren [lurk], ramp ×2, frieze). Its §10
moveset is live in `src/data/foeMovesGreater.ts` (4.10 physical power, retaining `cooldown: [70, 120]`, leaving `SHARED_STILL`).

## The tale's words

*At the Mountains of Madness* (*Astounding Stories*, Feb.–Apr. 1936), chapters II, III, VII, X and XI—Professor Lake's dissection report
is among the most exact anatomical descriptions Lovecraft ever wrote (read on Gutenberg, literature.org, yankeeclassic.com and
aetherealengineer.com; exact URLs in docs/CREATURE_REVIEWS.md, "Quotations and sources (Phase 13)"). Quotations are short; the rest is
in my words with the chapter.

- **Overall height and barrel torso** (II). "Objects are eight feet long all over" (~2.44 m): a "Six-foot five-ridged barrel torso 3.5
  feet central diameter, 1 foot end diameters. Dark grey, flexible, and infinitely tough."
- **Wings** (II, VII). "Seven-foot membraneous wings of same colour, found folded, spread out of furrows between ridges. Wing framework
  tubular or glandular, of lighter grey, with orifices at wing tips. Spread wings have serrated edge" (II); later the murals show "two or
  more sets of their fan-like folding wings" and "vast membranous wings" (VII).
- **Five crinoid arm-systems** (II). From the five vertical ridges around the central equator grow "five systems of light grey flexible
  arms or tentacles found tightly folded to torso but expansible to maximum length of over 3 feet. Like arms of primitive crinoid. Single
  stalks 3 inches diameter branch after 6 inches into five sub-stalks, each of which branches after 8 inches into five small, tapering
  tentacles or tendrils, giving each stalk a total of 25 tentacles."
- **Starfish head, eye-stalks and mouths** (II). On top, a "blunt bulbous neck of lighter grey with gill-like suggestions holds yellowish
  five-pointed starfish-shaped apparent head covered with three-inch wiry cilia of various prismatic colours." From each of the five
  points project "three-inch flexible yellowish tubes" each ending in a "glassy, red-irised globe, evidently an eye", with a "Slit in
  exact centre of top probably breathing aperture." From the five inner angles start "Five slightly longer reddish tubes" ending in
  "bell-shaped orifices 2 inches maximum diameter and lined with sharp white tooth-like projections. Probable mouths."
- **Lower five-pointed base and pseudofeet** (II). At the bottom, a "greenish five-pointed starfish-arrangement": "Tough, muscular arms 4
  feet long" tapering downward, each ending in a "greenish five-veined membraneous triangle 8 inches long and 6 wide at farther end. This
  is the paddle, fin, or pseudo-foot", with "two-foot reddish tubes" from the inner angles.
- **Blood, voice, motion, weapons and nature** (III, VII, X, XI). They bleed "thick, dark-green fluid" / "noisome dark-green ichor" (III,
  X) and speak in "musical piping notes covering a wide range" (VII). "Their motion over land surfaces was a swift, assured matter"—"On
  land they locally used the pseudofeet, but now and then flew to great heights or over long distances with their wings" (VII). They
  wielded "intricate devices employing unknown principles of energy", "curious weapons of molecular disturbance" (VII), and fought
  shoggoths "slaughtering with sharp weapons" (VII). Dyer's epitaph for them: "Scientists to the last... whatever they had been, they were
  men!" (XI).

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its torso | "eight feet long all over"; "Six-foot five-ridged barrel torso ... Dark grey, flexible, and infinitely tough" | "a grey-green barrel-shaped creature" (`barrel`, `sea`, `scale: 2.8`) | an eight-foot (~2.38 m) strictly **five-ridged** dark slate-grey flexible barrel torso (~1.05 m central diameter, tapering to ~0.35 m ends), slightly ribbed horizontally like tough leather/crinoid hide |
| its head | bulbous light-grey gilled neck; "yellowish five-pointed starfish-shaped apparent head covered with three-inch wiry cilia of various prismatic colours"; 5 yellowish eye-tubes with "glassy, red-irised globe"; 5 reddish tooth-lined mouth-tubes; central breathing slit | "a five-pointed starfish head at the top" (`eyes: 5`) | bulbous pale-grey neck supporting a five-pointed ochre-yellow starfish crown edged with short prismatic-tinted cilia tufts, 5 eye-stalks tipped with glassy dark-red globes (wet glint, **no bright glow**), and 5 reddish bell-mouthed inner tubes |
| its arms | "five systems of light grey flexible arms ... Like arms of primitive crinoid" branching into sub-stalks and tapering tendrils (~1 m reach) | "five tentacle arms" (`tentacles: 5`) | 5 light-grey crinoid arm-stalks radiating from the mid-torso ridges, each branching into five curled sub-tendrils (modeled cleanly within triangle/bone budget, folded close at rest and fanning wide to lash) |
| its wings | "Seven-foot membraneous wings of same colour, found folded, spread out of furrows between ridges"; lighter-grey tubular framework, "serrated edge" | `wings: 2` in `greater.ts`; **omitted entirely** in `SPRITE_PROMPTS.md`! | **recommended (question 2)**: **five** folding serrated dark-grey membranous wings tucked neatly into the five vertical furrows between ridges, **five bones per wing** (25 wing bones total, honouring the standing rule), folded sleekly while walking and half-fanned in piping/radial attacks. *Alternative*: two opposing wings matching `sprite.wings: 2` |
| its base and gait | "greenish five-pointed starfish-arrangement", muscular pseudofeet ending in five-veined triangular paddles; "swift, assured matter" on land | "muscular tendrils at the bottom" | 5 muscular dark sea-green lower starfish limbs ending in five-veined triangular webbed paddles, stepping in a swift, radially coordinated five-legged stride |
| its weapons | "curious weapons of molecular disturbance", "intricate devices employing unknown principles of energy" | `shotForms.ts`: `'pentastar'` (five-pointed energy star); `foeBlows.ts`: `'frost'`/`'lash'` | **recommended (question 3)**: a small geometric five-sided metallic emitter tucked at one ridge and raised by two crinoid arms for `elder_disturb` (`'pentastar'`). *Alternative*: unarmed discharge directly from the converging crinoid tips |
| its blood and voice | "thick, dark-green fluid", "noisome dark-green ichor"; "musical piping notes covering a wide range" | `gore.ts`: `S('ichor')`, `voice: 'piping'` | both match the tale closely |
| its field note | (the game's words) "Barrel-bodied, star-headed, with membranous wings and tubular feelers. Not our enemy by temperament: they built a world and were undone by their own servants. Sometimes they are gentle." | | fits the tale closely |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): `barrel` (`[0.85, 0.24]`) at scale 2.8: **2.38 m tall, 0.672 m in radius**
(`k = 1.253`). The tale's *"eight feet long all over"* is 2.44 m—a near-exact match to the 2.38 m capsule! The five-legged base stands
0.65 m tall under the ~1.40 m barrel torso, with the bulbous neck and starfish head reaching 2.38 m at the crown. Folded wings sit snugly
within the 0.672 m radius; when fanned out in `elder_radiate` or `elder_pipe` they reach ~1.6 m radially (`model.over: 0.25`).

**Budget**: standard enemy — **5,000 / 2,500 / 1,150 triangles**, **one 256 px page**, at most **128 bones** (the standing standard-enemy
cap).

**Body plan**: `jointed` radially symmetric alien, **78 bones of our own** (standard enemy ≤ 128 cap; no biped rig can hold a pentaradial
barrel):

- **Core and starfish head** (14 bones): `root`, `base`, `belly`, `chest`, `neck`, `head` (starfish crown), `eyeStalk0`..`eyeStalk4` (the
  five eye-tubes), and three articulated mouth-cluster bones (`mouthRing`, `ciliaF`, `ciliaB`)—or five short mouth/eye-tip chains.
- **Five crinoid arms** (15 bones): `arm0`..`arm4`, each 3 bones (`stalk`, `branch`, `tips`) emerging from the five torso ridges at 72°
  intervals (holding the crinoid fan of tendrils).
- **Five folding serrated wings — five bones each (25 wing bones total; meets the author's standing rule of at least five bones per
  wing)**: `wing0`..`wing4` in the five furrows between ridges, each with `wingRoot<i>`, `wingMid<i>`, `wingTip<i>`, `wingRibA<i>`,
  `wingRibB<i>` so each fan unfolds out of its furrow cleanly and holds its serrated tubular edge. *(If the author chooses 2 wings in
  question 2, this drops to 10 wing bones and ~63 bones total.)*
- **Five lower pseudofeet** (20 bones): `foot0`..`foot4` at 72° intervals, each 4 bones (`hip`, `knee`, `ankle`, `paddle`—the five-veined
  triangular pseudo-foot).
- **Molecular-disturbance emitter** (4 bones/attachment): `emitter` carried on `arm0`/`arm1` (if chosen in question 3; rigid part).

**5-fold symmetry construction note**: Tripo AI reliably breaks strict five-fold radial symmetry (producing 4 or 6 arms/petals or uneven
ridges). We will generate the organic ridged barrel, starfish crown texture and crinoid surfaces with Tripo HD, and where Tripo's radial
count drifts, build/symmetrise the five ridges, five folding serrated wings, five crinoid fans and five triangular pseudofeet cleanly in
code (as the Dunwich Horror's legs and trunks and the Mi-Go's wings were built/grafted), guaranteeing exact 72° pentaradial geometry.

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `torso` | part | dark-grey five-ridged flexible barrel | struck; `elder_radiate` heave, breathing flex |
| `head`, `eyeStalk0`..`4`; `breathe`, `mouths` | parts, anchors | yellowish starfish crown with prismatic cilia, 5 red-irised eye-stalks, 5 toothed mouth-tubes | `elder_pipe` (`breathe`/`mouths`), alert scanning, `SEVER` |
| `arm0`..`arm4`; `tendril0`..`4` | parts, anchors | five light-grey branching crinoid arms | `elder_whip`, `elder_radiate`, `elder_stride`, holding `emitter`, `SEVER` |
| `wing0`..`wing4` | parts (5 bones each) | five serrated dark-grey wings in the torso furrows | folded tight while walking; fanned out in `elder_radiate`, `elder_pipe`, stagger and hover-stride, `SEVER` |
| `foot0`..`foot4`; `paddle0`..`4` | parts, anchors | five dark-green muscular arms ending in triangular webbed paddles | swift five-legged stride, `elder_stride_2` kick/lunge, footfall contacts, `SEVER` |
| `emitter` *(question 3)* | part, anchor | small five-sided metallic device raised by two crinoid arms | `elder_disturb` (origin of `'pentastar'`) |

**What never rests**: the five red-irised eye-stalks swivel independently to watch the investigator; the prismatic cilia along the starfish
crown shiver faintly; the five crinoid frond-tips curl and uncurl; the five wings pulse slightly inside their furrows as the central
aperture breathes.

## Its blows (as in `src/data`, and as proposed under §10)

**As it stands in `src/data/entities/greater.ts`**: it strikes three shared library blows (`src/data/attacks.ts`):

- `tentacle_burst` (windup 28, active 12, recovery 34, power 1.2, reach 1.8, radius 0.65, arc 90..-90)
- `sweep` (windup 22, active 8, recovery 26, power 1.0, reach 1.1, radius 0.65, arc 90..-90)
- `projectile` (windup 40, power 0.9, 1 bolt, speed 13, `'pentastar'` in `shotForms.ts`)

Total shared power: **3.1** (`cooldown: [70, 120]`).

**Proposed own moveset (¶ replaces the three shared blows; `src/data/foeMovesGreater.ts`)**: five opening blows (six attacks with its
chain link), covering all three `WAS` bases (`tentacle_burst`, `sweep`, `projectile`) plus a swift advancing two-beat stride-lash and its
wide-ranged musical piping cry on the mind. Powers are proposals to be verified by `tests/foeAfar.test.ts` and held at **4.10** in
`tests/foeMovesetBudgets.ts` at build (retaining `cooldown: [70, 120]`).

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `elder_whip` | `sweep` | quick close blow | uncoils its two foremost crinoid arms and snaps their branching tendrils sideways across | about 0.75 | "five systems of light grey flexible arms ... expansible to maximum length of over 3 feet" |
| `elder_radiate` | `tentacle_burst` | wide radial sweep | spreads its wings half-open from the furrows and whips all five crinoid systems outward in a wide arc | about 1.05 | "expansible to maximum length of over 3 feet"; "fan-like folding wings" |
| `elder_stride` → `elder_stride_2` | `combo` → `combo_3` | swift advancing two-beat | glides swiftly forward on its five pseudofeet with a low crinoid slash, then drives a heavy muscular lower-arm/paddle thrust | about 0.60, then 0.95 | "their motion over land surfaces was a swift, assured matter"; "Tough, muscular arms 4 feet long" |
| `elder_disturb` | `projectile` (`'pentastar'`, `shotForms.ts`) | from afar, on the body | raises its five-sided molecular-disturbance emitter (or converges two crinoid tips: question 3) and looses a cold five-pointed pulse | about 0.75 | "curious weapons of molecular disturbance"; "intricate devices employing unknown principles of energy" |
| `elder_pipe` | `roar` | from afar, on the mind | lifts its starfish crown, opens its central aperture and wings, and pipes eerie, wide-ranged musical notes | sanity about 0.40 | "musical piping notes covering a wide range" |

- **How it chooses** (`skirmisher`, `cooldown: [70, 120]`): `elder_whip`, `elder_radiate` and `elder_stride` at close range; `elder_disturb`
  and `elder_pipe` from afar so two choices overlap at mid/far distances without repeating. Calm, deliberate, scientific—never frenzied.
- **Its budget**: total physical power **4.10** where its old shared blows had **3.1** (matching `thousand_young` 3.6 → 4.7 and `deep_one`
  2.3 → 4.0); no blow exceeds its library base; `elder_pipe` windup ≥ 40 frames and sanity toll well below `sanityDamage` (5).
- **Its tells**: `elder_whip` uncoils a front crinoid stalk sideways; `elder_radiate` flares the wings out of the furrows before all five
  arms snap wide; `elder_stride` tilts the barrel forward over the front pseudofeet; `elder_disturb` lifts the geometric emitter high with
  a crystalline metallic click; `elder_pipe` tilts the starfish crown up and flares the wings as the haunting piping begins.
- When built, it leaves `SHARED_STILL`.

**Severed** (`SEVER`): a killing cut may take `head` (the starfish crown), any crinoid `arm0`..`arm4`, a `wing0`..`wing4`, or a
`foot0`..`foot4`.

## Invented, fitting (the author's rule of 2026-12-07)

Lake's dissection gives nearly every inch of its body; left to invent:

1. **The molecular-disturbance emitter prop** (question 3): a small dark-metallic geometric five-sided device carried against one ridge
   when idle and raised by two crinoid arms for `elder_disturb` (the tale names *"curious weapons of molecular disturbance"* without
   describing their shape).
2. **Exact sub-tendril simplification**: each crinoid arm shows a clean five-branch frond at the game's triangle budget rather than 25
   microscopic individual filaments.
3. **Pentaradial walking gait and blow staging**: the coordinated 5-paddle swift stride, wing-flare tells, flinches, stagger and barrel
   collapse with wings half-spilled in `death`.

## Page and paint

(As planned; since 2026-12-28 it wears its two generated bodies' own pictures.) One 256 px page. Dark slate-grey, tough leathery barrel torso with darker recessed furrows and faint horizontal banding; matching dark
grey serrated wing membranes veined by lighter pale-grey tubular struts; light ash-grey crinoid arm-stalks and branching tendrils;
pale grey bulbous gilled neck; muted ochre-yellow five-pointed starfish crown edged with subtle, desaturated prismatic cilia (cool teal,
dull violet, faded ochre—muted so no neon anomaly hue leaks); five yellowish eye-tubes tipped with glossy dark crimson-red globes (wet
specular glint, no emissive glow); five muted dark-reddish inner mouth-tubes with tiny white inner teeth; dark sea-green muscular lower
starfish arms ending in lighter green-veined triangular paddles.

## Tripo

**Recommended: yes (for the organic barrel core, crinoid/starfish surfaces and textures, with strict 5-fold wings/limbs built or
symmetrised in code if Tripo drifts off pentaradial symmetry).** Text to model, family `hd`, `v3.5-20261108`, textured, **unrigged**
(our own 78-bone pentaradial skeleton brought with `tripo_body.py --ahead`), our own decimation to 5,000 / 2,500 / 1,150 triangles on a
256 px page. Up to five generations: keys **`s13-elder_thing-a1-<date>` to `a5`**. The prompt to be sent exactly:

> An Elder Thing (Old One) from H. P. Lovecraft's "At the Mountains of Madness", full body, upright symmetric pentaradial stance facing
> straight ahead, eight feet tall. A tough dark slate-grey five-ridged barrel-shaped torso tapering slightly at both ends. Tucked into
> vertical furrows between the five ridges are five folded dark-grey membranous fan-like wings with lighter grey tubular ribs and serrated
> edges. Radiating from the five mid-torso ridges are five light-grey branching crinoid tentacle arms, each dividing into five tapering
> tendrils. Atop a pale grey bulbous neck sits a yellowish five-pointed starfish-shaped head fringed with short muted prismatic cilia,
> five short yellowish eye-stalks ending in glassy dark-red globes, and five reddish mouth-tubes between the points. At the base, a
> muscular dark sea-green five-pointed starfish arrangement of five strong limbs ending in triangular veined webbed paddles. Grim
> realistic alien scientific horror, ancient and formidable, not cartoon, not cute.

Negative prompt: `human face, eyes on torso, glowing eyes, neon, bright rainbow, butterfly wings, feathered wings, four legs, six legs,
octopus head, Cthulhu, cartoon, cute, toy, plant pot, flower, base, pedestal`

## Built (2026-12-16, Phase 13a)

- **Tripo generations** (family `hd`, `v3.5-20261108`, textured, unrigged, exact prompt & negative prompt above):
  - `s13-elder_thing-a1-20261216` — task `01a28018-7712-771d-b467-30ed82b140c6`, model `01a2801a-0d2a-78b8-b681-fe7ff3eba47f`: vertical
    starfish face and 6 leaf-like wings (set aside).
  - **`s13-elder_thing-a2-20261216` (selected as organic surface/texture donor)** — task `01a2801b-5ecd-709a-b3bc-2e880263b3a9`, model
    `01a2801d-176e-720f-b505-f8de3b38e802`, export `01a2801f-9fb4-7d13-a768-37538408a1e4`: strong dark slate-grey ribbed leather barrel,
    serrated veined wing texture, pale bulbous neck, dark sea-green lower starfish base; unpacked via `glb_plain.mjs` +
    `tripo_body.py elder_thing --ahead x` into `tools/creatures/build/elder_thing/body.npz` (1,028,668 points, 1,971,338 triangles).
- **Strict 5-fold geometry, skeleton & emitter prop** (`tools/creatures/creatures/elder_thing*.py`): because Tripo drifts off exact
  pentaradial counts, the entire body is built with strict 72° 5-fold radial symmetry (`elder_thing_body.py`, analytical bone weights)
  while sampling Tripo's organic leather/barrel surface detail folded 5-fold in `elder_thing_paint.py`. Rigged onto our **78-bone
  pentaradial skeleton** (`elder_thing.py`, ≤ 128 cap):
  - Core & horizontal starfish crown (14 bones): `root`, `base`, `belly`, `chest`, `neck`, `head`, `eyeStalk0..4`, `mouthRing`, `ciliaL/R`.
  - Five branching light-grey crinoid arm-systems (15 bones): `armStalk0..4`, `armBranch0..4`, `armTips0..4`.
  - **Five folding serrated wings of 5 bones each (25 wing bones total)**: `wingRoot0..4`, `wingMid0..4`, `wingTip0..4`, `wingRibA0..4`,
    `wingRibB0..4` tucked in the five 36°-offset furrows between ridges.
  - Five muscular dark sea-green lower starfish limbs ending in 5-veined triangular webbed paddles (20 bones): `footHip0..4`,
    `footKnee0..4`, `footAnkle0..4`, `footPaddle0..4`.
  - Five-sided dark-metallic molecular-disturbance emitter prop (`elder_thing_parts.py`, 90 triangles via `extras()`, 4 bones:
    `emitterBase`, `emitter`, `emitterRing`, `emitterTip`) carried on the lower front ridge and raised between two crinoid arms for
    `elder_disturb`.
- **Mesh, page & paint**: `public/creatures/models/elder_thing.s7m` (645,700 bytes) — **4,939 / 2,500 / 1,152 triangles** across 3 LODs
  (`WAYS = {'unwrap': 'smart66'}`, `ACROSS_SEAMS = CLOSED = (1, 2)`), **78 bones**, **256 px page** (43 texels/m, density 0.82–1.66 of
  median, worst pull 1.51), standing **2.37 m** tall in its 2.38 m capsule (`0.2 cm` off ground at rest). Painted (`elder_thing_paint.py`)
  to Lake's exact palette below the bloom ceiling (`max <= 0.44`), with zero emissive glow (glossy dark crimson-red eye globes carry a
  painted wet specular glint only).
- **Clips, moveset & hurt shape**: 16 clips, 961 frames, 0 warnings, **0.0 cm deepest self-hit across all 16 clips including `death`**
  (`check.py elder_thing` exits `clean`):
  - Pentagram five-paddle stride (`0 -> 2 -> 4 -> 1 -> 3`) in `walk` and `run`, independent eye-stalk scanning and cilia shimmer in
    `idle`, pleated furrow wings flaring open in `elder_radiate`, `elder_pipe`, `stagger`, and half-spilled in `death`.
  - All 6 §10 attacks live in `src/data/foeMovesGreater.ts` (power sum 4.10, `cooldown: [70, 120]` retained; `elder_disturb` looses
    `'pentastar'` within 9 cm of `emitterTip` on frame 44; all four melee blows inside their hit spheres on every active frame), plus
    `OWN_BLOWS.elder_thing`, sounds/tells, and DE/ES/FR translations.
  - Hurt shape baked to `src/data/hurt/shapes/elder_thing.ts` (68 capsules, 11 clips, 67,971 bytes).
- **Proof pictures**:
  - Turn (moon): `docs/creature_models/elder_thing_turn_moon.png`
  - Turn (lantern): `docs/creature_models/elder_thing_turn_lantern.png`
  - Motion (5-paddle `walk` & `run`, `elder_pipe` wings flared, `death`): `docs/creature_models/elder_thing_motion.png`
  - Strikes with hit volumes: `docs/creature_models/elder_thing_strike.png`
- **Notes for the author's eye**:
  - At rest (`walk` / `turn`), the five wings sit slightly flared out of the furrows so their serrated silhouette and lighter tubular
    struts remain clearly legible at play distance, then open wide in `elder_radiate`, `elder_pipe`, `stagger`, and `death`.
  - `guardBreak` and `parried` borrow `stagger`; `evade` borrows `run`.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was.

## Rebuilt from its two originals (2026-12-28)

The author, on 2026-12-27, of all the enemies: "Please apply the original Tripo textures to all in-game enemies without baking them"; and that night: "i think there are 2 textures/models for
the elder thing". They were right. Two bodies had been generated for it (above, "Built"), and the game wore neither: its body was modelled in code, a smooth thing with leather cones for legs, and
borrowed the second one's hide as a pattern. An original can be worn only by the body it was made with, so the body is theirs now.

**Neither is the tale's creature whole** (the first came with six wings and seven legs, the second with six legs and two wings, and "neither has its five of everything"), **but each has parts that
are**. `elder_thing_pieces.py` cuts each good part out once, and `elder_thing_whole.py` lays it five times round on the skeleton that was here before:

| part | from | the tale |
|---|---|---|
| the starfish crown, the glassy red eye, its yellowish stalk, the ribbed neck | the first (`a1`) | "yellowish five-pointed starfish-shaped apparent head", "glassy, red-irised globe" |
| the wing, three leaves of it on the wing's three struts | the first | "membraneous wings ... Wing framework tubular or glandular, of lighter grey", "serrated edge" |
| the arm that branches in five, each of the five ending in five again: 25 to an arm | the first | "branch after 6 inches into five sub-stalks, each of which branches after 8 inches into five small, tapering tentacles" |
| the ringed green leg | the first | "Tough, muscular arms 4 feet long" |
| the barrel: its keel is each of the five ridges, its crease each furrow, rows of warts between | the second (`a2`) | "Six-foot five-ridged barrel torso ... Dark grey, flexible, and infinitely tough" |
| the webbed foot | the second | "greenish five-veined membraneous triangle" |
| the red tubes, lined with white: five over the neck, five under the barrel | the second | "slightly longer reddish tubes ... lined with sharp white tooth-like projections"; "two-foot reddish tubes" |

- **They wear their pictures unbaked** (`tools/creatures/wear.py`; docs/CREATURE_MODELS.md, "The generator's own picture, worn as it was made"): both 2048 x 2048, on one sheet.
  That day no colour of them was touched; since then the crown, the barrel's hide and what came black under the legs have been mended, and the sheet is laid anew: the last section has the mends and
  the numbers.
- **What stays the repository's** (`elder_thing_parts.py`): the device, five-sided dark metal with five prongs, a sunk ring and a pale crystal that does not glow; and the "three-inch wiry cilia of various
  prismatic colours", wires a pixel thick, which no generator draws.
- **The device is held.** It hung before the belly by nothing. The front arm carries it in the hollow between its five tendrils, so the arms beside it do the lashing, and `elder_disturb` raises it, brings
  it to bear and is knocked back by it. The bolt leaves from it (`emitter`) on frame 44 as before.
- **Its walk** is the same pentagram, on legs that bend at the knee and set a web down flat; its wings lift clear of the arms in every blow.
- **What it costs**: many times the triangles and the bytes it had (4,939 / 2,500 / 1,152 triangles before; today's count is in the last section), and its two pictures. It is met one or two at a time.
- **Its measures**: 78 bones as before, 16 clips, 73 capsules of its hurt shape (`src/data/hurt/shapes/elder_thing.ts`), 2.38 m tall. Nothing of it goes through itself: the exact check, `check.py elder_thing`, says "clean".

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`elder_thing`, `elder_thing_a1`, 2048 px a side), on one sheet of
4096 × 2320: 505 texels to the metre where the baked page had 46. The few triangles that no cut could put right, 13 % of its surface, wear a picture sampled
anew from the originals' own colours (`elder_thing_laid.jpg`). Cut along the pictures' islands, its three levels have 77,359 / 33,963 / 18,746 triangles (they
had 32,250 / 16,750 / 9,580); shape and clips are those of the body built anew for it on 2026-12-28. The file is 7,242 kB (was 2,760). What no generator made
of it, 2 % of its surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its
full size and no further than this (`tools/creatures/mends/elder_thing.py`): Its webbed foot lay on the ground, and is black beneath (`_over`). The hide its
“six-foot five-ridged barrel torso”, “dark grey, flexible, and infinitely tough”, is made of came nearer black than grey: by night the ridges and the warts
were lost in it. Its head is a “yellowish five-pointed starfish-shaped apparent head”, on it “three-inch flexible yellowish tubes” (At the Mountains of
Madness): the starfish is gold where the light fell on its face and a pale cream on its back and its sides, which are what the crown and the stalks of the
eyes are made of, and under the moon and the lantern that was a white. They go most of the way to its own gold, as light as they are. Its legs' under sides
came black (`_over`), and so did what of its “five systems of light grey flexible arms” hung in shadow: there they are a darker grey.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Its painter paints the repository's own work and nothing else: the wiry cilia of its head, each of one of six dull colours, dark at the root and catching the
light toward the tip, and the five-sided device, whose crystal does not glow. The eyes' red globes are the generator's and are not lit. No light is told of
them, and the game gives them none (`src/data/eyeLights.ts` has no line for it).

Pieces that go to and fro over a part of it, one side the other's looking-glass image (barrel, neck, crown, shank, foot), are two sources each, one of each
hand, joined again where they meet (`elder_thing_wear.py`, `HANDS`, `fused`). The bodies lay on the ground where a leg and a foot were cut from them, so those
undersides wear what is over them, turned under.
