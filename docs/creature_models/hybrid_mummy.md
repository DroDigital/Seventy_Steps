# The Hybrid Mummy

Phase 14 on paper (2026-12-17; docs/CREATURE_REVIEWS.md §35): no model, no clip, no code, no Tripo generation until the author decides;
built the same day ("Built", below). A standard enemy of Pnakotus (`src/data/entities/lesser.ts:163`, `brute`, `canonLooks: true`), met in the realm's spawn table
(`regions.ts:103`: weight 2), at all five places (`poisBeyond.ts:23-32`: Archive of Cylinders, Nameless City's Low Doors, Crawlway Maze,
Mummies' Rest), at all three monuments (`monumentsDeep.ts:21-27`), and inside the Archives of the Great Race (`dungeonsDeep.ts:57-61`: Hall
of Machines, Shaft, Basalt Deeps).

## The tale's words

Read in *"Imprisoned with the Pharaohs"* (*Under the Pyramids*, May/June/July 1924, written by H. P. Lovecraft for Harry Houdini;
hplovecraft.com / Wikisource; exact URLs in docs/CREATURE_REVIEWS.md, "Quotations and sources (Phase 14)"). Quotations are short; the rest is
in my words.

- **Form and origin**: *"certain perverse products of decadent priestcraft—composite mummies made by the artificial union of human trunks and
  limbs with the heads of animals in imitation of the elder gods"*.
- **Animal heads**: priests mummified *"consecrated bulls, cats, ibises, crocodiles, and the like"* before uniting them artificially onto
  human torsos and limbs.
- **Procession and behaviour**: marching stiffly down dark subterranean steps and vaults under Khephren and Nitocris to hurl ghastly
  offerings into the abyss beneath the Sphinx.
