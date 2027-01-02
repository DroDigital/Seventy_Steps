# The Haunter of the Dark

Phase 10 on paper (2026-12-07; docs/CREATURE_REVIEWS.md §15), built the same day (below: "How it was made"). A horror of Providence, the eleventh met
(`src/data/entities/named.ts`, `boss`, standing 21), fought in the steeple of the Starry Wisdom Church (`src/data/dungeonsWaking.ts`)
among the arena's four lamps, wounded only in their light (`light_dependency`). Nyarlathotep's avatar (`signatures/nyarlathotep.ts`).
Its blows' data `src/data/bossMovesFirst.ts`; their review and the decisions are §15 and "Decided (2026-12-07, Phase 10)".

## The tale's words

"The Haunter of the Dark" (Weird Tales, 1936), read on hplovecraft.com and checked by a script against that text. It is never seen
whole. From the hill, the night the lights failed: "a great spreading blur of denser blackness against the inky sky—something like a
formless cloud of smoke that shot with meteor-like speed toward the east". Blake's last words: "I see it—coming here—hell-wind—titan
blur—black wings—Yog-Sothoth save me—the three-lobed burning eye".

How it goes: "flopping and bumping around in a viscous, altogether dreadful way"; "It had bumped and slithered up into its tenebrous
steeple just in time"; "stirrings and bumpings and scrapings in the dark windowless steeple". In the air: "the air trembled with a
vibration as of flapping wings". What it leaves: "bits of yellow stain and patches of what looked like charring"; "an overpowering
foetor". What its nearness does: "a hot, searing blast beat down against him"; Blake's "hair was badly scorched".

The light: "Flees a little light, and banished by strong light."; "It could go wherever the darkness reached, but light would always
send it fleeing."; "the street-lights form a bulwark which cannot be crossed". The mind: "He seemed to feel a constant tugging at his
will"; "I am it and it is I"; "It knows where I am". What it is: "Is it not an avatar of Nyarlathotep".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "titan blur"; "a great spreading blur of denser blackness"; "something like a formless cloud of smoke" | a black flier | a viscous mass of denser blackness, its edges smoke, its outline never sure; it rests low and heaped, and rises into a looming shape |
| its wings | "black wings"; "a vibration as of flapping wings" | "bat-winged", two | two great black wings out of the mass, membranes on long finger-bones (the frames' shape), their edges fraying to smoke |
| its eye | "the three-lobed burning eye" | "a glowing magenta heart-shaped eye"; three eyes | one eye of three lobes like a clover leaf, burning in the game's magenta; shut until it is needed |
| how it goes | "flopping and bumping around in a viscous, altogether dreadful way"; "bumped and slithered" | hovers | on the floor it flops and bumps; in the air it is borne up on the wings, low under the steeple's roof |
| what it leaves | "bits of yellow stain and patches of what looked like charring" | | yellow stain and charring on the floor where it has rested (not made: "What I could not judge") |
| the light | "Flees a little light, and banished by strong light." | | its edges smoke away faster in a lamp's reach; kept as the hook |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): winged at a sprite scale of 4: 2.8 m tall, 1 m in radius, hovering 2 m. The
mass is about 3 m when it looms; the wings open about 8 m, past the capsule, as the Hound's do (`model.over`): the steeple's room is
the frame of the fight, and the wings are its walls.

**Body plan**: `soft` with a `form`'s edge, and two wings on bones. The mass is a soft body of our own in code, as the Unnamable's and
the Colour's (no generated mesh): its shape driven by a few blobs whose surface frays to smoke at the rim. The wings are jointed
finger chains, skinned on our own shader. The eye is a lit part on the mass, its three lobes opening one after another.

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `mass` | soft body | the blur, its blobs | `haunter_talon` (it comes down), `haunter_eclipse` (it spreads), the stoop's body |
| `wingL`, `wingR` | parts (finger chains) | the two wings | `haunter_stoop` (folded back), `haunter_snuff` (the gust), `haunter_wingbeat` (both) |
| `eye` | part, three lobes | the front of the mass, high | every wind-up opens it (the tell); the arrival; the fall's last light |
| `mouth` | anchor | under the eye, a fold in the mass | where `haunter_foetor` wells out |
| `core`, `rim` | anchors | the mass's heart, its smoking edge | the hits' flinch; the light's burn (the rim smokes away) |

## Its blows (as decided, §15)

- `haunter_stoop` (kept): the blur shoots down the room, the wings folded back.
- `haunter_talon` (re-staged ¶): the blackness comes down over the investigator, the wings closing about them, hot; no talons.
- `haunter_snuff`, `haunter_plunge` (kept): a wing's gust puts out the nearest lamp; then the blur drops out of the new dark.
- `haunter_foetor` (replaces ¶ `haunter_storm`, at its weight, first phase, `toxic_cloud`): the foetor wells out from it and sinks
  over the floor.
- `haunter_wingbeat` (kept): one great beat of both wings.
- `haunter_eclipse` (kept): the mass spreads along the floor to the walls.
- `light_dependency` and the lamps (kept).

## Invented, fitting (the author's rule of 2026-12-07)

The tale shows a blur, black wings and an eye; so:

1. **The wings' shape** (the frames' membranes on long fingers) and their span.
2. **The eye's three lobes** as a clover leaf, and its magenta (the tale: "burning").
3. **The mass's look**: the smoking rim, the slow change of outline, the yellow stain and charring it leaves.
4. **The coming down over you** with the wings closing (the tale's cause: "a hot, searing blast").
5. **Its motion**: the heaped rest, the looming rise, the flop and bump on the floor, the watching stillness before it moves; the
   flinches, the fall.

## Tripo

**Recommended: no.** A body of denser blackness with no sure outline is not a mesh Tripo makes well, and the Phase 8 and 9 rule holds:
a bodiless or `form` creature takes no Tripo. The mass is built in code (`soft`), the wings on our own bones, as the Unnamable and the
Colour were. Only if the author overturns this, the prompt for the wings alone, to be fitted to the code's mass (key
`s10-haunter-of-the-dark-a-<date>`):

