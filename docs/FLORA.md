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
