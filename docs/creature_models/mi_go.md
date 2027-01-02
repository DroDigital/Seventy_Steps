# The Mi-Go

Phase 11 on paper (2026-12-08; docs/CREATURE_REVIEWS.md §25): its sheet; built on 2026-12-11 ("How it was made", below). A standard
enemy of Dunwich (`src/data/entities/greater.ts`, `hover_ranged`, `voice: 'buzz'`, `fliesIn: ['yuggoth']`, resistant to shot, with
an eldritch variant), met in the realm's table (`regions.ts`: weight 1), at the Mill at the Falls (`monumentsWaking.ts`), and in
Sentinel Hill (`dungeonsWaking.ts`: ledge, lookout, stones); it is met again in Vermont, Yuggoth and the Black Wood. Nothing here
changes a number in the game; the moveset below is the one it was built with (`src/data/foeMovesGreater.ts`, under §10).

## The tale's words

"The Whisperer in Darkness" (*Weird Tales*, 1931), read on hplovecraft.com, Wikisource and Cthulhu Wiki. What the folklore and
eyewitnesses report of their bodies:

> "They were pinkish things about five feet long; with crustaceous bodies bearing vast pairs of dorsal fins or membraneous wings and
> several sets of articulated limbs, and with a sort of convoluted ellipsoid, covered with multitudes of very short antennae, where a
> head would ordinarily be."

And again: "averring that the creatures were a sort of huge, light-red crab with many pairs of legs and with two great bat-like wings
in the middle of the back"; "It was a great crab with a lot of pyramided fleshy rings or knots of thick, ropy stuff covered with feelers
where a man's head would be." Their limbs and claws: "From a central pad, pairs of saw-toothed nippers projected in opposite
directions—quite baffling as to function, if indeed the whole object were exclusively an organ of locomotion."

How they move, on Earth and in space: "They sometimes walked on all their legs, and sometimes on the hindmost pair only, using the
others to convey large objects of indeterminate nature"; "the sound of their footfalls having something about it like a loose,
hard-surfaced clattering—as of the contact of ill-coordinated surfaces of horn or hard rubber"; "The things come from another planet,
being able to live in interstellar space and fly through it on clumsy, powerful wings which have a way of resisting the ether but which
are too poor at steering to be of much use in helping them about on earth"; "they are clumsy in getting about. As I have said, their
wings are not much use for short flights on earth"; "Once a specimen was seen flying—launching itself from the top of a bald, lonely
hill at night and vanishing in the sky after its great flapping wings had been silhouetted an instant against the full moon"; "I'm
afraid the creatures are learning to steer better with their space wings."

