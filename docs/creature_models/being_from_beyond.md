# The Being from Beyond

> **Amended 2026-12-04 (nothing invented, docs/CREATURE_MODELS.md §3).** "From Beyond" gives "inky, jellyish monstrosities which
> flabbily quivered", "semi-fluid", "ever floating about": no threads, no tentacles and no light (the violet is the machine's). The
> filaments and their bones, the glowing motes and the eye at the wound are gone. Its second blow is the whole mass quivering out all
> round it (`being_quiver`, by its mass: the rim of each lobe strikes; reach 0.9, radius 0.85); its mark is a plume of its ink
> (data/foeBlows.ts). It reads less far off for want of its lights (FAR_READ: its wet skin's sheen alone). What follows is the sheet
> as built on 2026-12-02; where it names those, this note stands over it. What it wears since 2026-12-28 is told in the last section.

Phase 3 (docs/CREATURE_MODELS.md §15), by §12's method: the first body of the plan `soft` ("The formats": `morphs`). A lopsided
mass of black jelly afloat at a man's chest, carried by a few bones, its surface changed by four morphs that its clips weigh and
the shader quivers on its own, and six threads drawn out beneath it on chains that never rest. Its files:
`tools/creatures/creatures/being_from_beyond*.py` (the body, its clips and its page), `tools/creatures/morphs.py` (the morphs
written), `src/render/models/modelMorphs.ts` (read), the morph texel and `SKIN_MORPHS` in `src/render/shaders/skin.ts`, the
numbers `SOFT_QUIVER` in `src/data/creatureFx.ts`, the test `tests/modelMorphs.test.ts`.

## The tale, the sprite and the model

**The tale's words** ("From Beyond", written 1920, first printed in The Fantasy Fan, June 1934; read on Wikisource in the Weird
Tales printing, vol. 31 no. 2, February 1938, on 2026-12-03):

> "...inky, jellyish monstrosities which flabbily quivered in harmony with the vibrations from the machine."

> "...they were semi-fluid and capable of passing through one another and through what we know as solids."

> "These things were never still, but seemed ever floating about with some malignant purpose."

> "Sometimes they appeared to devour one another, the attacker launching itself at its victim..."

> "...it was the seeing that made the poor devils scream so."

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its shape | "jellyish", "semi-fluid": no shape of its own | a pale bell, a jellyfish with six tentacles | no bell: a mass of lumps heaped off its core, lopsided, sagging under its weight, a drop drawn down under its right side, a lip at its front and a blob half come away at its back |
| its colour | "inky" | pallid, veined, a violet glow | black with blue in it, deepest underneath and in its folds, swirled with a lighter ink as if stirred, the swirls holding the faintest light; wet where it faces up; the cold violet light kept as motes held in the mass, lit of themselves, and in the drops at its threads' ends |
| its threads | nothing said | six tentacles hanging from the bell | six threads of itself drawn out from under it, hanging and drawn back in under the mass along their length, thinning to strings with a knot and a lit drop at the end, lighter toward violet; their ends on chains that drift late behind it and never rest |
| how it moves | "never still", "ever floating about" | it bobs | it floats at a man's chest: no feet, no step, no print, no footfall; a long slow heave as it goes, its lumps rolled back by the way it goes, its threads trailing |
| how it quivers | "flabbily quivered in harmony with the vibrations from the machine" | | its skin quivers always (the `quiver` morph run on by the shader's own ripple, `SOFT_QUIVER`), hardest as it strikes and when struck |
| how it devours | "the attacker launching itself at its victim" | | `being_devour`: it gathers itself in and up (`gather`), then launches forward and opens over what it takes (`spread`), its threads streaming behind |
| its second blow | | | `being_quiver`: its threads stiffen out all round it at once and shake, then fall |
| how it dies | | it fades | it shudders, slumps flatter and wider (`sag`) and sinks 26 cm, its threads drawn up and out; then its texels go |
| who sees it | "it was the seeing that made the poor devils scream" | | as the sprite: only a mind sunk to its last band sees it (`hidden: { maxSanity: 15 }`, unchanged); photographed so |


**Its field note**, rewritten (`src/data/bestiaryNotes.ts`, and in German, French and Spanish in
`src/data/lang/story/{de,fr,es}/creaturesMore.ts`): "What Tillinghast's resonator brought into sight: an inky jelly afloat at a
man's chest, never still, quivering, trailing threads of itself, launching its whole mass at what it devours. It is seen only by a
mind that cannot rest." Its last sentence (who sees it) is kept. No recorded line describes its look.

## Sheet (§12.1)

**Size and capsule** (data/bodies.ts, unchanged): `orb`, scale 2.8: 1.96 m high, 0.84 m in radius. The model stands 1.62 m tall,
its mass from about 0.7 m to 1.6 m, its threads' drops 17.5 cm off the ground at rest.

**Bones** (26): root; `core`, the middle of its mass, which every clip carries and turns; `belly`; five lumps, `lobeF`, `lobeB`,
`lobeL`, `lobeR` and the `crown`, each heaving in its own time (`<lobe>_at`); and six threads of three bones each (`t<i>0..2`), keyed
by lift (out from under it and up), swing and trail. Parts: `mass` (core, belly, four lumps), `crown`, `filaments` (the threads).
Anchors: `crown` (where rain breaks on it), `maw` (its fore edge), `tip0..5`. `STRIKES`: `being_devour` by the maw, `being_quiver`
by the threads' tips. Severed: the `crown` on a killing cut (data/gore.ts gives it `['split', 'pale']`: the cut tears its upper lump
away, which slides off and slumps). Chains: each thread's last two bones, slow and heavy, drifting late behind the mass.

