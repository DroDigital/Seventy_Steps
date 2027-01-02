# The rat swarm

> **Amended 2026-12-04 (nothing invented, docs/CREATURE_MODELS.md §3).** The torn ear, the bite, the mange, the scar and the eyes'
> red glint were the build's, not the tale's: they are gone, the eyes are black beads, and the swarm keeps no light of its own
> (data/creatureFx.ts FAR_READ: its backs' sheen alone). They are eighteen since that day, not ten ("Mended far off", below), and the
> field note names no glint and no lantern any more. What follows is the sheet as built on 2026-12-02; where it names those, this
> note stands over it.

Phase 3 (docs/CREATURE_MODELS.md §15), by §12's method: the first body of the plan `swarm` ("The formats": `members`). One small
jointed rat, drawn as ten members of one creature, every member a row of the same batch: one draw a level of detail for the whole
swarm. Its files: `tools/creatures/creatures/rat_swarm*.py` (the rat), `src/render/models/modelSwarm.ts` (where each member is,
pure) and `modelSwarmViews.ts` (drawing them), the numbers `src/data/swarmTuning.ts`, the test `tests/modelSwarm.test.ts`.

## The tale, the sprite and the model

**The tale's words** ("The Rats in the Walls", Weird Tales, March 1924; read on Wikisource, "The Rats in the Walls" and the Weird
Tales printing, on 2026-12-03; the passages that name the narrator's cat are not quoted):

> "...the scampering army of obscene vermin which had burst forth from the castle three months after the tragedy that doomed it to
> desertion—the lean, filthy, ravenous army which had swept all before it and devoured fowl, cats, dogs, hogs, sheep, and even two
> hapless human beings before its fury was spent."

> "...for on every side of the chamber the walls were alive with nauseous sound—the verminous slithering of ravenous, gigantic rats."

> "The oak-panelled walls were alive with rats, scampering and milling..." "The rats continued their riot, stampeding with such
> force and distinctness that I could finally assign to their motions a definite direction."

> "...a mighty swarm of rats rained down on the stinking abyss and fell to devouring beasts and man alike..."

> "...the slithering, scurrying rats whose scampering will never let me sleep..."

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| how many | "army", "mighty swarm" | a heap of six or seven | ten rats, the most a standard enemy's triangles allow at a rat's detail; more would be dots |
| their size | "gigantic rats" | each about a fifth of the heap | each a large rat: 0.46 m snout to tail's tip as built, drawn 1.3 times that (`SWARM.size`), so 60 cm, a cat's length |
| their build | "lean, filthy, ravenous" | round black bodies | long, lean bodies with the hips' bones standing under the hide, the belly drawn up; the coat matted in clumps, grimed low on the flanks, mangy bare patches and a scar or two; a torn ear, a bite out of a flank |
| their colour | nothing said | black, red-lit eyes, flesh tails | black-brown, darkest down the spine, the guard hairs grey-tipped along the back; naked tails ringed with scales, dull flesh ears, feet and nose; yellow chisel teeth; black bead eyes with a red glint that keeps its light (the frames'; the tale leaves it) |
| how they move | "scampering and milling", "stampeding", "slithering", "scurrying" | piled and pouring | they mill about their places when the swarm stands, sniffing, grooming, the tails never still; strung out flat along the way when it runs, each at its own phase; turning each in its own time |
| how they eat | "devoured fowl, cats, dogs, hogs, sheep, and even two hapless human beings"; "fell to devouring beasts and man alike" | the heap rears in its attack | in `rats_devour` the three foremost lunge and bite in turn, three frames apart, the rest pour forward behind them |
| what turns them | nothing does: "swept all before it" | | the game's play rule (`weak: ['fire']`, unchanged) and its field note: a lit lantern within 1.7 m parts them, picture only |
| the heap | nothing said | piled on one another | three of the ten ride on the others' backs (13 cm up); the swarm is low, as the tale's rats mill on the floor |
| their field note | (the game's words) "A hundred small feet running toward you in a wave and a hundred small voices saying nothing at all. Fire turns them; a lantern held low parts them." | | rewritten to the model (below) |

**Its field note**, rewritten (`src/data/bestiaryNotes.ts`, and in German, French and Spanish in
`src/data/lang/story/{de,fr,es}/creatures.ts`): "Gigantic rats, lean, filthy and ravenous, milling over one another and pouring at
whatever stands. Their eyes keep a red glint in the dark. Fire turns them; a lantern held low parts them." The play rule's last
sentence is kept as it was. No recorded line describes their look. One written line no longer fit the count, the bite's tip
"A hundred mouths gnaw…"; on the merge it became "Lean jaws gnaw as the swarm runs over your feet" in all four languages.

## Sheet (§12.1)

**Size and capsule** (data/bodies.ts, unchanged): `swarm`, scale 1.4: 0.49 m high, 0.56 m in radius. The members fill it and never
stray past it by more than a rat's length (`spread + length × size`, held hard each frame and by `tests/modelSwarm.test.ts`).

**The rat** (28 bones): root, hips, spine, chest, neck, head, jaw; each side an ear, a scapula, arm, forearm and paw, a thigh, shin
and foot; a tail of five. Parts: hips, body, head (with the ears), jaw, four legs, the tail. Anchors: the eyes, `muzzle`, `mouth`
(what bites: `STRIKES = {'rats_devour': ('mouth',)}`), and each foot's print. Nothing is severed (`SEVER = {}`; data/gore.ts gives
the rats `['none', 'red']`). Chains that never rest: the tail (tail2 to tail5), lashing late behind every turn, and each ear.

**Clips** (eleven): `idle` (sniffing, a paw to the face, the tail), `walk` and `run` (stepped by the ground covered, at most six
strides a second: `cadence`, from 0.45 m/s to its run: `run`), `turn`, four hurts, `stagger`, `death` (on its side, the legs drawn
up), and `rats_devour`, keyed to the move's frames (active 18 to 26; the mouth within the game's sphere from where the first to bite
stands, `MEMBERS['lead']`).

**Members** (`MEMBERS`): ten slots in the capsule's frame, each with its place, its heap (on the others' backs or not), its phase in
the gait and how it is turned from the swarm's way, so no two step or face alike.