Their nature, speech, senses and blood: "They are more vegetable than animal, if these terms can be applied to the sort of matter
composing them, and have a somewhat fungoid structure; though the presence of a chlorophyll-like substance and a very singular
nutritive system differentiate them altogether from true cormophytic fungi"; "They talked with their heads, which changed colour in
different ways to mean different things"; "buzzing voices in imitation of human speech"; "voices like a bee's that tried to be like the
voices of men"; "It was like the drone of some loathsome, gigantic insect ponderously shaped into the articulate speech of an alien
species"; "There was a terrible fight up there, and I heard a frightful buzzing which I'll never forget. And then there was a shocking
smell"; "They have other, subtler senses, and put no windows in their great houses and temples. Light even hurts and hampers and
confuses them, for it does not exist at all in the black cosmos outside time and space where they came from originally"; "pools of a
green sticky stuff that had the worst odour I have ever smelled"; "That green sticky stuff is its blood or juice"; "it all evaporated
in a few hours. Nothing left." What they do to men: "If they think I suspect too much they will either kill me or take me off the earth
to where they come from"; "they want to take me off alive, or what theoretically and mentally amounts to alive"; "prodigious surgical,
biological, chemical, and mechanical skill".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "pinkish things about five feet long; with crustaceous bodies"; "a sort of huge, light-red crab"; "somewhat fungoid structure" | "a pink-mauve winged crustacean-fungus creature ... a segmented body" (`palette: 'fungus'`) | a segmented pinkish-mauve crustacean-fungoid body about 1.55 m long, dull chitinous plates mottled with soft fungoid ridges |
| its head | "a sort of convoluted ellipsoid, covered with multitudes of very short antennae, where a head would ordinarily be"; "pyramided fleshy rings or knots of thick, ropy stuff covered with feelers"; **no eyes** (the tale gives them none: "They have other, subtler senses") | "an egg-like ridged head" (`eyes: 0`); eldritch sprite prompt wrongly says "glowing violet eyes" | a convoluted, pyramided fleshy ellipsoid bristling with short feelers; **no eyes anywhere**. On the eldritch skin the cords of the head are seen and faintly lit in violets, blues and roses that pass into one another, **never** eyes |
| its wings | "vast pairs of dorsal fins or membraneous wings"; "two great bat-like wings in the middle of the back"; "clumsy, powerful wings" | "bat-like wings" (`wings: 2`) | two great ribbed, bat-like membranous wings rising from the middle of the back, **six bones per wing** (meeting the author's rule of at least five bones each), folded clumsy on Earth and beating wide in Yuggoth |
| its limbs | "several sets of articulated limbs"; "many pairs of legs"; "From a central pad, pairs of saw-toothed nippers projected in opposite directions" | "many clawed limbs" (`limbs: 6`) | four pairs of articulated crustacean legs (hindmost pair stout for standing upright; two middle pairs for walking and carrying; front pair ending in central pads with opposing saw-toothed nippers) |
| how it goes | walks on all legs or hindmost pair only ("loose, hard-surfaced clattering"); wings "too poor at steering to be of much use in helping them about on earth", made to fly "through" interstellar space ("ether-resisting wings") | `hover_ranged`, `fliesIn: ['yuggoth']` | walks and clumsily hops on Earth (`Brain.hover = 0`, hitboxes on the ground); flies and hovers in Yuggoth (`hoverOf` raises its baked hurt parts to match the drawn body) |
| its blood | "pools of a green sticky stuff"; "That green sticky stuff is its blood or juice" | `gore.ts`: `S('pale')` | reported: `gore.ts` has pale splatters where the tale explicitly gives green sticky juice |
| its field note | (the game's words) "The Fungi from Yuggoth: pinkish, crustaceous, winged, with a cluster of waving feelers where a head should be. Careful, quiet and unhurried. They take brains out and never quite finish." | | fits the tale closely |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): `crustacean` (`[0.7, 0.28]`) at a sprite scale of 2.6: **1.82 m tall, 0.728 m in
radius**. The body is about 1.55 m long ("about five feet long"): walking low on its legs it stands about 1.35 m at the thorax with the
folded dorsal wings rising to about 1.75 m; reared onto its hindmost pair of legs to seize or buzz it stands about 1.78 m tall inside
the 1.82 m capsule. Opened in Yuggoth flight, the vast wings span roughly 3.5 m (`model.over`).

**Hitboxes where the body is**: on Earth (`fliesIn: ['yuggoth']`), `systems/creatures.ts` grounds it (`Brain.hover = 0`, `HOVER = 0` on
Earth), so its baked hurt capsules stand on the ground where the body walks; on Yuggoth, `systems/hurtParts.ts` raises the baked parts
by `hoverOf(brain)` so a blade or shot meets the flying body where it is drawn. It flies 1.2 m up (2026-12-25; the archetype's 2 m until
then): its legs are drawn up under it, and at 2 m the cane passed below them, so that one took fifty seconds to fell instead of eleven.

**Budget**: standard enemy — 5,000 / 2,500 / 1,150 triangles, one 256 px page (plus one eldritch page lighting the head's colour-changing
rings in violet), at most 64 bones. (The plan's; what it has now stands in the last section.)

**Body plan**: jointed crustacean with two great dorsal wings, on bones of our own (`limbed` + winged skeleton laid on the unrigged
Tripo body, brought with `tripo_body.py --ahead`, **46 bones** in all; as built, 40 bones and three pairs of legs: "How it was made" below):

- **Trunk & head** (10 bones): `root`, `abdomen`, `thorax`, `head` (the convoluted ellipsoid), plus six short feeler-tuft bones
  (`feeler0`..`feeler5`) around its pyramided rings.
- **Two great dorsal wings — six bones each (12 wing bones total; meets the author's rule of at least five bones per wing)**:
  - Left wing: `wingArmL` (dorsal root to elbow), `wingForeL` (elbow to wrist), and four membrane-rib finger bones `wingF1L`,
    `wingF2L`, `wingF3L`, `wingF4L`.
  - Right wing: `wingArmR`, `wingForeR`, and `wingF1R`, `wingF2R`, `wingF3R`, `wingF4R`.
- **Four pairs of articulated limbs** (24 bones, three segments per leg): hindmost pair (`legHL`/`legHR`, stoutest, carrying upright
  stance), two middle walking/bearing pairs (`legM1L/R`, `legM2L/R`), and the front raptorial pair (`armL`/`armR`) ending in central
  pads with opposing saw-toothed nippers (`nipperL`/`nipperR`).

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `wingArmL/R`, `wingForeL/R`, `wingF1L/R`..`wingF4L/R` | parts (6 bones per wing) | the two great bat-like dorsal wings | Earth clumsy hops and balance; Yuggoth hovering and flight (`model.over`); `migo_buzz` threat spread |
| `head`, `feeler0`..`feeler5` | part, bones | the eyeless pyramided ellipsoid head and waving feelers | `migo_buzz` (colour-changing rings flash, feelers quiver); eldritch violet glow (no eyes!) |
| `nipperL`, `nipperR` | parts, anchors | the front opposing saw-toothed nippers | `migo_nipper`, `migo_seize`, `migo_clatter_2` |
| `legM1L/R`, `legM2L/R`, `legHL/R` | parts | the six lower articulated crustacean legs | `migo_clatter`, clattering walk, upright hind-pair stance |
| `sporeSac` | anchor | dorsal fungoid pores behind the thorax | `migo_spore` (where the pink spore pod leaves) |
| `vocal` | anchor | front of the head ellipsoid | `migo_buzz` (where the insect-like buzzing voice originates) |

## Its blows (as in `src/data`, and as proposed under §10)

**As it stands in `src/data/entities/greater.ts`**: it strikes three shared library blows (`src/data/attacks.ts`):

- `projectile` (ranged, windup 40, power 0.9, 1 bolt, speed 13, `'pod'` in `shotForms.ts`)
- `grab` (melee, windup 28, active 6, recovery 40, power 1.4, reach 1.0, radius 0.5, unblockable)
- `beam` (ranged, windup 52, active 1, recovery 40, power 1.4, hitscan 24 m)

Total shared power: **3.7**.

**Proposed own moveset (¶ replaces the three shared blows; `src/data/foeMovesGreater.ts`)**: five opening blows (six attacks with its
chain link: a quick close blow, a heavy unblockable grab, a close chain of two, and two from afar—its fungoid spore pod and its
colour-flashing buzzing cry, **replacing the un-taled hitscan `beam`** via `DONE_BY: { beam: 'roar' }`). Nothing in "The Whisperer in
Darkness" gives the Mi-Go an energy beam weapon; their terrifying vocal organs and colour-changing heads are their signature at range.
Powers are proposals to be verified by `tests/foeAfar.test.ts` and held by `4.0` in `tests/foeMovesetBudgets.ts` at build.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `migo_nipper` | `sweep` | quick close blow | leans forward and shears one front saw-toothed nipper swiftly across | about 0.65 | "pairs of saw-toothed nippers projected in opposite directions" |
| `migo_seize` | `grab` | heavy close blow, no guard holds it | rears onto its hindmost legs and locks both front pairs of nippers onto the investigator to hoist them off alive | about 1.25 | "they want to take me off alive"; "sometimes on the hindmost pair only, using the others to convey large objects" |
| `migo_clatter`, then `migo_clatter_2` | `combo`, then `combo_3` | chain of two at close quarters | upper articulated limbs slash out in a loose clatter of horn, then both fore-nippers clap inward together | about 0.55, then 0.85 | "a loose, hard-surfaced clattering—as of the contact of ill-coordinated surfaces of horn or hard rubber" |
| `migo_spore` | `projectile` (straight `'pod'`, `shotForms.ts`) | from afar, on the body | dorsal fungoid ridges heave and loose a puffball of pink spores straight at the investigator | about 0.7 | invented, fitting: "somewhat fungoid structure" (keeps the game's `'pod'` shot form) |
| `migo_buzz` | `roar` (replaces `beam` ¶) | from afar, on the mind | rears, half-spreads its dorsal wings, flashes its convoluted head rings in shifting hues and lets out a frightful insect-like buzzing drone | sanity about 0.35 | "They talked with their heads, which changed colour in different ways"; "a frightful buzzing which I'll never forget"; "the drone of some loathsome, gigantic insect" |

- **How it chooses** (`hover_ranged`): `migo_nipper`, `migo_seize` and `migo_clatter` at close quarters; `migo_spore` and `migo_buzz`
  from afar, overlapping cleanly across its mid/far bracket so two choices exist at every distance and none repeats twice running. No
  flying dive on Earth: `"their wings are not much use for short flights on earth"`.
- **Its budget**: total physical power about **4.0** where its old shared blows had **3.7**; no blow exceeds its library base; the
  buzz's sanity toll stays well below `sanityDamage` (5).
- **Its tells**: the nipper's side-cocked forelimb; the seize's upright rear with both fore-pairs spread wide; the clatter's rapid
  limb-lift; the spore's hunched dorsal heave (wet puffing hiss as its sound tell); the buzz's flaring head rings and vibrating
  antennae (rising bee-like drone as its sound tell).
- When built, it leaves `SHARED_STILL`.

**Severed** (`SEVER`): a killing cut may take a wing, a leg, a nipper-limb at its pad, or the ellipsoid head (a standard enemy
needs a part a killing cut can take).

## Invented, fitting (the author's rule of 2026-12-07)

The tale describes its crustacean-fungoid body, eyeless (none given) feeler-covered ellipsoid head, vast bat-like wings, opposing saw-toothed
nippers, clattering gait and buzzing voice in rich detail, and leaves its combat blows largely off-stage; so:

1. **`migo_spore`**: loosing a pink fungoid spore pod from dorsal pores (matching `shotForms.ts` `'pod'` and their fungoid matter).
2. **The staging of every close blow**: the nipper's quick shear, the upright seize to bear prey off, the clattering two-beat chain.
3. **The eldritch violet light** placed on the head ellipsoid's colour-changing pyramided rings and antennae (never eyes).
4. **Its motion**: the Earth clattering walk and clumsy hop, the Yuggoth broad wing-beat hover/flight, the waving feelers, flinches,
   stagger and curling collapse.

## Tripo

**Recommended: yes.** Generated from the tale's words with Tripo AI, text to model, family `hd`, `v3.5-20261108`, textured,
**unrigged** (our own 46-bone crustacean-and-wing skeleton — with six bones per wing — laid on the body brought with `tripo_body.py --ahead`), our own decimation to
5,000 / 2,500 / 1,150 triangles. The prompt (to be sent exactly; key `s11-mi_go-a-<date>`):

> A Mi-Go (Fungus from Yuggoth) from H. P. Lovecraft's "The Whisperer in Darkness", full body, neutral symmetric stance facing straight
> ahead. A five-foot-long pinkish-mauve crustacean-fungoid alien creature: a segmented chitinous crab-like body with dull pale pink and
> purplish-grey plates mottled with fleshy fungoid ridges. Where a head should be sits an eyeless, convoluted egg-shaped ellipsoid made
> of pyramided fleshy rings and knots covered in multitudes of very short waving antennae and feelers—strictly NO eyes and NO face.
> Growing from the middle of its back are two vast, powerful, ribbed bat-like membranous wings, spread half-open and symmetrical. Four
> pairs of long articulated crab-like legs beneath the thorax, the front pair ending in broad pads with opposing saw-toothed pincer
> nippers. Grim realistic alien horror creature, terrifying, not cartoon, not cute.

Negative prompt: `eyes, glowing eyes, human face, mouth, insect compound eyes, cartoon, cute, toy, lobster red bright, butterfly wings,
feathered wings, dragon, demon, tentacles instead of legs, clothing, weapon, gun, laser, base, pedestal`

## How it was made (Phase 11, 2026-12-11)

**Tripo** (text to model, family `hd`, `v3.5-20261108`, textured, the prompt and negative prompt above): three generations of the
four allowed.

- `s11-mi_go-a-2026-12-11` (task `01a26303-2214-7771-bb00-350252cb4ff5`): a pinkish crab-like body on six jointed legs with two great
  ribbed bat-like wings spread from its shoulders, the best of the three; but under a domed brow it grew a face, a beard of feelers
  hanging from a muzzle, which the tale never gives it ("a sort of convoluted ellipsoid ... where a head would ordinarily be"). Its
  **wings are used** (below), its head and body set aside.
- `s11-mi_go-b-2026-12-11` (task `01a26305-b967-74ff-a5ab-d3670d24a274`): a squid's face with pitted eye-holes and a mass of tentacles
  hanging off it, near the Great Old One's own head: set aside.
- `s11-mi_go-c-2026-12-11` (task `01a26308-c609-7a7b-8a9b-52a1ca3508f9`), **its body**: an eyeless egg-shaped ellipsoid of ropy,
  netted knots with short feelers curling off it, on a segmented under-body with a spiked hind end and six jointed legs ending in
  hooked, toothed claws; its wings stood stiff and upright beside the ellipsoid.

At first the third was built whole; the author: "I actually liked the wings of the 1st gen better". So both were exported as glb and
brought by `tripo_body.py` (`mi_go <glb c> --ahead x` and `mi_go_wings <glb a> --ahead x`), neither rigged by Tripo (its rig is a
biped).

**Changes by hand** (`tools/creatures/creatures/mi_go*.py`):

1. **The graft** (`mi_go_body.made`): the third body's own wings are cut away where they leave its shoulders (every connected piece
   wholly out past 0.26 m of the middle and above 0.7 m); the first body's wings are cut the same way (past 0.3 m, above 0.8 m, its
   feelers ahead kept out), each drawn 12 cm in toward the middle and 5 cm forward to sit on the third's shoulders, behind the
   ellipsoid, and the two textures laid side by side on one atlas, so each keeps its own colours.
2. **The size**: grown so the wings' upper edge stands at the capsule's 1.82 m (`GROWN`); the ellipsoid's crown then stands at
   1.42 m, the under-body 0.4 to 0.8 m from the ground, the body about 1.5 m from the nipper-limbs' claws to the spiked hind end.
3. **The skeleton**: its own, **40 bones** laid on the body (`mi_go.py`): root, thorax (the under-body), abdomen (the spiked hind
   end), head (the ellipsoid) and six feeler tufts on it; two wings of **six bones each** (arm, forearm and four ribs: `wingArmL/R`,
   `wingForeL/R`, `wingF1L/R`..`wingF4L/R`); **three pairs of legs**, three bones each: the nipper-limbs ahead (`legNL/R1..3`), the
   middle pair (`legML/R1..3`) and the hindmost (`legHL/R1..3`).
4. **The weights** by region (`mi_go_body.py`): each wing (its root blended into the ellipsoid it rises beside), the feeler tufts,
   the spiked hind end, each leg (the leg it lies nearest, and the under-body where it roots), the ellipsoid, the under-body.
5. **The nippers** (`mi_go_nippers.py`): Tripo made the front claws hooked, not the tale's "pairs of saw-toothed nippers projected in
   opposite directions" from "a central pad". So two flat blades, 17 cm long and toothed along their edges (seven teeth), are made on
   each foreclaw's pad, one pointing in and forward, one out and back; 216 triangles in every level.
6. **The page** (`mi_go_paint.py`): Tripo's colours, its baked light drawn in; the first's wings, a little redder, drawn halfway toward
   the body's own pinkish mauve; the hollows shaded, the ellipsoid's knots deeper than the rest so its rings read from afar; the
   nippers a dull pinkish horn, darker in the teeth's gaps. The **eldritch page** lights bands round the ellipsoid's knots and the
   feeler tufts violet (glowing), the hollows between left dark: never an eye. (Overtaken by the last section.)
7. **The mesh**: Tripo's two HD bodies collapsed by our own decimation (`mesh_ops.py`) to a standard enemy's budget, more texels to
   the ellipsoid and the nipper-limbs (`DENSITY`).

**Numbers**: 5,000 / 2,499 / 1,679 triangles over three levels (the nippers' 216 in each; the far level stops at 1,679, not 1,150:
Blender's collapse keeps the page's seams, and the two grafted hides' many charts leave it no more; collapsed across them it grew to
3,500); 40 bones; a 256 px page and its eldritch page, 48 texels to the metre, every triangle 0.80 to 1.78 of the median; 632,508
bytes; 17 clips; 1.81 m tall in its 1.82 m capsule and the 0.25 m its spread wings paint above it (`model.over`). Its hurt shape is
baked from the model (`hurt_bake.mjs mi_go`: 37 capsules, 12 clips). The head's capsule is laid along the ellipsoid (0.97 to
1.21 m, 0.22 m round), not from the neck to the crown, which overreached the crown and lost a cut at the neck to the under-body's.

**As built, the names differ from the table above**: three pairs of legs, not four, so the nipper-limbs are the parts `nipperL`,
`nipperR` (bones `legNL1..3`, `legNR1..3`), the middle pair `limbL`, `limbR` (`legML1..3`, `legMR1..3`) and the hindmost `hindL`,
`hindR` (`legHL1..3`, `legHR1..3`); the wings are the parts `wingL`, `wingR`; the head `head` (with the feelers), the under-body
`thorax`, the hind end `abdomen`. Anchors: `nipperL/R` (each blade's toothed edge), `padL/R` (the pads), `foreL/R`, `footL/R`,
`hindL/R` (the three pairs' claws), `shankL/R` (the middle pair's shins), `sporeSac` (behind the right wing's root), `vocal`
(ahead on the ellipsoid), `crownTop`, `wristL/R`, `tipL/R`.

## Clips

`idle` (240 frames: on its six legs, never still; the feeler tufts twitch each to itself, the ellipsoid turns slowly as if it heard,
the wings shiver and settle, a claw shifts), `walk` (48: a tripod walk, three claws down while three swing, the under-body rocking
over them), `run` (26: a lurching scuttle, the wings flapping half open for balance), `turn` (40: a clattering shuffle round),
**`fly`** (36: Yuggoth's flight, the wings beating wide and clumsy, the legs drawn up under it; `modelPlayer.ts` loops it while the
game holds it aloft), four hurts (20 each), `stagger` (34: knocked back off its nipper-limbs, the wings thrown open), `death` (80:
it rears, wings flung wide, then the legs fold in under it as a crab's, the under-body sinks, the wings slump and the ellipsoid
droops, the feelers twitch and are still), and its six blows. `guardBreak` and `parried` play `stagger` (`BORROWS`). Its blows play
as on the ground while it hovers in Yuggoth, raised with it. Every clip keeps its planted claws where they are set, the under-body
sinking on them as far as a claw needs (`mi_go_kit.reachable`, at most 12 cm).

## Its blows (as built)

| move | frames | what it does | the game's volume | what strikes (`STRIKES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `migo_nipper` | 47 | the right nipper-limb cocked out to its side ahead of the middle leg (the tell), then sheared across its front from its right to its left, the under-body turning with it | reach 1.25 m, radius 0.42 m, at 0.5 of its height (0.91 m), arc 70..-40, 20 to 25 | `nipperR`, `padR` | 3 cm inside |
| `migo_seize` | 82 | it rears on its hindmost legs, the middle pair lifted and the nipper-limbs spread wide (the tell), then they close together on the prey ahead and hoist it a little | reach 1.05 m, radius 0.55 m, at 0.6 (1.09 m), arc 30..-30, 32 to 38, carried 0.8 m, unblockable | `nipperL`, `nipperR`, `padL`, `padR` | 13 cm inside |
| `migo_clatter` | 34 | the middle pair lifted high out to its sides (the tell), then raked out one after the other, its right then its left, across its front | reach 1.2 m, radius 0.45 m, at 0.5 (0.91 m), arc 60..-60, 22 to 28 | `footL`, `footR`, `shankL`, `shankR` | 15 cm inside |
| `migo_clatter_2` | 73 | (its chain) both nipper-limbs spread wide, a breath late, then clapped in together ahead | reach 1.15 m, radius 0.6 m, at 0.55 (1.0 m), straight ahead, 30 to 35 | `nipperL`, `nipperR`, `padL`, `padR` | 26 cm inside |
| `migo_spore` | 85 | it hunches and its back heaves (the tell, a wet hiss), the right nipper reaches up to the fungoid ridges by its wing's root and plucks a pod, cocks it back at its side and flings it overhand from before it | a bolt (the `pod`), 9 m/s, radius 0.3 m, loosed on 44 | (`nipperR`) | at the bolt's point |
| `migo_buzz` | 102 | it rears a little, half spreads its wings and its ellipsoid trembles, the feelers shaking, while the drone lasts | a call to the mind, sanity 0.35 | (`vocal`) | none |

**Blow changes** (from the proposal on this sheet; the author may overturn any):

1. **(blow change)** the close blows' heights: `migo_nipper` **0.5** of its height (proposed 0.7), `migo_seize` **0.6** (0.9),
   `migo_clatter` **0.5** (0.7), `migo_clatter_2` **0.55** (0.8). Its nipper-limbs root on the under-body at 0.6 m and reach no
   higher than about 1.1 m; at the proposed heights (1.27 m to 1.3 m, the game's cap) no limb could reach the hit sphere.
2. **(blow change)** `migo_spore`: plucked from its back by the right nipper and flung (`by` and `from` `nipperR`; proposed: loosed
   from the back's ridges, `from` `sporeSac`). The game looses a bolt from a fixed point before the body at its aim height, never from
   an anchor, so a pod rising from its back would leave from empty air ahead of it. Its tip reworded ("Its fungoid back heaves with a
   wet hiss; a nipper plucks a pod of pink spores from it and flings it. Step aside."), its German, Spanish and French with it.
3. **(blow change)** `migo_clatter` strikes with the **middle pair's** claws and shins (`by: 'limbs'`): the sheet's "upper articulated
   limbs", read as the middle legs lifted, the nipper-limbs being the chain's.
4. **(blow change)** `migo_seize`: its lunge **0.8 m** (proposed 0.5): with its height lowered it was the Innsmouth hybrid's seize in
   shape (`tests/bossMovesets.test.ts`); now it heaves itself onto the prey as it rears.
5. As proposed: the beam replaced by the buzz (`DONE_BY: { beam: 'roar' }`), the shared blows replaced by its own six; it has left
   `SHARED_STILL`. Its total physical power is 4.0 (`tests/foeMovesetBudgets.ts`; its shared blows had 3.7).

**Where it is struck**: its baked parts (37 capsules) lie on its drawn body on every frame of every clip, raised with it where it flies
(`hoverOf`). **Severed** (`SEVER`): a killing cut may take a wing, a nipper-limb, a middle or hind leg, or the ellipsoid (the
feelers with it).

**Its sounds** (`creatureSounds.ts`, synthesized, no recorded voice): the buzz's set it had, and a sound for each blow: the nipper's
snap, the seize's click of horn locking, the clatter's rattle, the clap's chop, the pod's puff (a wet hiss of the ridges first, its
tell) and the buzz (its drone rising as its tell).

## Invented in the build (to the list above)

5. **The graft**: the third generation's body with the first's wings, at the author's word.
6. **The nippers' shape**: two flat blades on each foreclaw's pad, seven teeth each, their length (17 cm) and their horn colour (the
   tale gives "pairs of saw-toothed nippers projected in opposite directions" from "a central pad", and "horn or hard rubber" for its
   footfalls).
7. **The spore's pluck**: a nipper takes the pod from its back by the wing's root and flings it (the bolt leaves before it).
8. **The flight's beat**: wide and clumsy, the legs drawn up and trailing (the tale gives "clumsy, powerful wings" and no more).
9. **The eldritch light** on the ellipsoid's cords (the tale's heads "changed colour in different ways"): violets, blues and roses that
   melt into one another; the violet is the game's eldritch hue.
10. **Its idle and death**: the feelers twitching each to itself, the ellipsoid turning as if it heard; the legs folding in as a
    crab's as it dies.

## Proof

Photographed in the game (`tools/creature_shots.mjs`, 2026-12-11, from a scratch copy that does not press `h`), the model on the
left, its old sprite on the right:

![four sides and two quarters by moon](mi_go_turn_moon.png)
![the same by the investigator's lantern](mi_go_turn_lantern.png)
![each blow on a frame it strikes, with --volumes: its baked parts (green) and the game's hit sphere (red): nipper 22, seize 35, clatter 24, clatter_2 33, spore 44 (the pod leaving), buzz 60](mi_go_strike.png)
![motion strips from its left: walk (0 to 42); the clatter (0, 8, 14, 18, 22, 25, 28, 33); the spore (0, 12, 20, 26, 36, 40, 44, 60); its death (0, 10, 20, 32, 42, 50, 60, 79)](mi_go_motion.png)

**Look pass**: by moon it reads as a pale, low crab-thing under two great ribbed wings, smaller and paler than its magenta sprite, the
netted ellipsoid plain where a head would be and no face; by the lantern its hide shows pinkish-mauve. The walk clatters three claws
by three, the clatter lifts the middle pair high and rakes, the spore's nipper reaches up to its back and flings, it dies with its
legs folding in under it and its wings slumped.

## What I could not judge

- **Three pairs of legs, not four**: every generation gave six legs. The tale's "several sets of articulated limbs" allows it; the
  sheet's fourth pair (a second middle pair) was not added.
- **Its walk on the hindmost pair only** ("sometimes on the hindmost pair only, using the others to convey large objects") is the
  seize's rear alone; it never walks upright.
- **The ellipsoid's rings**: they are Tripo's netted knots, not "pyramided" rings as such; the eldritch colours pass over them by
  height, wavering.
- **The graft's seam**: the first's wings sit on the third's shoulders, their roots blended into the ellipsoid's flank; close by,
  the join of two hides shows where the paint could not draw them wholly together (since 2026-12-28 each wears its own picture, and the
  body's bright parts are brought toward the pink of the wings).
- **The touches the self-hit gate allows as brief** (two frames at most, 3 cm at most): the right nipper-limb on the middle leg as
  it is lifted to pluck the spore pod and in the seize, the ellipsoid on the left wing's root once in the flight's beat, the hind and
  middle legs passing in the run, a hind leg on its slumped wing in the death.
- **Its far level** is 1,679 triangles, over the budget's 1,150 (Numbers, above).
- **Motion in play**: frame strips and stills only, no played fight and no video; the flight only as the game shows it in Yuggoth.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`mi_go`, `mi_go_wings`, 2048 px a side), on one sheet of 2432 ×
4096: 557 texels to the metre where the baked page had 55. For its eldritch skin it wears `mi_go_eldritch` and `mi_go_wings_eldritch` and
`mi_go_laid_eldritch` over them. The few triangles that no cut could put right, 15 % of its surface, wear a picture sampled anew from the originals' own
colours (`mi_go_laid.jpg`). Cut along the pictures' islands, its three levels have 17,855 / 7,984 / 4,158 triangles (they had 5,000 / 2,499 / 1,679); shape,
bones, clips and hurt shapes are as they were. The file is 1,893 kB (was 632). What no generator made of it, 1 % of its surface, is painted by its painter, at
the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size and no further than this
(`tools/creatures/mends/mi_go.py`): “pinkish things about five feet long; with crustaceous bodies” and “a sort of huge, light-red crab” (The Whisperer in
Darkness): the cords of its head and the upper joints of its legs came duller than its wings, and by a lantern they are what is seen of it first. What is
bright on them is an eighth brighter and as much fuller in its pink; the hollows between the cords, the belly and the claws stay as they are.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Body and wings are two generations of Tripo AI's, each in its own picture; the wings as they came. Its painter has two things left. The first is the nippers,
which were set in by hand and have no picture: a dull horn, darker in the gaps of the teeth, brought to the colours of the claws they sit on. The second is
the eldritch skin, on which the head speaks: every cord keeps the light and shade the generator gave it and takes a violet, a blue or a rose, and the hollows
between are dark. How far the cords are lit is told from those colours (`LIT` in `mi_go_wear.py`); none of the old page's marks is laid (`DROPPED`). The first
skin has no light on it at all, and neither has an eye.
