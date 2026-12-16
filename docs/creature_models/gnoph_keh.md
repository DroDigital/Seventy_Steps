# The Gnoph-keh

Phase 13 on paper (2026-12-16; docs/CREATURE_REVIEWS.md §31); **decided** the same day ("Decided (2026-12-16, Phase 13)": six-limbed
horned polar beast in weathered hoar-grey fur, no eye glow, §10 moveset at 5.35 power, Tripo HD unrigged on 44 bones; Phase 13a). A
standard enemy of the Mountains of Madness
(`src/data/entities/lesser.ts`, `pack_hunter`, `canonLooks: true`), met in the realm's spawn table (`regions.ts`: weight 2), at the
Wrecked Camp and the Shoggoth's Tunnel (`poisBeyond.ts`), at two monuments (`monumentsDeep.ts`: the Five-Pointed Tower and the Bridged
Towers), and in the Elder City (`dungeonsDeep.ts`: observatory, murals). Nothing here changes a number in the game; the moveset below is the one it will be
built with (`src/data/foeMovesLesser.ts`, under §10).

## The tale's words

Two Lovecraft tales name the Gnoph-keh (read on Wikisource and hplovecraft.com; exact URLs in docs/CREATURE_REVIEWS.md, "Quotations and
sources (Phase 13)"). Quotations are short; the rest is in my words.

- **"Polaris"** (*The Philosopher*, Dec. 1920; *Weird Tales*, Dec. 1937)—the `source` named in `lesser.ts`—gives one phrase: the
  Lomarites drove out "the hairy, long-armed, cannibal Gnophkehs that stood in their way", themselves driven south before "the advance of
  the great ice sheet".
- **"The Horror in the Museum"** (*Weird Tales*, July 1933, H. P. Lovecraft for Hazel Heald)—which the game's `bestiaryNotes.ts` already
  folds in (*"The hairy, many-limbed horror of the northern ice"*)—gives one sentence: "A small bulge in the canvas far to the right
  suggested the sharp horn of Gnoph-keh, the hairy myth-thing of the Greenland ice, that walked sometimes on two legs, sometimes on four,
  and sometimes on six."
- **What neither tale gives**: fur colour, glowing eyes, or ice-storm sorcery (those belong to later tabletop games, not Lovecraft).

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body and limbs | *Polaris*: "hairy, long-armed, cannibal"; *Horror in the Museum*: "the sharp horn of Gnoph-keh, the hairy myth-thing of the Greenland ice, that walked sometimes on two legs, sometimes on four, and sometimes on six" | "a hulking black fur-covered ape-beast with arms reaching to the ground and glowing white eyes" (`hunched`, `charcoal`, `scale: 2.3`, `eyes: 2`) | **recommended (question 1)**: fused Lovecraftian reading (matching `bestiaryNotes.ts` *"many-limbed"*): a gaunt-muscular, hunched, **six-limbed** hairy polar predator with a single **sharp curved horn** on its snout/brow, long muscular upper arms reaching toward the ground, middle pair of clawed grappling limbs at the lower ribs, and stout hind legs—shifting among 6, 4 and 2 limbs across its clips (distinct from the 4-limbed Martense Degenerate). *Alternative*: strict *Polaris*-only 4-limbed long-armed ape-thing |
| its fur and colour | "hairy" (no colour stated in either tale) | `palette: 'charcoal'`, "black fur-covered"; `foeBlows.ts`: "the hairy white horror of the ice" | **recommended (question 1)**: weathered, hoar-matted pale grey-white shaggy polar fur, darkened with dirt and dried blood around muzzle and claws (fits ice camouflage and `foeBlows.ts`, reads clearly against dark shoggoths and stone without matching the smooth white penguin). *Alternative*: frost-rimed dark charcoal fur |
| its eyes | not described in either tale | "glowing white eyes" (`eyes: 2`) | **no eye glow** (`MODEL_EYES.gnoph_keh = null`): small, deep-set pale-amber or ice-grey animal eyes buried under matted brow hair, catching lantern light only |
| its horn and jaws | "the sharp horn of Gnoph-keh"; "cannibal" | no horn in sprite | one sharp, weathered ivory-grey horn curving forward from its heavy snout/brow ridge, above broad cannibal jaws with jagged teeth |
| how it moves | "walked sometimes on two legs, sometimes on four, and sometimes on six" | `hunched`, `pack_hunter`, `speed: 3.8` | prowls on four limbs in `walk`, charges low on all six in `run` and `gnoph_rush`, rears high onto its two hind legs in `gnoph_sweep` and `gnoph_howl` |
| its blood | flesh-and-blood polar cannibal | `gore.ts`: `S('red')` | red blood (`S('red')`) |
| its field note | (the game's words) "The hairy, many-limbed horror of the northern ice. It came down with the glaciers and hunted men, and it has not left off." | | explicitly invokes *Horror in the Museum*'s multi-limbed beast alongside *Polaris*'s glaciers (also notes Arctic origin despite Antarctic placement: reported) |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): `hunched` (`[0.85, 0.22]`) at scale 2.3: **1.955 m tall, 0.506 m in radius**
(`k = 1.029`). Hunched on four limbs it stands about 1.65 m at the shoulder with its matted hump at 1.85 m; reared onto its two hind legs
for `gnoph_sweep` or `gnoph_howl` its horned crown reaches ~2.10 m (`model.over: 0.15`); charging low on all six limbs it stretches about
1.8 m nose-to-rump inside the capsule.

**Budget**: standard enemy — **5,000 / 2,500 / 1,150 triangles**, **one 256 px page**, at most **64 bones** (128 cap).

**Body plan**: `jointed`, unrigged Tripo HD body on **44 bones of our own** (brought with `tripo_body.py --ahead`; a six-limbed horned
creature cannot take Tripo's biped rig):

- **Core and head** (8 bones): `root`, `hips`, `belly`, `chest`, `neck`, `head`, `jaw` (for the cannibal bite and roar), `horn` (rigid
  child of `head` carrying the horn-tip strike anchor).
- **Upper long arms** (12 bones): `clavicleL/R`, `upperArmL/R`, `foreArmL/R`, `handL/R`, `clawL/R`, `thumbL/R` (reaching near the
  ground—the tale's *"long-armed"*).
- **Middle limbs** (10 bones): `midShoulderL/R`, `midUpperL/R`, `midForeL/R`, `midHandL/R`, `midClawL/R` (set lower along the ribcage,
  tucked back when reared on two legs, planted down when sprinting on six).
- **Hind legs** (10 bones): `thighL/R`, `shinL/R`, `footL/R`, `toeL/R`, `heelL/R` (heavy, plantigrade, carrying its full upright rear).
- **Mane / dorsal shag** (4 bones): `shag0`..`shag3` (thick matted fur strips at the hump/shoulders that heave with breath and leaps).

*(If the author chooses the strict *Polaris* 4-limbed alternative in question 1, the 10 middle-limb bones and `horn` drop away and the
body uses Tripo's biped rig fitted to the hunched kit, ~34 bones.)*

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `horn`; `hornTip` | part, anchor | sharp curved horn on snout/brow | `gnoph_gore`, `gnoph_rush`, `SEVER` |
| `head`, `jaw`; `mouth` | parts, anchor | heavy horned skull and broad cannibal jaws | `gnoph_gore`, `gnoph_howl` (`mouth`), `SEVER` |
| `armL`, `armR`; `clawL`, `clawR` | parts, anchors | the long upper arms reaching toward the ground | `gnoph_sweep`, `gnoph_maul`..`_3`, `gnoph_ice` (`clawR`), `SEVER` |
| `midArmL`, `midArmR` | parts | the middle grappling/running limbs | 6-limbed `run` and `gnoph_rush`, `gnoph_maul_2`, `SEVER` |
| `legL`, `legR`; `footL`, `footR` | parts, anchors | stout hind legs carrying upright stance | 2/4/6-limb gaits, footfall contacts, `SEVER` |

**What never rests**: heavy frosty breathing through the shoulders and ribcage; the middle pair of clawed limbs twitching and testing the
ground; the horned head swinging low as it scents the snow.

## Its blows (as in `src/data`, and as proposed under §10)

**As it stands in `src/data/entities/lesser.ts`**: it strikes three shared library blows (`src/data/attacks.ts`):

- `sweep` (windup 22, active 8, recovery 26, power 1.0, reach 1.1, radius 0.65, arc 90..-90)
- `bite` (windup 16, active 6, recovery 22, power 0.9, reach 0.9, radius 0.45, lunge 0.6)
- `combo` → `combo_2` → `combo_3` (powers 0.8 + 0.8 + 1.5 = 3.1)

Total shared power: **5.0**.

**Proposed own moveset (¶ replaces the three shared blows; `src/data/foeMovesLesser.ts`)**: six opening blows (eight attacks with its
chain links), covering all three `WAS` bases (`sweep`, `bite`, `combo`) plus a six-limbed rushing charge, a hurled glacier-ice chunk from
afar (physical), and a freezing mountain howl (mind). Powers are proposals to be verified by `tests/foeAfar.test.ts` and held at **5.35**
in `tests/foeMovesetBudgets.ts` at build.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `gnoph_gore` | `bite` | quick close blow | drops its snout low and snaps forward—sharp horn and cannibal jaws lunging together | about 0.75 | "the sharp horn of Gnoph-keh"; "cannibal" |
| `gnoph_sweep` | `sweep` | broad close arc | rears upright onto its two hind legs and rakes one long upper arm wide across | about 0.95 | "long-armed"; "walked sometimes on two legs" |
| `gnoph_maul` → `gnoph_maul_2` → `gnoph_maul_3` | `combo` → `combo_2` → `combo_3` | three-beat close frenzy | upper-left rake, middle-right claw slash, then both long arms crashing down together | about 0.60, 0.60, 1.10 | "many-limbed horror"; "long-armed, cannibal" |
| `gnoph_rush` | `lunge` | gap-closing charge | drops onto all six limbs and bounds straight forward, horn lowered into the impact | about 0.90 | "sometimes on four, and sometimes on six"; "sharp horn" |
| `gnoph_ice` | `projectile` | from afar, on the body | rips a jagged shard of glacial ice/crust from the ground and heaves it straight with one long arm | about 0.45 | invented, fitting: polar ice predator (no magic; physical chunk) |
| `gnoph_howl` | `roar` | from afar, on the mind | rears onto its two hind legs, spreads all four upper limbs wide and bays across the ice | sanity about 0.40 | invented, fitting: pack-hunting polar myth-thing (`pack_hunter`) |

- **How it chooses** (`pack_hunter`): `gnoph_gore`, `gnoph_sweep` and `gnoph_maul` at close range; `gnoph_rush` closing mid-range;
  `gnoph_ice` and `gnoph_howl` from afar so two choices overlap at every distance and packs pressure cleanly without repeating.
- **Its budget**: total physical power **5.35** where its old shared blows had **5.0** (matching `martense_degenerate`: 5.0 → 5.4); no blow
  exceeds its library base; `gnoph_howl` windup ≥ 40 frames and sanity toll below `sanityDamage` (1).
- **Its tells**: `gnoph_gore` lowers the horn and snaps back the neck; `gnoph_sweep` rears tall on two legs; `gnoph_maul` winds the upper
  left arm high; `gnoph_rush` drops low onto all six limbs with shoulders coiled; `gnoph_ice` scoops down to the snow before winding back;
  `gnoph_howl` rears tall with jaws stretched skyward.
- When built, it leaves `SHARED_STILL`.

**Severed** (`SEVER`): a killing cut may take `head` (with its horn), `armL`, `armR`, `midArmL`, `midArmR`, `legL` or `legR`.

## Invented, fitting (the author's rule of 2026-12-07)

The two tales give only a handful of words—hairy, long-armed, cannibal, a sharp horn, walking on 2/4/6 legs, of the glacial ice—so most
anatomy and combat staging is invented, fitting:

1. **Body proportions and fur colour**: gaunt-heavy polar predator silhouette, weathered hoar-grey/dirty-white matted shaggy fur
   (or frost-rimed dark charcoal, per question 1), deep-set unlit animal eyes, and the snout/brow placement of its single sharp horn.
2. **Limb-count transitions**: using 4 limbs in `walk`, all 6 in `run`/`gnoph_rush`, and rearing onto 2 hind legs for `gnoph_sweep` and
   `gnoph_howl`.
3. **`gnoph_ice` and `gnoph_howl`**: hurling a physical chunk of snow-crusted ice from afar (no supernatural frost beam) and a pack
   baying howl on the mind.
4. **Blow staging, flinches, stagger and death collapse**.

## Page and paint

One 256 px page. Shaggy matted polar fur in weathered hoar-grey and dirty snow-white (or frost-rimed dark charcoal if the author chooses
the dark option in question 1), streaked with damp ice-grey along the spine and belly and dark dried-blood rust around the muzzle and
claws; dark frost-cracked grey skin on the palms, soles and lips; a weathered bone-grey sharp horn with darker ridges at the base;
dull yellow-ivory teeth; small deep-set pale animal eyes with a wet glint and **no emissive glow anywhere**.

## Tripo

**Recommended: yes.** Text to model, family `hd`, `v3.5-20261108`, textured, **unrigged** (our own 44-bone six-limbed skeleton brought
with `tripo_body.py --ahead`), our own decimation to 5,000 / 2,500 / 1,150 triangles on a 256 px page. Up to five generations: keys
**`s13-gnoph_keh-a1-<date>` to `a5`**. The prompt to be sent exactly (for the recommended six-limbed hoar-grey reading; adjusted if the
author picks 4-limbed or charcoal fur in question 1):

> A Gnoph-keh polar horror from H. P. Lovecraft's "Polaris" and "The Horror in the Museum", full body, hunched neutral symmetric stance
> facing straight ahead. A terrifying six-limbed shaggy beast of the glacial ice: heavy stooped shoulders, two very long muscular upper
> arms reaching nearly to the ground with curved dark claws, a second smaller pair of clawed limbs growing from its lower ribs, and two
> stout plantigrade hind legs. Covered in thick, matted, filthy hoar-grey and dirty off-white polar fur crusted with frost and damp dark
> streaks along its paws and muzzle. A brutal, bestial cannibal head with broad jaws, jagged teeth, small deep-set dark animal eyes with
> NO glow, and a single sharp curved horn of weathered grey ivory growing from its snout ridge. Grim realistic Arctic cosmic horror,
> gaunt and savage, not cartoon, not cute.

Negative prompt: `glowing eyes, ice crystals on body, magic frost aura, yeti mascot, cartoon, cute, toy, gorilla normal four-limbed,
antlers, two horns, moose, clothing, weapon, armor, snow base, pedestal`