> A pair of enormous black bat-like wings from H. P. Lovecraft's "The Haunter of the Dark", spread wide and symmetric, seen whole, on
> no body: leathery black membranes stretched between long thin finger-bones, the trailing edges ragged and fraying as if into smoke,
> a small hooked claw at each wrist, the leather dull and slightly charred. Grim realistic dark horror, not cartoon.

Negative prompt: `body, head, bird, feathers, angel, dragon, bat body, face, eyes, colourful, glossy, cartoon, cute, base, pedestal`

## How it was made (2026-12-07)

In code, as the Unnamable and the Hound's wings were (`tools/creatures/creatures/haunter_of_the_dark*.py`; no Tripo):

- **The mass** (`haunter_of_the_dark_clay.py`): seven lobes melted into one hunched heap (a hood over its front, a fore below it, a
  back, two sides, the skirt under it), fourteen lumps, forty-two swellings strewn over it (seeded), five strands drawn down under it
  (`drip1`..`drip5`, "flopping and bumping ... viscous") and eight tongues of smoke bent back off its edge (`wisp1`..`wisp8`, two
  flattened cones each). Every one of them rides a bone of its own, and the whole is a `soft` body: four morphs (`quiver`, its
  viscous shudder, which the shader runs on; `loom`, heaped up tall; `spread`, thrown wide and forward; `sag`, slumped), the hood, its
  strands and its smoke left out of them (the eye keeps to its bone; the tongues are not drawn out into threads). Its pieces are kin to every lobe: one jelly, which passes into itself unseen.
- **The edge** (`data/creatureFx.ts` `SMOKE_EDGE`, `shaders/skin.ts` `uSmoke`): where its skin turns from the eye it is torn away in
  rising, drifting tatters, the more in the lantern's light; its lit texels (the eye) are never torn.
- **The wings** (`haunter_of_the_dark_wings.py`, our own bones): each an arm of two bones out of the upper back (kin to the hood, the
  back and its side), four fingers of two bones each from the wrist, a small hooked thumb, and the web, two-sided, stretched from the
  fingers to the flank with a ragged, scalloped trailing edge. The span is about 8.4 m; the raised fingers stand 1 m over the
  capsule (`model.over: 1`). A wing folds in the web's own face (`<bone>_fold` about its normal); its two lower fingers are held off
  its side however far it folds (`INNER` in `haunter_of_the_dark_kit.py`).
