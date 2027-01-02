# The Gnoph-keh

Phase 13 on paper (2026-12-16; docs/CREATURE_REVIEWS.md §31); **decided** the same day ("Decided (2026-12-16, Phase 13)": six-limbed
horned polar beast in weathered hoar-grey fur, no eye glow, §10 moveset at 5.35 power, Tripo HD unrigged on 44 bones; Phase 13a);
**built 2026-12-16** (`public/creatures/models/gnoph_keh.s7m`). A standard enemy of the Mountains of Madness
(`src/data/entities/lesser.ts`, `pack_hunter`, `canonLooks: true`, `model: { asset: 'gnoph_keh', over: 0.34 }`), met in the realm's spawn
table (`regions.ts`: weight 2), at the Wrecked Camp and the Shoggoth's Tunnel (`poisBeyond.ts`), at two monuments (`monumentsDeep.ts`:
the Five-Pointed Tower and the Bridged Towers), and in the Elder City (`dungeonsDeep.ts`: observatory, murals). Its §10 moveset is live
in `src/data/foeMovesLesser.ts` (5.35 physical power, leaving `SHARED_STILL`).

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
| its eyes | not described in either tale | "glowing white eyes" (`eyes: 2`) | **no eye glow** (`EYE_LIGHTS.gnoph_keh = null`): small, deep-set pale-amber or ice-grey animal eyes buried under matted brow hair, catching lantern light only |
| its horn and jaws | "the sharp horn of Gnoph-keh"; "cannibal" | no horn in sprite | one sharp, weathered ivory-grey horn curving forward from its heavy snout/brow ridge, above broad cannibal jaws with jagged teeth |
| how it moves | "walked sometimes on two legs, sometimes on four, and sometimes on six" | `hunched`, `pack_hunter`, `speed: 3.8` | prowls on four limbs in `walk`, charges low on all six in `run` and `gnoph_rush`, rears high onto its two hind legs in `gnoph_sweep` and `gnoph_howl` |
| its blood | flesh-and-blood polar cannibal | `gore.ts`: `S('red')` | red blood (`S('red')`) |
| its field note | (the game's words) "The hairy, many-limbed horror of the northern ice. It came down with the glaciers and hunted men, and it has not left off." | | explicitly invokes *Horror in the Museum*'s multi-limbed beast alongside *Polaris*'s glaciers (also notes Arctic origin despite Antarctic placement: reported) |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): `hunched` (`[0.85, 0.22]`) at scale 2.3: **1.955 m tall, 0.506 m in radius**
(`k = 1.029`). Hunched on four limbs it stands about 1.65 m at the shoulder with its matted hump at 1.85 m; reared onto its two hind legs
for `gnoph_sweep` or `gnoph_howl` its horn's point reaches 2.29 m (`model.over: 0.34`; 2.10 m and 0.15 until 2026-12-29, when it had a
shorter horn of code); charging low on all six limbs it stretches about 1.8 m nose-to-rump inside the capsule.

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

