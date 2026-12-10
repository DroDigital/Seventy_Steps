# The Mi-Go

Phase 11 on paper (2026-12-08; docs/CREATURE_REVIEWS.md §25): its sheet, not built. A standard enemy of Dunwich
(`src/data/entities/greater.ts`, `hover_ranged`, `voice: 'buzz'`, `fliesIn: ['yuggoth']`, resistant to shot, with an eldritch
variant), met in the realm's table (`regions.ts`: weight 1), at the Mill at the Falls (`monumentsWaking.ts`), and in Sentinel Hill
(`dungeonsWaking.ts`: ledge, lookout, stones); it is met again in Vermont, Yuggoth and the Black Wood. Nothing here changes a number in
the game; the moveset below is the one it will be built with (`src/data/foeMovesGreater.ts`, under §10).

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
| its head | "a sort of convoluted ellipsoid, covered with multitudes of very short antennae, where a head would ordinarily be"; "pyramided fleshy rings or knots of thick, ropy stuff covered with feelers"; **no eyes** (the tale gives them none: "They have other, subtler senses") | "an egg-like ridged head" (`eyes: 0`); eldritch sprite prompt wrongly says "glowing violet eyes" | a convoluted, pyramided fleshy ellipsoid bristling with short feelers; **no eyes anywhere**. The head's rings shift colour (`head` lit region); the eldritch page lights those rings and feelers in violet, **never** eyes |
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
by `hoverOf(brain)` so a blade or shot meets the flying body where it is drawn.

**Budget**: standard enemy — 5,000 / 2,500 / 1,150 triangles, one 256 px page (plus one eldritch page lighting the head's colour-changing
rings in violet), at most 64 bones.

**Body plan**: jointed crustacean with two great dorsal wings, on bones of our own (`limbed` + winged skeleton laid on the unrigged
Tripo body, brought with `tripo_body.py --ahead`, **46 bones** in all):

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
Powers are proposals to be verified by `tests/foeAfar.test.ts` and held by `WEIGHS` in `tests/foeMovesetBudgets.ts` at build.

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
