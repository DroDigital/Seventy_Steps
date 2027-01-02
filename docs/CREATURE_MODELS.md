# The adversaries as 3D models

A programme, begun 2026-11-29: every adversary becomes a 3D model, the seven allies last. This file holds the standing
Brief (the author's words, unchanged), then what each phase adds under it: the formats, the measures, the treatments
table, each creature's sheet, the proof. The pipeline is `tools/creatures/`; the game's side is `src/render/models/`.
When the programme is done, the effects rework follows it (docs/FX_FIDELITY.md, the author's brief of 2026-12-20), after the
weight pass (docs/BOSS_WEIGHT.md, done 2026-12-24), and then the rebalance (docs/REBALANCE.md, the author's brief of 2026-12-19); until then a
model's fight is held to today's bands, by the §8 rule.

Contents: [Brief](#brief-holds-for-every-phase) · [Formats](#the-formats-on-paper-phase-1) ·
[Measures](#measures-the-world-and-the-investigator) · [Machinery](#the-machinery-phase-1) ·
[The generator's own picture](#the-generators-own-picture-worn-as-it-was-made-2026-12-28) ·
[Treatments](#treatments-7) · [The ghoul](#the-ghoul) · [Proof](#proof-phase-1) ·
[Foreseen by capsules](#foreseen-by-capsules-a-few-clips-at-a-time-and-chains-kept-apart-2026-12-11) · [What a full Blender adds](#what-a-full-blender-adds-2026-12-02) ·
[Phase 2](#phase-2-the-ghouls-fight-2026-12-02) · [The first message's other parts](#the-message-that-began-it-outside-the-brief-2026-11-29) · [Sources](#sources)

## Where it stands (2026-12-28)

- **The originals are worn unbaked** (2026-12-28, at the author's word: "Please apply the original Tripo textures to all in-game enemies without baking them"): every creature with a generated body wears
  its generator's own pictures, 2048 px each, on their own unwrap; the eight with a mesh built in code are painted anew in matter from those pictures. How, what it costs and what a creature made from now
  on needs: "The generator's own picture, worn as it was made". Page sizes and texel counts written below before that day are the baked pages'.

- **Approved, every one** (2026-12-24): the author, "approve all new models". All 100 creatures, with the seven forms that have a
  body of their own, carry `approved: true`, and the game draws them as their models by default; `?models=off` draws the sprites. (What
  they weigh and cost to load since 2026-12-28: "The generator's own picture, worn as it was made".) What is written below about sprites
  drawn until then was true when it was written.

- **Phase 1 is done and sent**: the machinery, the ghoul's picture and twelve clips, its proof (below). It is on the branch
  `claude/adversaries-3d-models-5p44dj` (pull request #335), not yet on `main`. The game draws sprites; `?models`, `?spawn`
  and `?bestiary` show the model.
- **The author's first look** found the run starting late and the sweep looking like the bite; both are mended, and what now
  stops such faults for every creature is in "What the ghoul's faults taught". Nearest filtering and the light floors stay.
- **Phase 2 is not begun**: the author names each phase in a message (§15). Before it, the author asked that the build use
  their own computer's Blender and its add-ons where that is better: to be measured there on the ghoul's three weak stages
  (the unwrap, 42% of the page used; the mesh at the joints; the weights), keeping every creature made by scripts from this
  repository. What Phase 2 needs is listed in "Phase 1's close".
- **Measured (2026-12-02)**: on the author's machine the page is 61% used for 43% and a folded elbow is followed within 4 mm for
  10, by Blender's own tools and scripts of this repository, none of its add-ons; a joint's lost girth is the shader's.
  Nothing is the default yet and no look was judged in the game: "What a full Blender adds".
- **Decided (2026-12-02)**: the charts' unwrap is the build's default, the spared folds and eased weights are not taken, and a
  fold keeps its girth by dual quaternions in the shader.
- **Phase 2, the ghoul's fight, is done and sent** ("Phase 2: the ghoul's fight", below): its own six attacks and the machinery
  every standard enemy will use (§10), each attack's clip held to the game's volume (§9), its parts struck, wounded and cut
  (§11), and the review tables for Dr Muñoz and the Hound on paper (`docs/CREATURE_REVIEWS.md`).
- **Answered (2026-12-02)**: the moveset, the volumes, the struck and the cut stand; the review tables' choices, the reading of
  0.15 m, a pack's pressure from afar, an ear in the fight and a severed limb's flight were left to me (docs/DECISIONS.md,
  "Phase 2's open questions"; docs/CREATURE_REVIEWS.md, "Decided"); what Phase 2 left undone is done in Phase 3.
- **Phase 3 is begun**: the demo's other standard enemies (§15).
- **Amended (2026-12-03)**: the tale outweighs the sprite every time, and a model need no longer read as its sprite's
  creature at 25 m (§3, §12); the ghoul stays as made. The corpse, begun to its painted frames, is remade to its tale.
- **Measured (2026-12-03)**: nothing passes through its own body on any frame of any clip, by `selfhit.py` (and, for a
  `form`, `formhit.py`), recorded in each file and held by a test; the ghoul's arm through its head was mended by it.
- **Phase 3 is done and sent** ("Proof (Phase 3)", below): the reanimated corpse, the cultist and the Exham troglodyte
  (jointed, on the biped kit), the rat swarm (`swarm`), the Being from Beyond (`soft`) and the moon-bog wraith (`form`),
  each with its own blows (§10), fit to its volumes (§9), struck and cut or parted by its plan (§11), and the treatments a
  model was owed (a failing mind's slips, footfalls heard, dust, wading, rain). Each has its sheet in `creature_models/`.
- **Mended (2026-12-04)**: the rats and the Being read far off ("Proof (Phase 3)", its last paragraph).
- **Phase 4 is done and sent** ("Proof (Phase 4)", below): Dr Muñoz and the Hound, the first horrors drawn as bodies, at a
  horror's budget, their blows staged as decided and fit to their volumes, each blow's performer and origin in the data; a
  horror's acts laid over whatever it plays (its phase, its words, what its arrival bids it do), its halo by phase, and its own
  death on its body. Each has its sheet in `creature_models/`.
- **Answered (2026-12-04)**: the Hound's web-wings stay dark, and a model may stand above its capsule where its frames paint it
  (`model.over`). Harder horrors are welcome, held to fair patterns; the balance system is mine to shape as a soulslike's
  (docs/DECISIONS.md, 2026-12-04). The switch is now a creature at a time: what the author approves (`model.approved`) is drawn as
  its model by default; none is yet.
- **Added (2026-12-04)**: the Hound's dive from the air (`hound_dive`, a blow's `aloft` frames), the author asking for a flying
  attack; its clip and proof are in its sheet. The Mi-Go walk on Earth (`fliesIn`).
- **Phase 5 is built** (2026-12-04): the six choices were left to me under the author's rule, "everything should be highly lore
  accurate, don't invent anything (counts for every entity)" (§3, and docs/DECISIONS.md). Charles le Sorcier is the tale's man, not
  his frames' hooded caster; the Outsider is its tale's thing in the glass, dressed from its frames. Each has its sheet in
  `creature_models/`. The creatures built before were audited by the same rule and rebuilt.
- **Phase 6 is on paper** (2026-12-05): the §9 tables for Keziah Mason with Brown Jenkin (one fight) and for the Black Man, in
  docs/CREATURE_REVIEWS.md. The tale gives Keziah no thrown thing and the Black Man nothing in his hands, so most of their blows are
  proposed replaces; nothing is keyed until the author decides them.
- **Phase 6 is built** (2026-12-05): the author's "go" to all seven. Keziah Mason (bent, 1.44 m, the knife and the bowl in her
  hands), Brown Jenkin (a good-sized rat with a bearded human face and four tiny hands) and the Black Man (tall, lean, dead black,
  his face never moving, a click at each step) as bodies, each blow their tale's or what their bodies plainly can; recalibrated to
  the floor. Each has its sheet in `creature_models/`.
- **Phase 6b is built** (2026-12-06; "Proof (Phase 6b)", below): the twelve jointed and swarming models rebuilt with the headroom
  used, the horrors' pages at 1024 px, follow-through and an uneven beat, the long skirts folding at the knee; the self-hit pass
  shared across the cores. Each sheet's budget, size and page say so; its other pictures still show the model before.
- **Phase 7 is on paper** (2026-12-06, a second session): the §9 tables for the Colour out of Space, the Unnamable, the Voice in the
  Tomb and the Light-Being from Algol, in docs/CREATURE_REVIEWS.md (sections 7 to 10, and "For the author to decide (Phase 7)").
  Nothing is built until the author decides them.
- **Phase 7 is built** (2026-12-06): the author took every recommendation and left the open ones to me (docs/CREATURE_REVIEWS.md,
  "Decided (2026-12-06)"). The Colour (a `form`: no orb, licks of vapour; its shaft and its drawing done from the well, the globules
  cut), the Unnamable (soft, never seen whole: a shimmer, and its eyes, horns, split hoof and clawed hands only as it uses them), the
  Voice in the Tomb (no figure: the slabs, the aperture, the wire and the gases; the hand replaced by the gases) and the Light-Being,
  shown as the Brother of Light (white strands; the bolt cut). Each has its sheet in `creature_models/`; what fell short is in
  docs/DECISIONS.md, "Phase 7 built".
- **Phase 6c, the investigator and the people only** (2026-12-06, asked for): each is one skin on the joints it always had
  (`render/figureSkin.ts`), bending at elbow, knee, ankle and neck; poses, clips and what is held are unchanged. The small lives,
  the mounts and the props stay rigid parts.
- **Amended (2026-12-07, the author)**: "If literally nothing-almost nothing is described in the tale for either aesthetics or
  attacks, movements, etc. you may invent things but only if they are fitting." Where a tale does describe, its words still rule
  (§3). What is invented under this is listed in the creature's sheet under "Invented, fitting", for the author to strike.
- **Phase 9 is on paper** (2026-12-07): Innsmouth, the realm met after Arkham. The Deep One, the hybrid and the Order's priest
  have sheets with their own movesets (docs/creature_models/deep_one.md, innsmouth_hybrid.md, dagon_priest.md); Ephraim Waite (in
  Asenath's body) and the Horror at Martin's Beach are reviewed in docs/CREATURE_REVIEWS.md §13 and §14 and their sheets; settled
  under "Decided (2026-12-07, Phase 9)". Tripo recommended for all five.
- **Phase 9 is built** (2026-12-07): the Deep One, the Innsmouth hybrid and the Order's priest (Tripo HD bodies on Tripo's biped
  rig fitted to our kit, about 5,000 / 2,500 / 1,150 triangles, one page each), Ephraim Waite (Asenath's body, the coat hung as
  cloth, an eldritch page) and the Horror at Martin's Beach (unrigged, our fish skeleton, one eye pressed into the brow, the rope a
  prop). Their sheets hold the build, blows as built, inventions, proof pictures and look passes. Still open for the author's eye:
  the hybrid's far stage is a repaint, the priest's stole is paint and its charm is lowered on its cord rather than let go, the
  Deep One's eyes are round, Ephraim's eye glow is faint at play distance, and the arena's moon turns the priest's sea-green robe
  violet (the lantern shows it true).
- **Phase 10 is on paper** (2026-12-07): Providence reviewed (docs/CREATURE_REVIEWS.md §15–22 and "Decided (2026-12-07, Phase
  10)") and nine sheets written (winged_hybrid, haunter_of_the_dark, terrible_old_man, simon_orne, edward_hutchinson, lilith,
  shunned_house_entity, curwen_pit_thing, joseph_curwen). Built in two parts: 10a (the winged hybrid, the Haunter, the Terrible Old
  Man, Orne, Hutchinson), then 10b (Lilith, the Shunned House entity, the Thing in Curwen's Pits, Curwen).
- **Phase 10a is built** (2026-12-08): the winged hybrid (an unrigged Tripo body on its own bird-and-bat skeleton, on the ground
  but for its swoop), the Terrible Old Man, Simon Orne and Edward Hutchinson (Tripo HD bodies on Tripo's biped rig, coats and cloaks
  as cloth), and the Haunter of the Dark (made in code: a smoking mass, wings of about 8.4 m, its eye alone seen while unseen).
  A hovering body is now struck where it is drawn. Still open for the author's eye: the Haunter leaves no floor stains, its smoke
  edge is hard to see in stills and its wings are thin side-on; the hybrid's feet are not webbed and its head is feathered; the
  Old Man stands 1.8 m, his eyes read only close up and he keeps one carriage through his phases; Hutchinson's lights read cream
  under the cast glow and his beard is long; Orne's satchel is on his right hip.
- **Phase 10b is built** (2026-12-08): Lilith and Joseph Curwen (Tripo HD bodies on Tripo's biped rig; her body without sex, the
  chest pressed flat by hand), the Thing in Curwen's Pits (an unrigged Tripo body on our own skeleton, crouched in a brick well lip
  made by hand) and the Shunned House entity (made in code: a soft body, its elbow of jelly under the floor, wearing a form's
  veils). All four at a horror's budget. A `soft` or `rig` body may now wear a form's veils (`ribbons`, `veil_capsules`,
  `VEIL_PAGE`, `FORM`; `tools/creatures/formveil.py`), drawn from its own rows on their own page with a form's light and mist, and
  held by formhit. Still open for the author's eye: Lilith's glow reads near-white under the moon and does not brighten on her
  wind-ups; Curwen's brow pit does not read at game resolution and his wig blows to white by the lantern; the Pit Thing's painted
  eyes are tiny and it reads deep blue under the moon; the Shunned House entity's veils stand above its sprite's frames, its nitre
  and fungi turn with it, and its elbow reads clear blue under the moon. Providence (Phase 10) is complete.
- **Phase 11 is on paper** (2026-12-08): Dunwich reviewed (docs/CREATURE_REVIEWS.md §§23–28, "Decided (2026-12-08, Phase 11)" and
  "Quotations and sources (Phase 11)") and six sheets written (`martense_degenerate`, `thousand_young`, `mi_go`, `medusa_gorgon`,
  `wilbur_whateley`, `dunwich_horror`; `rat_swarm` is already modelled, Dunwich has no allies). Proposed build in two parts: **11a**
  (`martense_degenerate`, `thousand_young`, `mi_go`—with six bones per wing), then **11b** (`medusa_gorgon`, `wilbur_whateley`,
  `dunwich_horror` as a `colossus` + `soft` from Tripo on a skeleton of our own). The paper checked against the tales (2026-12-10):
  every [NOT FOUND] and [NOT IN THE TALE] mark resolved, a few quotations set to the tales' own spelling; the Dunwich Horror held to the
  horror budget (14,000 / 6,800 / 3,000, one 1024 page) and made from Tripo; Medusa's and Wilbur's cloth columns replaced by hems
  flared in the mesh; each standard enemy given its `SEVER` parts; Martense on Tripo's biped rig.
- **Phase 11's first creature is built** (2026-12-10): the Martense degenerate (a Tripo HD body on Tripo's biped rig, a jaw of
  our own, the right eye blue and the left brown as Tripo painted them), with its eight blows, each blow change marked on its sheet.
  A creature module may now name its own `WAYS` (`build.py`; the Martense's smart unwrap). Still open for the author's eye: its two
  eye colours do not read apart at five metres by moon; its rakes lead with the palm, the talons set by the hand as drawn.
- **Phase 11's second creature is built** (2026-12-11): the Thousand Young (an unrigged Tripo HD body on 38 bones of our own, a jaw
  and four tentacles of four bones), with its seven blows, each blow change marked on its sheet. A quadruped's clips may sink its
  bulk on its legs to keep a planted hoof still (`thousand_young_kit.reachable`). Still open for the author's eye: its feet are
  toed, not cloven. Then (2026-12-11, asked for) its tentacles thickened and the outer pair drawn out, a row of fangs along each lip
  and the slit painted from corner to corner, the six eye-spots made larger and faintly aglow (`thousand_young_grow.py`, `_maw.py`).
- **Phase 11's third creature is built** (2026-12-11): the Mi-Go (an unrigged Tripo HD body on 40 bones of our own, two wings of six
  bones, three pairs of legs; its body the third generation's, **its wings the first's**, grafted at the author's word), toothed nipper
  blades made on its foreclaws, its eldritch page lighting its ellipsoid's knots violet (no eyes), a `fly` clip for Yuggoth
  (`modelPlayer.ts` loops it while it hovers), with its six blows, each blow change marked on its sheet. Still open for the author's
  eye: three pairs of legs, not four; the graft's join between two hides.
- **Phase 11b's first creature is built** (2026-12-11): the Gorgon of Medusa's Coil (a Tripo HD body rigged as a biped, a jaw added,
  73 bones), her ten ropes of hair made in code on chains of their own (`medusa_gorgon_hair.py`: two knotted braids, eight tresses, to
  below her knees, posed along lines, reaching to 2.6 m; the right braid leaves her in `death` and crawls off alone), with her eight
  blows, each blow change marked on her sheet (the portrait's sweep re-staged as her great braid's). Still open for the author's eye:
  her hem bends but does not drape; the eight tresses are one part; the ropes kept apart by staging, not by collision.
  Then (2026-12-11, asked for) her ropes afloat as if in water whenever she is not striking (`FLOAT`, one slow S each, the knots
  turned up, a channel every clip opens and closes on, so every blow starts from it and returns to it), her gown hung as cloth (a
  `DRAPE`, its skirts keyed as she sinks and dies), and her dance's turn danced off the ground so the 0.8 m carry no longer slides
  her feet; her sheet marks each change.
- **Phase 11b's second creature is built** (2026-12-12): Wilbur Whateley (a Tripo HD body on Tripo's biped rig, made again on 6 mm
  voxels to close its handles, a jaw added, 115 bones), his coat cut open front and back, its upper fronts on hinges (buttoned in his
  first phase, flung wide in `phase`) and its skirts hung as cloth (`DRAPE`, overturning the paper's flared hem), ten feelers and the
  trunk made in code on chains (`wilbur_whateley_feelers.py`: put away in his first phase by the `stowed` morph and its hurt shapes
  collapsed, `HIDES`; hanging and stirring in his second), the book in his left hand; every carried clip made for each phase
  (`<clip>@k`, `modelStages.ts`), with his nine blows, each blow change marked on his sheet (the bleat re-staged as the resonant roar).
  Still open for the author's eye: ten feelers for a score; his trousers and boots kept in his second phase; his death's touches (the
  self-hit pass is advisory there).
- **Phase 11b's third creature is built, and Phase 11 with it** (2026-12-13): the Dunwich Horror (a Tripo HD body, unrigged, on 189
  bones of our own; `colossus` + `soft`): the grey egg of ropes in blue and purple rings, eyes all over it, the red-eyed chinless half
  face on top; two dozen legs of four bones that half shut as they lift and tread out wide, and twelve trunks of seven along its
  flanks with round mouths that open and shut each in its own time, all made in code (`dunwich_horror_limbs.py`); its legs creep in
  waves, its trunks toss and its maws work in every clip. Unseen it is not drawn, but leaves its fan-lined tar prints, its swath and
  its tread; dusted it comes and goes by the dither; dying it is seen whole and splits into its ropes. Before it, the rules were
  raised for every creature (256 bones for a horror, a bone's own swell, sixteen morphs, 64 parts, an unseen body's traces:
  docs/DECISIONS.md). Its nine blows, two of them replaced from the kit (`dunwich_foetor`, `dunwich_suck`) and two re-staged, each
  change marked on its sheet. Still open for the author's eye: its stoop brings the half face to 3.4 m, not within a blade's reach;
  its death's touches (advisory). Fixed after (2026-12-13): a limb drawn out is struck whole (a capsule ending on a joint follows that
  joint: `hurt_bake.mjs`, for every model), its two acts carry their own life and `phase` reads at the fight's distance, and its page
  is toned as the tale's grey jelly, not the pale blue the moon made of it.
- **Phase 12 is built** (2026-12-14): the Whisperer in Akeley's Chair in two Tripo bodies, unrigged on skeletons of our own: the man
  in the chair, held at its post (`posted`), the head and the pointing arm turning within an arc; and the thing under the gown for a
  fractured mind, the first body's face and hands clamped on it, its wings opening at its fall. Its six blows, acts and fall; both
  falls leave the chair, gown, face, hands and table. Raised for every creature with it: a death may leave parts, a body held at its
  post, a volley's place on the body, a variant's own asset (§8, §9, §13). Sheet `docs/creature_models/whisperer.md`. Still open for
  the author's eye: the second body by moon (its pink shows by lantern only); its deaths' touches (advisory).
- **Phase 12 was on paper** (2026-12-14): Vermont reviewed (docs/CREATURE_REVIEWS.md, "Phase 12 on paper: Vermont", §29 and "For the
  author to decide (Phase 12)") and one sheet written (`whisperer`); every other creature met in Vermont is already a model, and it has
  no allies. The rule of two bodies a boss is in §13. Nothing is built until the author decides.
- **Phase 18a is built** (2026-12-22): Yuggoth, part 1, two standard enemies at the standard budget (5,000 / 2,500 / 1,150
  triangles, 256 px page), each with its own moveset (decision 4): `venusian_man_lizard` (Tripo HD `a3`, rigged by Tripo as every
  biped is; its stump `p1` and its snout `p1` joined to it as one skin, one tentacle `p1` dressed on four chains, the sword `p2`,
  the dart tube and the pouch `p1`, 62 bones, 17 clips, `eryx_*`) and `yekubian` (Tripo HD `a2`, unrigged, bent in an L on our own
  104-bone skeleton; one arm `p2` set four times, one leg `p2` twelve times, the comb and the box `p1`, its spikes the
  man-lizard’s tentacle; seven morphs, 17 clips, `yekub_*`), each `check.py` clean and photographed by moon, by lantern and in the
  open world. No power was changed.
- **Phase 18b is built** (2026-12-22): Yuggoth, part 2, `rhan_tegoth` (17,000 / 8,200 / 3,500 triangles, 1024 px page) and the ivory
  throne of his hall (`src/render/ivoryThrone.ts`, in code). His torso, head, limb `p1` set six times, claw `p1` six times, lock
  eight times, tuft and hide are Tripo HD parts made alone, unrigged, on our own 107-bone skeleton; each of the 702 hairs of his coat
  is a filament of the one tuft; ten morphs, 32 clips, `rhan_*`; `check.py` clean, photographed by moon, by lantern and in his
  hall. No damage was changed.
- **Phase 18c is built** (2026-12-23): Yuggoth, part 3, `hastur` (17,100 / 8,700 / 3,700 triangles, 1024 px page). His robe with its
  hood, strip `p2` laid twenty-four times and again inside the mantle, sleeve `p2` and hand `p3` twice, face `p2` and clasp `p1`
  are Tripo HD parts made alone, unrigged, on our own 237-bone skeleton; six morphs, 50 clips in three phases, `hastur_*`; `check.py`
  clean, photographed by moon, by lantern and on his stage. No damage was changed. **Phase 18 is complete.**
- **Phase 19a is built** (2026-12-23): Beyond the Gate, part 1, `zkauba` in two bodies. In his costume (15,100 / 7,200 / 3,700
  triangles, 73 bones, 20 clips) and `zkauba_eldritch`, out of it (16,700 / 8,100 / 4,000, 75 bones, 19 clips), 1024 px page each,
  and in both the clock he goes into. Thirteen Tripo HD parts made alone, unrigged, on our own skeletons; `zkauba_*`; `check.py`
  clean, photographed by moon, by lantern and on the Terraces of Yaddith. No damage was changed.
- **Phase 19b is built** (2026-12-24): Beyond the Gate, part 2, `zann_window_thing`, the window with the dark in it, and Erich Zann
  brought to its sill at half its strength (16,080 / 7,516 / 3,544 triangles, 1024 px page, 128 bones, 33 clips). Nine Tripo HD
  parts made alone, unrigged, on our own skeleton; `zann_*`. The game learned an opening with a real depth behind it. `check.py` clean,
  photographed by moon, by lantern and in the garret. No damage was changed; its health is 5000, not 5500.
- **Phase 19c is built** (2026-12-24): Beyond the Gate, part 3, `umr_at_tawil`, one cloth with nobody in it and the sphere in
  its folds, that wakes at 60% and is let go at 25% (16,835 / 7,999 / 3,493 triangles, 1024 px page and a second his face is
  seen on, 122 bones, 46 clips in three phases). Four Tripo HD parts made alone, unrigged, on our own skeleton; `umr_*`. The
  game learned a light carried in a thing, cloth that closes over a cut, and a morph that turns the skin's light with it.
  `check.py` clean, photographed by moon, by lantern and over the void. No health or damage was changed; his fight is longer
  (docs/DECISIONS.md). **Phase 19 is complete.**
- **Two remodelled, and eighteen pages given back their own textures** (2026-12-24, at the author's word): the Yithian and the Dunwich Horror built anew of
  pieces Tripo made (their sheets, “The remodel”), and eighteen more models wearing the textures Tripo made for them (§6, “Tripo's own textures”;
  `tools/creatures/repaint.py`; docs/DECISIONS.md, the same day, which names them). Fifty-seven more were repainted so and put back the same day: their
  highlights had been lost. The other sixteen were never changed: thirteen made in code, the high priest's two, which wore Tripo's already, and Cthulhu.
- **Phase 16d is built** (2026-12-22): the Dreamlands, part 4, the last two horrors of Phase 16, at the horror's budget
  (14,000 / 6,800 / 3,000 triangles, 1024 px page): `bokrug` (Tripo HD `a3`, unrigged, its muzzle widened, its head and tail
  grown and its own sail cut away; the fin `p1` and four fronds of the lake-weed `p1` Tripo parts of their own; our own 79
  bones, four morphs, a second page he wakes to, 32 clips, `bokrug_*`) and `great_ones` (Tripo HD `a1` on the joints of
  Tripo's biped rig, the feet of `a2`, the face of Ngranek `head-p2` in place of its own, the crown, the halo and the mantle
  `p1`; 131 bones, five morphs, 33 clips, `greatones_*`), each `check.py` clean. The Great One's stamp and reap are brought to
  its limbs (decision 8); both stand above their floors as they were (decision 10). Raised for every creature with it: a page
  cut where its maker says (`charted`, `STRETCH`, §12), eyelids, lips and fingers as kits, shells cut and sewn, what gathers in
  the air and over the sky as a blow winds up, and a look that leaves the eyes (docs/MAP.md). Sheets
  `docs/creature_models/bokrug.md` and `great_ones.md`. Still open for the author's eye: docs/DECISIONS.md, "Phase 16d".
- **Phase 16c is built** (2026-12-22): the Dreamlands, part 3, two named horrors as three models at the horror's budget
  (14,000 / 6,800 / 3,000 triangles, 1024 px page): `hypnos` (Tripo HD `a1` on the joints of Tripo's biped rig, its head `p2`
  and its poppy `p1` Tripo parts of their own; the hands Tripo's, on a finer grid, the lips opened, the poppies laid as a
  crown; 106 bones, nine morphs, a second page his hair and beard whiten to, 39 clips, `hypnos_*`); `high_priest` (Tripo HD
  `a1`, unrigged, its one shell cut into five garments hung as cloth, the flute `p1`, 111 bones, 20 clips) and its second
  body `high_priest_eldritch` (the bulk and paws of Tripo HD `a4` under the first body's own silk and mask, the lamp `p2`, 66
  bones, ten morphs, 32 clips; `priest_*`), each `check.py` clean. Both are raised to their floors (decision 10). Raised for
  every creature with it: a second page a morph turns the skin to, a death that sets into stone, a light a creature carries,
  a phase that `settles`, what a walking horror sheds left where it stood (§8, docs/PHASE_CHANGES.md), and a self-hit pass
  many times quicker (§12). Sheets `docs/creature_models/hypnos.md` and `high_priest.md`. Still open for the author's eye:
  docs/DECISIONS.md, "Phase 16c".
- **Phase 16b is built** (2026-12-22): the Dreamlands, part 2, at the standard budget (5,000 / 2,500 / 1,150 triangles, 256 px
  page), each with its own moveset (decision 5): `wamp` (a Tripo HD toad's trunk `a3` and one webbed leg `p2` laid eight times, our
  own 56-bone skeleton, 18 clips, `wamp_*`), `gnorri` (Tripo HD `a1`, its beard and its forearms' fans Tripo parts of their own,
  its mouth opened in code, 55 bones, three morphs, 19 clips, `gnorri_*`), `being_of_ib` (Tripo HD `a2`, the ears of `a3` and the
  platter `p1`, 53 bones, 13 morphs, 19 clips, `ib_*`), `gug` (Tripo HD `a2`, the split head `p3` and one clawed forearm `p1` laid
  four times, 66 bones, 16 clips, `gug_*`), `dhole`, shown as "Bhole" (Tripo HD `a3` laid along one line, 30 bones and no joint, 16
  morphs, 17 clips, `dhole_*`) and `shantak` (Tripo HD `a1`, its wings grown to 7.1 m, 60 bones, 20 clips, hung 1.95 m under its
  2.5 m hover, `shantak_*`), all unrigged by Tripo and each `check.py` clean. All twelve of Phase 16's standard bodies were
  photographed by moon in the running game: the moon-beast was repaired, and every living flyer, which 16a's last change had made
  invisible, is drawn again. No power was changed; what the author may want to raise is in docs/DECISIONS.md ("How hard they press,
  measured").
- **Phase 16a is built** (2026-12-21): the Dreamlands, part 1, at the standard budget (5,000 / 2,500 / 1,150 triangles, 256 px
  page), each with its own moveset (decision 5): `ghast` (Tripo HD `a4`, unrigged, a hopper on the tale's kangaroo legs, our own
  22-bone skeleton, 18 clips, `ghast_*`), `zoog` (Tripo HD `a1`, unrigged, its tail cut in code, our own 23-bone skeleton, 19 clips,
  `zoog_*`), `night_gaunt` (Tripo HD `a2`, unrigged, our own 40-bone skeleton with horn, wing and tail bones, 18 clips, `gaunt_*`;
  it hangs 1.6 m under its 2.5 m hover), `moon_beast` (Tripo HD `a2`, unrigged, its eye mounds pared in code, the Tripo feelers on
  seven bones, our own 32-bone skeleton, five morphs, 18 clips, `moonbeast_*`), `man_of_leng` (Tripo HD `a4` rigged biped, 47
  bones, 19 clips, the robe's cloth, the spear and torch Tripo parts, `leng_*`) and `cat_from_saturn` (Tripo HD `a3`, unrigged, the
  head turned back to the front in code, our own 32-bone skeleton, 18 clips, `saturn_*`), each `check.py` clean; the gate's brief
  touch may now lie 7.5 cm deep (docs/DECISIONS.md). Its proofs are `check.py` drawings; the six were seen by moon in the game with
  Phase 16b.
- **[Phase 16 is on paper](CREATURE_REVIEWS.md#phase-16-decisions)** (2026-12-21). The Dreamlands follow K’n-yan in the
  order of play (`regions.ts`, the balance ring). Sixteen sheets cover twelve standard enemies and four horrors, the High
  Priest with two bodies. The attack tables (§§62–65) include every link and the summon. Eleven decisions are with the
  author. All sixteen still use their existing sprites and moves.
- **Phase 17a is built** (2026-12-22): the star-spawn, at the standard budget raised for its eight arms (6,280 / 2,800 / 1,400
  triangles, 256 px page): `star_spawn` (Tripo HD `a2`, unrigged, and one Tripo arm laid eight times as one skin with it, our own
  108-bone skeleton whose arms are posed as curves of their own length, 18 clips, nine morphs, `spawn_*`), `check.py` clean, seen by
  moon and by lantern in the running game. It rises to its whole height once, when it first makes you out; the arm it pours into the
  paving comes up at your feet in its own skin; what is cut from it falls limp and crawls home; and it squeezes through doorways lower
  than itself, as an octopus does (docs/DECISIONS.md).
- **Phase 17b is built** (2026-12-22): Ghatanothoa, at the horror budget raised for its seventeen limbs (20,202 / 9,500 / 3,999
  triangles, 1024 px page): `ghatanothoa` (Tripo HD `a2`, unrigged, one Tripo tentacle laid sixteen times and one Tripo trunk as one
  skin with it, our own 173-bone skeleton, 31 clips, `ghatan_*`), `check.py` clean, seen by moon and by lantern in the running game. Its
  scene opens on black and it comes up out of the floor of itself, blind, and opens its eyes one after another; from half its life its
  trunk stands reared and its four front arms are down through the floor, two of which come up under you in their own skin; and it bows to
  a blade at the pace so much flesh would fall. It is recalibrated (docs/DECISIONS.md). At the author’s word his gaze and his hall were made
  anew with him: his sheet’s last sections.
- **Phase 17c is built** (2026-12-23): Cthulhu, at the colossus budget raised for his feelers, claws, wings and weed (34,000 / 20,000 /
  14,000 triangles, one 2048 px page): `cthulhu` (Tripo HD `a5`, made from a turnaround of a concept picture the author liked, unrigged;
  twelve feelers, his weed and his barnacles made here; his wings read off a picture; our own 244-bone skeleton, 56 clips, `cthulhu_*`),
  seen by moon and by lantern in the running game. One may walk in under him; he gropes up out of his court, a claw first; his wings
  open at 66%, and two star-spawn come out from between his feet; at 33% he goes down through the court to his trunk; and the *Alert*
  bursts him. He is recalibrated (docs/DECISIONS.md).
- **[Phase 21 is on paper](CREATURE_REVIEWS.md#phase-21-decisions)** (2026-12-24). The allies, last in the roadmap. Six
  sheets cover Nodens, his tritons, the cats of Ulthar, Pickman, Nasht and Kaman-Thah, and the Yithian archivist
  (§§83–88); the Brother of Light is a model since Phase 7. It was reviewed beside Phases 19 and 20, on a branch of its
  own, and says what each must not be taken for among the models made and in hand. The author has adopted all
  twelve decisions as written (2026-12-24). It is built in four groups (decision 12), all four of them built.
- **Phase 21a is built** (2026-12-24): `nodens`, at the horror budget (16,100 / 7,540 / 3,340 triangles, 1024 px page; four Tripo HD
  pieces, unrigged: the god, a scallop’s valve laid again along its own ribs, one dolphin laid twice, one lock laid twelve times; our own
  100-bone skeleton, 18 clips, `nodens_*`), riding a hand above the ground with gold flames in his hair and no trident; and `tritons`, a
  standard enemy’s (5,000 / 2,500 / 1,150, 256 px; the man and tail, and the conch; 55 bones, 18 clips, `tritons_*`). One solver and one
  water for both (`swim_*`), and both in Tripo’s own textures, baked. Their sixteen blows are in `src/data/allyMoves.ts`. Seen by moon
  and by lantern in the running game.
- **Phase 21b is built** (2026-12-24): `cats_of_ulthar`, one cat, the old general, and `pickman`, each a standard enemy’s (5,000 /
  2,500 / 1,150 triangles, 256 px; 41 and 51 bones, 18 clips each; one Tripo HD body each, unrigged, and Pickman’s javelin the
  men of Leng’s iron), in Tripo’s own textures with every highlight kept. Their sixteen blows are in `src/data/allyMoves.ts`; the
  clan that answers the general and the javelins of Pickman’s ghouls have looks of their own on marked ground. Seen by moon and
  by lantern in the running game.
- **Phase 21c is built** (2026-12-24): `nasht_kaman_thah`, the two priests on one body, a standard enemy’s (4,996 /
  2,496 / 1,148 triangles, 256 px; 108 bones, 15 clips). Two Tripo HD men and two takes of a crown, unrigged, in Tripo’s
  own textures with every highlight kept. Two men are two skeletons in one file, each solved by himself, and their robes
  hang as cloth in the game. Their five blows are in `src/data/allyMoves.ts`. Seen by moon and by lantern in the running
  game.
- **Phase 21d is built** (2026-12-24), and with it Phase 21: `yithian_archivist`, the remodelled Yithian’s own body, page and
  budget (91 bones, 18 clips; no file of the Yithian’s changed) with no weapon and a scholar’s things: three satchels, a cased
  book in his nipper, a pen, and the machine with its round mirror. They are cut from Tripo pieces made for other creatures,
  for the account’s credits had run out. His seven blows are in `src/data/allyMoves.ts`, and what his mirror throws has a shape
  of its own. Seen by moon and by lantern in the running game.
- **The weight pass is done** (2026-12-24, [docs/BOSS_WEIGHT.md](BOSS_WEIGHT.md)): the 28 bodies of 3 m or more with a mass in them
  gather, fall, travel, stop and turn by their size; each place their weight comes down is found, felt, heard and seen; and each sounds
  its own movements. Every such body made later is held to it (`tests/bossWeight.test.ts`), and its sheet says how it is heard.
- **[Phase 17 is on paper](CREATURE_REVIEWS.md#phase-17-decisions)** (2026-12-21). Mu and R’lyeh follow the Dreamlands in the
  order of play, reviewed beside Phase 16 on a branch of their own. Three sheets cover the star-spawn, Ghatanothoa and
  Cthulhu, each read from pictures by thirty artists or more, and Cthulhu’s from Lovecraft’s own two drawings as well. The
  attack tables (§§67–68) include every link. The author has adopted all thirteen decisions as written. It is built in three
  groups (decision 13), all built: 17a, the star-spawn, 17b, Ghatanothoa, and 17c, Cthulhu.
- **Phase 15d is built** (2026-12-21): the Black Ziggurat's twins at the horror budget raised for their chains (19,000 / 9,000 / 3,600
  triangles, 1024 px page), redrawn at the author's word from the references they chose (§6): `nug` (Tripo HD `a3`, unrigged, a
  headless pale mass on clawed forelimbs and hooves with a vertical maw, our own 95-bone skeleton, six crown feelers, two eye stalks
  and four hung tentacles each dressed in a part generated on its own, 20 clips, `nug_*`) and `yeb` (Tripo HD `a2`, unrigged, a
  floating black pod of two ridged plates over a red cleft and one eye, 85 bones, four supports and two lashes, a trunk and six
  whips each dressed in a part of its own, 19 clips, `yeb_*`), each `check.py` clean. The pair was measured as one fight and no
  number changed (docs/DECISIONS.md). Phase 15 is built.
- **[Phase 19 is on paper](CREATURE_REVIEWS.md#phase-19-decisions)** (2026-12-23). Beyond the Gate follows Yuggoth in the
  order of play. All its standard enemies are models already. Three sheets cover its horrors: Zkauba the Wizard, the Thing
  Beyond Erich Zann’s Window and ’Umr at-Tawil. The attack tables (§§73–75) include every link, and the proposed blows were
  fought with in a scratch copy of the game. Its fourteen decisions were accepted as written the same day, and all three
  groups are built: 19a (Zkauba, both bodies and the clock), 19b (the window and Erich Zann) and 19c (’Umr at-Tawil).
- **[Phase 18 is on paper](CREATURE_REVIEWS.md#phase-18-decisions)** (2026-12-22). Yuggoth follows Mu and R’lyeh in the order
  of play, and was reviewed beside Phases 16 and 17 on a branch of its own. Four sheets cover the Venusian man-lizard, the
  Yekubian, Rhan-Tegoth and Hastur. The attack tables (§§71–72) include every link, and the proposed blows were fought with
  in a scratch copy of the game. Its thirteen decisions were accepted as written the same day, and Phase 18a followed.
- **[Phase 20 is on paper](CREATURE_REVIEWS.md#phase-20-decisions)** (2026-12-23). The outer realms, the six of the Outer Dark,
  end the journey. All their standard enemies are models already. Seven sheets cover the Other Gods, Shub-Niggurath, the Ancient
  Ones, the Daemon Pipers, Yog-Sothoth, Azathoth and Nyarlathotep. The attack tables (§§76–82) include every link and the blows
  Nyarlathotep borrows, and the proposed blows were fought with in a scratch copy of the game. All fifteen decisions were accepted as written (2026-12-23). 20a is built: the Other Gods, and the shapes in the dark. 20b is built: Shub-Niggurath (2026-12-24). 20c is built: the Ancient Ones, with the eight who keep time behind, and the Daemon Pipers (2026-12-24). 20d is built: Yog-Sothoth, and Azathoth with his court (2026-12-24). 20e is built: Nyarlathotep, as the Pharaoh and as the Crawling Chaos (2026-12-24): the phase is done. The game drew their sprites until the author approved the models (2026-12-24).
- **Phase 15c is built** (2026-12-18, redrawn the same day from the reference synthesis, §6): K’n-yan, the two gods, at the horror
  budget (14,000 / 7,000 / 3,000 triangles, 1024 px page): `yig` (a winged serpent-man on a coil, the author's override of review
  decision 5: the Tripo HD torso part `p1` and the a4's wings joined in one distance field to a coil built in code, 37 bones, 21
  clips, the wings and claws moving through every clip, `yig_*`) and `tsathoggua` (Tripo HD `a3`, unrigged, the tail cut, the bat ears
  a part of their own on bones of their own, our own 36-bone seated skeleton, the mouth cut and the eight-bone tongue stowed in it, 23
  clips, `tsath_*`), each `check.py` clean, its summons those of 15b. 15d waits.
- **Phase 15b is built** (2026-12-18): K’n-yan and N’kai, part 2: `gyaa_yothn` (Tripo HD `a3`, unrigged, our own 22-bone
  four-legged skeleton, 17 clips, `gyaa_*`), `beast_in_the_cave` (Tripo HD `a2` rigged biped, 29 bones, 17 clips, `cave_*`,
  `MODEL_TONE_SHARE` 0.2), both at the standard budget; `child_of_yig` (one code-built rattler, 1,200 / 600 / 280 triangles, drawn
  four times as the swarm, `brood_prick`, `MODEL_TONE_SHARE` 0.24) and `formless_spawn` (the temporary four-lobed surface, code-built
  soft body, 4,200 / 2,300 / 1,100 triangles, `nkai_*`). `check.py` clean for all four; the Gyaa-yothn and Spawn field notes wait
  on the author's review of the bodies. 15c–15d wait.
- **Phase 15a is built** (2026-12-18): K’n-yan, part 1, standard budget (5,000 / 2,500 / 1,150 triangles, 256 px page) each:
  `serpent_man` (Tripo HD `a4` rigged biped, 32 bones, 16 clips, `MODEL_TONE_SHARE` 0.14) and its eldritch variant's own asset
  `serpent_man_eldritch` (then a hooded coil built in code; made anew on 2026-12-24, 46 bones, 16 clips),
  one moveset `valusia_*` keyed on both; `kn_yan_dweller` (Tripo HD rigged biped, 46 bones, 17 clips, drape robe, the short sword
  its own part, `tsathian_*` with the fade a link); `ym_bhi` (Tripo HD rigged biped, 29 bones, 16 clips, `bhi_*`). `check.py`
  clean for all four; sheets `docs/creature_models/{serpent_man,kn_yan_dweller,ym_bhi}.md`.
- **[Phase 15 is on paper](CREATURE_REVIEWS.md#phase-15-decisions)** (2026-12-17). K’n-yan and N’kai follow Pnakotus in journey
  order. The eleven sheets cover seven standard enemies, both Serpent Man bodies included, and four horrors. The attack
  tables (§§46–49) include every link, Yig’s summon and a joint review of Nug and Yeb at the Black Ziggurat. Eight decisions
  are with the author. All eleven still use their existing sprites and moves.
- **Phase 14b is built, and Phase 14 (Pnakotus adversaries) with it** (2026-12-17; `yithian_archivist` held for allies last per §15):
  - `flying_polyp` (`2.520 m` / `2.44 m` built, `5,000 / 2,498 / 1,150` tris, `73` bones, `256 px` body + `256 px` subdued `formveil` page, `17`
    clips, eyeless/wingless half-polypous core + 5 circular basal suction pads + 8 `SCALES`-extruded tendrils + `unseen` shimmer, `EYE_LIGHTS = null`,
    `footless`, §10 moveset of 6 attacks at `3.70` physical power in `src/data/foeMovesGreater.ts`, leaves `SHARED_STILL`, hurt shape `39` solid
    capsules with `0` veil capsules, `idleMaxXZ = 0.711 m`, `check.py` = `clean`) and **`flying_polyp_boss`** via §13 `bossVariant.model.asset`
    (`5.840 m` / `5.66 m` built `<= 5.84 m` vault ceiling, `14,000 / 6,800 / 3,000` tris, `101` bones, `1024 px` body at `70` px/m + `256 px`
    subdued `formveil` page, `4` coalesced asymmetric fluted Swarm lobes voxel-fused around the spire, `19` clips incl. `phase`/`arrive`, `14`
    tendrils, §9 `tight: true` reshapes in `src/data/bossMovesDream.ts`, hurt shape `65` solid capsules with `0` veil capsules, `nearest part
    0.67 m`, `check.py` = `clean` / `0.0 cm` self-hit across all clips incl. `polyp_lash`; sheet `docs/creature_models/flying_polyp.md`).
  - `colossus_pyramids` (`14.000 m` / `13.68 m` built, `14,600 / 7,200 / 3,400` tris, `65` bones, `1024 px` page `33` px/m, `22` clips incl.
    `stoop`, `phase`, `arrive`, and all 9 `colossus_*` blows; archaic crouching sandstone/haired Sphinx torso/head with smooth sunken eye/mouth
    shading + twin custom graduated 5-headed hippo-sized forepaws (`0.62 / 0.84 / 1.04 / 1.04 / 0.74` digit ratio, 60 ivory fangs, 20 twin
    parallel `SCALES` tentacles omitted from hurt capsules) grounded inward at `X = ±2.28 m, Z = +3.30 m`, `EYE_LIGHTS = null`,
    `MODEL_TONE_SHARE = 0.25`, `LEG = /^(shin|foot|paw)/` in `src/systems/stance.ts`, §9 `tight: true` reshapes + `colossus_dunes` `ring: [0, 9]`
    in `src/data/bossMovesDream.ts`, `RECALIBRATED`, `40` hurt capsules with `footL`/`footR` last, `check.py` = `clean` / `0.0 cm` self-hit,
    `colossusStance.test.ts` `27/27`, `bossBot` + `balance` `82.26 s` / `0.634` lives; sheet `docs/creature_models/colossus_pyramids.md`).
- **Phase 14a is built** (2026-12-17): Pnakotus, part 1 — the Nameless City Reptile, the Hybrid Mummy, and the Great Race Yithian (all three
  standard-enemy 5,000 / 2,500 / 1,150 triangles, 256 px page, unrigged Tripo HD + skeletons of our own; Phase 14b `flying_polyp`,
  `flying_polyp_boss`, `colossus_pyramids` built in Phase 14b above, `yithian_archivist` held for allies last per §15):
  - `nameless_city_reptile` (0.990 m height / 0.540 m radius, `43` bones, `CADENCE = 2.8`, towering horned brow + hinged alligator jaw,
    delicate 5-fingered forehands with `SCALES` sandstone `shard` prop in `handR`, surface-contoured cream/plum royal strips under `CLOTH`
    draping flush + gold/lapis medallions, `EYE_LIGHTS = null`, `MODEL_TONE_SHARE = 0.26`, §10 moveset of 8 attacks at 5.35 power in
    `src/data/foeMovesLesser.ts` with new `'sandstone'` shot form, leaves `SHARED_STILL`, sheet
    `docs/creature_models/nameless_city_reptile.md`).
  - `hybrid_mummy` (1.980 m, `39` bones, broadened wrapped human brute trunk + pitch-stitched crocodile skull & hinged jaw, `SCALES` clay
    canopic `urn` prop in `handR`, 4 gravity-hung vertical linen strips under `CLOTH`, `EYE_LIGHTS = null`, `MODEL_TONE_SHARE = 0.25`,
    `C('dust')` chip dismemberment enabled via `GORE_FX.chipDrop` in `src/render/models/modelPieces.ts`, §10 moveset of 7 attacks at 4.10 power
    in `src/data/foeMovesLesser.ts` with new `'canopic'` shot form, leaves `SHARED_STILL`, sheet `docs/creature_models/hybrid_mummy.md`).
  - `yithian` (3.230 m, `57` bones, `soft` with `FEET.cone = null` and 5 elastic morphs incl. quadrature `ripple`/`ripple2` & slumped `deflate`,
    broad `1.72 m` ringed cone enriched from Tripo HD donor + flared wet grey base + strictly all 4 canonical apex members [2 foot-thick
    S-curved claw stalks with heavy crab pincers, 4 recessed manifold dull-crimson trumpets, irregular 3-eyed parchment-ochre cranium with 4
    fluted blossom cups & 8 heavier sea-green tendrils] + enlarged brass/iron camera weapon in `clawR`, `CLOSED = ()` preserving all 9 parts
    across LOD 0/1/2, `EYE_LIGHTS = null`, `MODEL_TONE_SHARE = 0.24`, §10 moveset of 7 attacks at 4.10 power in
    `src/data/foeMovesGreater.ts` keeping `'helix'`, leaves `SHARED_STILL`, sheet `docs/creature_models/yithian.md`).
- **Phase 14 is decided** (2026-12-17): Pnakotus reviewed (`docs/CREATURE_REVIEWS.md`, "Phase 14 on paper: Pnakotus", §§34–38 and "Decided
  (2026-12-17, Phase 14)") with `"go as recommended"` adopting all 10 proposals (`14a` standard trio first, then `14b` horrors & colossus;
  `yithian_archivist` held for allies last per §15).
- **Phase 13b is built, and Phase 13 (Mountains of Madness) with it** (2026-12-17): the standard Shoggoth (`shoggoth.s7m`, 2.94 m,
  5,000 / 2,500 / 1,150 tris, 256 px page, 62 bones, 6 gradually extruding pseudopods + 16 3D blinking/unforming eye-pustules +
  concealed `mawThroat` via `SCALES`, 6 morphs, 17 clips) and Elder Shoggoth (`shoggoth_boss.s7m`, 6.30 m via §13 `bossVariant.model.asset`,
  14,000 / 6,800 / 3,000 tris, 1024 px page, 117 bones, 12 gradually extruding pseudopods + 24 3D eye-pustules + concealed `mawThroat`,
  7 morphs incl. `train`, 20 clips incl. `phase`), both from Tripo HD bubble-cores (`0.4 cm` / `0.6 cm` max rigid self-hit and `0.0 cm`
  soft across all clips, `check.py` clean; `MODEL_TONE_SHARE.shoggoth = 0.16` demo-gated). Standard §10 moveset of 6 opening blows / 7
  attacks at 5.45 power in `src/data/foeMovesGreater.ts` (new `'blister'` shot form, leaves `SHARED_STILL`); Elder Shoggoth §9 reshapes
  (`tight: true` on `shoggoth_eyes`, `shoggoth_pseudopods`, `shoggoth_crush`) and `by`/`from` in `src/data/bossMovesDream.ts`;
  `mergeStoryTables` added in `src/data/lang/story/table.ts` for dual standard+boss translation merging. Sheet:
  `docs/creature_models/shoggoth.md`. Still open for the author's eye: Elder Shoggoth's `front`/`back` arena turns have a foreground
  column nearby (`q34`/`left`/`right`/`q34b` unobstructed).
- **Phase 13a is built** (2026-12-16): Mountains of Madness, part 1 — the Albino Penguin, the Gnoph-keh, and the Elder Thing (all three
  standard-enemy 5,000 / 2,500 / 1,150 triangles, 256 px page, unrigged Tripo HD + skeletons of our own; Phase 13b `shoggoth` /
  `shoggoth_boss` not yet started):
  - `albino_penguin` (1.805 m, 24 bones, `attacks: []` kept, atrophied pale eye-slits with `EYE_LIGHTS.albino_penguin = null`,
    `MODEL_TONE_SHARE = 0.22`, `OWN_STEP` webbed footfalls in `src/data/creatureSteps.ts`, sheet `docs/creature_models/albino_penguin.md`).
  - `gnoph_keh` (1.955 m, `over: 0.15`, 44 bones, six-limbed with code-grafted single curved snout horn and muscular shaggy middle
    rib-limbs, shifting 4/6/2-limb gaits across `walk`/`run`/`gnoph_rush`/`gnoph_sweep`/`gnoph_howl`, weathered hoar-grey fur with
    `EYE_LIGHTS.gnoph_keh = null` and `MODEL_TONE_SHARE = 0.24`, §10 moveset of 8 attacks at 5.35 power in `src/data/foeMovesLesser.ts`
    with new `'ice'` shard shot form, leaves `SHARED_STILL`, sheet `docs/creature_models/gnoph_keh.md`).
  - `elder_thing` (2.38 m, `over: 0.25`, 78 bones, strict 72° 5-fold symmetry over Tripo HD organic leather texture donor, five folding
    serrated wings of 5 bones each = 25 wing bones, five branching crinoid arms, horizontal ochre starfish crown with desaturated prismatic
    cilia, glossy dark-red eye globes with no glow, five dark sea-green lower starfish paddles in a pentagram stride, five-sided metallic
    molecular-disturbance emitter prop raised for `elder_disturb`, §10 moveset of 6 attacks at 4.10 power in `src/data/foeMovesGreater.ts`
    keeping `cooldown: [70, 120]`, leaves `SHARED_STILL`, sheet `docs/creature_models/elder_thing.md`).
  - Still open for the author's eye: the penguin's `death` advisory touches; the Gnoph-keh's code-built middle rib-limbs and snout horn
    against Tripo's shaggy body (and `death` advisory touches); the Elder Thing's wings kept slightly open at rest so the serrated profile
    reads at play distance.
- **Phase 13 is decided** (2026-12-16): Mountains of Madness (`mountains`, next in journey order after Vermont) reviewed
  (docs/CREATURE_REVIEWS.md, "Phase 13 on paper: Mountains of Madness", §§30–33 and "Decided (2026-12-16, Phase 13)") and four sheets
  written (`albino_penguin`, `gnoph_keh`, `elder_thing`, `shoggoth` covering both standard `shoggoth` and `bossVariant` Elder Shoggoth;
  no allies in `mountains`). The author took every recommendation (1–10): **13a** (`albino_penguin`, `gnoph_keh`, `elder_thing`—five
  folding wings with five bones each) then **13b** (`shoggoth` and `shoggoth_boss` as two separate Tripo-core + code-pseudopod assets via
  §13). Ready to build once Tripo Studio MCP is connected.
- **Remade with Tripo AI** (2026-12-07, asked for: "The bosses look ridiculous and not even scary... Try to use Tripo AI for
  them"): Father Dagon and Mother Hydra are bodies generated by Tripo from their tales' words, a skeleton fitted to each, kin in
  one greyish-green wet hide, every clip re-keyed and no blow's number changed (their sheets). The paragraph below is the first
  build, replaced.
- **Phase 8 is built** (2026-12-07): Father Dagon and Mother Hydra, each a jointed colossus made at a man's measure and grown
  (he 20,000 / 9,000 / 4,000 triangles, she 19,000 / 9,000 / 3,600; one 1024 px page each), sheets
  `docs/creature_models/father_dagon.md` and `mother_hydra.md`. His blows keep every number; hers lose the brine pool for a hop,
  her heads' sweep is her two arms, her spit a gout of sea-water. Seen only in the arena and in stills; he reads grey and
  ape-like under the moon, she frog-first: both for the author's eye (docs/DECISIONS.md, "Phase 8 built").
- **The cultist remade with Tripo** (2026-12-08, the list's first): a gaunt, long-haired, mud-caked Tripo body on Tripo's biped
  rig fitted to our kit, at a standard enemy's budget; its clips, strike frames, parts and data kept (four clips mended for the new
  body), its far level closed before its collapse (`mesh_close.py`). Its sheet, "Remade with Tripo", has the prompt, the tasks and the
  pictures. Mended 2026-12-09: its hair swings on three chains (`cthulhu_cultist_hair.py`), its page darker by the moon, its eyes
  sooted sockets and pale whites, a back laid under its curtain, and both lighter levels closed at the finest voxel that reaches their
  count (its sheet, "Mended").
- **The reanimated corpse remade with Tripo** (2026-12-09, the list's second): a gaunt, dead-white old man in a torn, blood-soaked
  asylum smock, on Tripo's biped rig fitted to our kit, at a standard enemy's budget; its clips, strike and loose frames, parts and data
  kept (the hands hung before its baggy trousers, the stone's hands held apart, the death's fling widened), the smock between its legs
  given to its two tails. Its sheet, "Remade with Tripo", has the prompt, the tasks, the pictures and what falls short.
- **The ghoul remade with Tripo** (2026-12-09, the list's third): a gaunt, slumped, dog-faced Tripo body with a spined hump, long
  clawed arms and digitigrade legs, on a skeleton of our own fitted to it (not Tripo's biped rig: it is no plantigrade biped), at a
  standard enemy's budget; its clips, strike and loose frames, parts and data kept (its hands' rest turned under the clips' keys,
  hands drawn within the shorter arm's reach, the feet set side by side, the bone's fist lowered), its page darkened where Tripo baked
  its highlights. "The ghoul remade with Tripo" has the prompt, the task, the pictures and what falls short.
- **The Exham troglodyte remade with Tripo** (2026-12-09, the list's fourth): a heavy, bald, pale man in a bear crawl,
  fungus grown over his back, a slack idiot's face, on the biped kit's skeleton fitted to it (not Tripo's rig: it rests on all fours),
  at a standard enemy's budget; its clips, strike and loose frames, parts and data kept (the bites carry the low-hung head level,
  hands kept out round its heavy chest and off its long head, the feet tipped flat), its page darkened so the moon does not read it
  white. Four generations, at the author's word. Its shortfalls then mended by hand (the same day, at the author's word): the
  body softened and its hump pressed down, its back carried level on a raised rump, its hands flat on their palms, its page grey-green,
  the frenzy's trunk turning as the clay body's. Its sheet, "Remade with Tripo", has the prompt, the tasks, the pictures and what
  still falls short.
- **Dr Muñoz remade with Tripo** (2026-12-09, the list's fifth): a slight, upright dead man in a grey three-piece suit, a close grey
  beard, wild grey hair, a grey face and livid hands, on Tripo's biped rig fitted to the kit, at a horror's budget; his clips, strike
  and loose frames, parts, anchors and data kept. One generation. Grown to 1.74 m, a jaw added, his coat hung as cloth on the drape
  columns (its own file gone; turned back in the hand at the chest so it does not swing in between his thighs), his hands kept off a
  face set further forward, the hips lowered in the walk and run for his shorter legs, his lilac casts taken to a livid grey. Dark
  round spectacles, not a pince-nez. His sheet, "Remade with Tripo", has the prompt, the tasks, the pictures and what falls short.
- **Keziah Mason remade with Tripo** (2026-12-10, the list's sixth): a small bent crone in brown rags, long straggling grey hair, a
  hooked sallow face and claw hands, on Tripo's biped rig fitted to the kit, at a horror's budget; her clips, strike and loose frames,
  parts, anchors and data kept, the knife and bowl hers as before. One generation. Grown to her 1.40 m and centred, a jaw added, her
  gown hung as cloth on the garment's columns (her robe's file gone, the knife and bowl in `keziah_mason_held.py`), her far level
  closed before its collapse, her hands kept off a head set further forward, its thick hair and the skirts at her hips. The hair is
  thick, not thin, and her knees bent deep. Her sheet, "Remade with Tripo", has the prompt, the tasks, the pictures and what falls
  short.
- **The Black Man remade with Tripo** (2026-12-10, the list's seventh): a tall, lean, hairless man in one heavy black robe to the
  ground, a small, still, gaunt face and long hands, on Tripo's biped rig fitted to the kit, at a horror's budget; his clips, strike
  frames, parts, anchors and data kept. One generation. Grown to his 1.93 m and centred, a jaw added, Tripo's robe hung as cloth on the
  garment's columns (nothing of it made by hand now), his greys taken to a flat dead black, the robe let out from the armpits to the hips
  and in the sleeves, the arms hung straight and close, the clay body's carriage, the hips lowered in the walk, run, choke and seize for shorter legs. His sheet, "Remade with Tripo", has the
  prompt, the tasks, the pictures and what falls short.
- **The Outsider remade with Tripo** (2026-12-10, the list's eighth): a shrivelled dead man in rotting grey-green flesh, a leering
  sunken face and bared teeth, the ribs bare under a torn shirt, an open mouldering jacket to mid-thigh, long clawed hands, on Tripo's
  biped rig fitted to the kit, at a horror's budget; its clips, strike frames, parts, anchors and data kept. Two generations (the
  first a skeleton in a jacket). Grown to its 1.78 m and centred, a jaw added, the jacket's skirts given to its three tails (its rags
  no longer made by hand), its hues swung to the sheet's grey-green, the arms hung wider of baggier trousers, and five clips mended
  where a hand met the new body (the phase, rake, backhand, lurch, stumble). Its sheet, "Remade with Tripo", has the prompt, the
  tasks, the pictures and what falls short.
- **The Hound remade with Tripo** (2026-12-10, the list's ninth and last): a skeletal winged hound, a long skull with tall ears and
  open reddened jaws, the jade on a dark band at its throat, two bat wings raised high, a long whip of a tail, on a 42-bone skeleton
  of our own fitted to it (each wing on five bones), at a horror's budget; its clips, strike frames, parts, anchors, bones' names and
  data kept. One generation. Grown to its 1.60 m and centred, skinned by region, the web along its flanks given to the trunk, a jaw
  under the gape, the hand-made wings removed (its web is Tripo's), its fingers folded in the web's plane, its reared paws held 10 cm
  further ahead, the walk retimed and the gallop's hind feet wider. Its sheet, "Remade with Tripo", has the prompt, the tasks, the
  pictures and what falls short.

## Brief (holds for every phase)

### WHY
The creatures should be bodies, not pictures: seen from any side, lit and shadowed as the world is, striking with the
part that hits, struck where the blade lands, coming apart where they are cut. Test every choice against that.

### §1 GOAL AND SCOPE
- Every adversary becomes a 3D model, and the seven allies last so one renderer remains: 112 drawn forms.
- In: their models, textures, animation, attacks, hit and hurt volumes, dismemberment and impact.
- Out: the investigator, the people, the small lives (fauna, critters, sky life), the watchers, the mounts and the
  world's props stay as they are. No change to the save format. No recorded line changes.

### §2 WHEN TWO THINGS PULL APART
Fair, readable play first; then the tale's words; then how it reads at the game's resolution; then detail.
It has failed, even if it all works, if a creature could be any game's monster, if two creatures look like two artists'
work, if a fight stops being fair, if the frame rate drops, or if a word of the lore had to change.

### §3 LORE
- Names, story sources, field notes, bestiary facts, voices, speech, epitaphs and what the people say do not change.
  Where they describe how a creature looks, moves or fights, the body and the blows are made to fit the words.
- Each model's brief is its tale's own description, quoted, plus its painted frames; where `canonLooks` is false the
  painted design is the authority.
- **Amended (2026-12-03), the author**: "I want the tale to outweigh the sprite every time, but don't change anything for
  the ones already done (ghoul)", and "I don't want that limit where it needs to read as its sprite creature at 25m".
  So where the tale's words and anything else disagree (the painted frames, and the game's own words above: those words
  are not changed, but the body follows the tale where they part), the body follows the tale; the frames and the game's
  words fill in only what the tale leaves unsaid (where `canonLooks` is false the tale says little, so they fill in
  more). Each sheet carries a table: the tale says / the sprite says / the model does. Nothing of a tale's racial
  caricature is carried into a body. The ghoul stays as made. And (the author, the same day: "Change those lines to
  match the models of course") the game's words that describe a creature's look (its field note, in English and its
  three translations, and any other unrecorded text that describes it) are changed to match its model when its look is
  settled; recorded lines still do not change (§1), and one that no longer matches is reported.
- **Amended (2026-12-04), the author**: "everything should be highly lore accurate, don't invent anything (counts for every
  entity)". A body, its gear, its powers and its blows are what its tale gives it: what the tale names, and what its acts plainly
  need. A blow is struck by a part or a thing the tale gives the body, in a way the tale shows or the body plainly can; a blow with no
  warrant is replaced by one from the tale at its weight, or cut where another does its job. No instrument, part, light, colour or
  power is added where the tale is silent; where a body must still be drawn (a clothed man's clothes), the least its place and time
  imply, the painted frames' where they add nothing. This holds for every creature, the ones already built included (it supersedes
  "the ghoul stays as made" as to anything invented). The game's own systems stay the game's: the numbers, the fair-play contract,
  the colour that marks whose a blow is, the eldritch variants a failing mind sees. The audit of the built ones: docs/DECISIONS.md,
  2026-12-04.
- Lovecraft's forms are not men in suits: asymmetry, too many or too few limbs, eyes and mouths where none belong, wet
  and dry matter in one body, parts that never stop moving.
- What has no body (the `none` rows of data/gore.ts) gets a form made for it (light, matter, distortion), not a mesh.

### §4 RULES I AM CHANGING, asked for
- Creatures may be skinned meshes on skeletons, with GPU skinning in the game's own shaders, and may add morph targets
  and shader displacement for soft bodies.
- Free sources from the web may be used (§5).
- Baked creature models, textures and clips may ship as compact binary files under public/creatures, loaded with their
  realm under the veil, if modules of numbers grow too large. Measure one creature both ways and log the choice.
- bpy and its helpers stay tools only. No new dependency of the game.

### §5 SOURCES FROM THE WEB
- Models, parts, scans, textures and motion. CC0 or CC BY only; nothing NC, ND, SA, GPL, "no redistribution", paid, or
  that spends credits.
- Read each licence on its own page the day it is fetched. Record URL, author, licence, date and what was changed in a
  CREDITS.md, as src/data/models/CREDITS.md does, and credit CC BY authors in the game's credits (data/credits.ts).
- Raw downloads are fetched by a script and never committed. Where a source needs a login or its host is blocked here,
  list the files for me to fetch by hand, as the gates' Sketchfab models were, and go on with what you have.
- Likely sources: Poly Haven, ambientCG, Smithsonian Open Access, Quaternius, Kenney, Sketchfab and OpenGameArt
  filtered to those licences, CMU's motion capture.
- A web asset is material, never a finished creature: re-cut, re-proportioned, re-textured and re-keyed until it is
  this tale's creature.

### §6 THE LOOK
- The ceiling is the late PlayStation 2: no normal maps, no PBR, no smooth modern shading. Reference: [two or three
  games it should sit beside; left blank, the creature work of the late PS2's horror games].
- They share a picture with a low-poly world and a rigid-part investigator. Measure the world's and his texel density
  and triangle scale first; shade creatures with the world's material; put detail into silhouette, texture and motion,
  not smooth surfaces.
- Triangles: 2,500–6,000 for a standard enemy, 8,000–20,000 for a horror, up to 30,000 for a colossus. Two lighter
  levels of detail each. (Amended 2026-12-05, the author: the headroom is used, not left: about 14,000 for a horror and
  5,000 for a jointed standard enemy, the more where the light catches.) (2026-12-19, the author: the checks hold no ceiling, the numbers
  are floors, and the page may be as large as the scans hold; the counts above are kept for the look: docs/DECISIONS.md, "No ceilings on quality".)
- Skeletons: up to 128 bones for a standard enemy and 256 for a horror or a colossus (64 and 128 until 2026-12-12, raised by the
  author for every creature: 256 is the most a vertex's byte of a bone index names), four weights a vertex.
- Raised for every creature (2026-12-12, the author): where a limit of the format, the shader or a tool stands between a tale and its
  body, it is raised for every creature rather than the body bent, and logged in docs/DECISIONS.md. Raised that day: the bones above;
  a bone's own swell (a clip's `scale` track) played by the game, for the shapes a bone's turn cannot make; sixteen morphs at once
  (four until then), the first four on the vertex and the rest from a texture; 64 parts a body (`SKIN_PARTS`, 20 until then). Raised
  2026-12-14 (the Whisperer): a variant or a phase may name its own asset (§13); a death may leave parts behind (§8).
- Textures: the generator's own pictures, as large as they came (2026-12-28; the rule at this section's end). Until then: 256 px for a standard enemy, 1024 px for a horror (512 until 2026-12-05, the author), two pages for a
  colossus, built from CC0 scans, the
  painted frames projected on, and detail painted in code (veins, gills, sores, barnacles, stitching, wet and dry).
  Vertex colour for baked occlusion. Glow only where the art glows, in the anomaly hues the palette rules allow.
- Motion (2026-12-05, the author): what hangs swings on a chain, each bone further down it later and looser than the one above; a
  hanging panel long enough to fold (a robe's skirt to the ground) is two bones, not one plate. Clips carry follow-through: down
  the spine to the head and down a tail each bone comes a few frames behind its parent (`FOLLOW`, tools/creatures/motion.py, laid
  on by the solver). What never rests does not keep one sine's time: breath and sway wander over the loop (`motion.wander`). Cloth
  gives: a part named as cloth (`CLOTH`) may be pressed by a limb up to 4 cm (selfhit.py, `CLOTH_DEPTH`); skin on skin stays at
  2.5 cm (1.5 until 2026-12-13: the author, under a pixel in play; a model measured at 1.5 holds, its faults can only fall). A touch past either for no more than six frames (1/10 s; two until 2026-12-12) and no more than twice as deep is a note, not a fault (hitsay.py,
  `BRIEF`, `BRIEF_DEPTH`; the author, 2026-12-06: "minor self-hits, which are virtually imperceptible during gameplay, should not
  be classified as failed checks"). A graze is a note however long it lasts: a pair never deeper than 1.6 times its limit (4 cm
  skin on skin; `GRAZE_DEPTH`; the author, 2026-12-21: "a graze or brief touch should never count as a hit"). The chains of one soft part (`SOFT_PARTS`: feelers, tentacles) may press each other up to 4 cm
  (`SOFT_DEPTH`), and a `death` is measured and said but never fails (`ADVISORY`; the author, 2026-12-12); nor does a change of
  phase, a model's `phase` clip (the author, 2026-12-20: "when phase change the self-hit is not a problem"), nor a later stage's own of
  either (`phase@2`, `death@1`), nor the move a second body opens its phase with (`OPENS`; 2026-12-22). What a creature names loose
  (`LOOSE_PARTS`: a score of thin feelers, whose passing into the body is not seen in play) is said by the build and never fails (the
  author, 2026-12-19: "don't get hung up on clipping things that are unnoticeable anyway like the feelers"). A colossus of 30 m or more
  may ask to be held to all of this in its own measure (`OWN_MEASURE`; 2026-12-23): it is brought down to a man's height to be measured, so that
  each limit lies as deep in it as in him; what can be seen to pass through is mended by pose first. A long garment is closed all round and hung as cloth (2026-12-06, the author: "I don't like
  that all the robes are split and you can see through them, they should have a cloth-simulation"): one robe from the hips to the hem on eight columns of two
  bones, each point of it riding its two nearest columns (tools/creatures/drape.py), never panels that part; in the game a cloth
  solver hangs the columns each frame, springs toward the clip, falling, held together round the ring, out of the legs' and feet's
  capsules and off the ground (render/models/modelDrape.ts). Below the fold a long skirt gives back 60% of the thighs' push
  (`biped.FALL`: 80% let a planted toe through the closed hem), and swings at least as far as a shin swings past 30° (`biped.ROOM`:
  a leg stretched out behind takes the robe with it).
- It must read at 400×225 and reward the 2× setting. Judge in the running game, never in Blender.
- A boss is checked against how it is commonly drawn (2026-12-18, the author, on Yig and Tsathoggua: "please check google images for
  reference (apply this to all future bosses as well)"). Before its prompt or its body is settled, search the art made of it (image
  searches, the illustrators, the games' books) and write down on its sheet what the depictions share and what the tale gives;
  build the recognisable form, and make it intimidating, a god or a horror that a fight is built round, never a plain animal.
  Where the sheet or a review decided otherwise, say so to the author before building it.
- **At least ten references, then one design** (2026-12-18, the author: "Prior to generating a boss, it is standard practice to
  download a minimum of ten reference images—ideally representing diverse artistic interpretations—and synthesize the most effective
  features into a singular, cohesive design"). Before a boss's first generation, download at least ten pictures of it by different
  hands (painters, sculptors, illustrators of the games' books; DeviantArt's search feed lists many with their artists), into a new
  scratchpad folder, never the repository, and study them. Write on its sheet, under "Reference synthesis", which features are kept
  and from whom, read against the tale, and the prompt drawn from them; generate only then.
- **Only pictures that clearly show it** (2026-12-19, the author: "retrieve only those images that clearly show the boss"). A search's
  hits are candidates, not references: look at each and keep only those where the creature itself is plain to see, whole or in its
  telling part. Leave out covers and posters whose type hides it, cards and screenshots, faint or blurred sketches, scenes where it is
  a speck, and look-alikes that share its name (Pokémon's Haunter, the Hounds of Tindalos for the Hound). Search more than one site
  (ArtStation's search, `api/v2/search/projects.json`, gives clearer, larger work than DeviantArt's feed) before settling for fewer
  than ten; where fewer clear pictures exist, say so on the sheet and lean on the tale's words.

- **Tripo's own textures, for every model** (2026-12-24, the author: "why are you never using the original tripo-made textures and just decimate/bake
  them?", then "Please apply the original textures to all existing 3D models and formalize this as a standard decision for future projects. Ensure color
  consistency across components, particularly for models comprising multiple parts", and "ensure that all elements remain consistent with the established
  lore, that light interactions are accurate, and that the visual presentation is both logical and aesthetically superior to previous iterations").
  **Unbaked since 2026-12-28** (the author, 2026-12-27: "most results now appear excessively crude. Please apply the original Tripo textures to all in-game enemies
  without baking them. Instead, apply minor optimizations only where necessary, as the in-game retro filter will handle the remaining stylistic processing"): a body wears the
  picture each piece was generated with, on the unwrap it came with ("The generator's own picture, worn as it was made", below), never brought down onto a page or painted again in
  code. What may be done to it, and nothing else:
  1. *Its highlights stay* (the author, the same day: "I actually liked all the highlights.."): the bright tops, the wet glints and the dark beside them that
     Tripo paints are what draws the form at the game's size. They are not held down. Only a broad light that sets one piece or one flank apart from the next is evened.
  2. *Its brightness may be set*, not its hue, and never so low that the moon no longer catches it: the game's tone turns hue only (`render/spriteTone.ts`), so a
     page's brightness is what the lantern finds.
  3. *Pieces made apart are brought to one look* (`tools/creatures/mends/`): one brightness, and the cast of the light each was made under balanced out, as a
     photographer balances the white of pictures from different rooms. No joint may show by its colour.
  4. *What contradicts the tale is put right*, the least that will do, each correction named in the creature's file in `mends/` with the words of
     the tale that ask it (a hide the tale calls grey that came out sallow; an eye Tripo left blind; a face where the tale has none).
  5. A model that is all code has no texture of Tripo's: its painter lays it in matter from the originals the game has (`wear_swatch.py`); a part it gains is generated (§13) and wears its own.
  Old and new are photographed side by side in the game, by moon and by lantern. A new page stands only if it shows as much detail as the old one and as bright
  highlights (the ghoul: more of both); else the old one stays. Fifty-seven went back so (docs/DECISIONS.md, 2026-12-24, "The highlights stay"); on 2026-12-27 the
  author asked for the originals on all of them.

### §7 FIT TO THE GAME
- One switch. Until I say otherwise the game draws sprites; models show with `?models` and in ?spawn and ?bestiary.
  How a creature fights changes for both; only the picture is switched. Every merge leaves the game releasable.
- Size. Build each model to its creature's world height and capsule (data/bodies.ts): collision, reach, lock-on,
  nameplates and camera framing rest on them. Where the tale's body cannot fit, change the capsule on purpose and rerun
  tests/reach and the enclosure audits.
- Passes. The creature material is the world's with skinning, in every pass that shows a creature today. Find them
  all: the picture, the shadow maps, and any reflection or mirror.
- Treatments. Everything a creature's picture has today (realm tone, lantern reveal, eyes and glints, shadows, body
  light and matter, wading and rain, eldritch variants, the hallucination's glitch, the hidden layer's fade, a boss's
  arrival, each horror's own death) is carried to the mesh or retired with a reason. Keep that table in the doc.
- Load. The quality ladder (render/autoQuality) chooses a creature's level of detail and passes. No hitch when a
  creature first appears.
- Demo. Every new table is keyed by roster id, with its prune rule and leak rule; `npm run check:demo` passes.

### §8 ANIMATION
- Every creature: an idle with life of its own (breath, tentacles, jaws, tails that never rest), walk and run stepped
  by the ground covered, turn, every attack as anticipation, strike, follow-through and recovery, hurt from each side,
  stagger, and death.
- Every creature's clips are its own. A rig and a base pose may be shared within a body family, and an idle or a gait
  may start from the family's, but each is re-keyed to its creature's weight and temperament. No attack clip is shared,
  mirrored or retargeted between creatures. A test holds that no two creatures' clips are the same tracks, a mirror or
  a scaled copy.
- What its temperament needs (data/archetypes.ts): lying in wait and springing, burrowing and erupting, hovering and
  swooping, the stalker unseen but for its strike, the thing that never leaves its place.
- A horror also has:
  - its arrival and its fall, keeping the shots, beats, words and timing of data/cutscenes*.ts and the tale of its
    death in data/bossDeaths*.ts, with every framing checked again for a body with depth;
  - (raised for every creature, 2026-12-14, the author, with the Whisperer: Phase 12, decided 8) **a death may leave parts
    behind**: its recipe's `keeps` (data/schema.ts `ModelRecipe`) names them; while it dies they are drawn apart from what goes
    (a second row of the same batch, `render/models/modelRemains.ts`: posed by the death clip at the body's own place, never
    gone and never moved by the death; hidden in the dying row by the part table's "drawn wholly away", `skinGhost`), and once
    the death is over they are held there, posed as the death ends (`settle`, 2026-12-22), until the creature leaves the world, its room left. No shader,
    format or tool changed; a model whose recipe keeps nothing dies as it did (none of the 39 built does).
    `tests/modelRemains.test.ts` holds it. Cost: one more row a dying or fallen body that keeps parts. Its sprite, drawn with
    the switch off, dies as before.
  - (raised for every creature, 2026-12-14, with the Whisperer: Phase 12, decided 5) **a body held at its post**: a recipe that
    is `posted` (data/schema.ts `ModelRecipe`) is drawn and struck at the yaw it was set down at (`body.post`, set at its spawn;
    systems/hurtParts.ts), never turned to its prey, whichever way the simulation has it face; what its maker names in its
    `TRACK` (the meta's `track`: bones, each its share, and a clip if only while that clip plays) comes round to that facing
    within its `ARC` each way, in small stiff steps, laid after every clip and back to nought as it dies
    (`render/models/modelTrack.ts`). The turn is the picture's: the struck parts stand as the clip has them. `rooted` (drawn at
    nought, the Voice in the Tomb) is unchanged; a recipe that is neither is drawn and struck as before.
    `tests/modelTrack.test.ts` holds it.
  - a clip for each phase change, an `eldritch` phase showing the variant;
  - a colossus's stoop, bringing the head within a blade's reach on the frames systems/hurt.ts opens it;
  - if it speaks, a jaw, throat or gesture driven by the line's own loudness (core/pace).
- Clips are made for the game's frame data and checked against it, as tests/playerClips.test.ts does. They carry the
  markers the game already speaks: strike frames, foot contacts (footfalls, prints, dust), a cry's start. Sounds follow
  the markers (tests/soundSync).
- Bone tracks are key-reduced and quantised.
- **Every articulated part moves, and moves for a reason** (2026-12-18, the author: "For future bosses (including the current
  iteration), ensure that all articulated components (e.g., coils, wings, jaws, and tentacles, etc.) exhibit dynamic and logical
  movement to enhance the overall aesthetic impact of each boss."). On a boss, no coil, wing, jaw, tentacle, ear, tail, fin or arm
  hangs still through a clip: each one breathes or shifts at rest, follows the body's gait, readies with the tell, answers the
  blow (a wing's downbeat on the strike, a tail's counter-swing, ears laid back) and settles after it, flinches on a hurt, and
  goes slack in death, timed by the clip's own marks. Chained clips hand a part over in the pose they share. Where a module's
  blows are keyed for the body alone, the parts' motion may be one layer laid over every clip (`yig_wingbeat.py`,
  `tsathoggua_twitch.py`). The motion is invented to fit and listed on the sheet; the self-hit pass holds it like any other.
  A change of shape between standing and going (a coil unwound to slither, wound to stand) is not snapped by the game's 0.15 s blend:
  the module's `SETTLE` gives each bone its own seconds over a start or a stop (the model's `meta.settle`,
  `render/models/modelPlayer.ts`; `tests/modelSettle.test.ts`).
- **A change of phase is smooth but visceral, heard and bled** (2026-12-19, the author, with Wilbur Whateley's: "make sure the
  transition between phases is looking smooth but visceral"; then "Ensure this standard applies to both past and future boss phase
  transitions. Additionally, specialized sound design should accompany these phases to enhance the atmosphere. Lore-appropriate blood
  and gore are permitted and encouraged."). A boss's `phase` clip shows its change and never swaps it: each thing that changes on its
  own morph or channel, keyed on its own eased beat, overlapping the next, none snapped; the body sells it (a strain and a shudder
  building to the break, a sag as it gives, a rise into its new shape); its own sounds marked where the motion makes them (`snd_<name>`,
  `data/creatureFoley.ts`) and the tale's blood where the body tears (`gore_<bone>`, `render/models/modelMarks.ts`, by `data/gore.ts`),
  and only there (2026-12-20, the author: "only contain blood when it's logical. Like with the whisperer or Wilbur").
  The whole standard, and which bosses meet it: `docs/PHASE_CHANGES.md`. Every boss built before it is brought to it; a new model's
  phase is not done until its change is. `tests/creatureFoley.test.ts` holds the markers.
- **A good-looking motion is never made worse to fit the balance** (2026-12-18, the author: "if any of the new models animations
  changes anything about the balance, but looks good, it should never be changed for the worse just to fit the band"). A model's
  clips, its shape and where its parts stand are chosen for how the creature looks and moves. If a clip that reads well moves the
  fight out of its band in `tests/balance.test.ts` or `docs/BALANCE.md` (its parts struck where they stand, a blow timed by its tell,
  a body laid out where a blade meets it or not), the clip stays: the fight is brought back by the fight's own numbers (its
  health, damage, blows' frames and reach, `data/bossMoves*.ts`, `data/entities`), by what may strike it
  (`data/hurt/policy.ts`), or it is left out of band, said in `docs/DECISIONS.md` and in the phase's summary for the author's
  balance pass. A clip is changed only because it looks or moves wrong, never because of a balance number; a motion bent to a band
  before this rule may be put back as it looked best, with the fight then rebalanced in numbers.
  **But a body must be reachable** (2026-12-19, the author: "if an animation or model requires refitting to ensure the boss is
  attackable or reachable, it must be refitted; otherwise, the boss cannot be defeated"). Out of a blow, a body must meet the cane's
  light blow from where its capsule lets the investigator stand ahead of it, standing and walking, with 0.1 m to spare
  (`tests/hurtShapes.test.ts`; a colossus, stood among its legs, `systems/stance.ts`, is not judged from its capsule). A model built
  off its capsule's middle is moved onto it with its module's `SHIFT` (the whole body, bones, anchors and capsules, as `build.py`
  writes it; its blows' aims and `check.py`'s strike and release checks take the shift), and a clip that carries the body out of
  reach is refitted until it is in reach: this is the one balance reason a model or a clip is changed. Its look is kept as near as
  the refit allows, and the fight is then judged by its band like any other.

### §9 BOSS ATTACKS: REVIEWED AGAINST THE BODY, THEN RECALIBRATED
Today each horror has one painted attack action that plays for every blow, so the picture never had to say which part
strikes, where a bolt leaves or what causes a pattern on the ground. A model must. Before any horror's clip is keyed:

Review. For each blow (422 across 50 horrors in data/bossMoves*.ts, and Azathoth's in data/attacks.ts), answer in a
table in the doc:
- Performer: which part of this model delivers it, and how?
- Origin: where on the body does a bolt, beam, cloud or cry leave, and by what organ, limb or instrument?
- Cause: for a pattern on the ground or in the air, what does the body visibly do that the pattern follows from?
- Tale and weight: does its tale or anatomy give it this, and can a body of this size do it in this time?
Then read the set whole: every notable limb, organ or instrument of this body has a blow, and none does all the work.

Verdict for each blow:
- keep: all four are answered as it stands.
- re-stage: same numbers, a different part or gesture performs it.
- reshape: its arc, reach, height, origin or timing change to fit the body.
- replace: a new blow from the tale or the anatomy that does the same job in the fight (close punish, gap-closer,
  ranged pressure, area denial, pressure on the mind, summons, repositioning), at the old blow's weight in the script.
- cut: only where another blow already does its job.
A blow the lore's words describe is kept or re-staged, never replaced or cut. Horrors that fight together are reviewed
and balanced as one fight. Nyarlathotep's borrowed blows are reviewed for his own body too.
Blows I already know are wrong: [list them, or "none listed: judge all"].
Send me each horror's table before keying its clips. I decide every replace and cut.

What results.
- Every blow names its performer and, if it looses anything, its origin, in the data (new fields beside `of`). A test
  holds that the model has that part and that anchor. Bolts, beams, clouds and cries leave from the origin, not the
  body's axis.
  (raised for every creature, 2026-12-14, with the Whisperer: Phase 12) A volley may name where on the body it leaves in the
  simulation too (`bolts.at`, `bolts.reach`: data/moves.ts `VolleyDef`, read by `systems/projectiles.ts` `launch`): `at` in the
  body's own metres (left, up, ahead) as it stands at its post (`posted`; else as it faces), then `reach` turned the way it faces
  (a pointing arm the model's `track` brings round). A volley with neither leaves ahead of its capsule at its aim's height, as
  every volley did; `check.py` holds a model's `LOOSES` anchor to the place named. Only the Whisperer's two volleys name one.
- A reshaped blow's bracket (`range`) follows its new reach. Its line under UNMADE is rewritten only if it has become
  untrue. List every changed and new line for me.
- bossMovesets' rules hold: no blow struck by two creatures, none another's shape renamed, every chain its horror's
  own. A replaced blow gets its own line, sound, colours and shot form.
- Each phase of a fight keeps its mix of jobs and stays near its old balance: bossPace's wind-up floors, bossPunish's
  windows and BOSS.blowMost hold. Run `npm run audit` with BALANCE_WRITE=1; the bots must still fell it.

Recalibration, for every blow kept or made.
- The part that visibly strikes and the volume that wounds agree on every active frame, within 0.15 m for a
  human-sized body, scaled by size.
- Where a sphere swept on an arc cannot follow the limb, the bake writes the striking part's path as per-frame capsules
  in plain data the simulation reads (no Three.js in src/systems).
- Ground marks, beams and telegraphs are redrawn to the new shapes.
  (2026-12-21, the author: "Not every attack will be preceded by a warning; notifications will be reserved exclusively for events
  that players cannot anticipate or time, such as tentacles emerging from the ground or sanity-based attacks, etc.") The effects
  rework (docs/FX_FIDELITY.md, rule 3) takes the ground's warning away from every blow the body shows, so each windup must read on
  its own: §10's honest tells hold for the horrors too.
- A horror's hurt zones follow its model's parts, written by the bake, replacing the three bands of
  data/assemblyShape.ts.
- Proof: an overlay in fxLab that draws hit and hurt volumes over the model, and a table of each blow's worst gap.

### §10 STANDARD ENEMIES: EACH FIGHTS AS ITSELF, NEAR AND FAR
Today the 44 standard enemies (no boss script and no blows of their own) have 110 attacks drawn from 19 shared blows.
104 of the 110 are struck identically by another creature: the bite by 18, the grab by 16, the sweep by 14, the lunging
dash by 7. Fourteen creatures have a moveset identical to another's; 25 strike in melee only; four have a single attack.

- Shared blows end. Every attack is its creature's own, as the horrors' are, written with their kit
  (data/bossMoveKit.ts): no attack is struck by two creatures, none is another's shape renamed, and none shares a clip
  (§8). Extend tests/bossMovesets.test.ts to every creature.
- Where several strike the same blow today, each is re-made as that body's own way of doing that job, with its own
  performer, path, timing, reach and tell. A dash becomes a bound, a lurch, a slither, a hop, a scuttle or a short
  flight, as the body and the tale allow; where a body would not dash at all, the job is done another way or dropped.
- Each creature gets at least two melee blows and at least two ranged ones, five or more attacks in all. Melee: a quick
  blow, a heavy one, and a chain of two or more. Ranged: something that reaches past a blade's length without the body
  closing: a bolt, spit, thrown thing, beam, a long limb's lash, or a cry that takes sanity. A leap that closes ground
  counts as melee.
- §9's four questions and its fit of volume to striking part apply to every attack. Every attack comes from the
  creature's tale or its anatomy; log the source of each. Where the tale forbids it (those that work on the mind alone
  or are harmless by design, which tests/foesStrike.test.ts lists, and the two swarms), write the exception and its
  reason instead of forcing it.
- Tells stay honest and learnable: a quick blow winds up short and small, a heavy one long and large, and the wind-up
  shows the side it comes from.
- Its brain uses them sensibly: by distance, never the same twice running, ranged blows taking turns in a pack. A
  ranged blow from outside the picture is announced by its sound, with a wind-up long enough to turn to. Walls, peace
  and a pack's turns shelter the investigator as they do now.
- Its total threat stays where docs/BALANCE.md and regionPress have it: new blows share its budget, cries share its
  sanity budget (SANITY.weigh), and wind-ups obey a floor as the horrors' do. tests/standardFoes holds and the foes'
  bot still fells each. Where a horror summons it, rerun that horror's balance.
- Each attack has its own mark and matter (data/foeBlows.ts holds one line per creature today), its own sound, and what
  its killing blow teaches.
- Send each creature's moveset sheet when it is written and go on; I may correct it.

### §11 DISMEMBERMENT AND IMPACT
- Picture only. Where a blow lands is found on the render side, by the blade's path against the model's part capsules.
  No new simulation state.
- Each model carries sever points at its joints with capped stumps, a seam for bodies that tear (`split`) and break
  lines for those that chip. What bleeds what stays data/gore.ts.
- A killing cut removes what the blade's path crosses. The piece is the model's own geometry, falls as a body of its
  own, and bleeds from both ends.
- Mid-fight, only parts no attack uses may come off (a tail, a fin, a spare tentacle, a horn). A horror may lose such a
  part at a phase change.
- A horror's death stays its own (data/bossDeaths*.ts): it is cut only where its `gore` says.
- A blow lands where it lands: the struck part flinches along the blow, on every skeleton; a wound stays at that spot;
  blood, ichor, dust or sparks leave along the cut. Cuts, crushing blows, shots and fire each mark flesh differently.
- Pieces, pools and wounds keep round 113's budgets and fade as its do. Hit-stop and the camera's punch stay as tuned.
- Settings › Accessibility › Gore governs all of it.

### §12 METHOD, for every creature
1. Sheet: the tale's words quoted, the painted frames from four sides, its size and capsule, its parts (what performs
   each blow, anchors, sever points), what moves at rest, its palette, its sources.
2. Block-out, grey, in the game at scale: judge the silhouette at 400×225 from 5, 10 and 25 m beside the sprite before
   any detail.
3. Model, texture, rig; pose it at its extremes.
4. Clips to the data, checked.
5. In the game: photograph, look at every picture yourself, list what is wrong, fix, and repeat, three passes at least.
Accepted when: it is its sprite's creature at 25 m; it beats the sprite side by side; no joint collapses; feet slide under 2 cm and sink under 1 cm; nothing passes through its own body; it reads in
moonlight, lantern light and mist.
(Amended 2026-12-19, the author: "remove the texels cap rule". The page's density is no longer held within double of its median:
`DENSITY` gives a part as many texels as it is worth, a face many and a broad wing few; check.py reports the spread. A triangle's
pull, its texels stretched one way more than the other, is still held under 2.)
(Added 2026-12-22, Phase 16d: a creature may say how its own skin is cut for the page. `charted(points, tris, part)` in its
module gives the first cuts within a part, by where they lie (a web's two sides, a trunk down its middle, a skirt in gores);
`STRETCH` how much stretch its charts bear before they are cut again; and `laid` in it a rule of the creature's own for one
chart: a ribbon by its length and breadth, or `None`, Blender's own unwrap let be, as a face kept whole from ear to ear.
`uv_charts.py`, `mesh_alt.py`.)
(Amended 2026-12-03, §3: in place of "its sprite's creature at 25 m", it is its tale's creature, every word of the tale on
its look and movement answered, and it reads at 400×225 at 25 m. The sprite stays beside it in the block-out and the proof
for the author to compare; it need not look like it. The ghoul was accepted under the old words and stays.)
(Amended 2026-12-03, the author: "nothing passes through its own body" is measured, not judged by eye: every frame of every
clip by `tools/creatures/selfhit.py`, at the build and in `check.py`, and every shipped model held to it by a test. See
[Nothing through its own body, measured](#nothing-through-its-own-body-measured-2026-12-03).)

### §13 BUDGETS AND PROOF, every phase
- With models on, no more than 10% frame-time loss at ?bench's busiest places.
- Each creature's size on disk and load time, and what all 112 would weigh at that rate.
- From the running game, beside the sprite: photographs from four sides, idle, mid-walk, each attack at its strike
  frame with volumes drawn, a dismemberment, in moonlight and in lantern light; and a short video of each attack and of
  the death.
- `npm run check` passes; `npm run audit` passes for what changed.
- The cost a frame of what the format carries, measured when a limit is raised (2026-12-12): posing a body of 256 bones on the CPU
  (its clip sampled, its bones and its row written) about 76 µs a frame, 84 µs with every bone swelling and sixteen morphs, against
  38 µs at 128 bones; a swelling body reads two more texels a bone weight in the vertex stage and each morph past the fourth one more.
- Tripo (2026-12-12, the author): up to five generations a creature from the same prompt, the best kept; past five, ask the author.
- Parts on their own (2026-12-18, the author: "I now allow for the separate generation of individual body parts, enabling to
  supplement or correct elements omitted or inaccurately rendered during the initial generation. (Up to 2 retries per part)"). A part
  the body's generation left out or drew wrong (a wing, a hood, a hand, a rattle) may be generated alone from its own prompt, a first
  try and up to two retries a part, and joined to the body in code (`tripo_field.py`); its generations are listed on the sheet.
- Two bodies a boss (2026-12-13, the author; for every boss from now on): a boss whose forms look very different from one another (its
  phases, or its base and its eldritch variant, as the whisperer's man in the chair and its winged crustacean) may have two Tripo models
  in all, each from its own prompt with up to five generations, the best kept; past five, ask the author.
- **A variant or a phase may name its own asset** (2026-12-14, the author, raised for every creature with the Whisperer: Phase 12,
  decided 6). A variant's `model.asset` (`eldritchVariant`, `bossVariant`) or a boss phase's `asset` names a file of its own, a body
  unlike its creature's, named for the creature and the form: `<id>_eldritch`, `<id>_boss`, `<id>_phase<k>` (k its phase from nought;
  never the first: that is the creature's model). `src/data/modelAssets.ts` lists every file a creature names (`assetsOf`, loaded with
  it by `render/models/modelLoad.ts` and shipped with it by the demo's `tools/demo/assets.ts`) and picks the one a body is drawn and
  struck as (`assetAt`: the latest phase at or before the fight's that names one, else the model's; a variant that fights by its
  creature's script takes its phases' bodies). The picture changes body when the variant or the phase does (`modelViews.ts`; a phase's
  act begun goes on in the new body), and so does the shape it is struck by (`Body.hurt`: `systems/creatures.ts` `morph`,
  `systems/bossFight.ts` `refreshBrain`). The registry holds the names (`data/validate.ts`); `tests/creatureModels.test.ts` holds every
  named file present and none without its creature; `tests/modelOwnAssets.test.ts` holds the rule. The format and the tools are as they
  were: a second body is a second `.s7m`, built as any other (its own skeleton, clips to the same moves and markers, its own hurt shape
  baked by `hurt_bake.mjs`). Cost: a second file and a second Tripo series; a few lines; nothing for the 39 built, which name none.

### §14 WHO DECIDES, AND CANDOUR
- You decide and log: the technical means, the sources, how a kept blow is staged.
- I decide: whether a look is accepted, every replace and cut of a horror's blow, texture filtering, when the switch
  flips.
- Say what you could not judge (sound by ear, feel in the hand, anything a still cannot show), and say plainly if a
  model does not beat its sprite. If a tool will not install or a host is blocked, say so and name what you need; do
  not lower the brief quietly.

### §15 ROADMAP (one phase a message; each ends with its proof and a stop; I may reorder it)
1. The look: the least machinery that shows a model, and the ghoul's picture.
2. The ghoul's fight: §10's machinery and its own moveset, §9's fit of volumes, §11's dismemberment and impact. On
   paper, the review tables for Dr Muñoz and the Hound.
3. The demo's other standard enemies: the reanimated corpse, the Exham troglodyte and the cultist (jointed), the rat
   swarm, the Being from Beyond (soft) and the moon-bog wraith (bodiless).
4. Dr Muñoz and the Hound: blows by their approved tables, recalibration, arrival and fall.
5–7. The demo's other eight horrors, two or three a phase, each after its table, and the Light-Being from Algol.
   Milestone: the demo is all models, and I decide whether its switch flips.
8. Father Dagon and Mother Hydra: the first colossi, one fight.
9 on. The full game by realm in the order it is met: its standard enemies, then its horrors; the allies last.
Last. Sprites retired; ?bestiary, the store's stills and its content notes redone; docs/CREATURE_ART.md rewritten.

---

## The formats, on paper (Phase 1)

One container for every body plan, so nothing is built for the ghoul alone. Phase 1 builds only the rows marked
**built**; the rest are reserved fields the reader skips.

A creature is one file, `public/creatures/models/<asset>.s7m` (or the same bytes in a module: see the measure under
[Proof](#proof-phase-1)): a 12-byte head (`S7CM`, version, length of the meta), the meta as JSON, then one blob the
meta's offsets point into. Everything is little-endian and quantised; nothing in it is a float but the box and the
rest pose.

| in the meta | what it is | built |
|---|---|---|
| `plan` | jointed, winged, limbed, serpent, soft, swarm, colossus or form | jointed (the ghoul, the reanimated corpse, the cultist, the troglodyte) |
| `height`, `radius` | the capsule it was built to (data/bodies.ts; a test compares them) | yes |
| `bones[]` | name, parent, rest translation, rotation, scale; at most 128 (256 for a horror or a colossus; 64 and 128 until 2026-12-12) | yes |
| `anchors[]` | a named point on a bone: eyes, muzzle, palms, hooves; later a bolt's origin (§9) | yes (a look that sweeps leaves by `eyes`: 2026-12-22, `BEAM_GAZES`) |
| `parts[]` | a named set of bones with capsules: what performs a blow, what is struck, where it severs (§9, §11) | names and capsules written, unread |
| `lods[]` | three meshes: position int16 in the box, normal int8, uv uint16, occlusion uint8, four bone indices and four weights uint8, part uint8; indices uint16, or uint32 where a level has more than 65,535 points (`s7m.named`, 2026-12-28); `was`, a second uv, on a body some of whose pages keep an older unwrap (the Colossus's coat, the investigator's forms) | yes |
| `pages[]` | a texture as one byte a texel into a palette of at most 256 colours whose alpha is how much the texel is lit of itself; a colossus has two, picked by a vertex's page | one page; a second that no variant wears, which one morph turns the skin to texel by texel (2026-12-22, Hypnos's white hair and Bokrug's waking: `turn`, its page, its morph, where on the rest pose it begins and how far it runs) |
| `sheet` | what the body wears in the page's place once its pictures are there (2026-12-28): `size`; `grain`, how many cells it has across and down of the size a texel of the baked page had (what goes texel by texel in the game, a death or grit, goes by them); `pieces`, each a picture's name (`public/creatures/textures/<name>.jpg`, or `people/`: `from`), where it lies, how large, and for which `skins`; `patches`, small paletted pictures in the file itself, whose alpha is how much a texel is lit; `glows`, maps of how far the pictures' own colours are lit, one byte to four texels each way. With a sheet, `pages[0]` is a small page in the sheet's own layout that stands in till the pictures are there | yes |
| `skins{}` | which pages a variant wears (`base`, `eldritch`): same mesh, same clips (a variant or a phase whose body is unlike its creature's names a file of its own instead: 2026-12-14, §13) | yes |
| `clips[]` | name, frames at 60 Hz, loop, `stride` (metres a cycle, or radians for a turn), markers, and tracks | yes |
| a track | one bone's rotation (always), translation (root, and bones that stretch) or scale (soft bodies): key frames uint16 and values int16, key-reduced to a tolerance | rotation, translation; a morph's weight (2026-12-03, the Being: kind `morph`, its `bone` the morph's index); a bone's own swell (2026-12-12, kind `scale`: about its joint along its rest axes, not handed to its children; a body that has one carries four texels a bone, `SKIN_SCALES`; `tools/creatures/scales.py`) |
| `chains[]` | bones that never rest: a tail, a tentacle, a rag, a slack jaw; stiffness, damping, weight and an idle sway, solved in the game each frame over the clip | yes (the ghoul's rags) |
| `morphs[]` | soft bodies: sparse vertex offsets, weighted by a clip's `morph:<name>` tracks; sixteen at once in the shader (four until 2026-12-12: the first four on the vertex, the rest from the batch's `uMorphs` texture, `SKIN_MORPHS_MORE`) | yes (the Being from Beyond, 2026-12-03: for each morph and level the vertices it moves and their offsets, int16 of a scale, `tools/creatures/morphs.py` and `render/models/modelMorphs.ts`; a row's weights in its state's texel 15 (texels 26–29 since 2026-12-12), added before the skinning under `SKIN_MORPHS`, the first run on by the shader's own quiver, `SOFT_QUIVER`); one a body, of the first four, may turn the light on the skin as well as move it (`bends`, a module’s `BENDS`: 2026-12-24, a face under ’Umr at-Tawil’s cloth) |
| `spine` | a serpent: the bones in order with their lengths; the game lays them along the path the head has covered, the clip keys the head and the wave | no |
| `members` | a swarm: how many, how far they scatter, each one's phase; every member is an instance of the same small model in the same batch | yes (the rats, 2026-12-03: `count`, `spread`, `length`, `lead`, `slots` of place, heap and phase; `render/models/modelSwarm.ts`) |
| `form` | the bodiless: no mesh (`lods` empty), a list of layers with the same skeleton, clips and markers, so its blows keep their timing: `ribbons` (strips of rows of two skinned points, each with its veil and how far along; one draw for every creature of the model), `light` (cards and halos at bones, lit of themselves), `matter` (motes shed at the ribbons' tips, a budget), `distortion` (the veil's shimmer, in its own vertex stage: no full-screen pass); `formHit` beside `selfHit`, what `tools/creatures/formhit.py` found (2026-12-03) | yes (the moon-bog wraith, docs/creature_models/moon_bog_wraith.md) |
| `gleam` | a light in a thing it carries: the bone whose swell is how far it is lit and how much of that beats, the part that is lit, how wide it is; the surface near it, its halo and the cuts in its cloth take their light from it, and those cuts close (2026-12-24; a module's `GLEAM`, `render/models/modelGleam.ts`, `shaders/gleam.ts`) | yes (’Umr at-Tawil) |
| `lined` | the insides of its garments are drawn too, dark: silk with nobody to be seen in it, where the sky showed through a slit (2026-12-22; a module's `LINED`) | yes (the High Priest's first body, the Great One) |
| `selfHit` | what the gate found (2026-12-03, `tools/creatures/selfhit.py`): its version and depth, the deepest any part lies in another on any frame, every pair past the depth by clip and frame, and the digest of the blob it was measured on; `tests/modelSelfHit.test.ts` holds it | yes |

How each plan uses it:

- **Jointed** (the ghoul, the dead, men, hounds): bones and one skin; limbs placed by two-bone IK when the clip is
  solved, so the game only plays rotations.
- **Winged** (night-gaunts, Shantaks, the Festival's hybrids): the same, with membrane vertices weighted across the
  finger bones; a fold is a pose, not a morph. Their `flight` cycle steps by time, their walk by ground.
- **Many-limbed** (Mi-Go, Elder Things, crustaceans): more bones, up to the budget; a limb that is not keyed for a
  blow is a `chain`, so a pincer or a feeler never stops moving without a key for it.
- **Serpent** (Yig's children, the Dhole, serpent men's coils): `spine`. The body follows where the head went, so it
  cannot slide; a strike keys the first bones over the trail.
- **Soft** (shoggoths, the formless spawn, the Being from Beyond): a few bones for mass and reach, `morphs` for the
  surface's change and the world shader's own displacement (`writhe`, already there) for what never rests.
- **No bones at all** (the star-spawn, 2026-12-22): its entry's `squeeze` (`data/schema.ts`) says what it can be pressed to, which arms
  it sends before it and which trail. The walls about it then turn its arms in and press its bulk, over whatever clip it is in, by one
  rule for what is struck (`systems/squeeze.ts`, `systems/squeezeLimbs.ts`) and what is drawn (`render/models/modelSqueeze.ts`): no clip
  is made for it.
- **Swarm** (rats, Yig's snakes): `members`. One draw for all of them; the swarm's capsule is the simulation's, the
  members only fill it.
- **Colossus** (Dagon, Hydra, Cthulhu): 256 bones (128 until 2026-12-12), two pages, parts whose capsules become the hurt zones (§9), the
  stoop a clip; its shadow is drawn from its lightest level of detail.
- **Bodiless** (the wraith, the Colour, the Haunter): `form`. Made in Phase 3 with the moon-bog wraith (2026-12-03): its
  ribbons are skinned as a mesh is, by the same row of bones, through `CREATURE_FORM` in the model's shader
  (`render/shaders/formRibbon.ts`), drawn double-sided and dithered by their veil; `render/models/formViews.ts` keeps its
  light, its mist and its parted veils. Nothing through itself is `formhit.py`'s (every pair of ribbon triangles on every
  frame, its chains swung as the game swings them), as `selfhit.py` is a mesh's.

Drawing, for all of them: every creature of a model is one instance of one batch (an instanced mesh for each level of
detail). Each instance has a row of a float texture: four texels of its own state (how lit, how far gone, how wrong,
its realm tone, its place; since 2026-12-12 a header of 32: its parts' states, its wounds, its morphs' weights) and two texels a bone (four for a body that swells a bone: its swell and where that leaves its joint) (its turn as a quaternion and where it carries the model's origin, so the
shader places it with no other transform; since 2026-12-02 blended as dual quaternions, below). What a blade has parted is drawn with a mesh of its own, cut from this one, since 2026-12-30 (docs/IMPACT.md §7).

## Measures: the world and the investigator

Read from the running game's scene by `node tools/creatures/measure_world.mjs` (the university's grounds at the start: every
mesh in the world's material within 90 m of the investigator; a median is weighted by area):

| | triangles | median edge | texels to the metre |
|---|---|---|---|
| the investigator | 5,778 (every weapon's parts among them) over 9.3 m² | 0.135 m | 115 |
| the people | (many) | 0.139 m | 116 |
| the world's wood (houses, fences) | | 2.38 m | 65 |
| the world's rock | | 0.56 m | 35 |

So a creature sits between the figures (115 texels to the metre, about 620 triangles to the square metre) and the props
(35 to 65). The ghoul came out a larger body than its picture suggests, 7.2 m² of hide: at 2,978 triangles it has 415
triangles to the square metre (a mean edge of 7 cm), and its one 256 px page gives it 53 texels to the metre (80 on the
head, 64 on the hands). That is under the figures' density and within the world's; it is the brief's page size for a
standard enemy, spent on a big one. The page is only 42% used (Blender's smart projection cuts 324 islands, and islands pack
badly): the first thing to mend in Phase 2 is the unwrap, which is worth about 70 texels to the metre on the same page.

## The machinery (Phase 1)

**The recipe and the switch.** An entity has `model: { asset, skin? }` beside its `sprite` or `assembly` (`data/schema.ts`;
a variant's override names another skin of its base's model). Its size and capsule stay the sprite's (`data/bodies.ts`).
`render/models/modelSwitch.ts` is the one switch (2026-12-04): a creature whose recipe the author has approved
(`model.approved`; since 2026-12-24 every one) is drawn as its model by default, one not approved as its sprite; `?models` shows every model (`?models=bilinear`
filters the textures), `?models=off` keeps every sprite; `?spawn` and `?bestiary` show every model. Nothing in `src/systems`
reads it. Before, it was one switch for all, off: a model was seen only with a flag, and never played.

**The loader.** `render/models/modelLoad.ts` fetches `creatures/models/<asset>.s7m` for every entity of the edition that
names one, under the veil with the arenas' models and the flora, only when the switch is on; `modelFormat.ts` reads the
container (pure: the tests read it in Node). A model that fails to load leaves its creature a sprite.

**The material, in every pass.** The creature's material is the world's (`createWorldMaterial({ skinned: true, character:
'creature' })`) with a skinning block, `CREATURE_MODEL` in `shaders/world.ts` and `shaders/skin.ts`. Every creature of one
model and skin is one instance of one mesh (`modelBatch.ts`); a float texture holds a row for each: four texels of its state
and two texels a bone, its turn and its place in the world (blended as dual quaternions since 2026-12-02). The passes that show a creature today, and how a model is
in each:

| pass | a sprite today | a model |
|---|---|---|
| the picture | an instanced billboard batch | the batch's instanced meshes, in the scene |
| the moon's shadow map | its picture as a cut-out stood across the light (`silhouetteCasters`) | its own geometry, depth only, by its far faces, in the same casters' scene (`castSilhouettes.join`) |
| the lantern's shadow map | the same | the same |
| the lamps' shadow maps (eight lamps, all round each: 2026-12-28) | the same | the same |
| the moon's far map (since 2026-12-27; until then no creature was in it) | the same | the same |
| the sea's reflection, a mirror | the scene drawn again | the scene drawn again: its meshes are in it, and the world shader's clip plane holds |
| what seats things on the ground (`render/grounding.ts`: the shadow at a foot, the shaded corners) | by its depth | by its depth, which is now its own; a body takes `GROUNDING.body` of it, so that a horror in a corner is still read |
| the post pass (wet ground's mirror, the mist) | by its depth | the same |

**The clip player.** `modelPose.ts` (pure): a clip sampled into each bone's rotation, two poses mixed, a reaction laid over
another, the pose turned into matrices, and the chains (what never rests: springs on the bones a model marks).
`modelPlayer.ts` (pure): carried, it idles, walks and runs by the ground covered and shuffles round by the angle turned; a
move of the simulation plays its clip through the move's own frames, a blow's retimed through its `hit0` and `hit1` markers
as the investigator's are; a wound lays a flinch from its side; a change of clip is taken up by the game's inertialization
(`render/inertia.ts`, at most 0.15 s). It tells each marker it passes (footfalls, strikes, a cry): nothing listens yet
(Phase 2 moves the footfalls and the sounds onto them). `modelViews.ts` reads the simulation and fills the batch;
`creatureViews.ts` asks it for each creature and draws the sprite only where it answers no.

**Load and detail.** The batches are made before the first frame, so their programs are compiled with the world's
(`pipeline.compile`): no hitch when a creature first appears. Three levels of detail, taken at 14 m and 30 m from the eye;
`render/autoQuality.ts` `MODEL_RUNGS` scales those distances by the picture's rung (1, 0.7, 0.45) and drops the models
from the shadow maps on the lowest.

**The tools** (`tools/creatures/`, on `tools/player/`'s pattern; `bpy` a tool only):

| step | file | what it does |
|---|---|---|
| fetch | `fetch.py` | the CC0 sources into `build/sources/` (never committed), each a row with its licence |
| the game's numbers | `export_data.mjs` | a creature's capsule and compiled moves into `build/game.json` |
| build | `creatures/<id>.py`, `sdf.py` | the body as clay (round cones, ellipsoids, cuts, each owned by a bone) made a dense mesh by surface nets |
| | `mesh_ops.py` | Blender: the triangle budget, smart-projected UVs (packed here, by a skyline), two lighter levels, occlusion by rays |
| rig | `rig.py`, `jointed.py` | bones at rest with the world's axes; weights from the clay each bone owns, shared with its kin; IK for arms and digitigrade legs |
| paint | `paint.py`, `creatures/<id>_paint.py` | each texel found on the body, painted from the projected frames, the scans and code; padded, brought to a palette (since 2026-12-28 what is seen of it is what no generator made: a knife, an eye set in) |
| key | `keykit.py`, `creatures/<id>_clips.py` | channels keyed over frames, layers for what never rests, solved every frame, checked, key-reduced, quantised |
| bake | `build.py`, `s7m.py` | the container |
| dress | `wear.py` and its `wear_*.py` | since 2026-12-28: the pictures the generator made, worn on their own unwrap in place of the painted page ("The generator's own picture, worn as it was made") |
| check | `check.py` | budgets, the page's stretch, every clip's warnings, the markers against the game's frames; a clip's frames drawn |
| preview | `preview.py` | a small rasteriser for building; a look is judged in the game |
| in the game | `tools/creature_shots.mjs` | block-out, turnarounds, a clip's frames and videos, beside the sprite, in the arena or the open world |
| cost | `bench_models.mjs`, `measure_world.mjs` | frames with sprites and with models; the world's texel density |

**The demo.** The only new table is the files themselves, named by roster id: `tools/demo/assets.ts` ships
`creatures/models/<id>.s7m` for each creature the demo keeps that has one, and no other; the `model` recipe rides in the
entity's own row, pruned with it; the leak check's rule that a build holds only the files the demo ships covers the folder;
`tests/demo/art.test.ts` holds both ways.

## The generator's own picture, worn as it was made (2026-12-28)

The author, 2026-12-27: "All new 3D enemy models feature high-quality, original Tripo-generated textures that were previously baked to achieve a retro
aesthetic; however, most results now appear excessively crude. Please apply the original Tripo textures to all in-game enemies without baking them. Instead,
apply minor optimizations only where necessary, as the in-game retro filter will handle the remaining stylistic processing. Also improve the player characters'
and NPC textures as well." (The people: [FIGURE_MODELS.md](FIGURE_MODELS.md); the investigator: [PLAYER.md](PLAYER.md).)

**What was wrong.** A generated body comes with a picture of 2048 by 2048 texels on an unwrap of its own. Every model threw both away: its mesh was brought
down to its budget and unwrapped anew onto one page of 128 to 2,048 texels (256 or 1,024 for most), the picture was sampled onto that page, repainted in part by code, and brought to 112 to 224 colours. An ordinary
enemy kept 61 to 98 texels to the metre of the 735 to 1,020 its picture had: a texel 1.3 cm wide, in blocks one could count, under a post pass that makes
its own blocks. What the author saw as crude was that.

**What is done now**, by one step after the build, `python3 -I tools/creatures/wear.py <id>`. The shape, the bones, the clips, the parts, the morphs and the hurt shapes of the
shipped model stay as they are. Its mesh is laid on the generated body again and *worn on that body's own unwrap*: each triangle is given the place of its corners there,
cut where an island of the unwrap ends, and held against the original's own colours at 4 to 16 places inside it, at each level of detail by the size a pixel of the game has where that
level is first seen (7 mm, 3.4 cm, 7.2 cm; on a creature smaller than a man a 250th of its height, for the bestiary shows it as large as one). Where it shows another colour it is cut finer, until it does not. Nothing is sampled, and nothing is brought to a palette:
`public/creatures/textures/<piece>.jpg` holds the picture the generator gave, and the model is drawn with it. The game's post pass does the rest, as the author said. A few triangles no cutting brings right, for the generator cut fur and the insides of folds into
islands smaller than a pixel (a hundredth or two of a man in a coat, a fifth of a cat): these are left whole and have a picture of their own ("Laid anew", below).

| the step's part | file | what it does |
|---|---|---|
| the original | `wear_source.py`, `wear_bodies.py` | the generated body laid in the shipped mesh's rest pose; which pieces a body of several has (`TABLE`, the kits `shells.py` and `shelled.py`), or a creature's own `creatures/<id>_wear.py` with `laid(mod, sk)` |
| the cut | `wear_cut.py`, `wear_fit.py`, `wear_seams.py` | the triangles cut along the islands' borders and where they are off; what a cut leaves open is closed; a corner takes the part, the weights and the morphs of the place it was cut from, so that a severed limb leaves a closed stump |
| the sheet | `wear_sheet.py` | what a body wears laid out on one sheet of at most 4096 by 4096: its pictures whole, its patches beside them; a picture finer than can be seen beside the body's chief one is laid smaller, its side in steps of 64 texels (`<piece>_<side>.jpg`) |
| what code made | `wear_paint.py`, `wear_match.py`, `wear_kept.py`, `wear_swatch.py` | shells no generator made (a knife, a rope, a flute, a lid, the skin under a coat): painted by the creature's own painter at up to four times the old grain (on a page of 2,048 at the most: twice for a body whose page was 1,024), brought to the colours of what they join (`MATCHED` in its `_wear.py`: left as the painter has them), and laid on the sheet as *patches*. Where it is a skin, the painter lays matter from an original on it (`wear_swatch.laid`: a piece of a picture seen straight on, from the creature's own body or another's), so that it does not stand beside real hide as a flat colour. A thing the repository's code made lies so near the hand that holds it that it would be given the hand's skin: `HANDMADE = ('sword',)` names the bones that carry such things, and nothing on them is given a generator's picture (Simon Orne's sword had turned the pink of his fist). The other way about, `HUNG = {1: ['feelC', …]}` names the bones that carry one of the originals, by its number: the moon-beast's feelers droop at rest, far from where they were generated, and their ends had taken the hide's picture. And what is brought to the colours of its neighbours loses its own: a thing that is meant to differ (steel, brass, an ivory tooth) is named there, or the module says `MATCHED` |
| what is lit | `wear_lit.py` | see below |
| second skins | `wear_skins.py` | see below |
| does it look the same at every distance? | `wear_levels.py` | see below |
| what is laid anew | `wear_anew.py`, `ANEW` in `wear_bodies.py`, `STUBBORN` in `wear_fit.py` | see below |
| the file | `wear_file.py` | the container with its `sheet`; the page that stands in till the pictures are there (256 px) |
| the shadow | `wear_cast.py` | each level's `cast`: the triangles it had before it was cut, by the points it has now. A shadow has no picture, and a body is drawn into every map a light makes: cut, all bodies together had five times the points in each map (5.1 million against 1.0, all levels) and twice the triangles, in the very same surface |

**Lit marks.** The old painters laid eyes and lights where the baked page needed them, and on the generator's own picture they stood beside the real ones. A creature's `_wear.py` says, for each skin:
`DROPPED` (balls within which no mark of the painter is laid, or `...` for the whole body), `LIT` (how far the generator's own colours are lit of themselves, a function of the colour and the
place; `eyeballs([(middle, radius), …], lit)` for eyes) and `EYES` (where the painter does draw them, on a body whose generator left them blank). A place lit only faintly keeps the picture's own colours: how far it is
lit lies in a small map of its own (`glows`), one byte to four texels each way; a bright mark is a patch. The mesh is cut finer about the eyes, and the module's `eye*` anchors are set on the front of the real ones: the game draws
their glint from afar there.

**Second skins** at the same grain: `wear_skins.py` carries what the old second page changed over to the originals' colours (`SHOWN` the skin its pictures are of, `REPAINTED` the others, `WHOLLY` a function of both colours): the four eldritch skins, Bokrug's idol and Bokrug awake, Hypnos's hair gone white, 'Umr at-Tawil's gaze. Each is a picture of its own, `<piece>_<skin>.jpg`. What is to lie in the picture's own grain is laid on it there (`OVER`): the eldritch ghoul's void green seeps from the cracks that are in its hide. Each is painted for every level of detail: a farther one is cut by itself and lies in part where the nearest does not, and Bokrug's idol, painted for the nearest alone, had black rags on its back and brow from a few steps off till 2027-01-02. `wear_levels.py` holds the farther levels of a body against its nearest in every skin, and `wear.py` says what it finds of each body it dresses (next to none is right; past 1 % it asks for a look).

**Laid anew.** Two things keep their own uncut triangles and get one full-colour picture, `<id>_laid.jpg`, each of whose texels is the original's own colour at that place, two to a pixel of the game or as fine as the original has it. The pieces laid many times on one body
(`ANEW`: Shub-Niggurath's ropes, a yithian's limbs): cut along the islands of the original, a limb laid twelve times would cost twelve times the cuts. And of every other piece the triangles that still show what is not due there when all is cut (`STUBBORN`): before that was done a cat's flank had
facets of the wrong fur on it, and a sailor's coat black splinters of its own lining. That is a second sampling, in plain words a bake; nothing is painted, evened or brought to a palette in it. A small triangle that lies across an edge (a lip, a border of two colours) is first held
place by place against what is due at each (`WITHIN` in `wear_fit.py`): its one middle and its mean disagree though nothing on it is wrong, and laid anew for that it had become a flat chip of colour at the corner of a mouth.

**Where a body goes past its picture.** A mesh has places the generator never made: a stump that was closed, a flank swollen in code, a hole filled where a stray pipe was cut off. What lies nearest in the picture is then a rim, drawn out into streaks. Such a place wears the creature's own skin from right beside it,
told in its `_wear.py`: copies of its triangles, moved there by a turn and added to its `Source` (`wamp_wear.py`, `deep_one_eldritch_wear.py`), or its cloth turned over the hole's edge, a second `Carried` `fused` with the piece (`ancient_ones_wear.py`; its own `laid` goes before the kits' `TABLE`). A limb the generator did not
make is a smaller copy of one it did (`gnoph_keh_body.py`, `curwen_pit_thing_stump.py`). A foot, a hem or a collar the picture stops short of is covered from the same body: the Other Gods' left heel by the hide of its right one, the slanting ring behind the heads of Mother Hydra's eels, drawn out where they were straightened, by the hide on either side of it, a skirt's lowest edge laid on the last rim of cloth the
generator drew, a heap in a robe by its own folds turned over. A kit's piece is asked by the closed surface its mesh was cut from (`wear_laid.py` `_cut`), or a coat takes its lining for its outside. Which original a triangle belongs to is told by the nearest of its corners (`as_told`), or by points all over it: a mesh of few large triangles beside a fine one, or a part as thin as a feeler, is told wrongly by its corners alone
(`all_over(…, many=4)`). And what was worked out from an original and laid down beside it (`build/<id>/cut_*.npz`) must go when the original is brought in
anew or turned: the Ancient One's robe wore its own picture a quarter turn off until that was seen.

**Shells that shared a place on the old page.** On some baked pages two shells lay on the same texels, or a shell on none: Azathoth's domes came out half pure black so, as his mouths' throats had been painted there. `wear_fit.py` sets such a shell aside before the page is trusted for it (`_aside`) and asks only where the page was painted (`_painted`), and the
picture laid anew takes no texel that nothing was drawn on (`wear_anew.py` `_drawn`, `_filled`). Pure black on a dressed body is the sign of it: look for it after every dressing. What is truly dark down a throat is told by lines of sight, not by depth: a place that is seen between a mouth's lips alone, and from nowhere outside (`azathoth_throats.py`).

**How much of it is code's**, `wear.py` says at its end, by area. It is nought for most. It is much, and right, where the repository made the thing: the Gorgon's ten ropes of hair (45 %), the flying polyp's tendrils (28 %), the wall of Curwen's pit (24 %), the table and the two machines the whisperer sits between (20 %).

**What a tale forbids** (§6, rule 4) is put right on the generator's picture itself, at its full size, by the least that does it: `tools/creatures/mends/<id>.py`, one function a picture, each quoting the words it answers to, run by
`python3 -I tools/creatures/wear_retouch.py <piece>` (`wear_retouch.Picture`: `dye` turns a hue and `light` and `evened` balance a light, both with every wrinkle and gleam left where it is; `healed` grows the skin about a place over it; `taken` lays one part of the body over another, a good eye over a spoilt one; `covered` lays a piece of an original over a place). A mend that looks for hair, or cloth, by its colour alone takes the shaded half of a grey face for it: tell it by place as well (`great_ones.py` `_face`: how far ahead the hair begins at each height). Painted in are only a few eyes the generator left blank, smeared or as dark hollows (with `eye`: Simon Orne's, Edward Hutchinson's, the triton's; by their own mends: the Cthulhu cultist's, the Great One's, the Gnorri's) and the markings a tale names and a picture has not (rings, spots). 159 of the 219 originals are touched so, and eleven more pictures are one of them taken once more in another colour (`COPIES`); the others are the generator's to the byte, or the same picture at fewer texels. They are named in
`public/creatures/models/CREDITS.md`. After a mend `wear_retouch.py` names the creatures to be dressed again: what is laid anew, a second skin, and what was painted to match have the old colours until then.

**Bodies built in code** have no generator's picture: Brown Jenkin, the rats, the children of Yig, the formless spawn, the Haunter, the Being from Beyond, the Shunned House's entity, the Unnamable. They keep their mesh and their unwrap and get one full-colour picture, `<id>_painted.jpg` (`wear_plain.py`), painted by their own painters
in matter taken from the originals the game has: a cat's fur for Brown Jenkin's, an old man's face for the one on it (`wear_swatch.py`: a piece of an original looked at straight on and laid over the body in laps, as a furrier lays skins, its hair turned the way the body's lies).
Yog-Sothoth is left as he was: the film on his globes is reckoned for every pixel (`shaders/globes.ts`), and no picture lies on him; nor on the four of light and mist, which have no body.

**The painters** see a page as fine as the original, and four things of them changed with that. A painter that begins from the generator's colours takes them as they are mended (`body.tex = wear_sheet.original(ID)`), or a second skin is laid on what the first no longer wears. One that tells the repository's own parts by "the last triangles of the level" asks `surf.last`, how far from the end of the *shipped* level the triangle under a
texel comes: the cutting makes new ones behind them. What code made has one place on the page for all its levels: it is painted as the finest has it (`order` in `paint_surface.py`; until 2027-01-02 the last came last, and a strap took its edges and its stitches from the few flat triangles it has at thirty metres). And the pattern sizes that suited a texel of 1.3 cm are too coarse now: a painter's scales, wrinkles and stitches are looked at close by.

**How they take the light** (`PICTURE_LIGHT` in `src/data/creatureFx.ts`). The old pages had been held dark, and the light was made for them: 28 % more in their high lights, and a dull colour raised up to 2.5 times by its realm's tone. The generator's pictures come bright, with their highlights painted in, and by a full moon a pale head burnt out to white.
A body with a sheet takes 24 % more in the high lights, from two thirds of white up its light comes on ever more softly, and its colour is never raised by the realm, of which it takes a fifth (`PICTURE_TONE_SHARE`). That was set by measure against the old pages in the same place, by moon and by lantern (median, ninth tenth and brightest hundredth of what the body covers), after a first setting without any of it had left pale faces a tenth to
a fifth duller by lantern. A creature that still falls short is put right in its picture; where that is near white already and has nothing left to lift (twelve of the palest, by the same measure in the whole game on 2027-01-02), its high lights are opened further by name (`PICTURE_GLEAM`), under a later and higher shoulder (`PALEST_SHOULDER`): the screen has one of its own behind it (`HDR`), and the two together had let nothing past five sixths of white.

**In the game** (`src/render/models/modelSheet.ts`). A sheet is put together on the graphics card when a body first asks for it: its pictures are fetched and opened in a worker (`pictures.ts`, `pictureWorker.ts`), drawn into one texture with mips, its patches over them. Until then the body wears the page in its file. A loading
behind the veil waits for them, and in play they are sent for before they are seen: twice a second, by the clock on the wall, those of every creature that stands ready in the world (`modelViews.ts`, `expect`), of what each may turn into or call up next (`modelForesight.ts`: a boss's later forms, its
eldritch skin, its servants), and of the people within 45 m (`actorViews.ts`). `SHEETS` holds how many are kept (20 of 2048² in play, and more only while bodies about wear them: what is let go is what none has worn for 30 s; 6 in the menus) and how much is drawn a frame. A picture
that fails is asked for again, up to six times in all, and the body keeps its small page meanwhile; a lost graphics card is dressed anew. What lies open in a body that is cut (`rawOf` in `modelBatch.ts`) keeps the page of flesh it has in every creature: a sheet's alpha runs the other way about from a page's, and that page is turned round for it. A body lent to the sky or to a town
(`lentBodies.ts`) is toned as a creature's own is (`modelTone` in `spriteTone.ts`).

**What holds it**: `tests/creatureModels.test.ts` (every picture a sheet names is there, at its size, and none lies there unworn), `tests/modelSheet.test.ts` (every triangle whole on one picture or patch; the store: failures, a lost card, a loading, the menus), `tests/modelGore.test.ts` (a closed stump at every level), `tests/demo/art.test.ts` (the demo ships its creatures' pictures and no other).

**What it costs**, measured (103 dressed bodies against the same bodies with their baked pages; 2027-01-02)

| | before | now |
|---|---|---|
| Model files | 201 MB | 274 MB |
| Pictures beside them | none | 300 files, 207 MB |
| The people, with their pictures | 14 MB | 31 MB |
| One body's picture on the graphics card, in the middle and at most | 5.6 and 23 MB | 29 and 90 MB |
| Triangles near, in the middle and at most | 12,000 and 34,000 | 21,914 and 77,359 |
| Past 14 m | 6,000 and 20,000 | 8,968 and 47,213 |
| Past 30 m | 2,800 and 14,000 | 4,116 and 20,278 |
| Points the creatures' shadows are made of, all three levels of every body together | 1,881,951 | 1,014,185 |

The triangles are the old surface cut along the picture's islands, not new form. What each creature needs about one place in the world comes to 169 MB in the middle, 347 MB at the 95th place of a hundred and 568 MB at the most: `SHEETS.game` holds 447 MB and grows only while more is worn. Measured with twelve creatures at once in the empty arena, the same ones at the same places in the old game and in the new, two rounds each: the game's own work for a picture is the same (15 ms held still, 50 to 57 fighting, in both), and so are the draw calls (58). What grew is what the card draws: the whole picture has 476,000 triangles where it had 373,000 with twelve everyday foes, and 792,000 for 391,000 with twelve of the very finest (three Elder Things, three Gnoph-kehs, three Yithians, three serpent men). Drawn in software, where the processor does the card's work, such a picture takes about a quarter longer; what it is on a real card has to be looked at there (F3).

**For a creature made or changed from now on.** `build.py` writes the model as before, with its small page, and says at its end what comes next; `wear.py <id>` dresses it, and must be run again after every `build.py` (which writes an undressed file: the test above then finds its pictures unworn) and before `hurt_bake.mjs`.
It needs the generated bodies unpacked under `tools/creatures/build/<piece>/`, each with the picture that came with it (`tripo_body.py` lays both down: `body.npz`, `original.jpg`). They are never committed: a Tripo body is on the author's account. `tools/creatures/originals.py` says which task each of the
219 is and which way it was brought in. The eight bodies built in code, and every painter that takes matter from an original (`wear_swatch.py`), need the pieces their paint modules name.

Where they are not at hand, the ways that need none of them: `reclip.py` (new clips), `foley.py` and `weigh.py` change a dressed file in place and leave what it wears alone; `repaint.py` refuses one. To dress a creature again without building it, from the last undressed models:
`git show 8f8ae457:public/creatures/models/<id>.s7m > <dir>/<id>.s7m`, then `wear.py <id> --from <dir>` (not the Elder Thing, the Gnoph-keh and the pit thing: they were built anew with their pictures, and need `build.py` first). If the shipped model has had new clips since, that would put the old ones back: `wear.py` compares them and refuses, unless told `--clips`. Then `wear.py --tidy` takes away the pictures nothing wears any more.

## Treatments (§7)

Everything a creature's picture has today, and what became of it on a body. "Carried" is in the game now, for the ghoul;
a phase's number says when it is due, because nothing made yet needs it.

| what the picture has | on a model |
|---|---|
| its realm's tone (`spriteTone`, `spriteGrade`) | **Carried**, the same function for each creature (a texel of its row). The texture is brought to the painted frames' own mean colour, so the tone measured on them turns it as it turned them. |
| the lantern's reveal of its own colours; the lamps' warmth | **Carried**, per pixel, by the lantern's light there; the same numbers. |
| eyes and lit marks that keep their light; their halo out of the dark and the mist | **Carried**: texels lit of themselves (the palette's alpha), and a halo at each eye's anchor when the head is toward the lens (`creatureGlow.spot`). |
| the shadow it casts | **Replaced by the real thing**: its geometry in the moon's, the lantern's and the lamps' maps. The blob under it is kept, as wide as the model. A `form` casts none (it is not in the casters), as its sprite, a spectre, cast none; the blob under it is the game's, as under the sprite. |
| the light on it (round 113: per-pixel moon and lantern shadow, a light behind darkens it, the ground's bounce, the sky) | **Carried by the world's material**: the moon's, the lantern's and the lamps' shadows per pixel, each face by how it turns to the light, with a floor so it is read from any side (moon 0.42, lantern 0.36), and a creature's ambient (0.82 below to 1.16 above). **Retired**: the painted edge's shade and the Relight setting, which stood in for the faces a body has. |
| its depth, its grain, the far average of its texels | Its depth is its own. The grain is the texture's. Far off it is drawn from the page's lighter mips (nearest), not from an average of a billboard. |
| feet sunk in snow and mud | **Retired**: a model's feet stand on the ground (§12 holds them to a centimetre). |
| wading: the sea across the body, the wavering under it, rings | **Carried (Phase 3)**: the sea's surface cuts a body by depth, as it cuts the world; under it the body wavers aside by whole texels of its drawn art in the vertex stage and takes the water's colour, with a line of foam where it meets it, by the picture's own GLSL (`WADE_GLSL`, `WAVER_GLSL` in shaders/bodyMatter.ts). Its rings spread where each hand or foot comes down in the sea (its clips' contacts), not from its middle. No foe stands in the sea in the world as it is, picture or model (docs/DECISIONS.md, 2026-12-02), so it was shown there with that hold lifted for the shot: `creature_models/p3_treat_wade.png`. |
| rain: the hide darker; drops on the head | The wet hide is **carried** (the world's own, for a character). Drops on the head: **carried (Phase 3)**, on its own head (its first head anchor: the ghoul's brow), not a billboard's top. The combat arena has no weather, so it was shown there with rain lent to the picture for the shot: `creature_models/p3_treat_rain.png`. |
| the realm's matter on what faces up (snow, sand, soot) | **Carried** (the world's coat on a character). |
| the eldritch variant | **Carried**: a skin of the same mesh and clips; a cold rim at its edges by the way they turn from the eye (none on a body whose own colour it would falsify: `MODEL_RIM`, `data/creatureFx.ts`; 2026-12-22, the High Priest's greyish-white hide); the tier's wrongness through the world's own `writhe`. |
| the hallucination's glitch (a phantom, a decoy) | **Carried**: bands of the body slip aside and snap back, at the picture's cadence, in the vertex stage. A failing mind's small slips of a real creature (`uMind`): **carried (Phase 3)**, by the picture's own numbers (`MIND_SLIP` in data/creatureFx.ts): eight bands of its height, each now and then slid a texel or two of its drawn art (3.4 cm for the ghoul) across the lens, in the vertex stage (`creature_models/p3_treat_mind.png`: two beats, and what slipped). |
| the hidden layer's fade, the stalker's shimmer | **Carried** as an ordered dither of the whole body. The dissolve between a sprite's views is **retired**: a body turns. On a `form` the fade thins the same dither its veils are drawn by, and the phantom's slips move its ribbons as they move a mesh. |
| a boss's arrival | **Carried (Phase 4)**: its coming into view is the same dither, and its scene may bid its body act (`does`, told by `BodyAct`: the Hound throws its head back for its howl; render/cinema.ts). Rising out of the ground is for the great bodies (a lathe, a mound), none of them a model yet: **Phase 8**. |
| death: its texels go in the style of its matter | **Carried**: it falls (its clip), then goes texel by texel in its page's own space, a rim of light about what is going; its shadow loses the same texels. The sprite's sinking is **retired**. Each horror's own death: **carried (Phase 4)**: its order, motion, tint and rim, read from the picture's own tables by where a texel lies in the rest pose, its motion moving the vertices and the whole body drifting as the picture did (shaders/deathModel.ts); its shadow loses the same texels. The picture's squash (`sx`, `sy`) is not carried: a body has its own fall. |
| a blow's flash | **Carried**. |
| wounds where it was struck, blood, the killing cut, the pool | **Carried (Phase 2, §11)**: a wound stays where it landed, by the blow's kind; a blade's killing cut takes a part at its joint and the piece falls and bleeds; the pool is laid as the sprite's ("Struck and cut"). A `form` (Phase 3) is never cut and never bleeds: a blow's path parts its veils there (the wound texel marked a gap), and they close again over 0.7 s. Its death unravels it into mist from its tips (46 motes), its light going out. A swarm (2026-12-03, the rats): no wound and no cut; a blow throws and flinches the members within 32 cm of it, the killing blow kills those its path crosses and the rest flee and fall; the pool is the sprite's. A soft body (2026-12-03, the Being): a wound is a body's; its killing cut tears its crown away (`split`), which slides off, little lifted, and slumps. |
| a horror's presence (voice, phase, halo), echoes, the stoop | **Carried (Phase 4)**: its voice moves its jaw (`speak`, laid as loud as the voice), its phase's change is a clip laid over what it does (`phase`, on `BossPhase`), and the halo in its blows' colour deepens about its body by phase. Not carried: its glints' gain by voice (its lit texels keep their full light already). Echoes and the stoop: **Phase 8**. |
| the Colour's hue outside the palette | **Phases 5–7** (a form, not a mesh). |
| mist wakes, prints, breath, dust; footfalls heard | Prints: **carried (Phase 2)**, laid where the clips' feet come down. Dust: **carried (Phase 3)**, raised where they come down running hard. Footfalls: **heard (Phase 3)**, on the clips' contact frames (render/audio/creatureSteps.ts); a picture's by the ground it covers at its build's stride, in the same voice (data/creatureSteps.ts; tests/creatureSteps.test.ts holds both). Mist wakes and breath still read the simulation. A swarm (2026-12-03) lays what one body lays: at most nine footfalls a second, one member's at a time, its prints rat-sized (`SWARM.steps`, `SWARM.print`). A body afloat (2026-12-03, the Being: `FEET.orb` is null): none; its clips mark no contact. |
| nameplate, lock-on, camera | Unchanged: the capsule's. `creatureViews.figure` gives the model's top. |
| `?bestiary` | **Carried**: the body turning through its clips. |

## The ghoul

> **Amended 2026-12-04 (nothing invented, §3).** Where the painted frames and the tale part, the tale wins: the ghoul is "roughly
> bipedal, ... a forward slumping": it walks and runs on its half-hooved feet, slumped, its long arms hanging with the claws just off
> the ground (a fall and a pounce still put its hands down); its eyes are the tale's "glaring red eyes", painted red, and their glint in
> the dark is red (data/creatureFx.ts `EYE_LIGHTS`), with no light of their own. The rags (no tale gives it cloth), the bitten and
> notched ear and the growth on the hump (the build's) are gone. What follows is the sheet and the passes as they were; where they
> name those, this note stands over them.

> **Remade 2026-12-09** with Tripo AI: the body, its page, its skeleton and its clips are new ("The ghoul remade with Tripo",
> below the Phase 6b proof); the clay body's sections stand as its history.

### Sheet (§12.1)

**The tale's words** ("Pickman's Model", 1927; `canonLooks: true`, so the tale and the painted frames together are the brief):

> "These figures were seldom completely human, but often approached humanity in varying degree. Most of the bodies, while
> roughly bipedal, had a forward slumping, and a vaguely canine cast. The texture of the majority was a kind of unpleasant
> rubberiness."

> "It was a colossal and nameless blasphemy with glaring red eyes, and it held in bony claws a thing that had been a man,
> gnawing at the head as a child nibbles at a stick of candy. Its position was a kind of crouch, and as one looked one felt
> that at any moment it might drop its present prey and seek a juicier morsel."

> "...the dog face with its pointed ears, bloodshot eyes, flat nose, and drooling lips. It wasn't the scaly claws nor the
> mould-caked body nor the half-hooved feet..."

The game's own words, which do not change: the field note ("rubbery, doglike, crouching, fond of graveyards and good
paintings. They are not mindless."), its voice `meep`, its blow's line in `data/foeBlows.ts` ("claws and teeth at a grave's
edge: a rake dragged, jaws at the wound, mould spores; bone to sickly olive to bruise"), its gore (`sever`, blood `dark`:
"old, thick, near black").

**The painted frames** (front, its left, back; the bite; the eldritch front and left):

![the ghoul's painted frames](creature_models/ghoul_painted.png)

What they say that the tale does not: it goes on its knuckles, the arms longer and heavier than the legs; the head hangs
low before a hump of shoulder, the muzzle drooping; a ragged ridge runs down the spine; rust-brown rags (a grave's cloth)
cross the chest and hang at the belly; the eyes are small and pale, not red; the hide is a mottle of olive, ochre and dark
pocks. The eldritch form opens a third eye in the brow, void green, with green flecks on the shoulders.

**Size and capsule** (data/bodies.ts, unchanged): `hunched`, scale 2.2: a capsule 1.87 m high, 0.484 m in radius. The
painted body is 1.69 m to the ears' tips, 1.20 m across the shoulders, 1.72 m from hand to hand (wider than its capsule, as
the sprite is), 1.48 m from nose to rump. The model is built to those: 1.725 m to the ear's tip, 1.16 m across the
shoulders, 1.75 m hand to hand.

**Parts** (bones in brackets; 37 bones in all):

| part | performs (today's blows; Phase 2 gives it its own) | anchors | severs at |
|---|---|---|---|
| head [neck, head, ears] | the bite: the head thrown forward and down | `eyeL`, `eyeR`, `muzzle`, `brow` | the neck |
| jaw [jaw] | the bite's teeth; a slack jaw that never rests | `mouth` | the jaw's hinge |
| trunk [hips, spine, chest, clavicles] | the lunge's weight | | splits at the waist |
| arms [arm, fore] ×2 | the sweep, the combo's two rakes | | shoulder, elbow |
| hands [hand, three fingers, a thumb] ×2 | the claws of each of those | `palmL`, `palmR` | the wrist |
| legs [thigh, shin, hock, hoof] ×2 | the lunge's spring | `hoofL`, `hoofR` | hip, knee, hock |
| rags [two strips, two bones each] | nothing: they may come off mid-fight (§11) | | their knots |

**What moves at rest**: the ribs' breath; the slack jaw, trembling; the ears, each at its own pace (the left is torn short);
the rags, hanging and swinging late behind every move; the head tilting to listen and scent; the weight passed from one
set of knuckles to the other; the claws kneading the ground.

**Unlike sides** (§3): the left ear bitten short and notched; the right shoulder carried lower and heavier; a growth on
the left of the hump; the rags on one side of the chest and the other of the belly; the pocks nowhere mirrored.

**Palette** (measured from the painted frames, each about an eighth of the body): `#90835c` `#716743` `#5c5434` `#494228`
`#38311d` `#262516` `#1a1a0e` `#0d0c07`; the rags `#6b3a1e` to `#3a1c10`; the eyes `#ede6cc` (the colour
`tools/reviewed_look.py` measured as its lit mark). Nothing of it is an anomaly hue but the eldritch eye, void green.

**Sources**: the author's painted frames (projected on); CC0 surface scans for the hide's grain and the mould (listed
under [Sources](#sources)); everything else is code. No model, part or motion of the web is in it.

### Block-out (§12.2)

Grey, in the game, at 400×225, beside the sprite: rows 5 m, 10 m, 25 m; columns front, three-quarter, its left.

![the ghoul's block-out beside its sprite](creature_models/ghoul_blockout.png)

Judged: at 25 m it is the sprite's creature (a hunched mass on long arms, ears up); at 10 m the knuckle-walk, the hump and
the low head read; at 5 m the dog skull, the drooping muzzle and the hooked claws do. It began too lean (a man in a suit);
the arms, trunk, thighs and head were bulked twice to the painted measurements. It is still a little leaner than the sprite
from the front, where the picture's arms merge with its trunk: kept, because a body with depth needs the gap for its arms
to swing.

## Proof (Phase 1)

Everything below is from the running game (`npm run dev`, headless Chromium, `tools/creature_shots.mjs`): the game's own
low-resolution frame after its post pass, enlarged by whole pixels. The model is on the left of each pair, the sprite on
the right. The pictures are in `docs/creature_models/`; the videos were sent with the phase's report (they are not
committed).

### The ghoul, beside its sprite

- Four sides and two quarters, by the moon alone and by the lantern (400×225): `ghoul_turn_moon.png`,
  `ghoul_turn_lantern.png`; the eldritch variant: `ghoul_turn_eldritch.png`.
- In the open world (the university's grounds: its mist, its lamps, the moon's and the lantern's shadows):
  `ghoul_world_moon.png`, `ghoul_world_lantern.png`; its shadow by the lantern, from above: `ghoul_shadow.png`.
- At the 2× setting (800×450): `ghoul_turn_2x.png`.
- Its clips' frames: `ghoul_clips_carried.png` (idle, walk, run, turn), `ghoul_clips_blows.png` (the bite, with frames 18
  and 21 inside its hit window; the sweep, its claw on the game's arc through frames 22 to 28), `ghoul_clips_hurt.png` (the flinch from the front, the back, its
  left, its right).
- One texture, nearest and bilinear, at 400×225 and at 800×450: `ghoul_filter.png`. **Nearest stays** (2026-12-01, the author:
  "whatever looks better"): at the game's resolution the two are the same picture, and at 2× bilinear smears the hide's mottle
  that the sprite draws crisp. `?models=bilinear` is kept to look again with.
- Videos (model and sprite playing the same move of the simulation): idle, walk, run, turn, bite, sweep, stagger, death. After the
  author's first look (2026-12-01: "the run starts too late, and the sweep looks almost exactly like the bite"): the run and
  the walk again from a standing start, and the sweep as a clip of its own (below).

Not shown, because Phase 1 does not make them: a blow's volumes drawn over the body (§9's overlay) and a dismemberment
(§11); both are Phase 2.

### Size and load

| | |
|---|---|
| the file, `public/creatures/models/ghoul.s7m` | 342 KB (212 KB gzipped) since the charts' unwrap (it was 380 KB): meshes 135 KB (2,195 + 1,307 + 770 vertices at 24 bytes, three index lists), two pages 132 KB, twelve clips 50 KB (from 583 frames of 37 bones), the meta 25 KB |
| the same as a module of numbers | 494 KB (256 KB gzipped), 26 ms to decode before it can be read; in the bundle of every player whether the switch is on or off |
| fetched and read in the game | 34 ms in the arena's load, 96 ms beside the open world's own loading (headless Chromium, a local server) |
| the sprite it replaces | about 162 KB of the 17 MB atlas (105 forms), its eldritch variant as much again |
| all 112 at this rate | The 62 that are not horrors at the ghoul's size: 23 MB. A horror has a 512 px page (four times the texels), 8,000 to 20,000 triangles and a clip for each blow: 1.3 to 2 MB each by the same arithmetic, 65 to 100 MB for 50. In all 90 to 125 MB raw, about 55 to 75 MB gzipped, against 18.5 MB of sprites today. |

What would bring it down, none of it done yet: an unwrap with fewer islands (the ghoul has 2,992 vertices for 1,523 points:
half its vertices exist only because of seams; about a quarter off the mesh), a page at four bits a texel where a body's
colours allow (half off the pages), the lightest level of detail made at load from the middle one (a tenth off the mesh),
and deflating the file (the browser can inflate it without a dependency; 40% off the whole).

### Cost a frame

This container has no GPU: the browser draws in software, where a frame's cost is the pixels filled far more than the
vertices placed. The numbers are a ratio to compare, not frame rates; the author should run `node
tools/creatures/bench_models.mjs bench` and `crowd` on the machines that matter.

A crowd of ghouls before the lens in the arena, drawn as sprites and then as models (`bench_models.mjs crowd`):

| ghouls | sprites, ms a frame | models, ms a frame | more | model triangles |
|---|---|---|---|---|
| 1 | 183.1 | 182.4 | none | 2,978 |
| 4 | 181.3 | 187.6 | 3.5% | 11,912 |
| 8 | 188.4 | 194.0 | 3.0% | 23,824 |
| 16 | 190.8 | 201.6 | 5.7% | 41,736 |

One draw more for the picture however many there are (they are instances), and one more in each shadow map drawn.

The game's own `?bench` (`bench_models.mjs bench`: eight places, sprites and then `&models`) cannot answer here: in
software it runs at 1 to 3 frames a second and reports whole numbers (town 1 and 1, moor 2 and 2, sea 2 and 2, ice city 3
and 2, vaults 2 and 2, sunken city 2 and 3, fungus cities 3 and 3, the court 3 and 3), and no ghoul stands at any of its
eight places, so with the switch on those places draw nothing more than before. The brief's 10% is therefore **not shown**
by the game's benchmark in this phase; the crowd above is the measure there is, and it needs a real card to mean frames.

### What holds it

`npm run check` passes (527 test files, 4,896 tests, `tests/creatureModels.test.ts` among them); `npm run check:demo`
passes (the demo's build ships `creatures/models/ghoul.s7m` and nothing of another creature); of `npm run audit`, the
creature bots and the soak were run and pass (60 tests): nothing the rest of the audit plays was changed, since no file
under `src/systems` or `src/world` was touched and the only data changed is the `model` field (the schema's, the
registry's merge of it, the ghoul's) and a line of the credits; `python3 -I tools/creatures/check.py
ghoul` is clean: no clip warns, every planted hand and hoof slides under 2 cm and stays within a centimetre of the ground,
no joint turns 75 degrees in a frame, no triangle's texel density is past 1.66 times the median, the worst pull of a
triangle is 1.75, and the bite's muzzle is inside the game's hit sphere on each of its active frames (18 cm inside its
surface at the worst: the first use of §9's fit, held by the checker for any blow a creature names a striker for).

### Accepted when (§12), as I judge it

| | |
|---|---|
| its sprite's creature at 25 m | Yes: the block-out sheet's last row. |
| it beats the sprite side by side | **By lantern light, from its sides and its back, and whenever it moves: yes.** It has the volume, the turn and the light the picture cannot have. **From the front, by a low moon, at 400×225: not clearly.** The painter's face (grey mask, lit brow, dark nose) reads at a glance; the model's face is a smaller share of fewer texels and its far side falls dark. The author should judge the front moonlit pair in `ghoul_turn_moon.png` first. |
| no texel stretched past double | Yes (1.66 at most). |
| no joint collapses | None seen in the clips' frames at 400×225 or at 2×. The skin is plain linear blending with no corrective shapes, so an elbow or a knee loses a little volume at its tightest (the death's folded legs most): looked for in the stills, small, not measured. |
| feet slide under 2 cm, sink under 1 cm | Yes, by the checker, for the clips keyed in place. In the game the walk and the run are stepped by the ground covered at one stride each, and blended by speed: between the two speeds they were keyed for a foot slides a little; not measured. |
| nothing passes through its own body | Measured by the parts' capsules through every clip: nothing in the idle, the turn, the flinches, the stagger or the bite; the walk's forearm grazes the thigh by 2.9 cm on one frame; the run's belly meets the thigh by 2.4 cm as it gathers (it was 11.6 cm: the knees now come up outside the ribs); in the death the folded hind legs lie against themselves, as a folded leg does. The rags are springs with no collision: they pass into the thighs when the legs come forward under them. |
| reads in moonlight, lantern light and mist | In moonlight and by the lantern: yes. In the mist of a dark realm, the side of it turned from every light is close to black (the open-world sheet's lower row), where the sprite kept its painted light: it reads as a shape against the mist, not as a surface. That is what "lit and shadowed as the world is" costs; the floors (0.42 of the moon, 0.36 of the lantern) are the two numbers to raise if the author wants more. |

### What I could not judge

How the motion feels at 60 frames a second (I read frames and tiles of the videos, never the videos); any sound (none
follows the clips' markers yet, and there are no speakers here); the frame rate on a real card.

### After the author's first look (2026-12-01)

- **The run began too late.** The walk's and the run's shares followed the speed at 7 a second, so a ghoul that set off at
  3.8 m/s slid most of a metre before its run was whole. Now a start and a stop are whole on their first frame and taken up by
  the inertialization every other change of clip has (0.15 s at most), the stride begins where a hand has just come down, and
  setting off and stopping have a little slack between them (0.25 and 0.12 m/s) so a body nudged on the spot does not stutter.
  A clock that stands (a pause, the lab's held frame) changes nothing and is not read as a stop. `MODEL_PLAY` in `modelPlayer.ts`.
- **The sweep is its own clip** (`creatures/ghoul_blows.py`, with the bite): the move's 50 frames; it goes onto its left hand,
  the trunk wound to its right and the right claw drawn back wide and high, as its painted attack's first frame; both claws out
  before it as the second; then the trunk turns from the hips and throws the right claw through the arc the game wounds along
  (80 degrees to its right round to 60 to its left, frames 22 to 28), the left carried out ahead of it. `check.py` now carries
  the hit sphere round its arc as `combat.ts` does, and holds one of the blow's named anchors (`STRIKES`) inside it on every
  active frame: the sweep's claw is 17 cm inside at its worst. The lunge and the combo still play the bite's clip (Phase 2).
- **The light floors stay** (0.42 of the moon, 0.36 of the lantern on a face turned from it; "whatever looks better"): at them
  the model is as bright as its sprite on average and still has a lit and an unlit side; higher, it flattens toward the sprite.
- **Outside help** (the author offered a pack of Blender skills and a live Blender): nothing is installed and the build stays
  code run headless here, so every creature can be made again from the repository. Rules taken from the pack for Phase 2 on:
  seams along the spine and the inner limbs and a page packed above 75% (the ghoul's is 42%: its first mend); every rig posed at
  its extremes on a sheet before it is keyed, no hard edge of weight at a bend; four to six spine bones for a body that gallops;
  a blow's anticipation, action and recovery read against its move's frames. Its budgets are a modern game's and do not apply.

### What the ghoul's faults taught, and what now holds every creature to it (2026-12-01)

The author asked whether the first ghoul's errors can recur. Held by a tool or a test for every creature from now on:

| the ghoul's fault | what stops it again |
|---|---|
| a blow that played another blow's clip (the sweep as the bite), unsaid | `BORROWS` in the creature's module: `build.py` refuses a move that is neither keyed nor named there, the file carries the table, the player plays nothing else, `tests/creatureModels.test.ts` holds it, and `check.py` prints every borrowed move, so the proof lists them. The ghoul's: lunge, combo_2, combo_3 (the bite), combo (the sweep), guardBreak, parried (the stagger). |
| what strikes outside the game's hit sphere (the bite, by 24 cm) | `STRIKES` is required for every blow's clip; `check.py` carries the sphere round its arc and holds an anchor inside it on every active frame |
| a gait eased in late; a held clock read as a stop | the player (shared by all): whole from the first frame; `tests/creatureModels.test.ts` |
| a hand out of reach, a joint turned too far in a frame, a planted foot sliding, a loop left open, a clip not starting as it is carried | `keykit.py`'s checks at the bake, `check.py`, and the same in the tests on the baked file |
| clip lengths or markers off the game's frame data | `check.py` and the tests, against `export_data.mjs`'s numbers |
| a body drawn at a number that is no number, or at another's height | `modelViews.ts` (guarded; the scale is the creature's own capsule over the model's height) |
| over budget | `check.py` and the tests |
| a part through its own body (2026-12-03, the author's eye: the forearm through the muzzle in the rake and the worry) | `selfhit.py`: every frame of every clip posed as the game skins it and every point measured against the parts it is not jointed to; `build.py` fails and records it in the file, `check.py` names each clip, frame and pair and draws them red, `tests/modelSelfHit.test.ts` holds every shipped model on its own bytes |
| a body carried off the ground by its clip (2026-12-24, the Children of Yig: degrees written into the hips' metres) | `tests/modelRootHeights.test.ts`: in every clip of every shipped model but its deaths the body's root stays within half the body's height of where it stands, and a loop takes it no more than three tenths up and down; leaps, flights and risings are named there with why |
| a body in two pieces where it is one (2026-12-25, the same snakes: a length of the neck not laid in the clay) | `tests/modelWhole.test.ts`: each snake one piece at every level of detail (the other models read by hand that day: no loose head) |
| striped plates on a body from 14 m off (2026-12-25, eighteen bodies: a far triangle's corners read from different islands of the page, and all between them drawn on it) | `tests/modelFarPages.test.ts`: a farther level takes no more of the page than the first; `mesh_ops.uvs_by_chart` lays it, `far_pages.py` mends a shipped file. Look at the farther levels too: the sheets' pictures are taken nearer than 14 m |
| the proof's videos misleading (begun at speed, the pair drifting, something crossing the lens) | `creature_shots.mjs`: both bodies held to one place and facing, a clear lane, gaits filmed from standing |

Not held by any tool, and so still the author's eye first: whether a body is too lean, too dark or the wrong hue beside its sprite
(the ghoul was all three before it was sent); whether its motion feels right at speed (I read frames, never motion); the page's
use (42% on the ghoul; 75% asked from Phase 2, to be made a check with the unwrap's mend). A measure of a model's brightness and
hue against its sprite in the same picture is the next gate worth making.

## Nothing through its own body, measured (2026-12-03)

The author saw the ghoul's arm pass through its head in its blows. Phase 1 had measured "nothing passes through its own
body" once, by hand, with the parts' capsules and on Phase 1's clips only (above); Phase 2's blows were never measured, and
capsules are too coarse to see a forearm through a muzzle. It is now a gate, `tools/creatures/selfhit.py`, run by `build.py`
(which fails, and records the result in the file's `selfHit`) and `check.py` (which names each clip, frame and pair of parts,
and draws them red in `--clip` pictures), and `tests/modelSelfHit.test.ts` refuses a shipped model that was not measured on its
own bytes by the gate as it stands, or that failed it.

- What: every frame of every clip, the first level of detail posed as the shader poses it (dual quaternions); every point of
  the skin against the skin of each part it is not jointed to. A point deeper than 1.5 cm (`DEPTH`: skin pressed on skin, a
  hand laid on a thigh) inside another part is a fault.
- Jointed: bones two joints apart or nearer, or kin, bend into each other at a joint; a point is measured as its heaviest
  bone's and not against those neighbours' skin (a crease is the skinning's).
- Inside: the winding number of the skin it is measured against, with the openings left where the neighbours were taken
  away closed by a fan from each one's middle, so that holes, seams welded shut and the rags' two-sided strips do not mislead
  it. Every point it found on the ghoul was checked against the whole skin's winding just outside it, and every one lay
  inside other skin.
- What it does not see: the clips as solved, not as the key reduction leaves them (within 0.5 degrees); a chain's swing
  in the game beyond its keyed pose; the far levels of detail; two clips blended, and a flinch laid over a blow.

On the ghoul it found faults in eleven of its eighteen clips: the right forearm and arm through the muzzle in the rake and
the worry's first two links; the jaw into the chest wherever the head drops or turns hard (the idle's sniff, the flinches,
the bone, the bound, the death); the forearms through the thighs in the run; the ears into the shoulders as it throws its head
back to glibber; and in the death, the feet into the hips and the rags through the head. Its clips are re-keyed to clear them
(the author asked for the arm; the gate holds every model to all of it); the look, timings, marks and hit spheres stay.

What was changed, clip by clip (`creatures/ghoul_clips.py`, `ghoul_blows.py`, `ghoul_chain.py`, `ghoul_far.py`; the mesh and
the page untouched, `build.py ghoul --redo clips`; the file 399,096 bytes before, 400,264 after with its `selfHit`). The rule
it came to: **when a claw crosses before the face, the face gets out of its way** (the head and neck thrown up and back off the
arm's line, the jaw a little shut, the ears laid forward), **and the claw passes under the jaw and in front of the rags**.
- The rake: the head reared through its window and still up in the follow-through; the elbow carried out before it through the
  window, not back against its belly, so the arm comes down in front of the rags; the claw set down a little further out.
  Same arc, frames and marks; its claw 32 cm inside the sphere at its worst, as before.
- The worry: the head thrown up and back as the claw comes round, the trunk turned 10 degrees further after it, the claw
  ending higher and further out (`_across`, which the backhand starts from); 25 cm inside its sphere (21 before).
- The worry's backhand: the head kept up until the claw has passed under its jaw, then down after it; the claw starts higher,
  dips 15 cm and draws in 10 as it passes before the face; the rags on its chest swung aside as the arm is drawn across them;
  its right hand's curl and spread are keyed again (a comment had swallowed them). 4 cm inside its sphere at its worst.
- The bound: at its low strike the neck drops less and the jaw opens a little less. The bone: the neck carried up and turned as it digs, the head bent
  down from it; at the throw the head turned to its left off the line of its own arm (the fist still opens 1.3 cm from where
  the game looses the bone). The glibber: the ears laid forward as it throws its head back.
- The idle's sniff and two flinches (back, left): the neck lifted and the head less dropped, so the jaw rides over the
  shoulder; the flinches' jaw less open.
- The run: the knees come up under it inside the arms and the elbows are carried out, so the arms swing outside the thighs.
- The death: its body comes down 20 cm further forward of its planted hooves, so the legs fold beside it rather than up
  into its hips; the neck is stretched out and the head lies before it, not bent down and turned into its chest; the jaw a
  little less open, the hands set further forward. Its frames and the clench at 56 are as they were.

Every clip is now clear: the deepest touch is 1.5 cm in the walk (unchanged), 1.4 in the run and the rake, 1.3 in the death,
1.1 in the glibber, 1.0 in the worry, 0.9 in its backhand, none in the rest.

## Foreseen by capsules, a few clips at a time, and chains kept apart (2026-12-11)

The self-hit pass above is exact and slow: every point of the skin, every frame, minutes a creature (the Gorgon's 21 clips, 125
bones, eleven and a half minutes on four cores). Three things make iterating on a creature's blows quicker. None changes the pass,
its numbers, its record or `tests/modelSelfHit.test.ts`: the pass alone decides.

- **capcheck.py** foretells it on capsules. `python3 -I tools/creatures/capcheck.py <id> [--clip a b] [--frames 0,9,18|10-40]`
  solves the clips itself (`keykit.solve_clip`, across the cores: `solvepool.py`), makes no mesh, page or model, and says each
  clip's likely faults: the two parts, the bones at the deepest, how deep and on which frames. `build.py` runs it after the seams,
  before the pass; `--stop` ends the build there on a deep fault (more than two frames, three times the pass's limit). Each bone is
  a capsule (`capfit.py`): its part's hurt capsule (`capsules(mod, sk, clay)`, the build's own), else its module's `CHAIN_RADIUS`,
  else fitted to the skin it carries (70th percentile, as the parts' are); a bone that carries no skin has none. The pairs are the
  pass's: nothing within two joints or kin, cloth at its own limit. What a pair already overlaps at rest is not counted, and a
  capsule is measured only along the stretch of it whose skin the pass would measure (the points not carried by the other bone's
  neighbours). It is advisory and writes nothing.
- **`build.py <id> --only a,b`** solves the clips named afresh, holds them to the seams, foresees them and measures them by the pass
  itself against the built mesh, keeping every other clip's kept result (`clipcache.py`, `others`): a clip can be re-keyed and
  re-measured alone in seconds. Nothing else is written; the full build after it measures only clips whose frames changed since.
- **A loose end's spring** (`CHAINS`; the game's `swing`, `render/models/modelPose.ts`) grows a fifth softer at each bone down the chain and
  is held back by the ground, not by the body: right for an ear or a lock, but a strand metres long is crumpled by it as it moves.
  There, key the waves and give the spring the last bone alone, stiff (Hastur: 2400 and 44). A photograph with the time stopped does not
  show it: look at a body in its own arena, its fight on, or measure it as `tests/modelSwing.test.ts` does.
- **Chains kept apart** (`chainapart.py`): a creature opts in with `CHAIN_APART = True` (its `CHAINS` of two bones or more) or
  `CHAIN_APART = [['tail1', 'tail2', ...], ...]`. After its solver has posed a frame, each chain's bones (capsules: `CHAIN_RADIUS`,
  then the clay's, then 15% of the bone's length) are pushed off the other chains and the body's capsules, by turning each bone
  about its joint, root to tip, at most 12 degrees a pass and eight passes; lengths are kept (the module's drawn-out ones
  included), nothing but chain bones turns, and no chain bone turns more than 60 degrees between two frames (the seams allow 75).
  It pushes only past what a pair overlaps at rest. It is deterministic. A creature that does not opt in is posed as before, bone
  for bone; **no shipped creature opts in**, so no shipped clip moves. **A new creature with chains (tentacles, braids, tails,
  ropes) should opt in from its first clips**; an approved creature that opts in changes its clips, and its model goes back to
  the author. `tools/creatures/test_chainapart.py` holds it: two four-bone ropes swung across each other cross without it (capcheck
  flags them 6 cm deep, frames 6-34) and stay 6.5 cm apart with it, lengths kept, no turn past 60 degrees, the body untouched.
- Tried on a shipped body in the scratch folder only (its module untouched): the Thousand Young with its four tentacles opted in.
  Its solve took 66 s against 37; the seams held; the pass still found no fault (deepest 2.8 cm against 1.7, a brief touch); but its
  bulky body's capsules stand outside its skin, so the push moved its tentacles on 1034 of its 1106 frames, by up to 66 degrees
  from their keys. Pushed off each other only (the body left out), they were moved on 190 frames and driven into the body: the pass
  failed the run and the lash. So the body stays in the push, and a creature is best opted in before its clips are keyed, so the
  keys are judged with it.

How well capcheck foretells the pass, measured on the shipped models' clips decoded from their files, and on the same clips
perturbed (chain roots and arms and thighs turned ±35 degrees) to make faults (a scratch folder; no model was built or written).
A fault is what the pass fails (past its limit, not brief); a flag is what capcheck calls likely.

| creature | clips | real faults (clips) | pair faults caught | clips with a fault not flagged | clips flagged, really clear | `--stop` clips, really clear | capsules measured | the pass (4 cores) |
|---|---|---|---|---|---|---|---|---|
| cultist, shipped | 18 | 0 | – | – | 4 | 2 | 0.2 s | 13 s |
| cultist, perturbed | 18 | 53 (9) | 47 | 0 | 1 | 0 | 0.2 s | 29 s |
| ghoul, shipped | 18 | 0 | – | – | 3 | 2 | 0.2 s | 6 s |
| ghoul, perturbed | 18 | 57 (9) | 57 | 0 | 3 | 1 | 0.2 s | 35 s |
| Mi-Go, shipped | 17 | 0 | – | – | 15 | 9 | 0.3 s | 13 s |
| Mi-Go, perturbed | 17 | 3 (3) | 3 | 0 | 14 | 14 | 0.3 s | 12 s |
| Thousand Young, shipped | 17 | 0 | – | – | 17 | 6 | 0.3 s | 6 s |
| Thousand Young, perturbed | 17 | 28 (17) | 28 | 0 | 0 | 0 | 0.3 s | 19 s |
| Gorgon, shipped | 21 | 1 (1) | 1 | 0 | 18 | 0 | 5.1 s | 697 s |

- Every clip the pass fails, capcheck flagged, and every one was deep enough for `--stop`: by clip it foresees a superset.
- By pair it misses a few on the cultist (six of 53): his fingers against his thigh, hips and chest, where a hand's capsule is
  thinner than the hand.
- Its false alarms are few on bodies made of limbs (the cultist, the ghoul: three or four clips of eighteen) and many on bulky or
  flat ones (the Mi-Go's wings and shell, the Thousand Young's barrel, the Gorgon's robe and tresses), which capsules fit badly;
  no threshold separated them from the real faults on those bodies, so the flags are the pass's to settle, `--only` the way.
- Time: capcheck on a whole creature is its solve plus under a second of capsules (5 s on the Gorgon's 125 bones): 1.3 s in all
  on the ghoul, 5.7 s on Charles Le Sorcier, 28 s on the Mi-Go, whose solver is slow. Two clips re-measured with `--only` took 12 s on Charles Le
  Sorcier, his walk alone 19 s; each of the Gorgon's clips is 4–9 minutes of one worker, against 697 s for all 21 on four.
- The Gorgon's one fault (the tresses through each other for three frames of her death) is a chain crossing a chain, what
  `CHAIN_APART` is for; her opting in is her own work's, not this.
- Brown Jenkin was left out: the pass on him, 16 cm tall with a dense skin, ran past six minutes a clip.

## What a full Blender adds (2026-12-02)

Asked before Phase 2: whether the author's own computer, with a full Blender and its add-ons, makes the ghoul's three weak
stages better, and how to use it without losing a build made by scripts from this repository. Measured there by a session on
that machine. **Nothing that machine made was judged in the running game** (no Playwright there; the cloud's pictures are at the end, "Judged in the running game"): every picture is the tools'
own rasteriser, so no look is accepted by it (§14), and the default build is unchanged.

**In short.** Two of the three stages are better, by Blender's own tools and not by any add-on: the page goes from 43% used
to 61% (54 to 68 texels to the metre, a quarter fewer vertices), and the mesh follows a folded elbow within 4 mm where it was
10. All of it is in pip's `bpy` too, so nothing need depend on that machine. The third, a joint's lost girth, is the way the
game's shader blends matrices: no weights and no Blender tool changes it.

**The machine.** `/Applications/Blender.app`, Blender 5.2.2 LTS (older than the cloud's pip `bpy` 5.3, not newer), Python
3.13.13, numpy 2.3.4; 1,067 add-ons enabled: eight that ship with Blender and 1,059 of extensions.blender.org, nearly its
whole catalogue. Every one declares GPL-2.0-or-later or GPL-3.0-or-later: that is the add-on's code, not a mesh, a UV or a
weight made with it, so what they make may ship; what an add-on brings with it (a pose library, a downloaded material) would
be a source under §5 and need its own licence read. None was used. Those that bear on these stages:

| stage | run by a script, headless | for the hand, in the viewport |
|---|---|---|
| unwrap and pack | Zeeks Auto UV Unwrap, UV Islands Edge (both call Blender's own unwrap and packer) | UniV, Mio3 UV, Magic UV, rmKitUV, Texel Density Checker |
| remesh and retopology | MMGpy (the MMG library), Simply Loopy, LODGen | PolyQuilt, TopoPot, Bsurfaces, EdgeFlowDraw |
| rig and weights | none makes weights; Deform to Corrective and Corrective Shape Keys make shape keys (the format's `morphs`, built since 2026-12-03 from code alone, `tools/creatures/morphs.py`) | EasyWeight, CloudRig, the weight copiers |
| baking | PAWS: Bakery, The Better Baker, Attribute Baker (not tried: no weak stage is a bake) | Bake Preflight |

**The build as it stands, run there.** Inside that Blender, headless (`tools/creatures/in_blender.py`), in 13 seconds; pip's
`bpy` was not to be had (the system's Python is 3.9.6) and nothing was installed. `check.py ghoul` is clean. Against the
committed file: the same triangles (2,978, 1,500, 700), bones, anchors, parts and clip lengths; 381,964 bytes for 380,644;
its vertices 0.8 mm from the committed ones on average (26 mm at the 99th hundredth: a few collapses went another way); the
page 43% used at 54 texels to the metre for 42% and 53; seven clips of twelve the same bytes, the other five with as many
keys, some a frame over. So the build is **not** the same bytes on two machines, even in its stages that are numpy alone.
(That Blender has scipy and Pillow only because some extension put them there: a build should not lean on it.)

**The page.** ![the ghoul's page as built, and as charts](creature_models/ghoul_eval_pages.png)

| way | islands | page used | texels to the metre | vertices (first level) | the stretch's gate |
|---|---|---|---|---|---|
| the build: smart projection at 66°, packed on a skyline | 294 | 43% | 54 | 2,984 | holds |
| the same islands, Blender's packer | 294 | less: it fills 22 to 28% of the page's area where the skyline fills 33% | | | |
| smart projection at 80° | 238 | 44% | 56 | 2,825 | fails (a pull of 2.11) |
| Zeeks Auto UV Unwrap's seams, Blender's packer | 241 | 52% | 58 | 2,758 | fails (a pull of 4.86) |
| **charts**: cut where the parts meet, each laid flat by Blender's minimum-stretch unwrap, cut again where still stretched; Blender's packer | 89 | **61%** | **68** | **2,238** | holds (0.70 to 1.66, pull 1.41) |

The 75% asked is not reached: what is left is gutter, the crest's 22 loose triangles (each an island) and a score of
triangles set free of a chart that would not lie flat. Blender's packer is the better on a few large charts (52% of the
page's area for the skyline's 40%) and the worse on many small islands, so the charts' way keeps the best of both. Its seams
lie at the shoulder, the wrist, the neck and the hip, where the body will sever (§11, and the close's fourteenth line).

**The mesh at the joints.** Each fold is posed as far as the ghoul's own clips turn it (the elbow 120° and the knee 80° in
its death, the shoulder 93°, the jaw 38° in the bite); `err` is how far the posed mesh lies from the posed clay, the dense
mesh skinned the same way. ![the folds posed, five meshes](creature_models/ghoul_eval_mesh_folds.png)

| way (2,896 to 2,940 triangles of body) | from the clay at rest: average, worst | elbow err (rms, worst) | knee | shoulder | slivers |
|---|---|---|---|---|---|
| the build: Blender's collapse | 1.3 mm, 10 mm | 10.1 mm, 61 mm | 3.3, 14 | 5.2, 29 | 10% |
| **the collapse told to spare the folds** (a vertex group about each joint) | 2.3 mm, 20 mm | **4.2 mm, 20 mm** | **2.3, 12** | 4.8, 23 | 3% |
| the collapse, then rings of edges cut across each fold | 2.4 mm, 16 mm | 8.6, 61 | 4.6, 15 | 6.5, 34 | 14% |
| Quadriflow (Blender's quad remesher) | 11.2 mm, 305 mm | 4.5, 16 | 5.6, 16 | 5.6, 27 | none |
| MMG (the MMGpy extension) | 27.9 mm, 221 mm | 45, 120 | 114, 181 | 36, 88 | 15% |

Quadriflow gives the cleanest flow and loses the fingers and the ears' tips (it wants the clay cleaned first: it refuses an
edge of no length); MMG is a remesher for analysis and cannot hold a shape at this budget; rings of edges alone mend little.
Sparing the folds is the gain, paid for elsewhere (hooves and claws are coarser). The jaw has two to four points about its
hinge in every way and its mouth is closed clay: its numbers say little.

**The weights.** ![the folds posed, three ways of weighting](creature_models/ghoul_eval_weight_folds.png)

| way (elbow, knee, shoulder) | girth kept at the thinnest | the most a weight steps across one edge | the sharpest creases (95th hundredth) |
|---|---|---|---|
| the build: from the clay each bone owns | 53%, 77%, 72% | 0.48, 0.44, 0.68 | 112°, 66°, 103° |
| the same, eased along the mesh's edges (numpy) | 54%, 77%, 71% | 0.35, 0.24, 0.41 | 96°, 50°, 70° |
| Blender's automatic weights (bone heat) | 62%, 77%, 74% | 0.72, 0.48, 0.47 | 114°, 58°, 55° |
| the build's weights, blended as dual quaternions | 100%, 100%, 100% | | |

Easing softens the creases and halves the steps (four rounds spread an elbow's weights over 62 cm for 27: two would do);
bone heat is no better than the clay. None moves the girth: matrices blended half and half through 120° draw a limb at the
cosine of 60°, half its breadth, whatever the weights. That is mended in the game (dual quaternions in `shaders/skin.ts`, or
a helper bone at each fold that turns half the angle, within the 64 bones): a choice for Phase 2, not for a tool.

**Together** (`--alt mesh=joints,unwrap=charts,pack=blender,weights=smooth`): 342 KB for 382, vertices 2,202, 1,325 and 779
for 2,984, 1,860 and 1,109, the page 60% used at 66 texels to the metre; `check.py` fails one line, its lowest point 2.1 cm
under the ground for 2.0 allowed (the spared folds took triangles from the hooves): to be tuned before it is used.

**What each way costs.** Everything that won is Blender's own or numpy, run by `build.py` from this repository, and is in
pip's `bpy` (the minimum-stretch unwrap since Blender 4.3, the packer by outline since 3.6): the cloud and CI can run it, and
someone without a single add-on can. What only that machine has is what lost (MMG, Zeeks) and the hand's retopology tools,
which no script drives and which would end "made by scripts from this repository".

**Reproducible.** Since two machines do not make the same bytes even today, the mesh stage should be kept, not remade
everywhere: commit each creature's `mesh.npz` (780 KB for the ghoul) with a few lines beside it (a hash of the creature's
module, the mesh tools and the `--alt` it was made with; the Blender it was made by). `build.py` then paints, keys and bakes
from it with numpy alone, in the cloud and in CI, and only `--redo mesh` needs a Blender; a test holds the hash. The clips'
key reduction should break its ties the same way everywhere (round the error it compares) if the file itself is to match.

**For Phase 2**, as I would do it, each for the author to decide:
1. The charts' unwrap first (the close's tenth line). It repaints every texel of the ghoul, so its look is judged again in
   the game before it is the default.
2. The spared folds once tuned to keep the hooves, and the eased weights at two rounds.
3. The girth mended in the shader or by helper bones, as its own line of the phase.
4. No add-on in the build. That machine is for what the cloud lacks: a real card for `bench_models.mjs bench` and `crowd`
   (the close's fifteenth line) and the pictures from the running game, both of which need Playwright installed there.

**Judged in the running game** (2026-12-02, in the cloud, where Playwright is: `creature_shots.mjs`, the game's own frame,
by the lantern; the three builds made here again with pip's `bpy` 5.3: the charts' page 55% used at 65 texels to the metre,
all together 59% and 66, a little under that machine's 61% and 60%).

![as built, the charts' unwrap, and all three together: close](creature_models/ghoul_eval_game_close.png)
![the same three turned, at twice the game's resolution](creature_models/ghoul_eval_game_turn.png)
![the same three in the death's fold and the sweep](creature_models/ghoul_eval_game_folds.png)

- **The charts' unwrap**: close, its texels are plainly finer (the muzzle's teeth, the mottle of the arm and chest) and no
  seam shows; at the game's distance and at twice its resolution the three are the same picture: the same brightness, hue
  and mottle, nothing lost. It is 40 KB smaller with a quarter fewer vertices. I would make it the default.
- **The spared folds and the eased weights**: no difference I can see in the game, in the death's folded elbow and knee or
  the sweep's arm, at 400×225 or at twice that: their gain is millimetres. Harmless, and not worth the hooves they coarsen
  until those are tuned; the eased weights alone (two rounds) cost nothing.
- **The lost girth** shows where the tables said: the sweep's cocked arm and the death's elbow draw thin at the bend in all
  three builds alike. That is the shader's to mend (Phase 2).
- The proof's tool had a fault these pictures found: a ghoul that had begun a blow before its brain was taken carried itself
  off its mark through the first pictures of a run, now and then. `creature_shots.mjs` clears a move in progress as it stages.

**The author's answers** (2026-12-02: "1. yes 2. no 3. whatever looks/works better"), and what was done:

1. **The charts' unwrap is the build's default** (`WAYS` in `build.py`: `unwrap=charts`, `pack=blender`; the first ghoul's way
   is `--alt unwrap=smart66,pack=skyline`). The ghoul is built again with it: 342 KB for 380, 2,195 vertices for 2,992 at its
   first level, the page 55% used at 65 texels to the metre for 42% and 53. The proof's stills further up are of the first
   unwrap; at their distance the picture is the same (the sheets above).
2. **The spared folds and the eased weights are not taken.** They stay behind `--alt` for a creature that needs them.
3. **The girth is kept by dual quaternions**, in the shader (`shaders/skin.ts`; `MODELS.dual` in `modelSwitch.ts` is how far,
   1). A bone's row is now its turn as a quaternion and its place from the body's own (two texels for three: fewer fetches a
   vertex than the matrices took), and a vertex's bones are blended as dual quaternions, which turn a fold about its joint
   and cannot shrink it; `uSkinDual` at 0 is the old blend exactly, for comparing (`creature_shots.mjs --dual 0`). Chosen over
   helper bones because it needs none of the 64, mends every joint of every creature at once and costs less than what it
   replaces. In the game: the sweep's cocked elbow and the death's folded arm are round where they were pinched to a corner,
   the shoulders a little fuller; nothing bulges or flips in the sweep, the death, the run or the turn. The shadow maps draw
   the same blend.

![a fold blended as matrices, and as dual quaternions](creature_models/ghoul_eval_game_girth.png)

**Not done.** Simply Loopy, LODGen and the baking add-ons not tried; pip's `bpy` not installed
there. **A warning for that machine**: an add-on enabled in a `--factory-startup` run makes Blender prune the Python packages
its other extensions installed (it happened once in this work; a normal start put them back). A stage that needs an add-on
is run on the author's own preferences, without `--factory-startup`.

**To run it again** (where there is pip's `bpy`, `python3 -I` in place of the Blender line):
`Blender -b --factory-startup --python-exit-code 1 --python tools/creatures/in_blender.py -- tools/creatures/build.py ghoul
--redo all --work ghoul@try --alt unwrap=charts,pack=blender --out <a folder>` builds a stage another way in a work folder
of its own (`mesh_alt.py`, `uv_charts.py`, `weights_alt.py`; a stage not named is done as the build does it, `WAYS`);
`check.py ghoul --work ghoul@try` gates it; `stage_report.py ghoul mesh|weights [--out sheet.png]` and `stage_report.py
ghoul page ghoul ghoul@try` print the tables above and draw the folds.

## Phase 2: the ghoul's fight (2026-12-02)

Asked: §15's second phase. The ghoul's own moveset with §10's machinery, §9's fit of volume to body, §11's dismemberment and
impact; on paper, §9's review tables for Dr Muñoz and the Hound. What a ghoul does from afar was left open at Phase 1's close; the
author named the phase without answering it, so both are from its tales: a bone clawed out of the ground and thrown, and its cry.
The sprite still draws the ghoul unless models are asked for, and it plays its one painted attack for every blow.

### The ghoul's moveset (§10)

Its tales: "a forward slumping, and a vaguely canine cast", "the dog face with its pointed ears ... and drooling lips", "scaly
claws", "half-hooved feet"; it feeds in graveyards ("Pickman's Model"), and the ghouls of the dream "meep" and "glibber" ("The
Dream-Quest of Unknown Kadath"). Its blows are in `data/foeMoves.ts`, written with the horrors' kit and gathered beside theirs.
Numbers as the game compiles them (frames at 60 Hz; the arc in degrees, + to its right; reach and height of the sphere's centre).

| attack | its job | what does it | frames, active | volume | carried | damage, poise | heard | its mark |
|---|---|---|---|---|---|---|---|---|
| `ghoul_snap` | quick blow | the jaws, straight | 43, 18–23 | ahead, 1.1 m, r 0.45, 0.94 m up | 0.6 m | 23, 16 | snap | jaws, mould shaken off |
| `ghoul_rake` | heavy blow | both hands, raked across (its painted attack) | 50, 22–28 | 80° right to 60° left, 1.3 m, r 0.65 | none | 26, 21 | rip | the rake, the jaws as accent |
| `ghoul_worry` then `_2`, `_3` | chain of three | the right claw; its backhand; a pounce that ends in the jaws | 32, 20–26; 28, 14–20; 75, 34–39 | 60° to -45°; -60° to 60°; ahead | 0.6, 0.4, 1.8 m | 20, 20, 35 | whip, smack, crunch | three marks of its own |
| `ghoul_bound` | gap-closer (melee) | down on all fours, thrown out flat, the jaws low | 72, 28–38 | ahead, 1.1 m, r 0.5, 0.84 m up | 3.8 m | 30, 29 | snarl | jaws, dirt settling |
| `ghoul_bone` | from afar | the right hand: dug out, then overhand | 87, loosed on 48 | a straight bolt, 11 m/s, to 16.5 m | none | 10 | a rattle as it digs, then a grunt | splinters, bone ash; shot form `bone` |
| `ghoul_glibber` | on the mind | it rears and gives voice | 94, the mind taken over 40–64 | about it, 11 m (muffled by walls) | none | 0.7 of sanity (2 before Phase 3) | a meep, then the glibber | a ring in two beats |

- **How it chooses** (`systems/foeChoice.ts`, from `tactics.ts`): only a blow whose bracket holds the distance; one from afar
  weighs half where one at close quarters fits too; never the same blow twice running; from afar only in its turn (one of a
  pack's at the investigator at a time, `RANK.afarGap` 4 s after the last, 10 s since Phase 3), with a clear line, and never into
  an opening. One waiting its turn out of reach now throws or cries from where it waits.
- **Its tells** (`data/foePace.ts`, applied as a blow is compiled): no wind-up under 18 frames at close quarters, more for weight
  and for the ground a leap covers, 14 for a chain's later link, 40 for a blow from afar, which is heard as it begins
  (`tells` in `data/creatureSounds.ts`, within 34 m).
- **Its budget** (`tests/foeMovesets.test.ts`): no blow heavier than the shared blow it is built on, and the set's power no more
  than the set it replaced (6.3 and 6.3). Measured against a standing investigator over a minute: one ghoul 11% less damage than
  before, two 8% less, four 1% more, six the same; the mind 16 to 19% more in a pack of four or more (the cries), the same in a
  smaller one (since Phase 3, at 10 s and its glibber lighter: 3% and 2% more, docs/creature_models/movesets_phase3.md). The foes'
  bot still fells it, the soak holds, and no horror summons ghouls.
- **The 43 others** stay on the shared blows, listed in `tests/foeMovesets.test.ts`, a list that may only shrink.

### Each blow on its body (§9)

Every blow names what performs it (`by`) and, if it looses anything, where it leaves (`from`), and the model has that part and that
anchor (`tests/creatureModels.test.ts`). Each clip is keyed on its move's own frames; `check.py` carries the game's hit sphere round
its arc frame by frame and holds the striking part to it, and holds the thrown bone's palm to the point the simulation looses it
from (`LOOSES`: 1 cm from it on frame 48). The cry's volume is about the body: the jaw works through its window.

| blow | what strikes | sphere's radius | from the sphere's surface, at worst | from its centre: mean, worst |
|---|---|---|---|---|
| `ghoul_snap` | the muzzle | 0.45 m | 18 cm inside | 0.22, 0.27 m |
| `ghoul_rake` | either palm | 0.65 m | 32 cm inside | 0.17, 0.33 m |
| `ghoul_worry` | the right palm | 0.45 m | 21 cm inside | 0.19, 0.24 m |
| `ghoul_worry_2` | the right palm | 0.45 m | 16 cm inside | 0.20, 0.29 m |
| `ghoul_worry_3` | the muzzle | 0.50 m | 22 cm inside | 0.16, 0.28 m |
| `ghoul_bound` | the muzzle | 0.50 m | 29 cm inside | 0.20, 0.21 m |

I read "agree within 0.15 m" as: the part that strikes is never more than 0.15 m outside the volume that wounds, and every blow's
part is inside its sphere on every active frame. Read from the sphere's centre instead, they are 0.16 to 0.22 m off on average and
0.21 to 0.33 m at worst: the spheres are as wide as the game made them (0.45 to 0.65 m), wider than a hand or a muzzle. Since every
part follows its sphere's arc, no blow needed the per-frame capsules §9 allows, and the simulation is unchanged by the model.

The volumes are drawn over the body by `fxlab.volumes(true)` (`?debug`) or `creature_shots.mjs --volumes`: green what the game
wounds it by (its capsule), amber its model's parts as its bones have them, red the blow's sphere on this frame and dark red its
path over the window.

### Struck and cut (§11)

All of it on the picture's side (`render/models/modelBlows.ts`, `modelParts.ts`, `modelGore.ts`, `shaders/skin.ts`); the simulation's
events and moves are only read.

- **Parts at its joints**: seventeen parts, each hanging from its parent by the joint at its first bone (hips, chest, head, jaw,
  ears, upper arms, forearms, hands, thighs, shins, rags); the charts' seams lie there too. `SEVER` in its module says what a
  killing cut may take (a limb's part, the head, the jaw, the chest) and what may come off in the fight (its ears: no blow uses
  them).
- **Where a blow lands** is the path the game's hit sphere took through that tick (`combat.ts` `hitCentre`), or a shot's line, met
  against the parts' capsules as the bones have them now.
- **The struck part flinches along the blow**: a damped spring at that part's joint, laid over whatever clip plays, on any
  skeleton the format carries.
- **A wound stays where it landed**, a spot of the rest pose that rides the skin, three to a body: a blade's cut is a dark wet line
  the way it went, a crushing blow a bruise, a shot a black hole in a ring of blood, fire a char with a live rim; in the colour of
  the blood `data/gore.ts` gives it.
- **A blade's killing cut** takes the part it crossed with all that hangs from it (a heavy blow the limb nearer its root). On the
  body that part is drawn at its joint, a stump of raw meat closing on a pale core; the piece is the model's own mesh once more,
  everything else drawn at that joint, thrown along the blow, turning over as it falls and on the ground until it lies there
  (`modelLie.ts`, 2026-12-22; before, it bounced once and lay as it was, and long ones stood on an end or sank). (Since 2026-12-22 a
  limb with no bone in it may fall limp instead, and draw itself back to its body before it goes: `CREEPS` in `data/gore.ts`,
  `modelLimp.ts`; the star-spawn's do.) Both ends bleed (`blood.ts`), and the pools are laid as the sprite's were. As render/gore.ts
  has it, only the investigator's blade parts a body; a companion's cuts the flesh.
- **Budgets**: six pieces at once; a piece goes as its body goes; drops and pools through round 113's own budgets.
  Settings › Accessibility › Gore off: no wound, no cut, no piece, no pool.
- **The clips' foot contacts** lay its prints where each hand and hoof comes down (`render/models/modelSteps.ts`,
  `creatureTracks.ts`), not by the ground covered.

### The review tables, on paper

`docs/CREATURE_REVIEWS.md`: Dr Muñoz's six blows and the Hound's nine, each against the body the model will have. No replace and no
cut is proposed: every blow has a job no other does, and eleven of the fifteen rest on the tales' own words. Muñoz: three
re-staged, three reshaped (his scalpel's and clasp's volumes reach 0.3 to 1 m past his hand or blade). The Hound: seven kept, two
re-staged (a dog's foreleg cannot rake 120 degrees from all fours: reared, or by the wing's claw). For the author: a cooling
canister and hose on Muñoz's hip (two blows have no origin on his body without one), scalpel or longer knife, whether `munoz_thaw`
is the room's blow that his body only signals, the Hound's rakes by foreclaw or wing, its wing span against its 0.9 m hit radius,
the amulet at its throat, and its bats with no blow. Three of Muñoz's lines under UNMADE are questioned, one already untrue when he
stands by a wall (`munoz_thaw`'s rings are laid about the room's middle); none becomes untrue by these proposals.

### Proof (Phase 2)

From the running game (`tools/creature_shots.mjs`), the model on the left and its sprite on the right where both are drawn; the
game's own low-resolution frame, at twice its size.

- `creature_models/ghoul_p2_turn.png`: by the moon and by the lantern from four sides, idle, and mid-walk.
- `creature_models/ghoul_p2_strikes.png`: each blow at close quarters on the frames it wounds, the volumes drawn over it.
- `creature_models/ghoul_p2_far.png`: the bone dug out, reared, loosed from the hand on frame 48 and in flight; the glibber.
- `creature_models/ghoul_p2_wounds.png`: wounds half a second after they land, each on the side the blow came from.
- `creature_models/ghoul_p2_cut.png`: a killing cut, twice (the piece is thrown a little differently each time).
- Videos (sent with this phase, not kept in the repository): the snap, the rake, the worry's three links, the bound, the bone,
  the glibber, and the death, the model and the sprite playing the same move of the simulation.

![each blow at its strike frames, with the volumes](creature_models/ghoul_p2_strikes.png)
![the bone and the glibber](creature_models/ghoul_p2_far.png)
![wounds](creature_models/ghoul_p2_wounds.png)
![a killing cut](creature_models/ghoul_p2_cut.png)

| measure | Phase 2 |
|---|---|
| the file | 399 KB (255 KB gzipped): eighteen clips for twelve, seventeen parts for ten; 342 KB after the charts' unwrap alone |
| read | 7 ms in Node for the whole file |
| a crowd's cost, in software | ghouls before the lens as models against sprites (`bench_models.mjs crowd`): one +0.6%, eight +4.3%, sixteen -4.1% of the frame; at 250 to 290 ms a frame in software that is noise, and the 10% budget still wants a real card |
| checks | `npm run check` and `npm run check:demo` pass; of the audit, the foes' bot, the soak and the balance pass; `check.py ghoul` is clean |

**What I could not judge**: the motion in the hand (I read frames, and videos stepped at 30 a second); any sound by ear (each
blow's sound and the two tells are recordings the game already has, chosen by their names); the frame rate on a real card; the
shot's wound in the picture taken (it landed on the side turned from the lens).

**Not done in Phase 2**: a failing mind's small slips of a real creature's body (the treatments table had marked them for this
phase); a footfall heard and dust at each contact (no creature has either today); a horror's hurt zones from its parts (the
horrors come in later phases).

**For the author**: whether the ghoul's moveset stands, its two blows from afar mine (the sheet above); whether "within 0.15 m"
means of the volume's surface, as I hold it, or of its centre; the review tables' choices (`docs/CREATURE_REVIEWS.md`); how hard a
pack may press from afar (`RANK.afarGap`, 4 s); whether an ear may come off in the fight at all (two in five cuts about the head);
and whether a severed limb should fly lower than it does.

### Proof (Phase 3)

Each creature's sheet holds its tale, its painted frames, its block-out, its passes in the game and its proof from the running
game beside its sprite (§13: four sides by moon and by lantern, idle and walk, each blow at its strike frames with the volumes
drawn, the killing cut or what stands for it): `creature_models/reanimated_corpse.md`, `cthulhu_cultist.md`,
`exham_troglodyte.md`, `rat_swarm.md`, `being_from_beyond.md`, `moon_bog_wraith.md`. Videos of each blow, cry and death were
made and looked at by the helper that made it, and are not kept in the repository.

| creature | plan | file (gzipped) | triangles (three levels) | bones | clips | deepest touch of itself |
|---|---|---|---|---|---|---|
| reanimated corpse | jointed | 321,960 (199,397) | 5,894 | 31 | 16 | 1.38 cm |
| cultist | jointed | 330,952 (200,700) | 5,710 | 30 | 18 | 1.44 cm |
| Exham troglodyte | jointed, on all fours | 305,492 (183,605) | 5,730 | 29 | 16 | 0.54 cm |
| rat swarm | swarm: ten of one rat | 107,692 (56,945) | 291 / 169 / 143 a rat | 28 | 11 | 0.09 cm |
| Being from Beyond | soft: four morphs | 356,818 (203,960) | 3,200 / 1,900 / 1,000 | 26 | 12 | 0.95 cm |
| moon-bog wraith | form: sixteen ribbons | 150,580 (67,607) | 302, one level | 38 | 13 | no two ribbons cross |

**Size**: the seven models made so far weigh 1.97 MB (1.17 MB gzipped), 282 KB a creature (167 KB gzipped); all 112 at that
rate would be about 31.6 MB (18.7 MB gzipped), before the horrors' pages, which are four times the texels (Phase 1's close, 7).
Each is read in 1 to 10 ms once fetched.

**Cost a frame** (`bench_models.mjs crowd`, the arena, SwiftShader in software, ms a frame: a ratio, not a frame rate; the
Being with `--sanity 10`, as it is drawn only to a sunken mind, the extra models in its rows a failing mind's phantoms):

| creature | 1: sprite, model | 4: sprite, model | 8: sprite, model |
|---|---|---|---|
| reanimated corpse | 232.6, 247.2 | 224.2, 225.2 | 216.1, 241.1 |
| cultist | 216.8, 226.6 | 228.0, 243.8 | 238.8, 251.1 |
| Exham troglodyte | 219.4, 208.4 | 234.6, 244.4 | 241.1, 274.3 |
| rat swarm (10, 40, 80 rats) | 232.6, 243.0 | 229.2, 222.8 | 244.5, 253.2 |
| Being from Beyond | 261.7, 300.7 | 280.7, 272.2 | 281.1, 287.6 |
| moon-bog wraith | 245.0, 236.8 | 246.2, 237.7 | 253.9, 275.8 |

The same draws as sprites, a frame's cost within the run's own noise for one to four; eight cost 2 to 14% more, the most the
troglodyte's and the wraith's (every see-through pixel drawn). The game's own `?bench` with models on could not be read here: in
software it ran at 1 to 2 frames a second, where one frame is the whole difference. Run `bench_models.mjs bench` on the machines
that matter.

**Checks**: `npm run check` (542 files, 5,099 tests on the last merge) and `npm run check:demo` pass; of the audit, the foes' bot,
the soak, the balance and the pressure from afar (`foeAfar`) pass (173 tests); `check.py` is clean for all seven.

**Does each beat its sprite?** By the tale, yes, for all six; at a distance, not all (mended on 2026-12-04, below). The cultist is bare as the tale has him,
the troglodyte one of the tale's quadruped drove, the corpse the stooped white thing West brought back, the wraith white,
half-made and seen through. The rats are gaunt and red-eyed close and by the lantern, but under the moon past about 8 m a low dark
patch, weaker than the sprite's heap. The Being, inky and jellyish as the tale has it, reads by the lantern and within 10 m, and
under the moon at 25 m cannot be seen where the sprite's glow still shows. By the amended rule the tale wins; the author may
judge otherwise.

**What could not be judged**: the motion in the hand; any sound by ear (the cries were judged without their sound); the frame
rate on a real card; the piece a killing cut parts, at the game's frame size, for the corpse, the cultist and the troglodyte;
whether the wraith's dither and the Being's quiver read in motion at play distance; the cultist's "wild" hair, which reads as
cropped. None of the six has an eldritch variant.

**For the author**: whether the Being's tale-black should give way a little to be seen at a distance; whether ten rats are enough
for the tale's "army"; whether foes may wade (the treatments carry it; no foe stands in the sea today).

**Mended after the author's look (2026-12-04)**: "Weaker than the sprite at a distance … fix these". A far read for each (`FAR_READ`,
data/creatureFx.ts; docs/DECISIONS.md): the rats are eighteen, two riding two deep, and far off their backs catch the moon and their
eyes keep a small red halo to 30 m; the Being's motes and drops blur into a violet glow over its mass from 7 to 20 m, seen to 44 m.
Nothing within a few metres changes. Before and after, at 5, 10 and 25 m under the moon (`rat_swarm_far_mend.png`,
`being_from_beyond_far_mend.png` in `creature_models/`). At 25 m the swarm is still smaller than the frames' heap, which stands half a
metre tall; it is seen there now, as a few pale backs.

### Proof (Phase 4)

Each horror's sheet holds its tale, its painted frames, its blows as decided with the worst gap of each, its acts, its own death on
its body and its proof from the running game beside its sprite (§13: four sides by moon and by lantern, the block-out, idle, walk and
the acts, each blow at its strike frames with the volumes drawn, the killing blow and the death): `creature_models/dr_munoz.md`,
`the_hound.md`. Videos of the idle, the blows and the bay were made and looked at, and are not kept in the repository.

| horror | file (gzipped) | triangles (three levels) | bones | clips | page | deepest touch of itself |
|---|---|---|---|---|---|---|
| Dr Muñoz | 748,716 (436,081) | 8,196 / 4,000 / 1,800 | 36 | 18 | 512 px | 1.3 cm |
| the Hound | 774,120 (427,411) | 8,352 / 4,100 / 1,800 | 42 | 21 | 512 px | 1.5 cm |

**What a horror's model has that a standard enemy's has not**: its acts laid over whatever it plays (`act` in
`render/models/modelPlayer.ts`: `phase` at its phase's change, `speak` by its voice, a scene's `does` told by `BodyAct`), its halo
by phase about the body, and its own death on its body (`render/shaders/deathModel.ts`: the picture's order, motion, tint and rim,
read by the rest pose, its cast shadow losing the same texels).

**The blows**: every strike within the gate (Muñoz's worst +13 cm, the clasp's bare hand at the sphere's edge; the Hound's worst
−17 cm, inside), the chill's bolts from the nozzle within 5 cm on the frame they leave, `by` and `from` in the data for both. The three
reshapes of Muñoz's (§9, as decided) and nothing else moved; the Hound's numbers are untouched.

**Balance** (`BALANCE_WRITE=1 npm run audit`): Muñoz is harder, 0.41 of a life at his standing where he was 0.25, as hard as
Charles le Sorcier (0.39), the next met; the incision's wound along the blade meets what stands close. The Hound's fight is as it was.
The rest of the audit (the bosses' bot, the foes' bot, the soak, the pressure from afar) passes.

**Checks**: `npm run check` passes; `check.py` is clean for both, with a horror's budget (`KIND`).

**For the author**: whether Muñoz should stay as hard as the reshapes made him, or his health come back down; whether the Hound's
dark web-wings, smaller marks than its frames' lit wings by moonlight past 10 m, are right; whether a model may stand above its
capsule where its frames paint it (`model.over`, the Hound's wings: the capsule, and so the fight, is unchanged).

### Proof (Phase 6b)

The author lifted the limits that kept the models stiff and plain (Triangles, Textures and Motion in the Brief, amended 2026-12-05):
the headroom used, a horror's page at 1024 px, follow-through and an uneven beat in what never rests (`tools/creatures/motion.py`),
a lag and looseness down the game's chains (`render/models/modelPose.ts`), the three long skirts on two bones folding at the knee and
cloth a limb may press 4 cm. Twelve models were rebuilt: Charles le Sorcier, Keziah Mason, Brown Jenkin, the Black Man and the Hound
here; the Outsider, Dr Muñoz, the ghoul, the cultist, the troglodyte, the corpse and the rats by a second session, whose work was
checked before it was merged (docs/DECISIONS.md, 2026-12-06). The Being from Beyond (`soft`) and the moon-bog wraith (`form`) keep
their budgets: the amended rule names a horror and a jointed standard enemy.

| creature | file before (gzipped) | file after (gzipped) | triangles (three levels) | bones | page | deepest touch of itself |
|---|---|---|---|---|---|---|
| Charles le Sorcier | 708,404 (416,718) | 1,706,788 (815,662) | 8,200 / 4,000 / 1,800 → 14,000 / 6,800 / 3,000 | 34 → 38 | 512 px → 1024 px | 1.41 cm → 1.18 cm; cloth 0.41 |
| Keziah Mason | 836,116 (461,738) | 1,833,924 (856,371) | 8,992 / 4,400 / 2,000 → 13,992 / 6,800 / 3,000 | 35 → 39 | 512 px → 1024 px | 0.69 cm → 0.00 cm; cloth 0.41 |
| the Black Man | 663,256 (367,322) | 1,651,316 (795,532) | 8,200 / 4,000 / 1,800 → 14,000 / 6,800 / 3,000 | 33 → 37 | 512 px → 1024 px | 1.20 cm → 0.00 cm; cloth 0.43 |
| Brown Jenkin | 756,468 (413,916) | 1,823,280 (756,482) | 8,185 / 3,999 / 1,799 → 13,985 / 6,799 / 2,999 | 28 → 28 | 512 px → 1024 px | 1.17 cm → 1.38 cm |
| the Hound | 788,120 (432,091) | 1,788,960 (822,597) | 8,352 / 4,100 / 1,800 → 13,952 / 6,800 / 3,000 | 42 → 42 | 512 px → 1024 px | 1.46 cm → 0.18 cm |
| the Outsider | 700,904 (382,456) | 1,683,524 (737,931) | 8,152 / 4,000 / 1,800 → 13,952 / 6,800 / 3,000 | 32 → 32 | 512 px → 1024 px | 0.99 cm → 1.03 cm |
| Dr Muñoz | 688,488 (390,433) | 1,674,056 (787,363) | 8,176 / 4,000 / 1,800 → 13,976 / 6,800 / 3,000 | 32 → 32 | 512 px → 1024 px | 1.23 cm → 1.23 cm |
| ghoul | 400,924 (250,690) | 476,836 (303,820) | 2,998 / 1,500 / 700 → 4,998 / 2,500 / 1,150 | 33 → 33 | 256 + 256 px → 256 + 256 px | 1.34 cm → 1.48 cm |
| cultist | 330,196 (198,278) | 392,448 (244,149) | 3,300 / 1,650 / 780 → 5,000 / 2,500 / 1,150 | 29 → 29 | 256 px → 256 px | 0.00 cm → 0.00 cm |
| Exham troglodyte | 305,492 (182,776) | 367,752 (230,055) | 3,300 / 1,650 / 780 → 5,000 / 2,500 / 1,150 | 29 → 29 | 256 px → 256 px | 0.54 cm → 0.72 cm |
| reanimated corpse | 321,960 (196,993) | 381,440 (239,071) | 3,394 / 1,700 / 800 → 4,994 / 2,500 / 1,150 | 31 → 31 | 256 px → 256 px | 1.38 cm → 1.29 cm |
| rat swarm (a rat) | 109,256 (57,503) | 111,244 (58,504) | 291 / 169 / 157 → 291 / 169 / 157 | 28 → 28 | 128 px → 128 px | 0.09 cm → 0.09 cm |

(The deepest touch is skin on skin, 1.5 cm allowed; "cloth" is a limb in a long skirt, 4 cm allowed. Every one passes the self-hit
gate on every frame of every clip, and `check.py` is clean for all twelve.)

**Size and load**: the twelve weigh 13.9 MB (6.6 MB before), all fourteen models 14.4 MB (6.9 MB gzipped). A horror is now 1.65 to
1.83 MB (0.74 to 0.86 MB gzipped), a jointed standard enemy 0.37 to 0.48 MB; at those rates all 112 (50 horrors, 62 others) would
weigh about 112 MB (56 MB gzipped), the pages most of it. The game's reader takes 32 to 41 ms over a horror once fetched, where it
took 8 to 11 (the page's four times the texels), and 2 to 4 ms over a standard enemy, as before (the middle of seven reads, in node,
on this machine idle).

**Cost a frame** (`bench_models.mjs crowd`, the arena, SwiftShader in software: a ratio, not a frame rate). Each creature's crowd
drawn as models, before Phase 6b (its commit, 73d22c9, served beside) and after, run one after the other; the last column is the
spread of the same runs drawn as sprites, the run's own noise:

| creature | 1 model, ms | 4 models | 8 models | 8, change | sprites, the same runs |
|---|---|---|---|---|---|
| Charles le Sorcier | 200.2 → 199.3 | 207.3 → 226.0 | 216.9 → 237.5 | +9% | 186 to 204 |
| Keziah Mason | 199.0 → 209.7 | 217.5 → 209.2 | 232.5 → 241.1 | +4% | 196 to 217 |
| the Black Man | 207.2 → 200.8 | 216.7 → 214.3 | 232.3 → 240.1 | +3% | 201 to 216 |
| Brown Jenkin | 197.0 → 210.8 | 207.0 → 211.8 | 215.3 → 231.4 | +7% | 186 to 198 |
| the Hound | 201.4 → 211.8 | 207.2 → 216.7 | 226.2 → 228.5 | +1% | 191 to 218 |
| the Outsider | 191.1 → 209.6 | 209.3 → 222.3 | 221.3 → 241.1 | +9% | 199 to 208 |
| Dr Muñoz | 204.8 → 203.0 | 216.4 → 219.0 | 223.9 → 231.9 | +4% | 198 to 208 |
| ghoul | 197.6 → 196.4 | 208.4 → 199.3 | 213.3 → 206.8 | -3% | 190 to 206 |
| cultist | 197.1 → 201.8 | 197.8 → 209.2 | 214.8 → 214.4 | 0% | 187 to 201 |
| Exham troglodyte | 201.2 → 198.9 | 203.5 → 201.3 | 207.0 → 208.1 | +1% | 195 to 203 |
| reanimated corpse | 198.4 → 208.5 | 204.0 → 212.3 | 208.4 → 223.4 | +7% | 193 to 209 |
| rat swarm (18, 72, 144 rats) | 204.8 → 212.8 | 215.5 → 226.4 | 222.9 → 232.0 | +4% | 199 to 216 |

Against the old, a horror's models cost from 3% less to 10% more a frame (the most, one Outsider and eight of Charles), and not
steadily more for more of them: the same runs drawn as sprites spread by 5 to 14%, as wide as the change. None is past §13's 10%,
read in software where a frame's cost is the pixels it fills more than the triangles it places. A horror is met alone. The game's own `?bench` with models on still cannot be read in software (one or two frames a second);
§13's 10% is to be held on the machines that matter (`bench_models.mjs bench`).

**Pictures**: each sheet's page is redrawn from its file. Before and after, from the running game by moon, the model at the game's
frame enlarged three times (a three-quarter view and the left side) and four frames of its walk: `creature_models/<id>_6b.png` for
each of the twelve (Brown Jenkin and the rats with the lens brought down to them). What shows most is the long skirts in the walk:
the panel a stride kicks forward stood out from the Black Man, Charles and Keziah like a board to the ground, and now folds over
the thigh and hangs back below the knee. (At the first fold, 40% given back, it still read as a board in these pictures; at 80% it
reads as cloth: docs/DECISIONS.md; 60% since the robes were closed, the solver's weight hanging it back the rest. The bench above
ran at the first fold; the triangles and page it draws are the same.) At the
game's own frame the finer skin and the larger page show little more than a smoother outline. The idle's pose differs between the
two because its breath no longer keeps one sine's time; the walks are otherwise as they were but for the head and the tail, which
come behind.

**Checks**: `npm run check` passes (5,154 tests); `npm run audit` passes (394 tests) and the balance table is the same to the digit
(`BALANCE_WRITE=1`: docs/BALANCE.md unchanged), as it should be: a model is drawn, and the fight is the data's; `check.py` is clean
for all twelve.

**What could not be judged**: the motion in the hand, which is most of what this phase changed (follow-through, the wandering
breath, the lag down a chain, the skirts' fold); stills and strips show a frame, not the lash of a tail. The frame rate on a real card.

**For the author**: whether the horrors' doubled files (the page's four times the texels, about 112 MB for all 112 at this rate) are
worth what the larger page shows at the game's frame; whether the follow-through's amounts (half a turn, 3 frames behind; 0.6 down a
tail, 2 frames) read right in motion; whether the Being from Beyond and the moon-bog wraith should be given more of their own.

## The ghoul remade with Tripo (2026-12-09)

Asked for: the creatures remade with Tripo AI, one at a time ("Where it stands"), the list's third. Only the model and its animations
are new (a Tripo body, its page, a skeleton fitted to it, its clips mended); its data in `src/data`, its clip names, the frames its
blows strike and loose on, its part and anchor names (`hoofL`, `palmR`, the gore's parts) and the tale's words and look above stand as
they were. The clay body's crest (`EXTRA_TRIS`) is gone: Tripo's spines run down its back instead.

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard), face limit 150,000; idempotency key
`s12-ghoul-a`, task `01a2592e-0962-73e4-96b1-48d60dd66170`), from the sheet's tale words:

> A ghoul from H. P. Lovecraft's "Pickman's Model": a colossal and nameless blasphemy that haunts graveyards and gnaws the dead, seldom
> completely human yet approaching humanity. Full body, symmetric, standing roughly bipedal on two bent legs with a forward slumping
> posture: the back hunched into a heavy hump of shoulder, a great ribcage over a lean belly, the head carried low and thrust forward
> before the hump, as if at any moment it might drop its prey and seek a juicier morsel. A vaguely canine cast: a dog face with tall
> pointed ears, a long drooping muzzle, a flat nose, glaring bloodshot red eyes, drooling lips over a slack jaw and long yellowed teeth.
> Very long, heavy, sinewy arms hanging down and held a little out from the sides, well clear of the body and the legs, the hands nearly
> reaching the ground, each with long bony scaly claws hooked downward. Half-hooved feet: the legs bent like a dog's hind legs with
> raised hocks, each foot ending in a split dark hoof. The skin a hairless hide of an unpleasant rubberiness, a mottle of olive, ochre
> and sickly grey-green, mould-caked and dark-pocked, a ragged ridge down the spine. Naked, no clothing. Grim realistic horror,
> frightening, not cartoon.

Negative prompt: `cartoon, cute, comic, caricature, chibi, toy, clothing, rags, loincloth, armor, weapon, fur, mane, hair, tail, wings,
horns, glowing eyes, smiling, extra limbs, four legs on the ground, base, pedestal`.

**The candidate**: one generation, kept. A gaunt, slumped thing with a spined hump, a dog's face with tall pointed ears, red eyes and a
wide toothed maw hanging open, very long arms with clawed hands hanging at its knees, digitigrade legs on raised hocks. Nothing cute or
comic in it. **Not rigged by Tripo**: its biped rig is a man's, and this is no plantigrade biped (its hocks, its hanging hands, its
jaw), so it has a skeleton of our own, as the jointed creatures have. One Tripo task in all.

**What I changed by hand** (the body is Tripo's, decimated by our own welded decimation, `mesh_ops.py`, to 5,000 / 2,500 / 1,150
triangles, a standard enemy's budget, the face and claws spared; never Tripo's Smart Mesh):

1. **The head squared** (`ghoul_body.py`): Tripo turned the head 11 degrees to its right; it is turned back about the neck, eased
   along it so the hump does not tear. Grown to 1.87 m, the clay body's height.
2. **The skeleton fitted to the body** (`ghoul.py` `J`, 33 bones, the clay's names): every joint put where this body bends (the
   hocks, the fetlocks, the knuckles, each claw, the ears, a jaw hinged under the gape), and each point skinned by region (the hands,
   the arms, the legs, the ears, the head, the trunk; `_regions`), a bone's share falling off with its distance; the jaw's under a
   line drawn through the open maw (`_jaw`).
3. **The hands**: this body's hand hangs palm in, claws down, where the clay's lay flat; the limb solver (`jointed.Limbed`) now takes
   a turn laid under each hand's keyed turn (`hand_turn`, from the clay's flat hand to this one) and the axes its claws close and
   spread about (`digit_axes`), so the clips' hand turns and curls mean what they did. Other creatures are untouched (both empty).
4. **The reach** (`ghoul._within`): this arm is 0.94 m to the wrist where the clay's was 1.04; a keyed hand beyond the reared
   shoulder's reach is drawn back onto it, so no arm is pulled straight off its elbow (the clips' death, rake, worry, bound and bone
   asked for more than this arm reaches).
5. **The stance** (`ghoul_clips.py`): Tripo stood it mid-stride; both feet are set side by side under the hips (`HOOF`, `FETLOCK_UP`),
   the hands hang where this body's do (`HANG`), and a hand put to the ground lies before it (`GROUND`, no longer the rest pose). The
   bone's throw lowers its fist 14 cm so the palm is where the bolt leaves (1 cm off; 15 allowed).
6. **The page** (`ghoul_paint.py`): Tripo's texture found again on the baked mesh, its hue taken most of the way to the frames' olive
   (`HUE` 0.85), its baked highlights drawn in above a knee (`KNEE`, `SOFT`), and the page brought to 0.85 of the frames' mean: Tripo
   laid its pale hide on the faces seen and its dark in the folds, so at the clay's 1.18 it read white-grey by the moon though its page
   was as dark as the clay's. The red eyes laid again at their anchors; the eldritch third eye and seep as before. It uses no scans now.
7. **Anchors** moved onto this body (the eyes, the mouth, the palms, the hooves, the brow); their names are the game's.
8. **The jaw's capsule** begins a quarter of the way from its hinge to the chin (`JAW_FROM`): the hinge lies inside the skull, and a
   cut there met the head's capsule first, so a killing blow to the jaw took the head.

**Proof**: `build.py` writes 541,344 bytes (8,650 triangles over three levels, 33 bones, 18 clips, one 256 px page, 54 texels to the
metre, 47% of the page used). `check.py`: clean; nothing passes through its own body on any clip (the deepest touch 1.0 cm, the run;
1.5 allowed); every striking point within its hit sphere on every active frame (the muzzle at worst 11 cm inside, the palms 9 to 44).
`hurt_bake`: 32 capsules, 13 clips, 4,334 keys. `tests/hurtShapes.test.ts`: the air over its hump, inside the old capsule, is
0.2 m from its volumes, not the 0.3 the clay body left (its spines rise there); the test asks 0.2 of the ghoul now.

By the moon, four sides and the two quarters (the model at the left, its sprite at the right):
![turn by the moon](creature_models/ghoul_tripo_turn_moon.png)

By the lantern: the hide olive and grey-green, mottled, the red eyes, the pale claws.
![turn by the lantern](creature_models/ghoul_tripo_turn_lantern.png)

Its blows at a frame they strike on, the fight's volumes drawn: the snap, the rake, the worry, the bound, the worry's second and third.
![its blows](creature_models/ghoul_tripo_strike.png)

Its acts: the walk (two frames), the snap (rearing, then the maw driven down), the bone (reared, then loosed before the muzzle), the
glibber, the death (on its knees, and lying on its face).
![walk, snap, bone, glibber, death](creature_models/ghoul_tripo_acts.png)

The eldritch form: the third eye in the brow, the seep along the hump.
![eldritch](creature_models/ghoul_tripo_eldritch.png)

**Beside the clay body** (`ghoul_6b.png`; here the clay above, the Tripo body below, front and side by the moon): that was a burly,
mottled, hunched brute; this is gaunt and long-limbed, the hump spined, the face a dog's thrust before it, as dark as its sprite.
![the clay body and the Tripo body](creature_models/ghoul_tripo_beside_6b.png)

**What falls short**: the feet are clawed paws, not the tale's half hooves (Tripo did not make the split hoof it was asked for); the
maw stands open about 22 degrees at rest, so the snap's jaws never quite close; the ears sit a little askew (the right 3 cm further forward than the
left, kept as Tripo made them); the clavicles carry more of the hump on the right than the left (the weights follow
Tripo's slightly uneven hump); drawing the highlights in flattened some of the hide's mottle by the moon; the eyes stand 1 cm off the middle
and 1.3 cm apart in height, kept where Tripo put them.

### Its own texture again (2026-12-24)

At the author's word (2026-12-24) the ghoul's page is Tripo's own texture (`ghoul_paint.py`, `tripo_page.worn`): the rubbery, mould-caked hide mottled
olive, ochre and grey-green and pocked dark, the paler dog face, the yellowed teeth, the bony claws. The light painted into it is evened and its
highlights are held, for by the moon its raised parts read white-grey; no hue of it is changed. Each eye's red is laid again small at its anchor, so
that it is never lost when the page's colours are gathered, and the eldritch form's third eye and cracks of light are painted as they were.

### The picture itself, unbaked (2026-12-28, 2027-01-02)

Since 2026-12-28 the ghoul wears the generator's own picture as it came, 607 texels to the metre where the page had 57, its "glaring red eyes" with it
(nothing of it is mended, evened or held). The eldritch form wears the same picture, a little colder, with the third eye painted in its brow. Its cracks of
light had been straight green strips laid across the hump without regard to what was under them: they come out of the hide's own cracks and hollows
now, wherever the picture has a narrow place darker than what lies to both sides of it, in patches of the hump and the shoulders and about the third eye,
brighter the deeper, with a little of the light on their edges (`creatures/ghoul_wear.py`, `OVER`).

## The message that began it, outside the Brief (2026-11-29)

The Brief above is the author's message from WHY to §15, unchanged. The rest of that message, as written, so that a session
which was not there has all of it:

> PROGRAMME: THE ADVERSARIES AS 3D MODELS
> This message is the standing brief for the whole programme and names Phase 1.
> The design below is decided: no design or brainstorming round. Plan in 15
> lines, then do Phase 1 only.

> FIRST
> 1. Read docs/SPEC.md, CLAUDE.md, docs/PLAYER.md, docs/CREATURE_ART.md,
>    docs/ATTACK_FX.md and docs/BALANCE.md.
> 2. Write the Brief into docs/CREATURE_MODELS.md and point CLAUDE.md at it.
> 3. Amend CLAUDE.md and docs/SPEC.md wherever they say creatures are billboard
>    sprites, that there are no asset files, or that skeletal animation and
>    imported models are out of scope: exactly as §4 allows and no further.
> 4. Log it in docs/DECISIONS.md. Keep CLAUDE.md's commands and folder map true
>    as tools and folders are added.
>
> ================

> PHASE 1: THE LOOK ================
> Picture only: nothing about how anything fights changes in this phase. The
> ghoul is met in the first hours, is in the demo and is jointed: the cheapest
> honest test of whether models made this way reach the look. Work in this
> order and send each thing as it is finished, so I can stop you early.
> 1. On paper only: how the formats will carry every body plan (jointed, winged,
>    many-limbed, serpent, soft, swarm, colossus, bodiless), so nothing is built
>    for the ghoul alone. Build only what the ghoul needs.
> 2. The least machinery that shows a model in the game:
>    - the `model` recipe beside `sprite` and `assembly`, and the switch;
>    - the loader;
>    - the skinned material in every pass;
>    - the clip player with the game's blending and markers;
>    - tools/creatures/ on the pattern of tools/player/ (fetch, build, rig, key,
>      bake, check, preview).
> 3. The ghoul by §12:
>    - its sheet, then its block-out pictures: send both before going on;
>    - its model, textures and rig, and its eldritch variant;
>    - idle, walk, run, turn, hurt from each side, stagger and death;
>    - one attack, its bite as it stands today, to show how a blow reads; its
>      other blows play that clip for now, as its sprite plays one action for
>      all;
>    - the treatments of §7 it needs, and the demo build.
> 4. Send: the final photographs and videos beside the sprite, the sizes, load
>    time and benchmark, and one texture both nearest-filtered and bilinear for
>    me to choose.
> 5. End with what you would change in this brief and what Phase 2 needs, in
>    fifteen lines.
>
> Not in Phase 1: any change to an attack, a hit volume, the brain or the
> balance; dismemberment and impact; any second creature; flipping the switch;
> removing a sprite. Stop there. I decide from the ghoul whether and how to go
> on.

### Phase 1's close: what I would change in the brief, and what Phase 2 needs

As sent with Phase 1's proof. The author has since answered three of them: nearest filtering and the light floors stay
("whatever looks better"), and the look was answered with two faults, both mended ("After the author's first look", above).

1. §6: budget textures by density, not page size. The ghoul is 7.2 m² on one 256 px page: 53 texels to the metre against the investigator's 115.
2. §6: name the light floor as your number; "lit as the world is" alone leaves a far side black.
3. §13: `?bench` cannot measure a creature that is not at its places; let the crowd measure stand beside it, run on your hardware.
4. §12: "feet slide under 2 cm" holds for clips in place; say whether a gait blended between walk and run may slide a little.
5. §8: the simulation turns a body at up to 6 rad/s; say whether the picture's facing may lag it briefly so a turn can plant its feet.
6. §7: say whether a world of mixed sprites and models is acceptable under `?models` until the demo milestone.
7. §13: set a ceiling for total size before the horrors, whose pages are four times the texels.
8. §5: no web model or motion fitted a ghoul; expect scans for surfaces only and say if that is acceptable.
9. Phase 2 needs your three decisions above first.
10. Then the unwrap mended (324 islands, the page 42% used) before any second creature, since it changes every page.
11. The ghoul's moveset sheet: I need your word on what a ghoul does at range (a thrown bone or gravestone, a cry that takes sanity).
12. The clips' markers wired to footfalls and sounds; the format already carries them.
13. The parts' capsules handed to the simulation as plain data, with the fxLab overlay and the worst-gap table.
14. Sever points need each part closed at its joints; the clay knows the parts, the mesher must cut there.
15. One run of `node tools/creatures/bench_models.mjs bench` and `crowd` on a real card.

## Sources

The record a release carries is `public/creatures/models/CREDITS.md`; `tools/creatures/fetch.py` holds the same rows and
fetches them. Phase 1 took four colour maps of ambientCG (Lennart Demes), CC0 1.0, read on
https://docs.ambientcg.com/license/ on 2026-11-29: Bark008 (a dry hide's cracks), Rock036 (a mask of mould), Concrete032 (a
damp mottle), Fabric030 (the rags' weave). Only their light and dark is used; every colour is the painted frames' or the
tale's. No CC BY source was used, so none is owed a credit; ambientCG is named among the public-domain sources in the
game's credits all the same. No model, part, scan of a body or motion capture was taken: the hosts were reachable
(ambientCG, Poly Haven), but a ghoul has no like on them, and its motion is a knuckle-walk no captured man does.