- **The eye**: three lobes like a clover leaf, about 0.6 m across, in a hollow 0.8 m wide cut in the hood, each a part of its own on its own bone (`eye`, `eye2`,
  `eye3`), hidden but when a clip opens it, one lobe after another (`unseen`: the body is drawn whole, `body: 1`,
  render/models/modelShows.ts). No `eye` anchor: it has no glow but while it is open (its lobes' bones `eyeA`, `eyeB`, `eyeC` say how far: docs/EYES.md, 2027-01-01).
- **The paint** (`haunter_of_the_dark_paint.py`; as it was first, overtaken by the last section): a black deeper than the night, blacker in its folds, a faint oily sheen on its swells
  where they face up, smoke-grey toward its edge and up its tongues; the wings dull charred black, their bones a shade paler, the web
  paling to its frayed edge; the lobes the game's magenta (#D80073), white-hot at their hearts, the palette's glow 0.98.
- **Where it is drawn**: 2 m up (its archetype's hover), so every clip hangs the mass 0.8 m lower than its rest (`HANG`), and
  `check.py` holds what strikes to the game's volumes in its own frame (`HOVER`, the check's new opt-in lift).
- **Light**: when a lamp's light first finds it (`light_dependency`, systems/reality.ts) its body plays `flinch`.

**Its clips** (`haunter_of_the_dark_clips.py`, `haunter_of_the_dark_blows.py`, keyed with `haunter_of_the_dark_kit.py`): `idle`
(borne up, three slow beats in four seconds, the blackness heaving and rolling on itself, the smoke writhing), `walk` and `run` (its
hovering going: leaned into it, the heap dragged back unevenly, its strands and smoke streaming behind, the wings beating; no
footfall: each beat is marked instead, `down` and `up`, named for no anchor, so nothing is laid), `turn` (banked, the heap dragged round late), the four hurts (the blackness gives where the blow lands, shuddering),
`stagger` (it sinks and slumps, the wings let fall), `death` (it rears from the light, the wings thrown up, then sinks and spreads,
the wings let fall, and the eye is the last of it), `phase` (the wings thrown open full for the first time, looming, the eye open),
`arrive` (folded high over its back in the dark; the three lobes open one after another; the wings thrown open: the arrival's
`does`, data/cutscenesBoss.ts), `flinch` (the light finds it: it shrinks back and up, the wings snapped about its front), `speak`
(the blackness heaving with each word, the fold under its eye working), and one clip for each blow. `guardBreak` and `parried`
borrow `stagger`.

**The blows' fit** (the game's numbers, `tools/creatures/build/game.json`; "worst" is the striking anchor's distance from the hit
sphere's surface on its worst active frame, by `check.py`, the sphere lifted into the model's frame by `HOVER`; less than 0 is inside):

| Blow | Frames | Hits (or acts) | Reach / radius / height (m) | Arc | What strikes | Worst |
| --- | --- | --- | --- | --- | --- | --- |
| `haunter_stoop` | 109 | 47–57 (falls 41–57, 8.5 m) | 1.47 / 1.47 / 1.12 | 0 | `fore`, `rim` | −95 cm |
| `haunter_talon` | 93 | 37–43, unblockable | 1.62 / 0.74 / 1.30 | +30 to −30 | `fore`, `rim`, `wristL`, `wristR` | −14 cm |
| `haunter_snuff` | 61 | darkness at 30 (44 m), then the plunge | — | — | the wings' beat | — |
| `haunter_plunge` | 98 | 38–48 (drops 32–48, 4.2 m) | 1.47 / 1.18 / 1.12 | 0 | `fore`, `rim` | −67 cm |
| `haunter_foetor` | 99 | its cloud at 40: 2.67 m, 240 frames, 5 a half-second (40 in all), over the floor | — | — | the mass (`mouth`) | — |
| `haunter_wingbeat` | 80 | 28–36, pushes 4.9 m | 3.68 / 1.77 / 1.30 | +70 to −70 | the wrists, knuckles and tips | +8 cm |
| `haunter_eclipse` | 105 | its marks at 44, struck 48 later (the rim to 26.7 m) | — | — | the mass spread | — |

## Passes in the game (§12.5)

**Pass 1** (turn by moon, lifted to its hover; the stoop at 0, 30 and 52). Faults: its smoke tongues stood off it as spikes and the
loom morph drew the hood's tongues out into one thin thread over it; the eye was a few texels at 11 m; the torn edge did not show.
Mends: the tongues and strands left out of the morphs, their ends blunted, three of them moved off the wings' way; the eye 1.6 times
larger in a deeper hollow; the edge torn harder, and in the smoke-grey of its paint as well as where it turns from the eye.

**Pass 2** (every turn, blow, act and the fall). The three lobes read as one burning clover-leaf eye from 11 m; the body is a black
cut out of the night with the wings over it. Faults: the arena's pillars stood across the acts' pictures (`--gap 9`).