## Block-out (§12.2)

Grey clay, ten rats in the capsule beside the painted heap at 5, 10 and 25 m: the members read as rats at 5 m; at 10 m as a low dark
mass with tails; at 25 m as a smudge on the ground beside the sprite's taller heap. The size went up 1.3 times on the third pass
(below), not here.

## Passes in the game (§12.5)

**Pass 1** (turn, lantern and moon, 3.4 m). Faults: the ears large and pale, two pink leaves that read before the head; the members
regimented, all facing the swarm's way; the swarm small and flat beside the sprite. And at a rush every member turned to the same
heading: a member that leapt to its place (a gap in time over half a second) took the leap's way as its facing. Mends: the ear a
smaller, darker leaf of skin (`SKIN × 0.42` to `0.62`); each slot turned from the swarm's way by its own angle (−75° to 160°); a
leap keeps each member's facing; each member drawn 1.3 times its build (`SWARM.size`), the slots spread to match, so the swarm reaches
the capsule's edge as the frames' heap does.

**Pass 2** (5, 10, 25 m under the moon). Faults: at 10 m and beyond the swarm is a black stain; the eyes, the one thing the frames
light, are lost; the members lie flat in one layer. Mends: the guard hairs' grey tips streaked along the back (`SHEEN`), the eyes'
glint larger than a rat's own (5.8 mm) at full glow and a halo for each member's eyes, as one body's eyes have
(`modelViews.ts` `eyes`); the heap raised (`SWARM.heap` 0.13 m) and the members kept further apart (`apart` 0.17 m).

**Pass 3** (the proof below). What is left wrong, not mended: under the moon at 10 m and more the swarm is still a low dark mass, its
eyes the clearest thing in it, where the sprite's heap stands taller and catches more light. The tale's rats mill on the floor and
are not piled, so the body keeps low; it does not beat its sprite there, and it reads as rats only within about 8 m or in the
lantern's light. At the bite, the leaders reach the near edge of the game's sphere and not its middle.