(As planned on paper. Nothing of it is painted now: it wears the generator's own picture, see the last section. That nothing glows still holds.)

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

## Built (2026-12-16, Phase 13a; its body, its parts in code, its page and its triangles overtaken on 2026-12-29)

- **Tripo generations** (family `hd`, `v3.5-20261108`, textured, unrigged, exact prompt & negative prompt above):
  - `s13-gnoph_keh-a1-20261216` — task `01a2800e-a246-7435-b737-f64f0cd2c25b`, model `01a28010-d49f-77eb-b7d4-9f9e03f39287`: produced two
    horns, four limbs, and one glowing amber eye (set aside).
  - **`s13-gnoph_keh-a2-20261216` (selected)** — task `01a28011-9718-77b1-984a-7b9fdb82013b`, model `01a28013-ec35-7ab0-9347-4889ed25fde7`,
    export `01a28018-555c-7431-a8fd-e42516dbf8dc`: cleanest hunched gaunt polar silhouette, unlit dark animal eyes, long ground-reaching
    clawed arms, open cannibal jaws; unpacked via `glb_plain.mjs` + `tripo_body.py gnoph_keh --ahead x` into
    `tools/creatures/build/gnoph_keh/body.npz` (1,086,440 points, 1,991,968 triangles).
  - `s13-gnoph_keh-a3-20261216` — task `01a28015-5c6f-72d8-8ab1-7ed7dd85a3ed`, model `01a28017-809c-73dc-8563-ef4233a2c039`: two horns and
    four limbs (set aside).
- **Body, skeleton & parts** (`tools/creatures/creatures/gnoph_keh*.py`): Tripo's body grown to 1.85 m, squared by +7.5°, and its stray
  asymmetrical brow/ear spikes pressed smoothly back into the skull fur dome (`gnoph_keh_body.py`); our single sharp curved snout/brow
  horn and the muscular, shaggy middle pair of clawed rib-limbs added in code (`gnoph_keh_parts.py`, 572 triangles total; gone since) and rigged onto
  our own 44-bone six-limbed skeleton (`gnoph_keh.py`, with hinged cannibal lower jaw).
- **Mesh, page & paint**: `public/creatures/models/gnoph_keh.s7m` (630,932 bytes) — **4,898 / 2,500 / 1,150 triangles** across 3 LODs
  (`WAYS = {'unwrap': 'smart66'}`, `ACROSS_SEAMS = CLOSED = (1, 2)`), **44 bones**, **256 px page** (43 texels/m, density 0.70–1.84 of
  median, worst pull 1.88). First painted with Tripo's shaggy hoar-grey/off-white polar fur toned under the game's bloom
  ceiling (`MEAN_LUMA = 0.29`, `MAX_LUMA = 0.43`), striated weathered ivory snout horn, shaggy hoar-grey middle rib-limbs grading into dark
  claws, dried-blood muzzle rust, and strictly zero glow (`EYE_LIGHTS.gnoph_keh = null`, `MODEL_TONE_SHARE.gnoph_keh = 0.24` so moonlight
  reads hoar-grey rather than bright blue).
- **Clips, moveset & hurt shape**: 18 clips, 1,057 frames, 0 warnings (`check.py gnoph_keh` exits `clean`; advisory `death` note only):
  - Shifting limb-count gaits: 4-limb knuckle prowl in `walk`, low 6-limb sprint in `run` and `gnoph_rush`, upright 2-limb rear in
    `gnoph_sweep` and `gnoph_howl`.
  - All 8 §10 attacks live in `src/data/foeMovesLesser.ts` (power sum 5.35, `gnoph_ice` using new `'ice'` jagged glacial-shard shot form
    in `src/data/shotForms.ts` & `src/render/shotShapesCast.ts`, released within 2 cm of `clawR` on frame 48; every melee strike inside its
    hit sphere on all active frames), plus `OWN_BLOWS.gnoph_keh`, sounds/tells, and DE/ES/FR translations.
  - Hurt shape baked to `src/data/hurt/shapes/gnoph_keh.ts` (40 capsules, 13 clips, 49,528 bytes).
- **Proof pictures**:
  - Turn (moon): `docs/creature_models/gnoph_keh_turn_moon.png`
  - Turn (lantern): `docs/creature_models/gnoph_keh_turn_lantern.png`
  - Motion (4-limb `walk`, 6-limb `run`, 2-limb `gnoph_howl`, `death`): `docs/creature_models/gnoph_keh_motion.png`
  - Strikes with hit volumes: `docs/creature_models/gnoph_keh_strike.png`
- **Notes for the author's eye** (the brow is no longer pressed in and nothing is made in code since 2026-12-29):
  - All three Tripo generations produced 4 limbs and twin brow horns/ears; pressing the stray brow spikes back into the skull fur and
    grafting the single curved snout horn + muscular shaggy middle rib-limbs in code honours both *Polaris* and *The Horror in the Museum*
    cleanly while keeping Tripo's shaggy polar fur silhouette.
  - `guardBreak` and `parried` borrow `stagger`.

## Its own texture again (2026-12-24)

(Overtaken on 2026-12-29: see the next section.)

At the author's word (2026-12-24) the page is Tripo's own texture (`gnoph_keh_paint.py`, `tripo_page.worn`): the matted hoar fur with its dark roots, the
cracked dark skin of the hands, the feet and the breast. The parts made in code wear it too: the middle limbs the long arms' fur and hands, place for place down
the limb (they were a flat grey), the horn the ivory of the horn Tripo grew at the wrong place. The light is evened, the middle held at .29. Put right by
"hoar-grey" and "dirty": Tripo's clean blue-white goes 0.45 of the way to a dirty off-white. No glow.

## Rebuilt from its own body (2026-12-29)

At the author's word of 2026-12-27 ("Please apply the original Tripo textures to all in-game enemies without baking them") every creature wears the
generator's own picture. In it the shape of 2026-12-16 could not stand: the brow and the mane had been pressed on to two balls to hide the horn that Tripo had
grown, and the picture was drawn out over them; that horn's stump stood beside a horn of code; the middle limbs were smooth tubes of code beside shaggy arms;
and the joints of its arms and legs, laid alike on both sides, were 10 to 25 cm beside its real elbows and knees, for the generator had made it in the midst of
a pace. "Extra parts should be generated with tripo like always" (the author, 2026-12-21). So all of it is its own generated body now (the same one, task
`01a28011-9718-77b1-984a-7b9fdb82013b`; nothing was generated anew, no credit spent), and `gnoph_keh_parts.py`, which built the parts in code, is gone:

- **"The sharp horn of Gnoph-keh"** is the one that grew on its brow. It leaned to its right; it is drawn along a line that goes ahead and then up
  (`gnoph_keh_body.py` `_swept`), every point keeping its place along the horn and about it.
- **"sometimes on six"**: the middle limbs are its own long arms once more, each its own side's, two thirds as large, grown out of its ribs (`_middle`,
  `_skin_about`): as shaggy, with the same hooked hands.