**Morphs** (`MORPHS`, four, each moving only the mass, by the weight on its vertex not on a thread): `quiver`, a standing ripple of
its skin (4 cm), keyed through -1 to 1; `gather`, drawn in about its middle and heaped up; `spread`, flung forward and wide, its fore
part opened; `sag`, slumped flatter and wider, sinking toward its underside. Each is made again for each level of detail from the
same function, so a seam's vertices move as one.

**Clips** (twelve): `idle` (the lumps heaving, the skin quivering, the threads drifting; 3 s), `walk` and `run` (no step: a long slow
heave through each cycle, stepped by the ground it covers), `turn`, four hurts (thrown from the blow's side, its skin shuddering),
`stagger` (also played for `guardBreak` and `parried`, declared in `BORROWS`), `death` (it shudders, sags and sinks 26 cm, its
threads drawn up and out), `being_devour` (88 frames, active 36 to 44: it gathers itself in and up, then launches forward
1.4 m and spreads over what it takes, the threads streaming back) and `being_quiver` (90 frames, active 40 to 58: its threads stiffen
out all round it and shake, then fall).

**What it lays**: nothing. It has no feet (`FEET.orb` is null), its clips have no contacts: no print, no dust, no footfall. Rain breaks on its crown.

**Its page** (256 px, painted in code, `being_from_beyond_paint.py`): the ink, its swirls, the gloss on what faces up, the threads
thinned toward violet, the motes and the lit drops. Nothing is thrown from the painted frames: their pale veined bell is what the
tale outranks.

![its page](being_from_beyond_page.png)

## Block-out (§12.2)

The model beside the painted frames at 5, 10 and 25 m under the moon (taken painted, on the last pass). At 5 m a heaped, lopsided
lump afloat with its threads hanging, as tall as the frames' bell and wider; at 10 m a dark cloud with threads beside the frames'
bright bell; at 25 m it is not found against the dark ground, where the frames' glow still is.

![the block-out beside its sprite](being_from_beyond_blockout.png)

## Passes in the game (§12.5)

All taken with the mind held at 10 (`creature_shots.mjs --sanity 10`): it is seen only below 15.

**Pass 1** (turn, moon and lantern, the first model). Faults: its threads reached out and down nearly to the ground, thick at the
root, and under the moon it read as a dark thing standing on six legs; it was a hole in the night beside the frames' glowing bell,
its motes one texel each and never seen. Mends: the threads shortened, their drops well clear of the ground; the motes brighter and
the drops at the threads' ends lit; the quiver's threads drawn out along themselves (`stretch`) to keep their reach.

**Pass 2** (the same views). Faults: it floats now, but its threads still splay out and down from under it, and read as legs under
a body; the motes still cannot be seen at four metres. Mends: each thread hangs, out a little from the root and then drawn back in
under the mass along its length, thinner at the root (5.5 cm at most, from 7); the quiver straightens them harder to reach all round
(`curl` +24); the motes made from points 20 cm apart, each a disc of 3 to 10 cm; the stirred swirls of its ink hold the faintest
light (0.18), so the mass is not a hole; its death sinks 26 cm and slumps less, as the shorter threads asked of the gate.

**Pass 3** (the proof below). The threads hang as a jelly's do and nothing stands on them; the motes are seen, blue in the realm's
grade, clearest by the lantern. What is left, not mended: under the moon alone it is darker and less legible than the frames'
glowing bell, as the tale's "inky" asks, and at 25 m it is lost where the bell is not; by the lantern, and within ten metres, it
reads as what the tale says it is.

![pass 1, 2 and 3 under the moon](being_from_beyond_passes.png)

## Proof (§13)

The four sides beside the sprite, idle, under the moon (`creature_shots.mjs being_from_beyond turn --sanity 10`); the model at the
left of each frame, the painted frames at the right (the frames' dissolve in the three-quarter view is the sprite's turn, caught):

![four sides under the moon](being_from_beyond_turn_moon.png)

The same by the lantern:

![four sides by the lantern](being_from_beyond_turn_lantern.png)

`being_devour` and `being_quiver` at their strike frames, the game's sphere drawn (`--volumes`):

![its blows at their strike frames](being_from_beyond_strike.png)

The killing blow (the cane's first light blow, `cut light1 --kill`; frames 2, 12, 30, 60, 110): its pale ichor flies, the mass
shudders, sags and sinks, and its texels go, leaving its stain:

![the killing blow](being_from_beyond_kill.png)

Videos (in the scratch folder, not committed): idle, `being_devour`, `being_quiver` and the death.

**Size and load**: `public/creatures/models/being_from_beyond.s7m` is 356,818 bytes (205,668 gzipped): 3,200 / 1,900 / 1,000
triangles, 26 bones, 12 clips, four morphs, one 256 px page. Read in 3 to 9 ms by the game's reader (Node, this loaded machine);
fetched from the dev server in 2 ms. `check.py being_from_beyond` is clean, the self-hit gate with it: nothing through its own body
on any frame of any clip, the morphs laid on.

## What I could not judge

Whether its darkness is right for play: the tale's "inky" and the frames' glow pull apart, and I kept the tale with a little light
in the ink; under the moon at a distance it is the harder to see. Whether the quiver of its skin (`SOFT_QUIVER`) is enough to read
as "flabbily quivered" at play distance: it shows in the videos close; at ten metres it is the threads that move. The crown's tear
on the killing cut (`split`, held by `tests/modelGore.test.ts`) is not plainly seen from the three-quarter view in these frames:
the piece is small against the mass and the ichor over it.

## Mended far off (2026-12-04)

The author: "The Being can't be seen at 25 m, where the sprite's glow still shows … fix these". Its motes and lit drops are points
too small for a pixel far off, so from 7 to 20 m they are drawn as the glow they make, in their violet, most where the eye looks
deepest into the mass (`FAR_READ.being_from_beyond.glow`), and its lit texels and its drops' halos keep their light to 44 m. Within
7 m it is as made: inky. Before and after at 5, 10 and 25 m under the moon, the sprite beside each:

![before and after](being_from_beyond_far_mend.png)

## The generator's own pictures, worn unbaked (2026-12-28)

It has a body built in code, so there is no generator's picture of it. Its painter lays matter cut from the pictures of other creatures over it
(`tools/creatures/wear_swatch.py`), at 790 texels to the metre where there were 99: `being_from_beyond_painted.jpg`, 2048 px a side.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

What it lays: the thick wet jelly of a moon-beast's back, gone the blue-black of ink, blacker where the mass is deepest and bluer where it is thin and
where a lighter ink is stirred through it; and over its folds, most where they face up, the gloss of the slime on the breast of one of the Other Gods. The
deep creases of that back are filled, for in a jelly they would be slits, a mouth. Nothing of it is lit.