## Proof (§13)

The four sides beside the sprite, idle, under the moon (`creature_shots.mjs rat_swarm turn`); the model at the left of each frame,
the painted heap at the right:

![four sides under the moon](rat_swarm_turn_moon.png)

The same with the lantern lit, from three metres (three-quarter, right, left and back: from the front the investigator stood in the lens). The lantern's
pool falls short of them here, and at this height they are a low dark patch beside the heap, its red eyes the clearest thing:

![four sides with the lantern](rat_swarm_turn_lantern.png)

Idle, close, by the lantern (frame 80 of `idle`): the members turned each their own way, the tails, the eyes:

![idle close](rat_swarm_close.png)

At 5, 10 and 25 m under the moon:

![at 5, 10 and 25 m](rat_swarm_far.png)

`rats_devour` at its strike frames (18, 22, 26), the game's sphere drawn (`--volumes`): the three leaders bite in turn:

![the bite](rat_swarm_strike.png)

The killing blow (the cane's first light blow, `cut light1 --kill`; frames 2, 12, 30, 60, 110): the members its path crossed fall
where they stand; the rest flee outward and fall within half a second, then go as one body goes, texel by texel:

![the killing blow](rat_swarm_kill.png)

Videos (in the scratch folder, not committed): the run, `rats_devour` and idle.

**Size and load** (the page now: the last section): `public/creatures/models/rat_swarm.s7m` is 107,692 bytes (57,044 gzipped): one rat of 291 / 169 / 143 triangles
(2,910 / 1,690 / 1,430 for the ten), 28 bones, eleven clips, one 128 px page (49% of it used: a rat's islands are small, and the page
cannot be smaller than the texels a rat needs at 2 m). Read in 1 to 5 ms (the game's reader in Node). `check.py rat_swarm` is clean,
the self-hit gate with it: nothing through its own body on any frame of any clip. Rebuilt in Phase 6b (2026-12-06) with its new clips (the
tail's follow-through, a breath that wanders): 111,244 bytes (58,504 gzipped), one rat of 291 / 169 / 157 triangles, 28 bones, eleven
clips, the same 128 px page.

## What I could not judge

Whether ten rats are enough for the tale's "army" at play distance: more members at this detail would break the budget, fewer
triangles a rat would lose the legs. Whether the lantern's parting should stay: the tale has nothing turn them, the field note has a
lantern part them, and the play rule is the author's.

## Mended far off (2026-12-04)

The author: "Under the moon, the rats become a low dark patch past about 8 m … fix these". Eighteen rats (5,238 triangles), two
riding two deep (`SWARM.heap` 0.15 m), the biting three unchanged; from 4 to 12 m their backs and edges catch the light on them as
the grey-tipped coat would (`FAR_READ.rat_swarm.sheen`), and their eyes wear a small dark-red halo out to 30 m (they had none: a
swarm has no `REVIEWED_GLINTS` entry). Before and after at 5, 10 and 25 m under the moon, the sprite beside each:

![before and after](rat_swarm_far_mend.png)

At 10 m it is a mound of pale-backed bodies with red eyes, where it was a black slab; at 25 m it is seen, smaller than the heap.
(The red halo is gone since: their eyes give back what a lantern throws on them and have no light of their own, `src/data/eyeLights.ts`.)

## The generator's own pictures, worn unbaked (2026-12-28)

It has a body built in code, so there is no generator's picture of it. Its painter lays matter cut from the pictures of other creatures over it
(`tools/creatures/wear_swatch.py`), at 928 texels to the metre where there were 232: `rat_swarm_painted.jpg`, 512 px a side.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The coat is the flank of one of Ulthar's cats and the naked parts a zoog's warted tail. The cat's stripes and spots are taken out of it (`plain` in
`rat_swarm_paint.py`) and its hair is left: with them the swarm was blotched and was lost on the paving. It is laid black-brown, darkest down the spine, with
grey on the tips of the hairs that stand up along the back. The teeth, the rings of the tail and the black bead eyes are still drawn by code.