- **Not in the tale**: glowing eyes, sand-magic beams, or torn-wrap whip spells.

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | *"artificial union of human trunks and limbs"* wrapped in ancient linen | "a mummy in brown-striped bandages with a dark crocodile-like head" (`humanoid`, `sand`, `scale: 2.2`, `eyes: 2`) | tall gaunt embalmed human trunk & limbs bound in weathered, stained linen mummy wrappings (`1.98 m`) with stiffened dark leather/pitch sutures at neck and shoulders |
| its animal head (question 2) | *"heads of animals in imitation of the elder gods"* (*"bulls, cats, ibises, crocodiles"*) | *"dark crocodile-like head"* (`057_hybrid_mummy`) | **recommended (question 2)**: desiccated mummified **crocodile head** (as painted in the sprite and named in Lovecraft's list) stitched crudely onto the bandaged human neck with dried asphaltum resin, cracked bronze-ivory teeth, and hinged `jaw`. *Alternative*: sacred black **ibis head** or horned **bull head** |
| its eyes | artificially mummified animal head, *"not dead, not alive"* | `eyes: 2` | **no eye glow** (`EYE_LIGHTS.hybrid_mummy = null`): hollow resin-crusted sockets with sunken desiccated ocular spheres catching lantern light only *(alternative: dim amber funerary glint)* |
| its blood / gore | embalmed linen, spices, and desiccated tomb-flesh | `gore.ts:48`: `C('dust')` | tomb dust puffs (`C('dust')`), zero wet red blood |
| its field note | (the game's words) *"Under the pyramid, in the black chambers: a man's body and a beast's head, wrapped, rising from a niche. Not dead, not alive, and not stopped by a door."* | | captures the composite embalmed tomb horror accurately |

## Sheet

**Size and capsule** (`data/bodies.ts:10`, unchanged): `humanoid` (`[0.90, 0.18]`) at scale 2.2: **1.980 m tall, 0.396 m in radius**
(`k = 1.042`, `OVER = 0`).

**Budget**: standard enemy — **5,000 / 2,500 / 1,150 triangles**, **one 256 px page**, at most **64 bones** (128 cap).

**Body plan**: `jointed`, unrigged Tripo HD body on **38 bones of our own** (brought with `tripo_body.py --ahead` after decimation;
articulated embalmed biped + hinged reptile mandible + loose frayed mummy-linen ends):

- **Spine, skull and jaw** (8 bones): `root`, `hips`, `belly`, `chest`, `neck`, `head` (elongated mummified crocodile snout), `jaw` (hinged
  toothed crocodile lower jaw).
- **Arms** (12 bones): `clavicleL/R`, `upperArmL/R`, `foreArmL/R`, `handL/R`, `clawL/R`, `thumbL/R` (heavy bandaged arms with stiff
  parchment-wrapped hands).
- **Legs** (10 bones): `thighL/R`, `shinL/R`, `footL/R`, `toeL/R`, `heelL/R` (heavy stiff funerary stride).
- **Loose mummy wrappings** (8 bones): frayed trailing linen strips `wrapArmL/R` (2 each) and `wrapHipL/R` (2 each, flagged under `CLOTH`,
  `CLOTH_DEPTH = 0.04`).

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `head`, `jaw`; `mouth` | parts, anchor | stitched crocodile skull and jaw | `mummy_snap`, `mummy_groan` (`mouth`), `SEVER` |
| `armL`, `armR`; `handL`, `handR` | parts, anchors | wrapped gaunt heavy forearms and fists | `mummy_slam`, `mummy_grab`, `mummy_swipe`, `mummy_urn` (`handR`), `SEVER` |
| `legL`, `legR`; `footL`, `footR` | parts, anchors | bandaged legs and flat-wrapped feet | heavy funerary footfalls (`FEET.humanoid`), `SEVER` |

**What never rests**: rigid, mechanical tilt-sway of the torso; dry crocodile jaw twitching open; loose linen ends stirring slightly;
occasional stiff cocking of the animal head.

## Its blows (as in `src/data`, and as proposed under §10)

**As it stands in `src/data/entities/lesser.ts:165`**: `brute` (`weak: ['fire']`), striking only two shared library blows
(`src/data/attacks.ts`):

- `slam` (windup 30, active 5, recovery 30, power 1.6, reach 1.4, radius 0.8)
- `grab` (windup 28, active 6, recovery 40, power 1.4, reach 1.0, radius 0.5, unblockable)

Total shared power: **3.0**.

**Proposed own moveset (¶ replaces the two shared blows; `src/data/foeMovesLesser.ts`)**: six opening blows (no chain links) covering both
`WAS` bases (`slam`, `grab`) plus a desiccated crocodile bite, a stiff backhand sweep, a hurled brittle funerary offering-urn from afar
(physical, bursting in spice-and-sand dust), and a hollow tomb groan on the mind. Raising `3.0` (only two slow close blows) to **4.10**
matches comparable lesser brutes (`deep_one` `2.3 → 4.0`, `exham_troglodyte` `2.3 → 3.8`, `elder_thing` `3.1 → 4.10`) without making packs
unfair in `tests/foeAfar.test.ts`.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `mummy_slam` | `slam` | heavy overhead crush | raises both wrapped arms stiffly overhead and crashes down before it (`push: 0.6`) | `1.15` | `brute`; marching tomb juggernauts |
| `mummy_grab` | `grab` | close unblockable seize | lunges stiff-armed to lock victim by shoulder & throat in an iron grip | `0.95` | *"unholy offerings"* seized in dark chambers |
| `mummy_snap` | `bite` | close animal snap | shoots stitched crocodile snout forward, snapping pitch-dark fangs | `0.65` | composite beast head (*"crocodiles"*) |
| `mummy_swipe` → `mummy_swipe_2` | `combo` → `sweep` | rigid two-beat cleave | swings wrapped `armR` then `armL` wide across body | `0.45 + 0.50` | stiff processional marchers |
| `mummy_urn` | `spit` | from afar, on the body | heaves an ancient clay spice/canopic offering jar from `handR`, shattering into choking tomb dust pool | `0.40` | *"unmentionable offerings"*; `gore: C('dust')`, `foeBlows`: *"dust"* |
| `mummy_groan` | `roar` | from afar, on the mind | cranks crocodile jaws open and emits a dry echoing funeral groan through old linen | sanity `0.35` | `creatureSounds`: `'zombie'`, `'groan'` |

- **How it chooses** (`brute`): `mummy_slam`, `mummy_grab`, `mummy_snap` and `mummy_swipe` close; `mummy_urn` and `mummy_groan` from afar.
- **Its budget**: total physical power **4.10** where shared blows had **3.0**; no blow exceeds its library base; `mummy_groan` windup ≥ 40
  frames and sanity toll below `sanityDamage` (2).
- **Its tells**: `mummy_slam` locks both arms vertically above the crocodile snout; `mummy_grab` draws both elbows wide; `mummy_snap` cranes
  the stitched reptile neck back; `mummy_swipe` draws `armR` stiffly across torso; `mummy_urn` raises clay offering jar in `handR`;
  `mummy_groan` tilts crocodile snout upward with throat trembling.
- When built, it leaves `SHARED_STILL`.

**Severed** (`SEVER`): a killing cut may take `head`, `armL`, `armR`, `legL`, or `legR`, shedding bursts of tomb dust (`C('dust')`).

## Invented, fitting (the author's rule of 2026-12-07)

1. Selection of the crocodile head specifically from Lovecraft's *"bulls, cats, ibises, crocodiles"* list (matching existing sprite &
   `bestiaryNotes.ts`), visibly joined by dark bitumen sutures and gold priest-collar.
2. Loose trailing linen strips on arms/hips, sunken pitch-filled eye sockets, and clay funerary offering jar (`mummy_urn`).
3. Stiff, unbending funeral-march cadence (`walk`/`run`) and hollow collapse into dust on `death`.

## Page and paint

(As planned on paper. What it wears now is in the last section; that nothing glows still holds.)

One 256 px page. Tea-and-sand stained dirty linen bandages in banded warm buff, raw umber, and ochre (`MEAN_LUMA ~0.27`, safely below
bloom), charred bitumen-blackened neck/shoulder seam where head meets trunk, desiccated charcoal-olive crocodile skull scales with cracked
ivory teeth and faded gold-leaf pectoral fragments, sunken dark pitch sockets (**no glow**, `EYE_LIGHTS.hybrid_mummy = null`,
`MODEL_TONE_SHARE.hybrid_mummy ~0.25`).

## Tripo

**Recommended: yes.** Text to model, family `hd`, `v3.5-20261108`, textured, **unrigged** (38-bone composite mummy skeleton brought with
`tripo_body.py --ahead`), our own decimation to 5,000 / 2,500 / 1,150 triangles on a 256 px page. Up to five generations: keys
**`s14-hybrid_mummy-a1-<date>` to `a5`**. Exact prompt:

> A composite mummy from H. P. Lovecraft's "Imprisoned with the Pharaohs", full body, upright stiff A-pose neutral stance facing straight
> ahead. Tall gaunt desiccated human body tightly wrapped in aged, tattered, tea-stained and sand-dusted brown-ochre linen bandages with a
> few loose frayed strips. Artificially stitched onto its bandaged human neck with black asphaltum resin and cracked gold collar plates is
> the mummified head of an ancient crocodile, elongated jaws with dull yellow teeth and deeply sunken dark empty pitch eye sockets with NO
> glow. Grim realistic ancient Egyptian cosmic horror, dry funerary texture, not cartoon, not cute.

Negative prompt: `glowing eyes, green magic, floating wraps, pharaoh crown clean gold, normal human head, anubis jackal clean fantasy,
sci-fi, sword, staff, shield, stone base, pedestal, cartoon, cute`

## Built (2026-12-17, Phase 14a; its page and its triangles overtaken by the last section)

- **Tripo generation**: gen `a1` (`s14-hybrid_mummy-a1-20261217`, task `01a28254-39c7-73b3-8642-5bf289d6f30f`) rejected due to cropped knees;
  selected gen `a2` (`s14-hybrid_mummy-a2-20261217`, task `01a28256-9a79-7e20-9c4d-44630a0b7a56`, model `01a28258-7200-75e0-be24-d1d33bbc9ebe`,
  export `01a2825a-a128-7547-9df2-1ab99eea1a36`; HD `v3.5-20261108`, textured, unrigged, brought via `tripo_body.py --ahead x`).
  Broadened brute torso/shoulders & thicker bitumen neck collar while seating crocodile skull `-2.5 cm` deeper into shoulders in
  `tools/creatures/creatures/hybrid_mummy_body.py`.
- **Skeleton, wraps, urn & model (`public/creatures/models/hybrid_mummy.s7m`)**: `621,644` bytes, `5,000 / 2,500 / 1,150` triangles, `39` bones
  (`root`, broadened wrapped brute trunk & limbs with shut resting snout, thickened bitumen-sutured crocodile head + hinged jaw, turned clay
  canopic offering jar prop `urn` under `SCALES` in `handR`, and 4 gravity-hung vertical frayed linen strips [`wrapArmL0/1`, `wrapArmR0/1`,
  `wrapHipL0/1`, `wrapHipR0/1`] under `CLOTH` in `hybrid_mummy_parts.py`), `256 px` page (`68` texels/m, worst pull `1.52`), `17` clips (`989`
  frames, `0` warnings; stiff processional walk/run, overhead double-fist `mummy_slam`, `mummy_urn` held jar revealed on windup & hidden at
  launch frame `44`, asymmetric ceiling-facing `mummy_groan`), `0.0–1.4 cm` rigid / `0.0 cm` cloth self-hit (4f brief `armL`/`body` graze on
  `mummy_swipe_2`, `check.py` = `clean`), `29` baked hurt capsules (`22,963` bytes, `src/data/hurt/shapes/hybrid_mummy.ts`).
- **Gameplay & FX**: wired into `src/data/entities/lesser.ts`; §10 moveset live in `src/data/foeMovesLesser.ts` (`4.10` power, leaves
  `SHARED_STILL`, new `'canopic'` shot form in `src/data/shotForms.ts` & `src/render/shotShapesCast.ts`, `EYE_LIGHTS = null`,
  `MODEL_TONE_SHARE.hybrid_mummy = 0.25`); enabled `'chip'` (`C('dust')`) limb-drop parity via `GORE_FX.chipDrop` in
  `src/render/models/modelGore.ts`.
- **Proof sheets** (moon, lantern, acts, strike with hit volumes):
  `docs/creature_models/hybrid_mummy_turn_moon.png`, `hybrid_mummy_turn_lantern.png`, `hybrid_mummy_acts.png`,
  `hybrid_mummy_strike.png`.
- **Open notes for the author's eye**: `mummy_swipe`/`mummy_swipe_2` hit arcs are `[65, -55]`/`[-60, 60]` matching the right-then-left arm
  order in `by` (`armR` then `armL`); `clavicleL/R` ride in `PARTS['body']` so `armL/R` sever cleanly at the upper shoulder outside the chest
  capsule; `death` self-hit check is advisory (`clear`).

## Its own texture again (2026-12-24; overtaken by the last section)

At the author's word (2026-12-24) the page is Tripo's own texture (`hybrid_mummy_paint.py`, `tripo_page.worn`): the tea-stained linen with the dark between
its bands, the green-black hide and the yellow teeth of the crocodile, the cracked gold of the collar; the hanging strips wear the linen they hang beside.
Its light is evened, its middle held at .27; no hue of it is changed. Painted still: the pitch at the neck where the head is joined on (laid half over
Tripo's own), the black sockets, and the clay jar.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`hybrid_mummy`, 2048 px a side), on one sheet of 2048 × 2168: 827
texels to the metre where the baked page had 74. The few triangles that no cut could put right, 5 % of its surface, wear a picture sampled anew from the
original's own colours (`hybrid_mummy_laid.jpg`). Cut along the picture's islands, its three levels have 12,094 / 5,258 / 2,640 triangles (they had 5,000 /
2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 1,025 kB (was 508). What no generator made of it, 6 % of its surface, is
painted by its painter, at the new grain and in the colours of what it joins.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

What its painter (`hybrid_mummy_paint.py`) still makes is the clay jar and the frayed strips at its arms and hips, both of which are the repository's own: the jar
terracotta with dark bands and a pale stopper, the strips in the linen they hang beside. The jar is named in `HANDMADE` (`hybrid_mummy_wear.py`), for its fist is
closed about it, and two thirds of it had been covered with the hand's linen. The pitch at the neck and in the sockets is the picture's; the painter's own, laid
over the baked page, is not worn. Nothing of its picture is mended, and nothing is lit.
