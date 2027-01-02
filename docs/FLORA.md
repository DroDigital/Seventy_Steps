# Flora (round 125)

Every tree, conifer, bush and plant of the open world, remade: the trees, conifers, bushes and the undergrowth's saplings and young
firs are modelled in Blender by code, their light baked by rays through them; every leaf is a card cut out of a leaf atlas made in code;
everything that grows sways in a wind that rolls across the land down the realm's own bearing, casts dappled moon shadows that move with
it, and rustles as the gusts come through it. The theme is kept: low-poly, vertex-lit, PS1 cut-outs and dither, October's colours, fog.

## What is where

| Part | Where |
| --- | --- |
| Species as rules (the realms' hardwoods, conifers, bushes, undergrowth) | `tools/flora/species.py` |
| Growth: trunk, limbs, branches, twigs (Weber and Penn's way: down angles, phyllotaxis, whorls, gnarl, tropism, droop); 2026-12-12: a trunk parted into stems (`fork`), a crown grown uneven (`wild`) | `tools/flora/grow.py` |
| Bark: rings carried without twist, buttressed flare, knots, roots, closed boughs, a parted trunk run on up one of its stems (`parting`); 2026-12-12: a sprig for every twig too fine for a tube that holds leaves | `tools/flora/tubes.py` |
| Leaves: clusters, flat sprays, hanging strands and moss, a cypress's flame, fronds | `tools/flora/cards.py` |
| Fungal caps, a blasted tree's stubs | `tools/flora/shapes.py` |
| The light baked: rays from Blender's BVH, through leaves by their cover, stopped by bark | `tools/flora/bake.py` |
| The bytes (format in its header) | `tools/flora/export.py` → `src/data/flora/floraIndex.ts`, `floraPack.ts` |
| A contact sheet rendered by Cycles | `tools/flora/preview.py` |
| Decoding (loaded once with the arenas' models, `loadFlora` in `main.ts`) | `src/render/floraData.ts` |
| A model stood as a prop: fitted to its height and collider, coloured in its realm | `src/render/floraKit.ts`, `floraColours.ts` |
| The leaf atlas: 16 cells of 32 texels, cut out, coverage-keeping mips; 2026-12-23: 32 cells of 128, below | `src/render/textureFoliage.ts`, `foliageCells.ts`, `foliageRaster.ts` |
| Leaf light (crown normals, wrapped moon, light through leaves, lantern wrap, dithered cut) | `src/render/shaders/foliage.ts` |
| 2026-12-28: how what grows is seated (its pixels bear a mark, `LEAF_MARK`): no leaf darkens a leaf or throws a shadow on one, a wall darkens both, and a tuft darkens the ground it stands in by less than a stone would | `src/render/shaders/grounding.ts`, `GROUNDING.leaf` in `data/fxTuning.ts` |
| The wind (gust fronts, a trunk's lean and ring, boughs' own phases, flutter, sheen) | `src/render/shaders/wind.ts`, `windField.ts` (the same gust on the CPU), `windKit.ts`, `data/windTuning.ts` |
| Leaf shadows, cut out and blown | `src/render/foliageShadow.ts` (drawn by `moonShadow.ts`) |
| The ground's growth: grass clumps, tall grass, reeds, ferns, brambles, fallen leaves; 2026-12-23: the forms themselves in one place | `src/render/plantForms.ts`, read by `groundCover.ts`, `coverPieces.ts`, `understory.ts`, `baseCover.ts`; `coverBuilder.ts`, `nearGrass.ts` |
| The trees heard (round 126: recorded, docs/SOUND.md) | `src/render/audio/leafBed.ts` |
| Pictures of it in the game | `tools/flora_shots.mjs` |

## Making the library again

```bash
pip install bpy numpy pillow
```

```bash
python3 -I tools/flora/build.py --stats
```

```bash
npm run check
```

`--only tree.oak,pine.fir` rebuilds those species and keeps the rest; `--dry` writes nothing. Each model grows from a seed of its own
name and variant, so a rerun makes the same bytes. Some 85 models, about 1 MB of text, read as a module of its own when the world is
made (as the arenas' models are), never as a file.

For a contact sheet, the atlas is needed as a PNG: draw it from the game's own generator (`generateFoliage()` in
`render/textureFoliage.ts`, level 0, rows flipped so v = 0 is the image's foot) and pass it with `--atlas`:

```bash
python3 -I tools/flora/build.py --dry --only tree.oak,tree.maple --sheet sheet.png --atlas atlas.png
```

In the game, with `npm run dev` running and Playwright's Chromium:

```bash
node tools/flora_shots.mjs shots --hour deep --wind 3 --frames 3 vermont_road dunwich_hills
node tools/ground_shots.mjs shots --views field,near,floor,crown,bush vermont hub
```

## Everything that grows, drawn finer (2026-12-23)

Asked for: a significant betterment of all foliage, the trunks left as they are. No wood, bark or baked model was touched: the library's
bytes are the same, and so are its cards' places, so nothing hangs in the air that did not before.

- **The leaf atlas** is a sheet of 1024 x 512, thirty-two cells of 128 texels (it was sixteen of 32). Each leaf is drawn as a leaf: its midrib
  and veins, its two halves lit apart, its edge toothed or lobed, those behind it darker. The first sixteen cells keep the places the
  baked UVs name (`FOLIAGE_UV` brings a geometry's old units to the new sheet); the rest are second drawings of the leaf sprays and
  needles, three grasses, a second frond, herbs, a daisy, bells and umbels, a blade, single fallen leaves and a toadstool's skins.
- **A crown** gives each card one of its species' two drawings, some of them mirrored, a brightness and warmth of its own, a fold at its
  free corners and normals rounded toward them (`CARD` in `render/floraKit.ts`), all by the card's own hash. No corner is added; the
  end that is held by its twig does not move. As it turns its edge to the eye it thins out, by the pixel (`FLORA_LIGHT.edge`,
  `foliageEdge` in `shaders/foliage.ts`): leaves this fine, squeezed onto a card seen from its side, read as a plank.
- **The ground's plants** (`render/plantForms.ts`): grass in tussocks of bent cards of three kinds and curved single blades, ferns as a whorl
  of arching fronds, toadstools turned with a domed cap, gills and a ringed stem, daisies, bells and umbels on stems, brambles as arching
  canes, fallen leaves curled and of four kinds, kelp and wrack as straps, stones as rounded boulders and splinters. A realm's grass leans
  a third of the way to its needles' green, and half its litter wears its own leaves' colours.
- **The near grass** is four kinds of clump (fine, broad, in seed, reeds) and, within nine metres of the investigator, single curved blades
  between them (`NEAR_GRASS.close`, `blades`).

What it costs is in `docs/DECISIONS.md` (2026-12-23).

## No leaf in the air (2026-12-12)

The leaves are laid before the bark (`build.py`: `prepare`, `place`, `bark`). A branch thick enough is a tube (`minTube`, `tubeLevels`);
a finer one is drawn as a sprig, a three-sided spike (ringed at its middle where it bends more than `BEND`, 6 cm, off a straight one),
if a card hangs on it or on a twig of its own, down to the level its species'
`sprigs` names (3 by default; 1 for a conifer, whose side twigs are its spray cards, held where the twig leaves its
bough). `tests/flora.test.ts` holds the middle of every card's held end within 30 cm of drawn wood. A trunk's `fork` (`chance`, `at` as
shares of its length, `stems`, `spread` in degrees) parts it into stems of level 0, never lower than 2.35 m; a species' `wild` (0..1)
makes its crown uneven: longer to one side, a leader, a sector lost.

A parted trunk is one tube with the stem that leads it, rings and bark unbroken; each other stem starts well down inside it and comes out
nearly as thick as it is (`tubes.py` `parting`, 2026-12-23: the trunk was a tube cut off level, and stems a fifth thinner stood in it as in
a pipe). `tests/flora.test.ts` holds that no trunk ends square, and that none swells, narrows in a ledge or bears a bough thicker than
itself, on the thinnest prop and the stoutest.

The pack's text is base64 with `/` written `_s` and `+` written `_p` (`export.text`; `render/floraData.ts` reads them back): a model
is one unbroken word, so no stretch of it spells a creature's id to the demo's leak check.

## How a model is stood

- **Its variant** is the prop's seed modulo its form's variants (`floraFor`); its colour slots are turned by the seed too, so two oaks of
  one variant turn differently in October.
- **Its height** is the prop's (`sy`); its spread follows its height, wider or narrower by `FLORA.widen`, but never farther from its
  trunk than half its height and `FLORA.reach` (the model's measured reach clamps it).
- **Its trunk's foot** is as thick as its collider, whatever was modelled: half as thick, or half as much again (`Fit.trunk`). Each piece
  of wood is scaled about its own middle line (`FloraModel.limbs`, read from the bark's UVs as a model is decoded), which is not moved, so
  every leaf hangs where it was grown. A thinned tree is thinned whole, its boughs with its trunk, though no twig below what a
  low-resolution picture still shows; a thickened one keeps the collider's girth to a body's height (1.8 m) and is itself again only
  by its top (`girthOf`). A thinned trunk that leans is drawn back over its foot by as much up to a body's height, so it stands in its
  collider. (2026-12-23: the girth was fitted below 90% of the first fork alone and gone by the fork, so a stout model on a thin
  collider doubled in thickness there and a slender one on a stout collider narrowed in a ledge.)
- **A wind-bent pine** is turned to its realm's wind, whatever its prop's yaw, so the pines of a shore all lean one way.
- **Its colours** are its realm's look (`data/propLooks.ts`): leaves, needles, bark, with a birch's own white and gold, moss, dry
  leaves, a fungus's pale stalk; snow laid on what faces up where the realm is cold; each point times its baked light.

## The wind

Gust fronts about 74 m apart roll down the realm's wind (its mist's drift, `data/fogs.ts`) at some 11 m/s, their line bent across the
wind, with smaller gusts in them and the whole rising and falling over half a minute. A plant leans by its height squared (`aSway`) as a
front reaches it and swings back at its own slow pace (each plant its own phase); each bough sways on a phase of its own, quicker the
finer it is, bobbing as well as swinging (`aWind.y`, `aWind.w`); each leaf card's free corners and each blade's tip shiver about their
facing (`aWind.z`); a bowed leaf or blade catches the moon (a silver wave over a field). A gale (`uWind`, the weather's) drives all of it
harder. The same gust is read on the CPU (`gustAt`) by the leaves let go, the people's coats and the leaves' rustle.

## The plantings: a realm planted as a garden is (2027-01-01)

Asked for: "Increase the density of flora in the dreamlands by an extremely huge amount, but make everything consistently designed/compositioned", and then "also do the
same for every other region where it could need way more density". Until now each realm's land was strewn: so many tufts, ferns and daisies to a chunk, each where a die
fell, every realm's out of the same few forms in another colour. More of that is more noise. A planted realm is made the other way about: first a **family** of plants that
could stand in no other realm, then the **places** it grows in (meadow, hill, wood, verge, water, ruin, glade), each planted in **drifts** that follow the land, and last
the thing that says, of any point of the land, what grows there and how high it may. The same function plants the grass at one's boots and the far hillside.

### Planting a realm

Two files of the realm's own, and two lines. Nothing else has to be touched, so several realms can be planted side by side.

1. **Write its plan first**, in a section of its own here, as the Dreamlands' below: the tale's words for what grows there; the *one shape language* every plant of it is drawn in (three strokes at the most,
   and a plant that is none of them does not belong); the palette (a leaf in no more than three tones, two blossoms or what stands for them, one accent); the family, each with its height and its place; how
   each place is composed; how it moves. All that grows in one picture must look drawn by one hand.
2. **The land, as data**: `src/data/plantings/<realm>.ts`, one `Planting` (the types, each field told: `src/data/plantings.ts`), and its line in `PLANTINGS`.
   - `places`: a meadow, a hill, a wood's floor, a wall's foot, a road's verge, a water's edge. Each says what it `likes` of `slope`, `shade`, `wall` (1 at a wall's foot), `road` (metres from its edge), `over`
     (metres over water), `high`, `hollow` (metres under the land ten metres about it: a valley's line), `creek` (metres from the nearest of the runnels that wind over flat land and part; they are not in the
     ground, so a place that likes or shuns them is what draws them) and `off` (metres from the realm's `heart`: the court of the open boss its whole land is laid round, where it is laid round one); the one that
     likes a point best, times its `weight`, has it. The commonest has the least weight and likes anything.
   - In a place: `floor` (ankle to shin; it **closes** the ground: shares of it that are `form: ''` are ground left open, where a desert or a heath wants it), `drifts` (knee to chest) or, along an edge, `runs`
     (rows, the nearest the edge first), and `tall` (groups of a leader and some lower ones; `share` is of cells of 8 m; `gathered`: in stands so many metres from one to the next, each mostly of one kind, with open ground between them, and not strewn evenly:
     a wide land has its middle and its back from them). Floor and drifts lie beside each other **in the order they are written**, in long bands
     along the slope: write beside each other what looks well beside each other. `thick` is how many of the places for it are taken: of drifts only, for a floor closes. What ought not to cover the whole of its band of floor is `few`: that
     share of the band's places is its own, and the rest have what is written after it (roots over leaves, anemones among mussels).
     Or `beds`: each bed along the slope has a planting of its own, and they come round in turn. That is a *kept* garden, where one bed is one thing (Yuggoth); what grows wild wants `floor` and `drifts`.
   - `traces`: the ground plan of a town that lies under the land, square blocks and their streets, all turned one way and the most of it lost (`world/traces.ts`). A place can like or shun it by the measure
     `trace` (metres from the nearest buried wall): that is how a field tells what is under it, by what stands thick there and what does not (Pnakotus).
   - `marsh`: how much of its shore is grown over down into the shallows and not sand; without it nothing of a planting that likes the water is ever by the sea.
   - `combed`: where one wind has made all of it what it is, the bearing that what `bows` is bowed to and how far that wanders from drift to drift (none: each drift its own way).
     Or `falls`: water laid it: what bows lies the way the land falls, and where that is level, away from the realm's `heart` (R'lyeh).
   - `bands`: how many metres from one band to the next, and `one: true` where floor and drifts are to follow the same ones, so that the same things always stand over the same floor. `glades`: level rounds with
     one thing in the middle and a rim that is open on one side, or laid in `rings`, each a bed of its own breadth, as a planted garden's are. `groves`: real trees with colliders, of the library's forms
     (`render/floraKit.ts`); a list, where a realm has more than one wood; `rows` where they were planted in a square, `about` the props they stand round (a temple's grove), `avenue` along the roads (K'n-yan). `masses`: what stands gathered there, whole compositions of rock and ruin laid before all else (docs/FLORA_OUTER.md, "How it is laid"). `solids`: what was sculpted and is solid ("What was sculpted", below), strewn in groups, or in `rows` (along the
     nearest buried wall where there are any), or by pairs as an `avenue` along the roads; `turn` has all of them look one way, where one wind made them (the Mountains' crags bear their ice on its side). `climbs`: what goes up walls and trunks (several to one kind
     of thing if you like, each with its share; on a house `rich` gives it the whole of a face; `about`: all round the thing and not on one side of it, as what the sea set there), what hangs from boughs. `sheds`: which form lets petals go.
   - `companies`: what a strange land is built up of, over the stones its plan strews: things of its own (forms in `render/ownStones.ts`) by companies, in a `rank`, a `bow` or a `heap`, beside the roads, on rounds about the
     realm's `heart`, or so many to a square kilometre (`world/companies.ts`: laid before the groves, each company looked at whole before any of it is set). `sight`: the great thing in the realm's sky that none of them may stand
     before, seen from a road, a gate or a sign. `bands.swirl`: the bands run as arms about the `heart`. First used in the Piping Dark and the Court at the Centre.
   - A **sculpt** that yields (`data/stands.ts`, no `solid`) is named as a `form` like any other, in a `tall` group or a glade's `hearts`; a solid one only in `solids`.
3. **Its plants**: `src/render/planting/forms/<realm>.ts`, one `Family`, and its line in `FAMILIES` (`render/planting/family.ts`).
   - `SIZES` names its cells (powers of two, 128 texels at least for anything seen near), `layOut` places them; `paint(b)` draws them with pens: `stroke` along a curve, `petal`, `blossom`, `disc`. Leaves are bitten,
     folded and browned by themselves (`HAND`, `b.wither` the colour they brown to). Call `b.mottle()` last. Draw a stand of many in one cell where the far drawing shows it from the side.
   - A form is `make(b, level, rng, n)`: it puts together **one plant one unit high** from strips, cards, faces, blooms and tubes (`sprout.ts`), for three drawings: 0 in full, 1 in a third of the faces, 2 a few
     cards (there it also stands for those beside it that are left out, so make it *broader*). The same `rng` comes to all three: take the same chances in the same order and it is the same plant.
   - A leaf that is broad is a `vee` (folded along its rib, its halves lit apart), a frond's or a vine's end is `rolled`; a `strip` laid flat to the lens reads as wallpaper. Leave gaps in a mat: what makes a rosette seen
     is the dark between two.
   - `bows`: all of its drift bow one way. `casts`: the moon throws its shadow (only what stands over 0.75 m does). What hangs is modelled downward from nought. What climbs has `drape` (`drape.ts` makes one of a cell).
   - `heart` is light of its own: under 0.2, and only on what the tale says shines.
4. **Look**: `node tools/plant_studio.mjs <out.png> --alone <realm> <form> ...` for the plants by themselves in all their drawings, side by side (`--space` apart, the lens set so that they fill it; `--away 4`, `12`, `30`
   with `--levels 0,1` for what is left of one at that distance, which is what the player has of it); `node tools/plant_studio.mjs <out.png> <x>,<z>,<yaw> ...` for the land with all that stands on
   it, from the game's own lens behind the investigator (`--near 1` for a quick look at what is near, 2 for the land to the edge of sight), `--frames 8 --gap 200` to see it move, `--fight 0 --frames 8` to see it go down; then `node tools/plant_shots.mjs` in the running game, for the last word. Judge it at a thumbnail's size too: masses, lines, glades; if it is
   noise there, it is noise.
5. `npx vitest run tests/plantings.test.ts tests/plantForms.test.ts` go through every realm in the two lists.

**Traps met.**

- *Colour.* The realm's grade is laid over all of it, and the anomalies own magenta (.909), purple (.757) and green (.426): a leaf within a tenth of one of those hues must keep its saturation under 0.3. A leaf painted at the colour it
  should have in the picture comes out dark: paint it a third lighter.
- *The lantern.* It is warm, and a warm light on a silvered blue leaf makes it a green one and on a rose a coral. A plant takes all of a lamp's brightness, at a share, and of its hue the more the paler it is
  (`PLANTED.lamp`, `lampOnLeaf` in `shaders/planted.ts`; a planting may have a `lamp` of its own: ice has no green to keep, and the Mountains' takes a lantern whole, as the snow under it does). So a leaf shows its own colour by lantern: a broad one wants a greyer paint than a blade, or it glares.
- *Value.* At 640 by 360 only the masses are read, and those by their light: give a place a dark floor and pale drifts, or the other way about, never one grey.
- *Scale of the bands.* Under twelve metres they are confetti from a hill; over forty one never leaves one, and by night, when one sees thirty metres, a band of forty is all there is: every picture was one kind, and read as empty. Twenty-five
  to thirty for the drifts, a little less for the floor.
- *Three depths.* Count what stands over a man's head: under ten to a hectare the middle of the picture is bare, however close the ground is. Forty and more, in companies, is a middle distance; trees in groves are the back of it.
- *Names.* No form of a family may bear a sculpt's name (`data/stands.ts`): the sculpt stands in its place, and only as thick as the farthest drawing (the Dreamlands' ferns were missing so for a day). A form's name is the realm's own; the demo carries none of it (`__DEMO__` in both lists; tests/demoLeak.test.ts).
- *What was strewn* (`data/foliage.ts`) is not laid in a planted realm but for what lies there (pebbles, litter): whatever of it was good must be one of the family.
- *A round thing that lies along its own axis.* A root or a stalk is made round about a fixed axis; where it runs along that axis its sides twist through each other and it is a flat stick (the Black Wood's sinews were a heap of cut
  laths for it). `shunned(line)` in `forms/handful.ts` gives the axis a line never runs along.
- *A dark thing is a hole at night.* A plant without a pale tip is not seen at all past ten metres.
- *From above.* The lens looks down on all that is lower than a man. A round whose staves run together at its crown draws the leaves on it out into straps (`Make.even`, which `round` sets, keeps them as they were drawn), and a hedge of
  clipped plants as broad as they are high is a row of balls: half as broad again, and they are one hedge.

**How it is made, so that it can be mended.** `world/plantSheet.ts` measures each metre of a chunk once (height, shade, wall, road, water, and `room`: how high it may be grown over: an open boss's court is bare within its wall and before its gate, and grown about to the wall's foot; the way to that gate has an edge that wanders, `PLANTED.room.court.wander`, and a realm may let what is no higher than its `Planting.trodden` stand on the way itself, in islands); `world/planting.ts` says what grows at any point of it, at
three steps; `render/planting/field.ts` sets that down in squares of 8, 16 and 32 m about the investigator, a few milliseconds a frame (`PLANTED.sliceMs`), near, middle and far; where a near square is still to be laid the farther drawing stands
in for it. `render/planting/stamp.ts` copies a form into a square's one mesh at 32 bytes a point; `shaders/planted.ts` moves it, parts it, lays it low (`clearings.ts` says where) and passes one drawing into the next plant by plant.
A dungeon's hill is no part of the land's ground: `render/planting/hillGrowth.ts` plants it with the same function on a sheet of its own (`Raised`), and `render/hillCover.ts` strews only what lies there. `world/groves.ts` adds the trees and the solid stands after all else of the plan, `render/planting/climbers.ts` the vines and what hangs, `render/planting/petals.ts` the petals. The sheet is painted on a thread of its own the first time the realm is
come to (`sheets.ts`), and nothing is drawn of it until it is.

### What was sculpted

Nineteen plants and stones were sculpted with Tripo Studio from words alone and baked by `tools/wonders/bake.py` (`STANDS`; the words in `tools/wonders/sources.json`; credits in `public/wonders/CREDITS.md`), because a form made in code could not
be brought to what the tale says: a grove of fungi high as a house, a log that is a garden, a stone trunk ribbed and ringed. They wear the Studio's own pictures, highlights and all. The masses of a planting are never these:
a sculpt is what one walks up to.

| Name | Realm | What it is | High (m) | Yields or solid |
| --- | --- | --- | --- | --- |
| `skunk_cabbage` | arkham | the skunk-cabbages of the Gardner place, far too large | 1.1 | yields |
| `nurse_log` | vermont | a trunk long down, its back a garden | 1.25 | solid, a log |
| `abyss_garden` | rlyeh | what grew on its stones in the deep | 1.5 | solid, a rock |
| `sea_lilies` | rlyeh | sea-lilies that stand in air as they stood in water | 2.0 | yields |
| `cycad_stump` | pnakotus | a cycad's stump, turned to stone | 1.5 | solid, a stump |
| `calamite` | pnakotus | a calamite's trunk | 4.6 | solid, a tree |
| `cave_grove` | kn_yan | the pale tree-fungi | 9.0 | solid, a pillar |
| `fungus_rods` | yuggoth | rods beside the great fungi | 1.7 | yields |
| `croziers` | dreamlands | ferns never unrolled | 2.1 | yields |
| `wrack_cedar` | innsmouth | a drowned cedar hung with wrack | 2.4 | solid, a stump |
| `rime_crag` | mountains | a crag with the wind's ice on it | 2.9 | solid, a rock |
| `black_roots` | black_wood | a root that stood up by itself | 1.5 | solid, a log |

`data/stands.ts` holds the table: what of each is solid, how it leans in a gust, how much of the realm's dust or snow lies on it, from how far it is drawn. Each has three drawings and its picture (`render/wonders/sculpts.ts`), and all of one drawing
go in one batch (`render/planting/stands.ts`), in the world's own material: lantern, moon, shadow, wet and coat are those of the stones beside it. One that yields is a `form` of a `tall` group or a glade's `hearts`; a solid one is laid with the land's
plan (`solids`, `world/groves.ts`), so that it has a collider, a tread and a sound. To the plan it is then a rock, a pillar, a stump, a log or a tree, and only `stands.ts` draws it: what reads a prop's shape from `render/propShapes.ts` gets one that nobody
sees. Whoever lays something on a prop's face or sets something down on it asks `isStand` first, and leaves it out (2027-01-02: vines hung in the air beside K'n-yan's fungi, herons stood on nothing over the cedars, roots of bark grew from
petrified trunks and water ran off boulders that were not there: `climbers.ts`, `world/haunts.ts`, `render/baseCover.ts`, `render/wonders/upSprings.ts`). Few, and never two at one turn and size in a view. To see one on any realm's ground in a minute: `node tools/ground_studio.mjs <out.png> --views s:<id>:<metres out>
<realm>`. To make another: words in `sources.json`, a line in `bake.py` `STANDS`, one in `data/stands.ts`, its credit; `tests/sculpts.test.ts` checks that all four agree. The author's limit on Tripo is in docs/DECISIONS.md (2027-01-01).

**What makes one look as if it had been brought in, and what was done about it** (2027-01-02; the author: "make sure all new generated assets integrate very well and never look out of place because of diferent lighting"). Look for these in this order:

1. *Its shine.* Every one of them had the highlight of polished iron: a picture of its own is laid over the plain cloth, and the plain cloth stood for metal. Roots and logs were gold in the lantern and the drowned cedar cream. `sheen` in `data/stands.ts`
   says what each is made of (bark, hide, fungus, bone, rock, onyx), and it shines as that does.
2. *Its smoothness.* All else that stands on the land is lit by the fine form of its matter (`shaders/relief.ts`); these had none, and under the same lantern looked moulded. `shaders/sculpted.ts` reads a relief out of the sculpture's own picture,
   which is not touched: what is light in it stands out, what is dark lies deep. The numbers: `SCULPTED` in `data/fxTuning.ts`.
3. *Its lightness.* The Studio paints for a white room: most are two to three times as light as the land's own bark and stone. `tone` brings the whole of one down (never its picture), by eye, beside what it stands among.
4. *What lies on it.* `coat` is its share of the land's snow, sand or salt; one sculpted with its own ice or weed on it takes none. What grows on wet stone is each realm's own (`MOSS`, `data/coats.ts`): New England's green stood on boulders in the polar snow.
5. *Its foot.* `deep` lets it into the ground, or the edge it was cut off at shows.

### The Dreamlands' planting plan

What it was: a dark land of red-brown earth with October tufts in tan and yellow, each alone; hills bald past forty metres; nothing at a wall's foot or a road's edge that was not
also in the middle of a field. None of it was of the dream.

**The words.** The land is that of *The Dream-Quest of Unknown Kadath*: the enchanted wood "whose low prodigious oaks twine groping boughs and shine dim with the
phosphorescence of strange fungi"; Ulthar's "little green cottages and neatly fenced farms". *What the Moon Brings*: "the spectral summer of narcotic flowers and humid seas of
foliage that bring wild and many-coloured dreams"; the stream "past grassy banks and under grotesque bridges of marble"; the "white lotos blossoms". *The White Ship*, of Sona-Nyl:
"Green are the groves and pastures, bright and fragrant the flowers". *Ex Oblivione*: "iridescent arbours, and undying roses"; "a golden valley that led to shadowy groves and ruins,
and ended in a mighty wall green with antique vines". *The Silver Key*: the "perfumed jungles in Kled, where forgotten palaces with veined ivory columns sleep lovely and unbroken
under the moon". *The Doom that Came to Sarnath*: where the towers stood, "only the marshy shore". (The tales are in the public domain; these lines are quoted from memory but for the
first, which the game's own data holds.)

**One shape language, three strokes.** *The long drawn curve*: every stem ends by bowing (a crozier, a nodding neck, a plume), none is straight to its tip. *The star*: every blossom is five
or six pointed petals, the head of the lotos and of the lamp-flowers (`render/wonders/`), never a round daisy. *The dome*: what does neither is a low round dome (moss, a fungus cap, a
cushion of leaves). A plant that is none of the three does not belong here.

**The palette.** Leaf: three tones of one silvered blue-green, deep `#183133`, mid `#43696b`, tip `#a9c5c3` (hue .49 to .5, its saturation held under .3 in what is lit, so that none reads as the anomalies'
green; the hearts' broad leaves greyer than the rest); they pale toward the tip, as if the moon lay on them. Blossom: **moon-white to pale gold** (`#f2ecd2`, heart `#e9c46a`) and **dusk rose** (`#c98486`, the rose of `public/ground/petals.webp`: the
petals strewn on this ground have fallen from these plants). Accent, few: a clear **blue** (`#6f93c8`, hue .6). No magenta, no purple, no glowing green. Stems and wood: a cool grey-brown `#5a514e`. The trees wear the same leaf (`DREAM`, `data/propLooks.ts`), with a few boughs in the blossoms' pale gold.

**The family.** (Height in metres; where it grows.)

| Name | Shape | Out of | Height | Where |
| --- | --- | --- | --- | --- |
| *Silverfall* | fine grass in falls, each blade bowed over at the last third, pale at the tip | the "grassy banks"; Sona-Nyl's pastures | 0.25–0.5 | the carpet everywhere but the wood |
| *Moon-moss* | low domes of moss with threads of pale stalks | the wood's floor | 0.05–0.14 | the wood, the foot of walls and trees |
| *Hearts-in-sleep* | a low rosette of folded heart-shaped leaves of three sizes, one of every three turned on its side, with the dark between | the "humid seas of foliage" | 0.15–0.35 | the wood, walls, the verge's second row |
| *Fallen stars* | a mat of small six-pointed moon-white stars a hand above the leaves | the "narcotic flowers"; the lotos's head in little | 0.1–0.2 | glades, verges, about ruins |
| *Sleepers* | silver crozier's necks over a low tuft, on each a great hanging star half shut, its petals' tips parting; each turned its own way, a bud to every third | the "narcotic flowers": a flower that sleeps | 0.5–0.8 | meadows, in drifts; glades' rims |
| *Moonfeather* | tall blowing grass with a bowed pale plume | the "golden valley" | 0.8–1.2 | hills, in seas; ridges |
| *Undying rose* | low arching canes with leaf between, and along them sprays of two or three pointed dusk-rose stars, dark in their hollows, some half shut and some spent | *Ex Oblivione*'s "undying roses" | 0.6–1.1 | ruins, walls, Ulthar's fences, glades' rims |
| *Asphodel* | a spire of white stars opening from below, its tip bowed, over sword leaves | of no tale: the flower of the meadow where the dead walk, in the old poets he dreamed by | 1.0–1.6 | hillsides, in long bands along the slope |
| *Skai-bells* | a slender bowed spire of blue bells | the accent: the stream under the moon | 0.7–1.1 | by threes and fives, near water and in glades |
| *Ferns* | the open fern, each frond's end rolled, and over it the young ones still asleep, rolled tight on bowed necks | the "humid seas of foliage" | 0.7–1.5 | the wood, its rim, banks in shade |
| *Croziers* | the sculpt: ferns that never unrolled, high as a man | the "perfumed jungles" | 1.5–2.1 | by twos and threes in the wood, a glade's heart |
| *Dome-caps* | small pale fungi, round as domes, in rings and troops | the "strange fungi" (those that shine are the wonders') | 0.08–0.3 | the wood's floor |
| *Kled lily* | a broad-leaved stalk as tall as a man or taller, three great nodding stars at its head | the "perfumed jungles" | 1.8–2.6 | by threes at the rim of a glade, the water's edge, temple ruins |
| *Tree-crozier* | a tree-fern: a dark trunk, a crown of long fronds that arch and roll at the end, one or two still furled | the "perfumed jungles" | 2.6–4.2 | the wood's glades, ruins, hollows, by threes |
| *Rose-arbour* | a shrub of many canes arching out and down, heaped with dusk-rose stars: whence the petals | "iridescent arbours, and undying roses" | 1.8–3.0 | glades' hearts, road turns, ruins, Ulthar |
| *Skai-reed* | reeds whose heads bow over | the "marshy shore" | 1.0–1.9 | the sea's and the pools' edge |
| *Lotos leaves* | round leaves lying on the wet ground and in the shallows | the lotos (its blossoms are the wonders') | 0.05–0.3 | the water's very edge |
| *Antique vine* | pointed star-leaves up pillars, ruins, walls and trunks, a few pale stars among them | the "mighty wall green with antique vines" | climbs to 6 | what stands |
| *Arbour garlands*, *grey-hair* | strings of pale gold and rose stars; long grey moss | "iridescent arbours" | hangs 0.6–2.2 | boughs, arches, pergolas |

**The places, and how each is composed.**

- *Meadow* (level, open): silverfall all over it. In it drifts of sleepers, of fallen stars and of moonfeather, ten to forty metres long, two to three times as long as broad, lying along the contour. One
  drift in six has a tall accent at its thick end (three or five skai-bells, or a rose).
- *Hill* (steeper than one in five, or high): moonfeather as the sea, asphodel in it in bands along the slope, each band its own; the crest left low, so that the sky is cut by grass and not by a
  hedge.
- *Enchanted wood* (within a crown's reach of trees): no meadow grass. Moss and hearts for the floor, ferns to the waist in crescents round the boles, dome-caps in troops, a tree-crozier where
  the crowns part. More trees, the great oaks above all, in groves that can be walked through; grey-hair and garlands on their boughs; vine up some.
- *Verge*: both sides alike for tens of metres: ankle-high stars and moss at the stones, hearts and sleepers behind, then a drift of rose or asphodel rising to the waist four to six metres off. A road
  reads as a road from any hill, by its own pale lines.
- *Water*: half of the shore is sand and half marsh (`marsh`), by stretches: lotos leaves in the wet, reeds in stands with ways between, skai-bells and lilies behind, so the water is seen in the gaps. The lake of Ib lies within
  Bokrug's court and is left as it was made; about that court the land comes back to the wall's foot.
- *Ruins, pillars, monuments*: roses at their feet, moss and hearts on the shaded side, vine up what stands, a tree-crozier behind one in three; what is carved or can be read is left clear.
- *Glade*: a round of fallen stars, ten to twenty metres over, with one thing in its middle (a rose-arbour, three lilies, a tree-crozier), and round it, broken where one walks in, a ring of ferns or of sleepers
  rising outward. About one to a hectare, more in the wood.
- *Ulthar's and the towns' edge*: roses along fences and under windows, hearts at the walls; no wildness in the streets.

**How it moves.** The wind is the realm's own (`shaders/wind.ts`): it comes over a hillside as a wave, the plumes showing it first and the grass after. Long necks swing late and slowly, and the star on them nods on a
phase of its own; fronds lift and settle from the tip; leaves near the ground only tremble. What is walked through parts and lies down in a lane (`render/bodyPush.ts`). The pale hearts take light and lose it in a slow faint
wave that crosses the field now and then. In a gust the roses let petals go, which fall where petals lie.

**Play.** No way, door, post, sign, chest or telegraph is grown over: each point of the land has a height it may be grown to (`PlantSheet.room`), nothing on a way, the ankle beside it, the knee a few metres
off. When a fight is on, all that grows about it goes down to the ankle from the middle outward in about a second, and rises again when it is done; what would stand between the lens and the investigator lies lower. Where beasts feed (`world/herds.ts`) what is low lies in a wide shallow bowl, so that they are seen; what stands tall by itself or in a company goes by `PlantSheet.wood` there and keeps only a few metres off (beasts bite down grass, and no yew): by the one rule for both, a lawn felled every tall one for thirty metres about, and the hearts of the glades with them. Whoever counts or draws a planting with no game about it must hand `plantSheetJob` the same openings as `render/worldScene.ts` does.

### The university's planting plan

What it was: a lawn that was no lawn: the same yellow October tufts as on any hill, each alone, over brown earth and to the very steps of the halls.

**The words.** The tales say nothing of what grows at Miskatonic; they give a college, old, rich and frightened of what it keeps, in a town "changeless, legend-haunted", and the month the game stands in. So the plants are those of a New England
college's grounds of 1890, in the last week of October of a year in which the gardeners stopped coming.

**The idea: a kept garden let go.** What was clipped has outgrown its clipping, what was mown has seeded, what was swept lies where it blew. Nothing is wild here and nothing is tended: one sees in every bed the line somebody once drew, and how far it has
been crossed.

**One shape language, three strokes.** *The round that was clipped*: box, copper beech and yew, each with the shears' outline still in it and long shoots standing out of that. *The leaf laid flat*: ivy, ground ivy and fallen leaves, one over another like
tiles. *The small round thing on a thin stem*: daisies of many rays, tansy's buttons, honesty's silver pennies, snowberries, hips, a ring of toadstools. Nothing bows over (that is the Dreamlands'), nothing arches and roots again (Dunwich's, Arkham's).

**The palette.** Old gold and bronze over ivy's near-black green. Leaf: box, yew and ivy `#171e13` to `#98a26a`; lawn `#6a7040`; what has seeded `#857848` to `#cdba82`. Blossom: **gold to bronze** (tansy `#d6a94a`, chrysanthemums `#a8632f`) and, few,
**white and a pale blue** (the asters; the blue at hue .61). Accent: a dark red, in hips and in the creeper on the houses.

| Name | Shape | Height | Where |
| --- | --- | --- | --- |
| *Turf* | a lawn some weeks past its last mowing, clover in it | 0.06–0.11 | by the ways, in the fairy rings |
| *Seeding* | the same grass where nobody came: fine stalks with open heads | 0.25–0.52 | the fields |
| *Leaves*, *leafheap* | elm's and oak's, flat, and blown together | 0.07–0.5 | under trees, along walls and hedges |
| *Groundivy* | ivy that had no wall to go up | 0.1–0.2 | under trees, at walls' feet |
| *Box* | a hedge, each running into the next, whips standing out of its flat top | 0.85–1 | the verges, house fronts |
| *Beech*, *yew* | rounds, cones, and a cone set on a drum | 1–3.3 | the second row of a verge; singly and by threes |
| *Topiary* | what was somebody's pride in golden yew (a black one is not seen at night): plates one over another on a stem, a ball on a ball, whips standing out of them | 2.5–4.3 | the fields and the kept lawns, by twos and threes, in companies; the middle of half the rings |
| *Beechwild* | copper beech that was a hedge: three or four heads grown into each other | 1.3–3.3 | the fields |
| *Tansy* | flat heads of gold buttons on ferny stalks, half gone brown | 0.6–1.05 | the fields, in drifts |
| *Asters*, white and blue | sheaves leaned out under their own weight | 0.5–0.95 | behind the hedges; narrow drifts in the fields |
| *Mums* | cushions of bronze, gold and cream | 0.34–0.6 | borders, a ring's middle |
| *Hips* | rose canes strung with hips, a few gold leaves left | 0.7–1.9 | thinly through the grass at walls and in the fields, and by threes: an accent, never a red field |
| *Honesty*, *snowberry*, *funkia* | pennies; berries; great leaves gone down gold | 0.3–1 | walls and hedges; under trees; borders |
| *Ringcaps* | toadstools, in a ring | 0.09–0.3 | the rings; under the elms |
| *Ivy*, *creeper* | climb: tiles of leaves, and where the ivy has come up into the air its pale round flowers | to the eaves | ivy on what is stone and on half the houses, the dark red creeper on a third of them, ivy on one tree in three |

**The places.** *Verge*: turf at the stones, then for tens of metres on both sides alike a hedge with asters over it, or chrysanthemums before tansy and copper beech, or only the leaves that blew there. *Kept* (to thirteen metres from a way): short lawn and
leaves, so that the halls stand in the open. *Wall*: a heap of leaves, or a border that was somebody's. *Houses*: most are given over (`rich`): the climber has a whole side and the back from corner to corner, up to the eaves at the one end and low at the other, closed round each window and over none, and the
front keeps its door and has it at its two corners. *Under the elms*: no grass; leaves knee-deep between the roots, ivy, snowberry. *Field*: the grass in seed, and tansy through it in drifts along
the slope, white and blue beside each other, hips, heads of a lost beech hedge; and over it, in companies with open grass between them, the shapes in golden yew and the grown-out beeches, so that there is always something higher than a man in the middle of the picture. *Glades* are round lawns somebody laid out: a clipped yew (or a
cushion of chrysanthemums) in the middle, turf about it with a way in on one side, white and blue asters all round; and in the turf, where it is his no more who mowed it, a fairy ring of pale toadstools. *The walks* go under elms, a pair every thirteen
metres (`avenue`); other elms, oaks and maples stand in groves, and here and there in a wood that was set out with a line, trunk behind trunk (`rows`).

**How it moves.** The seeding grass and the asters run with the wind and the clipped rounds hardly stir but for their whips; leaves let go of the beeches in a gust.

### Arkham's planting plan

What it was: the same tufts, in a greener light, to the brink of the Colour's court; no one could have told from the ground where it had been.

**The words** (*The Colour Out of Space*): "West of Arkham the hills rise wild, and there are valleys with deep woods that no axe has ever cut." "Weeds and briers reigned, and furtive wild things rustled in the undergrowth." "The trees grew too thickly, and
their trunks were too big for any healthy New England wood", and the floor "was too soft with the dank moss and mattings of infinite years of decay". Of the heath: "five acres of grey desolation that sprawled open to the sky like a great spot eaten by acid
in the woods and fields"; "no vegetation of any kind on that broad expanse, but only a fine grey dust or ash which no wind seemed ever to blow about. The trees near it were sickly and stunted, and many dead trunks stood or lay rotting at the rim." Of the
year of it: the skunk-cabbages "by the woods across the road", never "of such size seen before"; "the asters and goldenrod bloomed grey and distorted"; the hollyhocks of the front yard; and "by September all the vegetation was fast crumbling to a greyish
powder".

**The idea: one planting in four states, by how far off the well is** (`heart`, the measure `off`). The same five plants are met four times as one walks in: as they should be, too much of them; swollen and the wrong colour; as husks; and as the dust they fell to.
That edge is the picture.

| Metres from the well | What | Grass | Canes | Plumes | Rounds and towers |
| --- | --- | --- | --- | --- | --- |
| over 140 | *rank*: as it always was, too thick | *matgrass*, lodged all one way | *brier* | *goldenrod*, a third of its plumes gone over into grey down | *burdock*, *thicket*, *hoods* |
| 95–140 | *sick*: taller, pale, twisted | *palegrass* | *swollenbrier*, the one dark thing in it | *crookrod*, its plume wound up | *greyaster*, *hollyhock* |
| 75–100 | *husk*: grey, broken, **bent to the well, and no wind moves it** | *huskgrass* | *huskbrier* | *huskrod* | *huskstalk*; dead trunks |
| under 80 | *ash*: nothing | grey dust | | | |

**One shape language.** *The cane that goes over and into the ground again*, *the plume*, *the great leaf laid on the others*. In each state the same three, nearer to breaking.

**The palette.** Rank: a sour green held under .3 saturation, ochre, rust, goldenrod's dull gold, the hoods' liver red. It drains to straw and bone, and then to one grey. **Nothing shines** beyond what shines there already.

**The places outside the heath.** *Meadow*: lodged grass, goldenrod and briers in bands; and in companies what has grown past all measure: thickets to three metres, plumes of goldenrod over a man's head by threes, fives and sevens, arches of brier one walks under. In the sick belt it is hollyhocks that stand so, where no front yard is
any more, and at the rim the grey stalks. *Wood's eaves* and *wood*: mould and moss, skunk-cabbage hoods, burdock; the sculpted `skunk_cabbage` by twos and threes, and in the
glades. *Bank*: tussock sedge along the reservoir and the Black Man's water. *Verge*: briers over the old road's edge, or goldenrod behind burdock. Bittersweet on ruins, walls and trunks, and over the back of one house in three; wild grape from the boughs. More trees, too stout for their height,
outside; at the rim Nahum's orchard, apple behind apple in rows as he set them (`rows`), dying, and dead and blasted trunks by the score.

### Vermont's planting plan

What it was: one dark hillside after another with the same October tufts strewn on all of them, yellow and green, each alone; the same in a wood as on a pasture; its woods a scatter of trunks on bare mould.

**The words** (*The Whisperer in Darkness*). "Crowded green hills and endless trickle of brooks"; "solid, luxuriant masses of forest among whose primal trees whole armies of elemental spirits might well lurk"; "the
hoary groves, the untainted pastures edged with gay autumnal blossoms, and at vast intervals the small brown farmsteads nestling amidst huge trees beneath vertical precipices of fragrant brier and
meadow-grass"; "crowded green precipices and muttering forest streams"; "curious circles of stones, with the grass around them worn away"; "the gurgling, insidious trickle of strange waters from numberless
hidden fountains in the shadowy woods"; "a level stretch of marshy and sparsely wooded land".

**One shape language, three strokes.** *The shelf*: what has leaves holds them level, tier over tier: a fern's frond, the hobblebush's paired leaves, a hemlock's spray, a young beech's, the brackets on a trunk.
*The cushion*: moss over every stone and root, club-moss, juniper, the tussock in a spring. *The white stem, by threes*: birches. A plant that is none of these does not belong here (the neighbours have the
arching cane and the dead spire; the Dreamlands the bowed stem and the star).

**The palette.** What stays green is cold and nearly black, its saturation under .3 (`#1f2822`, `#48574a`, tip `#9ca78d`): under this realm's green air and a lantern any livelier green is a lime. What has died
is *bleached straw* (`#a1875f` to `#cdb286`: the hill grass; the hay-scented fern a shade warmer and darker, `#957548` to `#c3a16d`, or the moon makes snow of it and the lantern cream) and *copper paper* (`#b88c66` to `#ecd6b2`: the beech, whose leaves hang on all winter); the shrubs are *wine* (`#6f3c2c`);
birch white `#eeeade`; and few: gold, the orange of a bracket, a red berry, a blue one, the white of the last asters. The whole is *pale pastures between dark woods*, and in the dark woods pale copper.

**The family.**

| Name | Shape | Height | Where |
| --- | --- | --- | --- |
| *Hill grass* | cured pale grass, lain over one way since September | 0.26–0.5 | the pastures, the steep |
| *Copper grass* | stiff red-brown stems, a curl of dry leaf at each joint: where the hill grass has lain down, this stands | 0.3–0.56 | the pastures and the steep, in bands through the pale |
| *Hay-scented fern* | single fronds out of a running root, all turned one way, lying level: the pale sea | 0.35–0.7 | the pastures in drifts of tens of metres, a wood's gaps, verges |
| *Wood fern* | dark leathery fronds in a low round, green under the snow | 0.24–0.46 | the wood's floor |
| *Royal fern* | tall stems gone amber and brown, their side fronds held level in tiers, rust at the top | 0.75–1.3 | the wood's edge, springs, glades' rims |
| *Moss*, *hummock* | pillows pressed together, pale on their crowns and black in the seams; and mounds of it over a stone or a stump, with a fern taken root on it | 0.1–0.36 | the wood, springs, the foot of walls |
| *Club-moss* | little firs with pale candles | 0.12–0.22 | the wood |
| *Bunchberry* | flat whorls nearly black, one in six with its red berries; the frost has come to a patch from one side and made it wine | 0.13–0.2 | the wood and its edge |
| *Leaf-fall* | maple, beech, birch, straw and copper: where the wind left them, thick in the middle and one by one at the rim | 0.11–0.18 | the wood, verges, glades |
| *Hobblebush* | canes that go up and then out, and plates of wine-dark leaves in pairs along them | 0.85–1.9 | the wood, verges |
| *Hemlock*, *beech* (saplings) | tiers of dark drooping spray; tiers of copper paper | 1.5–3.4 | the wood by threes and fives; the beech where a wood ends |
| *Birches* | three white stems from one foot, a few coins of gold on them | 3–4.8 | pastures, glades' hearts, roads |
| *Juniper* | one plant as broad as a cart, flat on top, dark, with blue berries | 0.55–0.95 | the old pastures, like rocks in a pale sea |
| *White aster* (*and blue*), *goldenrod* | flat clouds; level plumes, half gone to grey wool | 0.45–1 | in one line along the edge of every wood |
| *Sweet brier* | arching thorny shoots in rust, with hips | 0.6–1.15 | the precipices |
| *Tussock* | a fountain of narrow leaves over its own dead | 0.5–1.05 | the springs |
| *Sleeve*, *creeper*, *old-man's-beard* | moss up a trunk or a stone with tiers of brackets out of it; the five-fingered vine, dark red; grey-green hair | climbs to 4.8, hangs to 1 | trunks, stones, walls; houses and ruins; boughs |

**The places.** *Pasture*: grass, the fern in long seas, and in stands some forty metres apart (`gathered`) junipers, birches, young hemlocks or beeches. *The steep* (a rise of one in three or more): meadow-grass and brier in belts along the slope. *The
precipice* (steeper than one in two, in the wood or out of it: "crowded green precipices"): moss mounds, long grass and fern hung over each other, nothing bare. *The hem*, where the boughs end: asters, goldenrod and gold fern in one narrow line between the pale and the dark, a copper beech behind. *The wood*: moss, leaves, berries and club-moss below; wood fern and hobblebush;
hemlock and beech standing in tiers under the great trees. *The spring* (wherever the land lies half a metre or more under what is about it: the measure `hollow`): wet moss, tussocks and royal fern down the
line a brook takes. *The verge*: leaf-fall at the ruts, level fern or aster behind, hobblebush and young trees four to six metres off, so that the road runs between shelves. *The glade*: the tale's "curious
circle", worn to the ground, ferns and asters about it, birches in its middle. *The groves*: hemlock, birch, maple and spruce, the densest wood of the waking world. *The sculpted stand*, `nurse_log`: a great log in
the wood with a young hemlock on it, one to a few hundred metres.

**How it moves.** A deep wood hardly does: cushions and fallen leaves lie still, a frond lifts and settles at its tip, the tiers of a young hemlock sway one after another, and the beech's paper leaves shiver when nothing
else stirs. Out on the pastures a gust is seen coming, as a pale line that runs up the hill through the fern and the copper grass. In it the birches let a few coins go.

**Traps of this realm.** Its grade is green, and turns a mid brown to mauve and a half wine, half green leaf to pink: what has fallen is painted in straw and copper, and the frost takes a whole bunchberry and never
every second leaf of it; nor does it take all of a drift, or thirty metres of wood floor are one salmon carpet with red dots. What is dark below makes the pale fern above it seen: moss and bunchberry are
kept darker than they look right alone. Gold in a whole sea (the royal fern) is brass by lantern: it is painted amber. A low wide form (the leaf-fall) has to be told taller and made narrower, or it leaves the ground on a steep hill (`tests/plantForms.test.ts`, "what their points can hold").

### Innsmouth's planting plan

What it was: a wall of waist-high cat-tails, upright and even as a comb, over the whole land from the hills to the sea and up to the houses' doors.

**The words** (*The Shadow over Innsmouth*). "Wide salt marshes, desolate and unpeopled"; "the landscape of sand, sedge-grass, and stunted shrubbery became more and more desolate"; "tidal creeks that wound far
inland"; "dead stumps and crumbling foundation-walls above the drifting sand"; "a flat, marshy terrain dotted with islets of higher and dryer scrub-grown land"; "creek-threaded countryside"; "the rusted,
grass-grown line of the abandoned railway, with leaning telegraph-poles"; "dense growth of weeds and briers"; and of the town, "weed-grown doorsteps", "barren gardens", "neglected grounds".

**One shape language, three strokes.** *The cowlick*: what the tides have laid, in locks and whorls, as hair lies on a drowned head. *The comb*: what the wind off the sea has thrown all one way: marram, reed and its
plumes, shrubs shorn into wedges. *The rag*: weed left on the ground, hung on a stone to the height the water comes to, in a dead tree, and the bindweed over what nobody has lifted.

**The palette.** *Bleached blond* (`#927453` to `#c6a47c`: redder than it should look, since this realm's grade turns what is pale to a yellow green), *olive-brown* (`#5f5c42`), *oxblood* (`#7c3326`: the glasswort after the frost), *wet black* (`#37311f`: the weed), and bone. Low in colour throughout,
and no green that could be called one. From a height: a blond land with dark swards and red pans in it, black lines winding over it at two heights, and the creeks.

**The family.**

| Name | Shape | Height | Where |
| --- | --- | --- | --- |
| *Salt hay* | a sward of fine hair combed one way, loose locks lifted out of it, here and there a crown where an eddy turned | 0.12–0.3 | the whole marsh |
| *Black rush* | dark needles, small brown heads | 0.24–0.46 | swards in the hay; pans' rims |
| *Glasswort* | joints and no leaves, dark red | 0.1–0.18 | the pans, the creeks' lips |
| *Wrack* | bladdered weed and eel-grass, heaped | 0.1–0.18 | in lines, at the height of two tides |
| *Sea-lavender* | dried as it stood: a flat cloud of bone | 0.28–0.48 | the marsh, thin; pans' rims |
| *Cord-grass* | coarse, broad, its ears pale | 0.6–1.1 | the creeks' banks |
| *Reed* | a stand of stems, long leaves hanging, every one and every plume thrown to one side | 1.3–3.4 | along the creeks, with gaps; in the marsh in walls and by sevens to elevens |
| *Marram*, *wormwood* | blades thrown over from the sea; felted grey leaves that creep, only the youngest standing | 0.5–0.95, 0.18–0.36 | islets, the blown sand |
| *Bayberry*, *beach plum* | shrubs shorn by the wind, lowest to the sea: wax-grey berries; crooked black wood with blue fruit | 1–2.7 | the islets and dunes, by threes |
| *Dock* | rods of rust over dark red leaves | 0.6–1.2 | doorsteps, yards, roads |
| *Bindweed* | heaps of yellowed heart-leaves with a last white trumpet; and up walls | 0.3–0.8, climbs to 4 | gardens, roads, houses |
| *Drowned cedar* | a young tree the salt came in to: bone, hung with weed | 2.3–4.6 | pans' middles, alone in the marsh |
| *Rockweed*, *rags* | weed hanging from where the tide reaches; what a storm has hung in the boughs | to 1.8 | stones, ruins, piles; dead trees |

**The places.** *Marsh*; *islet* (where the land lies over what is about it: shrubs, marram) and *pan* (where it lies under: glasswort and bare mud), both by the measure `hollow`; *dune*, the high ground; two *tide
lines*, each a band a few centimetres of height deep, so they wind round every islet as a tide does; the *creeks*, by the measure `creek`: lines that wind and part, their bed left bare to the wet mud, cord-grass
and reed along them in stretches with open ones between, so the water's way is seen; the *wall's* foot and the *verge*, which are the town's. *Glade*: a pan killed by the salt, and in it the one tree it killed.
*The dead woods* (`groves`): cedars the salt came in to, dead on their feet and close as they grew,
and the pines the wind has bent and not killed; reed in walls higher than a man along the creeks and, by bands and stands, out in the marsh; dead trees in pairs along the causeways, set there once to hold them: so the
flat land has dark shapes at the edge of sight and lines that lead to them (of a hundred views forty-five have all three depths and five none; it was twenty-eight and eleven). *The sculpted stand*, `wrack_cedar`: a cedar's stump with the weed of a hundred tides on its roots.

**How it moves.** The wind is always off the sea (`combed`: all that bows is bowed down it, from the town to the last dune), and everything that stands is thrown the one way and comes back late: the reeds nod from the plume down, the marram ripples, the sward under it only breathes, and the
rags in the dead trees swing longest. The pans and the wrack do not move at all.

**Traps of this realm.** Its grade gives whatever is pale an algae green: blond has to be painted half way to orange. Hay made of broad locks read as lettuce; it is a sward first (the cell `lain`, a few hundred hairs
combed one way, a third of them still olive) and only then a few loose locks. The low mats are told a tenth of a metre at the least: lower, they are narrower than the step they stand at, and the ground shows between them in black cracks. Nothing round may end in a clean edge: every mat is thick in its middle and single at its rim.

### K'n-yan's planting plan

What it was: a bare pavement under a blue roof, a few grey stalks on it, and nothing the tale told of.

**The words** (*The Mound*). "On every side the grassy level extended, with here and there a clump of trees or shrubbery, and with unidentifiable bluish flowers growing irregularly over the whole area"; "a grove of old and alien-looking evergreen-trees"
about each shrine, and the temples standing "each in its embowering grove according to the custom of K'n-yan"; "forcing his way through briers above a moss-crusted tessellated walk lined with huge trees and low monolithic pillars"; "this hushed green
twilight"; "the great vine-draped pylons"; "an enormous plain covered like a chess board with planted trees"; "the gorse-grown plain of Nith".

**The idea: nothing here has known a sun or a wind.** The light comes down evenly from a whole roof, and the air has never moved. So no plant leans, none bows, none has a side it turns to anything: each stands plumb and is the same all round, and what
its people planted ages ago still stands square in its rows. It is the one realm where growth does not run with the wind.

**One shape language, three strokes.** *The wheel*: leaves in level whorls, one over the other up a stem; the same wheel is the bough of the evergreen and the crown of the cycad. *The flute*: a ribbed column, jointed, a pale ring at each joint. *The dish*: a flower
that looks straight up and holds itself level.

**The palette.** Leaf: grey verdigris, its saturation under .3 (`#26312d`, `#57695c`, `#a3b39c`). Blossom: one **pale blue** (`#7f95c1` to `#c8d6e9`, painted greyer than it is seen: the grade gives it its blue; night in its throat, a boss of bone). Accent: the **old gold** of the gorse, painted far yellower (`#bf861f` to `#ecc65a`) than it is seen, for the roof's blue takes half of it. Bone for
what is ripe or dry. Under this blue light the flower is the one pale thing on the ground, and so it draws the picture; it gives back a trace
of that light (`heart` .07 at hand, .17 in the farthest drawing) so that its rivers are still seen at forty metres.

**The family.**

| Name | Shape | Height | Where |
| --- | --- | --- | --- |
| *Sward* | what does for grass: threads, two or three wheels on each | 0.12–0.34 | the whole level |
| *Moss* | cushions of star-heads, as in the joints of the old pavements | 0.06–0.13 | groves, kerbs, walls' feet; narrow lines between the bands |
| *Bluets* | the bluish flower low down: three flat dishes of parted petals, each with a dark throat and a boss of bone, over one wheel | 0.2–0.32 | with the dials, along both banks of them; the one thing that grows on the way to Yig's gate, in islands |
| *Dials* | the same flower grown tall: a jointed stem, two wheels, one dish held up to the roof | 0.45–1.05 | in rivers over the level, in ranks along the roads |
| *Tails* | jointed rushes older than any leaf, cups of wires, a pale cone | 0.4–1.15 | along one bank of the flowers; on the crests |
| *Gorse* | straight shoots, all thorns, gold from the middle up | 0.55–1.7 | the slopes, in steps |
| *Briers* | canes that leave the ground and go back to it, hoop over hoop | 0.5–1 | the groves, walls, the gardens' rims |
| *Cycads* | a scarred bole and one wheel of stiff fronds, turned up at the ends | 1.6–3.3 | by ones and threes, under the groves and in the open |
| *Spires* | whorl on whorl as high as two men and more, a ring of the blue flower in each | 2.2–4.4 | by threes to sevens, over the level, the slopes and the crests; the hearts of the gardens |
| *Evergreen* (`candelabra`, `tools/flora`) | a bare ribbed column, and wheel over wheel of level boughs at its head | 8–14 | the groves and avenues |
| *Cave-grove* (sculpted) | the pale tree-fungi | 6–12 | singly, by threes and by fives on level ground |
| *Vine*, *threads* | straight up the stone, a wheel at each joint; hung plumb from the boughs | climbs to 5, hangs to 2.4 | pillars, monoliths, ruins, walls; the evergreens |

**The places.** *The level*: pale sward, and through it the blue flower runs as a river does, in bands of six or eight metres that wind along the contour, rushes on one bank, the gorse far off; from a hill one sees blue rivers on a grey plain. *The slopes*:
gorse in steps, moss between. *The crests*: short sward, the blue flower lying in one band across it, rushes with their cones against the light, spires. *The grove* ("rows"): trunk behind trunk, square, all of one height, so that one looks down aisles whichever way one turns; moss below, briers where nobody
has walked since, cycads. There is one about each pyramid and altar of the land, and some on the open plain. *The road*: an avenue of the same trees, a pair to seven metres, moss on the kerb, the flower or the rush in a rank behind it. *The gardens*: a wheel of beds
with six ways in: rushes outermost, dials, bluets, moss between them, spires in the middle.

**How it moves.** Hardly. All of it has under a third of a plant's common lean, and no leaf of it shivers: a slow breath. What is walked through parts and closes again, and in a land so still that is seen from far.

### Yuggoth's planting plan

What it was: crust on the ground, and a hundred metres off the same crust.

**The words** (*The Whisperer in Darkness*). "That dark world of fungoid gardens and windowless cities"; "the black rivers of pitch that flow under those mysterious Cyclopean bridges"; "great tiers of terraced towers built of black stone"; its makers "need no light.
They have other, subtler senses, and put no windows in their great houses and temples."

**The idea: gardens, and the gardeners have no eyes.** Somebody keeps all this, and it was never meant to be looked at. So it is laid out by touch: every bed is of one thing, lies between two runnels of pitch, and rises from its kerb to its middle; along a hill each bed is a
step of a terrace; where the ground is level a garden stands in rings about one great growth, with three straight ways in. It is orderly and it means nothing to us.

**One shape language, three strokes.** *The pleat*: gills, fans, a ribbed bowl. *The cup*: whatever has a mouth, goblets and pipes. *The lobe*: crusts that grow in rings, folds, coral. Nothing has a leaf, and nothing a green.

**The palette.** Terracotta rose (`#5c2f2c` to `#dfa98e`), ochre (`#5c3718` to `#ecbb62`), bone (`#c2ad92`, `#f2e6cd`), and **black** (`#151014`): the browns are the photographed ground's own, for the crusts are that ground grown up out of itself. The sky and the mist are purple;
the growth is kept warm, so that it stands off them and nothing of it reads as an anomaly.

**The family.**

| Name | Shape | Height | Where |
| --- | --- | --- | --- |
| *Pitch* | it creeps, its skin drawn into ropes; it lies close, for where the ground shows through it in the lantern it is a field of embers | flat | the runnel between two beds; where the land is level it stands in a tarn; the ways into a garden |
| *Puffs* | warted beads of bone | 0.07–0.17 | the kerb of every bed |
| *Crust* | lobed shells that have grown a ring at a time | 0.05–0.12 | the floor of most beds |
| *Pins* | black hairs, each with a bead on it | 0.14–0.38 | the floor of the black beds; crests |
| *Folds* | lobes grown against each other, as a brain's | 0.14–0.3 | under the parasols; at the foot of what was built |
| *Urns* | ribbed goblets | 0.3–0.72 | the low rank before a bed; a bed of their own |
| *Coral* | branched, gold or rose, its tips pale | 0.3–0.85 | beds |
| *Rods* | black clubs, ashen where they have ripened | 0.3–1.05 | beds; the crests, in hundreds, against the sky |
| *Parasols* | caps on black stalks, pleated beneath | 0.35–1.35 | beds; the inmost ring of a garden |
| *Fans* | pleated shells, standing | 0.5–1.2 | beds |
| *Nets* | a ball of one skin that is all pores: one sees through it | 0.7–1.6 | by twos, threes and fives in the beds and at the foot of walls |
| *Terraces* | cap over cap on one stalk, each smaller: the cities' towers, grown | 1.9–5.4 | by threes to fives, over two beds in three; gardens' hearts |
| *Pipes* | ochre organ-pipes with rolled mouths | 1.3–3.4 | the same |
| *Fungus rods* (sculpted) | what stands in the gardens beside the great fungi | 1.3–2.6 | the same, few |
| *The great fungi* (`fungal`, the flora library's) | | 5–11.5 | in groves, and singly over all the land: what stands at the back of every view |
| *Shelves* | brackets, one over the other | climb to 3.4 | pillars, monoliths, walls, rocks, trunks |

**The places.** *The beds* (`beds`: the next along the slope has the next planting): gold coral behind goblets; black rods on pins; bone parasols; a low bed with goblets in it, where the eye rests; ochre fans. So dark lies against pale, whatever way one
looks over them. *The stones*: folds, shells and caps heaped at the foot of walls, towers and ruins. *The crests*: rods and pins, thin and black on the sky, and pipes by threes. *The road*: beads, a rank of goblets or rods, fans behind. *The gardens*: one great growth in the midst on a cushion of folds; about it a
belt of coral and fans, and about that, lower, a belt of goblets on black pins; a runnel of pitch with a string of beads between each and the next, three ways of pitch in, rods round the rim.

**How it moves.** Flesh does: heavily, from the foot, with less than half a leaf's lean, each rod and cap at its own moment. The caps nod late, the pins run in a gust, the crusts not at all.

### Dunwich's planting plan

What it was: bare trodden clay and sod with the same yellow October tufts on it, one here and one there; its stone walls stood in the open and its hills were bald without meaning to be.

**The words** (*The Dunwich Horror*). "The brier-bordered stone walls press closer and closer against the ruts of the dusty, curving road. The trees of the frequent forest belts seem too large, and the wild weeds, brambles, and grasses attain a
luxuriance not often found in settled regions. At the same time the planted fields appear singularly few and barren." The summits "too rounded and symmetrical", crowned with "queer circles of tall stone pillars"; "stretches of marshland that one
instinctively dislikes". The Devil's Hop Yard, "a bleak, blasted hillside where no tree, shrub, or grass-blade will grow". Where the thing had gone, the bushes lay mashed and the grass was pressed into great round prints. And after it: "Green grass and foliage wilted to a
curious, sickly yellow-grey"; "the vegetation never came right again. To this day there is something queer and unholy about the growths on and around that fearsome hill."

**The idea: a land of black spires over heaps of wine and rust.** Everything here grew too high in summer and died standing. Below, whatever lies down has heaped itself over what it grew upon, until one no more knows what is under it; above it stand the dead. The neighbour to the south
has canes too, but green, and plumes; here nothing nods, nothing flowers.

**One shape language, three strokes.** *The dead spire*, straight up and black: mullein, teasel, hogweed, dock, the reed-mace of the marsh. *The barrow*: a low heap with something under it: bramble, grass fallen over its own weight, hops over a house. *The horn*: a stem that
forks and turns its points up: the staghorn sumac, the thornapple.

**The palette.** Ochre to straw for the grass (`#4a3a22`, `#9a7a48`, `#cfb078`), rust for the bracken, *wine* for bramble and sumac (`#2c1518`, `#6a2a28`, `#a85a44`), and black stems with one pale edge to them, or the night eats them. What is pale is dead: a teasel's head, hop cones, the
mullein's felted leaves. On the hill and about it a yellow-grey that is nothing else's.

| Name | Shape | Height | Where |
| --- | --- | --- | --- |
| *Fallgrass* | foxtail grass fallen over its own weight, in heaps that all lie one way | 0.34–0.6 | the fields, the verges |
| *Wire* | short hard grass, yellow-grey, combed | 0.1–0.2 | the crowns of the hills, among the stones |
| *Wiltgrass*, *wiltbarrow* | the same grass and the same bramble, gone a sickly yellow-grey, all of it bent toward the hill | 0.3–0.5, 0.7–1.5 | on Sentinel Hill and eighty metres about it, and nowhere else |
| *Litter* | oak leaves and broken bracken | 0.07–0.14 | the woods |
| *Blacksedge* | sedge gone black, laid by water | 0.24–0.42 | the marshes |
| *Barrow* | a mound of bramble, its leaves wine and rust, its canes out of it and into the ground again | 0.7–1.7 | walls, verges, fields, in chains |
| *Bracken* | great fronds, rust, broken at the knee | 0.6–1.15 | the woods, the glens, the hills' flanks |
| *Dock* | dark red plumes of seed | 0.7–1.15 | drifts in the fields, yards |
| *Teasel* | a candelabrum of pale bristled heads | 1–1.7 | drifts in the fields, verges |
| *Mullein* | a black candle or three out of a felted pale rosette | 1.1–2.9 | singly on the skyline, by the ruts |
| *Hogweed* | a black hollow stalk with the spokes of its wheels | 2.5–4.1 | by threes, in low ground and at walls |
| *Sumac* | black antlers, a dark red torch on each point, no two of one size or held alike and a third of them last year's and nearly black, its last red leaves hanging | 1.8–3 | the woods' edge, road turns |
| *Thornapple* | forks on forks, a spined pod in each | 0.6–1 | yards, ruins, the hills' crowns |
| *Reedmace* | brown clubs over their own fallen blades, some burst | 1.2–2 | the marshes |
| *Cornshock* | the last of the corn, tied and never fetched in | 1.5–2 | by threes and fives in the fields |
| *Laid* | the grass pressed flat in a ring, with what stood in it snapped | 0.3 | where something lay |
| *Hops* | bines with pale papery cones | to the eaves; hang 0.6–1.6 | houses, ruins, walls, trees |

**The places.** *Verge*: brier on both sides, or teasel before sumac, or the grass hanging into the ruts with mulleins in it, rising fast, so that the road is a trench. *Field*: fallgrass, and through it along the slope chains of barrows, drifts of teasel and of dock; hogweed by threes; now and then the
shocks of a field nobody went back to. *Flank*: bracken and barrows in belts. *Crown*: where a hill rounds off all that stops, and there is only wire, combed, and one mullein against the sky. *The Hop Yard* (over sixteen metres, and the crown of Sentinel Hill): bare ground and a little yellow-grey wire. *Sentinel Hill* (the realm's `heart`): on it and for eighty metres round it everything is the yellow-grey it wilted to, and lies toward the hill. *Wood*: litter, bracken to the chest,
barrows; *its edge* is sumac. *Marsh*, in all low ground: black sedge, reed-mace, hogweed. *Walls*: barrows over them, thornapple in the yards. *The glade* is a place where something lay down: the grass pressed in a ring, snapped stalks, and the brambles burst outward from it.

**How it moves.** The dead spires only tremble, all at once; the bracken and the fallen grass heave slowly, as if at a breath from under.

### Providence's planting plan

What it was: a mown lawn from hedge to hedge with October leaves on it, and shrubs set out one by one like pieces on a board. Nothing said how old the gardens are, or whose.

**The words.** *The Shunned House*: "the barren, gnarled, and terrible old trees, long, queerly pale grass, and nightmarishly misshapen weeds in the high terraced yard where birds never lingered". *The Festival*: Kingsport's churchyard,
"where black gravestones stuck ghoulishly through the snow like the decayed fingernails of a gigantic corpse". *The Case of Charles Dexter Ward*: the old hill, its terraces, and the gardens behind Benefit Street.

**The idea: gardens that have come to belong to their dead.** It is the only land that somebody planted on purpose, for their own, and then nobody came. What they chose for a grave has gone on by itself: myrtle has run down every bank, the yews have grown together into shut doors, the weeping elm
has let its hair down to the ground. Nothing here is wild and nothing is kept. And about one house on Benefit Street grows what nobody planted.

**One shape language, three strokes.** *The curtain*, which goes up, over, and straight down: the long grass, the weeping sedge, the elm made to weep, wisteria, what hangs from the willows. *The mat*, which creeps and closes: periwinkle, the leathery hands of the Christmas rose. *The dried globe*, which
kept its shape when it died: hydrangeas, everlastings. Between them stand the yews, upright and black: a stop in every sentence. The university next door is clipped, gold and tiled with ivy; here nothing has an edge, and nothing is gold.

**The palette.** Black-green (`#131b19`, `#3c4a45`), slate and rime (`#8d9289`, `#e0e5e4`), and the brown of old paper (`#433530`, `#857065`, `#cbb9a8`). What is pale is in drifts and lies on the dark: white Christmas roses in myrtle, silver sedge before yews. In the shunned yard the grass itself is pale
and what stands in it is bruised.

| Name | Shape | Height | Where |
| --- | --- | --- | --- |
| *Rime*, *hoar* | long grass that parts at its crown and falls to all sides, its ends white | 0.2–0.56 | the levels of the terraces; *hoar* where the cold lies at night |
| *Close* | the lawn, as the rabbits keep it | 0.07–0.13 | paths, verges, plots |
| *Myrtle* | periwinkle, leaf over shining leaf; once in a while its one blue wheel | 0.1–0.2 | every bank, under trees and walls, on graves |
| *Fallen* | elm and willow leaves | 0.06–0.12 | under trees, at walls |
| *Hydrangea* | a mound of brown leaves under its dried heads, paper and pewter | 0.75–1.6 | along fences, streets and walls |
| *Hellebore* | the Christmas rose: hands of black leather, white cups | 0.28–0.46 | in drifts through the myrtle, a ring about each plot |
| *Pendula* | weeping sedge, its heads hanging in fringes | 0.8–1.25 | terraces, banks, verges |
| *Immortelle* | everlastings, silver to the ground | 0.46–0.8 | terraces, verges |
| *Yewflame* | an upright yew in two or three points, black | 1.3–4.4 | by twos, threes and fives on the terraces, in companies; about plots, at walls |
| *Weeper* | an elm grafted to weep: an umbrella on a wry stem, its curtain to the ground | 2.9–4.4 | the heart of each plot; on the terraces, where there are no yews |
| *Ghostgrass* | the same long grass, queerly pale, all lying toward the house | 0.2–0.74 | the shunned yard |
| *Ghostweed* | stems that swell where they should not and bend where they have swollen | 0.6–2.1 | the shunned yard |
| *Wisteria* | grey ropes, a few yellowed leaves, felted pods | to the eaves | fronts, pillars |
| *Oldbeard* | old man's beard, smoke over black leaves | | ruins, walls, fronts |
| *Hair* | what a willow lets down | hang 0.7–2.1 | trees |

**The places.** *Verge*: myrtle to the cobbles, and behind it hydrangeas, or Christmas roses before weeping sedge, or everlastings and a small yew. *Terrace*: the levels, pale with long grass. *Bank*: what holds them, dark. *Frost*: low ground, all white. *Shade*: myrtle, leaves, Christmas roses. *Walls*:
hydrangeas over the fences. *The yard* (the realm's `heart`: the cellar of the shunned house, and eighty metres about it): pale grass with the dead ground showing in it, swollen weeds, and trees that are gnarled or dead. *The glade* is a family's plot: myrtle under a weeping elm, a ring of Christmas roses,
yews for a wall, two ways in. *The streets* keep their elms and willows in rows.

**How it moves.** What hangs sways from its top, slowly, each string a little after the last; what creeps does not move at all.


### R'lyeh's planting plan

What it was: bare slabs of one green stone under a green mist, a brown bush or a scrap of weed every ten metres. Nothing told that any of it had been under the sea until yesterday.

**The words.** *The Call of Cthulhu*: "a coast-line of mingled mud, ooze, and weedy Cyclopean masonry"; the sculptor's dream of "Cyclopean cities of titan blocks and sky-flung monoliths, all dripping with green ooze and
sinister with latent horror"; the crew that "clambered slipperily up over titan oozy blocks". *Dagon*, of such a land thrown up: "exposing regions which for innumerable millions of years had lain hidden under unfathomable watery
depths", "putrid with the carcasses of decaying fish". (Both are in the public domain; quoted from memory.) So nothing here is a land's plant. All of it grew in deep water, and lies or stands in the air now as it was left.

**One shape language, three strokes.** *The strap*: weed, in long furrowed ribbons, fallen; it lies **the way the water ran off it**, down every slope, and where the land is level, outward from his house (`falls`, `heart`), so that
the whole land is combed by one thing that happened to it. *The bowed stalk with a hand hung from it*: sea-lilies, sea-pens, the hoops of the bladder-weed: what the water held up and the air does not. *What shuts*: mussel, barnacle,
anemone, the mouths of tubes, the lace baskets of the sponges. Yuggoth has cups and pleats too, but those are gardens, upright and new; here all is fallen, hung, or closed.

**The palette.** Weed: olive-black to olive (`#211f14`, `#454227`, `#77703f`) and wet brown (`#24170f`, `#4f3320`, `#835f3a`), a cold light along it where it is wet; one strap in seven bleached. Bone (`#8f836b`, `#c6b99c`, `#eee5cd`):
lilies, sponges, barnacles, fish. Blue-black: mussels. A dull orange, few: anemones, the plumes of the tubes. They are the colours of the two that were sculpted. Green is the stone's own and the mist's: no growth has it.

**The family.** (Height in metres; where it grows.)

| Name | Shape | Height | Where |
| --- | --- | --- | --- |
| *Kelp* | heaps of long ribbons, all drawn one way, frilled, wet | 0.09–0.21 | the slopes wholly; the middle of every band |
| *Mussels* | beds of blue-black valves, a few on end | 0.06–0.1 | the black edge between stone and weed; the kerb |
| *Barnacles* | pale crusts of little doors | 0.05–0.09 | the bare stone |
| *Bones* | fish, stars and valves on the weed | 0.07–0.11 | a line along the weed's rim: where the last of the water stood |
| *Anemones* | drops of wet flesh, liver-dark, drawn in to one mouth, by threes among mussels (a field of them was a field of fruit) | 0.1–0.26 (0.34 at a stone's foot) | hollows, angles, the glades |
| *Oarweed* | stalks half fallen, the straps leaving them one after another and dragged out on the ground (all from one end, it was a lampshade) | 0.4–1.0 | in the weed's heaps, at the foot of stones |
| *Sea-lilies* | beaded stalks bowed at the neck, a hand of feathered arms hung shut; one in twenty held up open like a cup (more, and it is a field of daisies) | 0.6–1.6 | drifts along the weed's rim, the hollows, about every glade |
| *Sea-pens* | fleshy quills drawn out to a tip, each bowed as far as its own weight takes it | 0.34–1.0 | ranks on the bare slabs, behind the road's kerb |
| *Tubes* | thickets of ringed pipes, crooked; the plume out of a few | 0.4–1.05 | angles, hollows |
| *Sea-fans* | a black net, high as a man and higher, square across the stream; the *great* ones high as a house's upper floor | 1.2–2.5; 2.9–4.6 | the heads, against the sky; the great ones in stands over all the land |
| *Great kelp* (`palls`) | cords thick as an arm, gone up as masts when there was water to hold them, over now in one long bow, a curtain of blades hung all along them | 3.0–5.6 | in stands on slabs, slopes and in hollows, by ones to threes: what stands over a man's head where there never was a tree |
| *Hoops* | bladder-weed: masts gone over in arches, the float at the end of each with its hair about it | 1.4–3.0 | slopes, slabs, by ones and threes |
| *Vases* | glass-sponges: baskets of bone lace | 0.8–2.1 | hollows, a glade's heart |
| *Sea-lilies* (sculpt), *abyss garden* (sculpt, solid) | | 1.6–2.5, 1.0–2.9 | a glade's heart; among the stones |
| *Tidehang* | round every stone, on all its sides (`about`), the crust the water set there, and over it weed that hangs | climbs to 5.5 | monoliths, pillars, ruins, walls; seven rocks in ten |

**The places.** *Slabs* (the level): in bands forty metres and more from one to the next (at thirty, seen from above, it was confetti), which run through each other like this: bare stone; the pale crust with the pens in ranks on it; bare stone; the black edge of mussels; the line of bones; the lilies standing out of the
weed's rim; the weed in heaps with the oarweed on it. So there is always stone to be seen, and a pale thing against a dark. *Slope*: the weed wholly, combed down it, hoops over it, and nothing pale. *Heads*: fans and pens against the sky.
*Hollows*: what kept the sea longest: anemones, lilies thickest, tubes, vases. *Foot*: every angle of the masonry is choked: oarweed, tubes or anemones, for some tens of metres each. *Runnels*: where some of it still runs, two metres of
washed stone wind through it all. *Verge*: shells at the stones, pens and lilies in ranks behind. *Glades*: a round of bare slab with its anemones shut, lilies bowed about it, one thing in the midst. No trees: there never were any.
In their stead, over all of it, *the stands*: the great kelp and the great fans, gathered (`gathered`, 36 m from one to the next) with open slab between them, so that
from most places something hangs near, something stands against the mist behind it, and the masonry behind that (counted from 800 places eight ways about: of a hundred views forty-three have all three depths and thirteen none; it was thirty-two and twenty-two).

**How it moves.** Hardly. Heavy and wet: straps stir at their ends, hung weed swings slowly, lilies nod on a phase of their own, and the arms of each open and close a little; the curtains of the great kelp swing from their cords. Nothing flutters.

### The Black Wood's planting plan

What it was: a brown floor of leaves under scattered knotted trees, with a bush now and then. A wood like another, and red.

**The words.** *The Whisperer in Darkness*: "Iä! Shub-Niggurath! The Black Goat of the Woods with a Thousand Young!", and its litany, which wishes "abundance to the Black Goat of the
Woods". The realm's own epigraph, from *Nyarlathotep*: "a sickened, sensitive shadow writhing in hands that are not hands". (From memory.) The place itself is the game's (Round
73). So: a wood that is a goat's body, and that bears.

**One shape language, three strokes.** *The hair*: the ground wears a pelt, its locks all laid one way; trunks wear manes, boughs beards. *The horn*: ringed horns by pairs out of a tuft, briers hooked like them, roots that stand
up out of a spine and close overhead, which is a ribcage. *The teat*: bags hung from bent stalks till they all but touch the ground, clutches that swell in the leaves, lids on stalks, shut. Nothing here is a flower.
And **all of it lies toward her grove** (`heart`, `toward`): hair, roots, ribs and horns alike, as if everything that is under this ground had its head that way. Follow the lie of the pelt and one comes to her. Arkham's husks
bow to a well too, but they are stalks; here it is the ground itself.

**The palette.** Black-brown hair (`#1b110e`, `#442b21`, `#82604a`) with russet and grey in it; horn and bone (`#6d5240`, `#b4977a`, `#dac5a5`), which are what one sees at night; dull flesh (`#55261f`, `#935a47`, `#c69a7f`); wine and
rust for the leaves. The grade makes all of it red: so the forms are kept apart by light and dark, pale ribs and horns on a black pelt, and not by colour.

**The family.** (Height in metres; where it grows.)

| Name | Shape | Height | Where |
| --- | --- | --- | --- |
| *Pelt* | locks of coarse hair, combed, a few standing | 0.1–0.27 | the open wood, the heads, the lairs |
| *Fallen* | leaves that did not rot, rolled in | 0.08–0.34 | under the trees; deepest in the hollows |
| *Sinews* | one thick root twisted of cords and four that wind over and about it, drawn out thin at both ends, toward her | 0.13–0.32 | every slope; about her grove; between pelt and leaves |
| *Clutch* | skins swollen shut, by dozens | 0.1–0.27 | the seam between pelt and leaves |
| *Bracken* | black fern, its leaflets claws, some fronds still rolled | 0.5–1.2 | in the leaves, in great beds |
| *Ribs*, *cage* | pairs of roots bowed out and closed overhead along a spine, some broken | 0.5–1.3; 1.5–3.0; in the lairs 3.0–4.9 | slopes, the lairs' rims; a lair's heart, where one can walk into it, and about her grove |
| *Horns* | pairs, a goat's: thick at the root, ringed, swept back to a point; few (a field of them was a field of grubs) | 0.42–1.2; 1.3–3.6 | in the pelt; on the heads, against the sky |
| *Briers* | canes that arch over and root again, thorns like claws | 0.6–1.5 | slopes, walls, the way in |
| *Bearers* | a bent stalk, one lobed and veined bag with hair down over it, its teats | 0.5–1.15 | hollows, shade, about her grove |
| *Lids* | eyes on stalks, shut, with their lashes; in one of six the edge of what is under it | 0.3–0.8 | shade, hollows, along the way |
| *Sloes* | crooked bush, hooked at each tip, its fruit hung by pairs | 1.3–2.6 | everywhere under and between the trees |
| *Black roots* (sculpt, solid) | | 0.9–1.9 | the level wood |
| *Mane*, *beards* | cords of sinew over the bark with hair hung from them; hair from the boughs | climbs to 4.2; hangs to 2.6 | trunks, stones, ruins, walls; the boughs |

**The places.** *Wood*: bands of thirty metres, each floor with what stands in it: pelt with horns; a seam of sinews and clutches; leaves with bracken; the pelt again, with ribs. *Shade*: leaves, bracken, bearers, lids. *Hollow*: leaves to
the knee, the tallest bracken, bags. *Slope*: sinews and ribs. *Heads*: pelt, and horns against the sky. *Her court*, a hundred metres about the grove: no leaves and no fern, nothing but what runs to it and lies with its head that
way, and the great cages. *Foot*, *verge*: briers, lids or horns in runs. *Lairs* (the glades): a round of pelt pressed down where a beast has lain, ribs and lids about it, and in the midst a cage one could walk into.
*Trees*: groves of the knotted trees and black hemlock, close; and a knotted tree every seven metres or so on both sides of the way in, where there is room for one, so that the road to her is itself a ribcage (they stand first, and the groves between them).

**How it moves.** The pelt's locks lift and lie down again in the wind, as hair does along a back; beards swing; the bags sway on their stalks. Ribs, horns and lids do not move at all.


### Pnakotus's planting plan

What it was: a dozen lone olive tufts on bare orange dunes.

**The words** (*The Shadow out of Time*). Of the city while it lived: "The omnipresent gardens were almost terrifying in their strangeness, with bizarre and unfamiliar forms of vegetation nodding over broad paths lined with curiously carven monoliths. Abnormally
vast fern-like growths predominated; some green, and some of a ghastly, fungoid pallor. Among them rose great spectral things resembling calamites, whose bamboo-like trunks towered to fabulous heights. Then there were tufted forms like fabulous cycads"; "Flowers were
small, colourless, and unrecognisable, blooming in geometrical beds and at large among the greenery". Of the place now: a "sand-and-rock waste" that Peaslee's son flew over, to scan it "for signs of dim, large-scale outlines—either differences of level or trails of
scattered blocks".

**The idea: crop marks.** From an aeroplane a field tells what is buried under it, for over a wall things grow otherwise than beside it. So this desert tells the ground plan of the city: over every buried wall stand small flowers without a colour, in a line that no dune
bends, between two bands of black stones; and where a round bed was, there is the round bed. All else grows as the Great Sandy Desert does, in rings and long fields, and takes no notice. Nobody in the tale's present sees a garden. One sees that there was one.

**One shape language, three strokes, and each of them twice: alive, and in stone.** *The needle*: spinifex, the grass-tree's crown, thorn; and the scales of a cycad. *The joint*: a desert oak's tresses, a vine without a leaf; and the calamite. *The ring*: the hummock that
dies from its middle, the flower of paper; and a trunk broken through. Nothing that lives here has a broad leaf. The only broad leaf is a print in a slab.

| What the gardens had | What is left of it in stone | What stands for it now |
| --- | --- | --- |
| calamites | the calamite (sculpted), *drums* | the desert oak (`desertoak`, the library's), *oak poles* |
| "tufted forms like fabulous cycads" | the cycad's stump (sculpted) | *grass-trees* |
| great ferns, some "of a ghastly, fungoid pallor" | *fern slabs* | *pale ferns*, in the middle of a few gardens, where the air of the vaults comes up |
| flowers "small, colourless, and unrecognisable" in "geometrical beds" | | *everlastings* |
| a bed, round | | the spinifex *ring* |

**The palette.** Straw (`#a88c55`, `#dfca92`), silver (`#8f9486`, `#d3d7c8`) and bone (`#d8c9ac`, `#f6eedb`) over red sand; black (`#16110f`) where fire has been, in the trunks, and where the wind has varnished a stone. One accent, the desert pea's red (`#a63a28`), and only at the foot of
what stands out of the sand. The realm's grade draws all of it toward rust: what is told apart here is told by its light, so pale lies on black, and black stands on the sky.

**The family.**

| Name | Shape | Height | Where |
| --- | --- | --- | --- |
| *Everlastings* | heads of paper, bone-white and, the older they are, straw, each with a boss of gold, on grey stalks | 0.13–0.25 | over the buried walls; the beds of the gardens; both kerbs of the road; a few at large |
| *Gibbers* | stones polished black and set close | flat | both sides of a buried wall; the level streets between; the heads of the ridges |
| *Spinifex* | a dome of needles in two ruffs | 0.26–0.7 | fields of it |
| *Rings* | hummocks in a round four to nine metres about, in a horseshoe, in a crescent | 0.42–0.72 | singly on the sands; one over the other on the flanks of the dunes |
| *Straw* | bleached tufts that bow before the one wind | 0.14–0.8 | the swales; between the hummocks |
| *Saltbush* | a round grey bush of mealy leaves | 0.34–0.95 | the swales' middle, the pans, the gardens' outmost ring |
| *Desert pea* | a mat of grey feathers, and out of it upright stalks with a ring of dusty red flowers at the head of each, hung outward, a black boss in every one | 0.28–0.4 | by ones and threes at the foot of walls and monoliths; the middle of some gardens (never strewn: as a floor it was a red ribbon round every stone) |
| *Rolypoly* | balls of dead wire | 0.4–0.8 | blown up against walls |
| *Drums* | lengths of a ribbed trunk, standing and fallen | 0.22–0.6 | the gardens' kerb, a ring of them; here and there along the lines; the road |
| *Fern slabs* | split dark shale, and in it the print of a frond, brown as rust | 0.24–0.7 | about the blocks, behind the road's kerb |
| *Grass-trees* | a burnt post, a skirt of hay, a burst of needles, a spear | 1.5–3.4 | by ones, threes and fives in the sands; the ridges, against the sky; gardens' hearts |
| *Oak poles* | young oaks: a pole with a ruff of tresses at every joint | 1.9–4.2 | the pans, about the old oaks |
| *Mulga* | a dead shrub that opens as a hand does, silver | 1.5–2.9 | the heads and the flanks |
| *Pale fern* | fronds without a colour | 1.1–1.7 | hearts of a few gardens |
| *Calamite, cycad stump* (sculpted) | the garden's trunks, in stone | 1.1–5; 0.8–1.6 | by pairs along the road; in rows over the buried walls |
| *The desert oak* (`tree.desertoak`, made for this) | black and straight, its crown hanging in threads | 5.5–10.5 | lone, and in dark stands of a dozen: the black at the back of the pale fields |
| *String vine* | jointed strings, no leaf | climbs to 3.4 | pillars, ruins, walls, rocks, monoliths |

**The places.** *The sands* (`beds`): a field of spinifex on bare red sand; a street of black stones; a swale of hay with silver bushes down the middle of it; and every third of them all but bare; each some tens of metres broad, so that a pale field lies against a dark one and both against the sand. *The buried walls* and their
*margins*: white between two bands of black, blocks of 33 m and streets of 8 m, all turned one way. *The flanks*: rings and crescents, with the ribbed sand about them. *The heads* of the ridges: black pavement, and what stands there stands on the sky. *The pans*: flowers, saltbush, poles. *Under
the oaks*: what they let fall. *The blocks*: slabs, drums, blown wire and the one red flower. *The road*: "broad paths", a white kerb on both sides, trunks by pairs. *The gardens*: rings about one growth, four ways in, a kerb of drums between two belts of flowers.

**How it moves.** There is one wind, and the straw lies before it. Needles shiver and do not bend; the oaks' tresses swing, late; paper nods; a ball of wire rocks where it lies. Stone stands.

### The Mountains' planting plan

What it was: blue snow, and nothing on it.

**The words** (*At the Mountains of Madness*). Of what lives there: "lichens, marine fauna, arachnida, and penguins of the northern edge are the only survivals". Of what did: "unknown jungles of Mesozoic tree-ferns and fungi, and forests of Tertiary cycads, fan-palms, and
primitive angiosperms". Of the heights: "regular sections of cubes clinging to highest peaks"; "the mountainside tangle of regular cubes, ramparts, and cave-mouths"; "the great pressure-ridges in the ice"; "vast silent pinnacles whose ranks shot up like a wall". Of the makers: "The ceaseless
five-pointedness"; "they covered their vertically inhumed dead with five-pointed inscribed mounds".

**The idea: nothing grows here, and it has grown all the same.** Wind, frost and time have made, out of ice and stone, everything a garden has: a meadow of hoar, flowers, feathered leaves, a wood of hoods, palms. None of it is alive. And one wind has made it, so that a man who has lost his way
on the plateau can read it off anything he comes to: every ridge of snow points down the wind, all rime grows up it. Only the graves point nowhere.

**The white stays wide.** That snow is snow everywhere there is the author's own word, and the emptiness is the tale's. So what is dense here is dense in snow's own colours: ranks of sastrugi and hoar to the edge of sight, which are seen by their shade. Black stone is never a patch on the
ground. It is upright: a fang, a cube, a trunk, against the white or the sky. Masses stand at the edges of the white: in the hollows, along the steeps, on the heads, at the foot of what stands, along the road.

**One shape language, three strokes.** *The blade*, which the wind cuts: a sastruga, a crystal of hoar, a hood, a fang. *The feather*, which grows into it: rime. *The five*: a flower of frost has five rays and not the six it should have, and so has a grave.

**The palette.** Whatever is frost or snow in three tones without a colour of their own (`#4d5363`, `#8b8b8d`, `#bdbcba`, which lit are as bright as the snow under them: the moon gives them their blue and a lantern its gold; painted blue they were slate on it, and painted white a cut-out); ice, black where it is new (`#0f1d30`) and blue from within where it is old (`#2d5672`, `#9cc4d4`); the rock (`#121318`, `#2e313b`); and for an accent the one thing that lives, lichen, grey and ochre
(`#98a096`, `#d69a45`), close at the foot of stones.

**The family.**

| Name | Shape | Height | Where |
| --- | --- | --- | --- |
| *Sastrugi* | low broad ridges, two or three into each other, cut in steps through the old snow fall by fall, their noses up the wind, their feet and tails run out to nothing | 0.12–0.42 | in ranks over the white; the road's banks |
| *Hoar* | rosettes of broad smooth-edged blades, pointed, the inner ones upright, the outer lying over toward the snow (on crossed cards, and seen from a man's height, a tuft was a starfish of dead twigs) | 0.07–0.3 | in the lee of the ridges; the hollows; the foot of stones |
| *Frost flowers* | five feathers out of one point | 0.06–0.12 | on black ice; the rings about a grave |
| *Glaze* | new ice, black, and in it how it broke | flat | the hollows; the brims of the water |
| *Rime* | a fan of long flat blades up the wind, the highest behind, on a broken black stone that is bare to leeward and has a tail of snow there (an edge with teeth is a shred at a few points' breadth) | 0.28–1 | the foot of rocks and walls; by the road in clumps, with white between them; few in the hollows |
| *Slabs* | plates of old ice pushed up against each other | 0.2–0.85 | the brims of the water, as pressure-ridges |
| *Hoods* | old snow cut by the sun into blades, a crowd of them, bowed one way | 0.4–1.15 | the heads, in hosts; the steeps; one bank of the road here and there; the rim about a grave |
| *Cubes* | black stone, square, none askew to another, with snow on them | 0.24–1.05 | the steeps |
| *Fangs* | slates the frost has split out of one bed and set on end, their heads broken off aslant, white down their windward edge | 0.9–2.5 | the steeps and the heads, by threes and fives; few on the white |
| *Stone palms* | a fan-palm's trunk, scarred, some of its pleated leaves still on it, all stone | 1.9–4.4 | the hollows, by ones to fives; few on the white |
| *Splinters, lichen* | what the frost broke off; rosettes, grey and ochre | flat | the foot of what stands |
| *Star mounds* | a grave, five-pointed, "punched over with groups of dots" | 0.5–0.72, four metres about | the middle of a grave's round |
| *The rime crag* (sculpted) | a crag with a hundred years of the wind's ice on it, and all of them toward the wind | 1.3–3.8; 3.4–8.5 | by ones to threes; by pairs along the road; and by fours to sevens the great ones, "vast silent pinnacles whose ranks shot up like a wall" |
| *Rime coat, lichen coat* | feathers over feathers; rosettes | climb to 4 | pillars, ruins, walls, rocks, monoliths |

**The graves** (`glades`: one looked for in every 70 m, and found only where the land lies level enough: a dozen in the realm). Trodden snow with a star in the middle of it; about it a ring of frost flowers, a ring of hoar and rime, a ring of flowers again, and hoods on the rim, bowed. Five ways in. Lake's men found six such. There are more.

**How it moves.** Nothing does. Everything else in the land is a plant that gives; here the picture is still, and what moves is the snow that is blown over it.