**Pass 3** (the proof below, the acts and the fall shot nearer the sprite, `--gap 3 --dist 10`). The arrival reads as the tale's:
a folded blackness, then the eye one lobe after another, then the wings thrown up and open. Left, not mended: see "What I could not
judge".

## Proof (§13)

As the game draws it, idle, front, quarter, right and back, under the moon (the model lifted to its hover at the left, the painted
frames at the right, the investigator between):

![as the game draws it, by moon](haunter_of_the_dark_turn_moon.png)

The same by the lantern:

![by the lantern](haunter_of_the_dark_turn_lantern.png)

Its blows at their strike, the game's volumes drawn (`strike ... --volumes --light lantern`): the stoop (52), the talon (40), the
plunge (43); the wingbeat (32), the foetor (60) and the eclipse (60):

![its blows at their strike](haunter_of_the_dark_strike.png)

Its acts: the arrival (20, 44, 62, 80, 100: folded, the lobes opening, the wings thrown up), the flinch (0, 20), the phase (44):

![its acts](haunter_of_the_dark_acts.png)

Its fall (`death`, 0, 16, 34, 56, 80): it rears, sinks and spreads, the eye the last of it:

![its fall](haunter_of_the_dark_fall.png)

Its page (the first one; what it wears now is told in the last section):

![its page](haunter_of_the_dark_page.png)

**Size and load** (of 2026-12-07; the page and the bytes are overtaken by the last section): `public/creatures/models/haunter_of_the_dark.s7m` is 1,919,584 bytes (678,848 gzipped): 11,608 / 6,000 / 2,798
triangles, 44 bones, 21 clips, four morphs, one 1024 px page (95 texels to the metre; a triangle's density 0.91 to 1.68 of the
median, the worst pull 1.31). Its hurt shape (`node tools/creatures/hurt_bake.mjs haunter_of_the_dark`): 20 capsules, 15 clips,
29,239 bytes. `check.py haunter_of_the_dark` is clean (its lowest point 3 cm over the ground at rest); the self-hit gate: the deepest
touch 0.3 cm (`haunter_snuff`), 1.5 allowed, every other clip 0.0.

## What I could not judge

- Its hurt shape was baked in the simulation's frame, from the ground, where the game draws it 2 m higher (its hover). Since
  2026-12-08 `systems/hurtParts.ts` raises a hovering body's parts by its hover (the author's rule: struck only where the body is),
  so a blade finds it where it is seen; its lowest part hangs 3 cm off the ground, so it can still be reached
  (`tests/hurtHover.test.ts`).
- No floor stains or charring where it passes ("what it leaves"): nothing in the game lays them yet.
- Whether a black body in a night arena is fair to fight: the eye, the lines, the sounds and the telegraphs carry its wind-ups; the
  body itself is a silhouette, and in the lantern's light its edge is torn the more.
- The torn edge and the foetor's grey (`look: 'miasma'`; the tale gives the foetor no colour) were judged from stills; no video.
- The arrival's timing against its scene (`does: 'arrive'` at 1.35 s) was set from the clip's length, not watched in the scene.
- `tools/creature_shots.mjs` crashes this machine's page when it presses `h` (the debug panel), with every creature; the pictures were
  taken with a scratch copy without that key, which also raises the model and sprite to the hover after each step (the shots take
  the brain, and with it the hover).

## The generator's own pictures, worn unbaked (2026-12-28)

It has a body built in code, so there is no generator's picture of it. Its painter lays matter cut from the pictures of other creatures over it
(`tools/creatures/wear_swatch.py`), at 211 texels to the metre where there were 106: `haunter_of_the_dark_painted.jpg`, 2048 px a side.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The mass wears the wet black breast of one of the Other Gods, laid in laps so that what runs on it runs down, with that hide's own gleams where the swells
face up, and goes to a dull smoke-grey up its tongues. Each wing wears a night-gaunt's wing, stretched over it finger for finger (`ARM`, `DIGITS`, `SCALLOPS`
in `haunter_of_the_dark_paint.py` say which place of that picture lies on which bone here): a change to the wings' bones has to be followed there. The eye is
as it was, three lobes in the game's magenta, and throws its light by `src/data/eyeLights.ts` while it is open.

The shader tears away as smoke whatever the page has lighter than a black, unless it is a little lit of itself. So the leather and the gleams are marked as
lit by a tenth and a little (`HELD`), too little to be seen as light. Without that mark the wings hang in rags.

Seen and left: the lobes are three plain balls beside a body that has detail now.