- **Its joints are its own** (`ARM`, `LEG`, `HOCK`, `HEEL`): each side's lie where that side's limb bends. The weights go by the way over the skin from its claws, so that
  an arm raised no longer draws the flank out; its beard goes with the jaw. 44 bones, as before.
- **Its clips are keyed anew for the arms it has** (`_clips`, `_blows`, `_fall`): the walk on four and the run on six set the hands down where they bear weight, palm to the
  ground and fingers ahead; the rake is led by the palm; the ice is torn up in the claw and leaves it at the throw's height. Each long hand has channels of its own (`wrist`, `hook`, `face`,
  `curl`, `spread`), and turns on its forearm 30 degrees freely and never past 50 (`WRIST`), over about it 60 and never past 100 (`ROLL`).
  The middle claws of `gnoph_maul_2` pass within 5 cm of what the simulation wounds with.
- **Reared up** its horn's point reaches 2.29 m: `model.over` is 0.34 (it was 0.15).
- **Its picture** is mended in four places (`mends/gnoph_keh.py`): the generator had given it one pale eye and one black, and both are the pale one now; an ear of cream is hoar like the
  mane about it; a hole as of a nail in the bare skin of its left arm is grown over, in the picture and in the body (`_whole`).

**The build**: 13,999 / 6,500 / 2,600 triangles (4,898 / 2,500 / 1,150 before: six shaggy limbs take them), 44 bones, 18 clips, 1,057 frames, 0 warnings; `check.py gnoph_keh`: clean.
Its hurt shape is baked again.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`gnoph_keh`, 2048 px a side), on one sheet of 2048 × 2520: 477 texels
to the metre where the baked page had 28. The few triangles that no cut could put right, 15 % of its surface, wear a picture sampled anew from the original's
own colours (`gnoph_keh_laid.jpg`). Cut along the picture's islands, its three levels have 40,940 / 19,242 / 7,834 triangles (they had 13,999 / 6,500 /
2,600); shape and clips are those of the body built anew for it on 2026-12-29. The file is 3,093 kB (was 1,325). Put right on the generator's own picture, at
its full size and no further than this (`tools/creatures/mends/gnoph_keh.py`): “the hairy myth-thing of the Greenland ice” (The Horror in the Museum): one
beast, hoar from crown to heel. The generator gave it a pale eye and a black one, an ear of cream in a grey mane, and a hole as of a nail in the bare skin of
the left arm: both eyes are the pale one, the ear is the mane's, and the hole is grown over (it is closed in the body too: creatures/gnoph_keh_body.py
`_whole`).

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Its painter (`gnoph_keh_paint.py`) lays nothing: horn, middle limbs, eyes and claws are all the picture's, and nothing of it is lit. The horn and the middle limbs
are the body's own surface moved and copied, so they keep their places on the picture; a change to either (`_swept`, `_middle` in `gnoph_keh_body.py`) needs no
paint. What it takes of the moon's tone is held low (`MODEL_TONE_SHARE`), and its colour is not raised under it (`PICTURE_LIGHT.lift`, both in
`src/data/creatureFx.ts`), or the faint tint in its grey fur comes out cobalt.
