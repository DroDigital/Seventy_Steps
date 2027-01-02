# The open land's grounds (2026-12-31)

Asked for: "also dramatically improve all open world ground textures of every region in every way." And of the photographs, a day later: "don't decimate them into that
retro style, just at most fix tiling or adjust it a bit to make everything fit visually."

Every realm of the open land stands on grounds of its own, made of photographed ground. This is how one is made, what each realm has and why, where
the code is, and how to look at it. The rooms, the houses and the creatures wear what they wore (docs/SURFACE_MAPS.md, docs/SURFACE_DETAIL.md).

## What was wrong

- The grounds were painted in code, blade by blade and stone by stone (2026-12-23), a few for all the realms: a realm was told from its neighbour by its tint
  more than by what lay there. Their things were too large, too: seen from a man's height a fallen leaf was about a foot long.
- One ground lay over a realm, and one other in patches over it, the same on a level field and on a hillside.
- At 64 texels to the metre, each of those was over two pixels of the picture wide at the investigator's own feet.

## What a ground is

One file to a ground, `public/ground/<name>.webp`, 1,024 texels wide and 2,048 high (`SCAN_SIZE`): its colour above, its height below. It is a tile of four
metres that wraps at every edge, so a texel is four millimetres of ground. The height is what the lantern, the lamps and the moon are turned by, what the
near field cuts the land's form from, and where the rain stands (docs/SURFACE_MAPS.md).

**It is read as the photograph it is** (2027-01-01): blended between its texels and between its mips, and by four samples along a glancing look, so that a road
running off keeps its stones. Its relief is made at 256 texels a tile, twice a painted surface's (`RELIEF_SIZE`), and blended the same way. What is painted in code stays as crisp as it was, a texel a square; the game's own filter does
the rest to both.

`src/data/groundScans.ts` names them all. Each says three things of itself besides:

- **what stands in for it**: one of the painted grounds, worn where no file can be read (the tests) and until the file has come;
- **its relief**: how far its slopes turn the light, the metres from its lowest to its highest, how readily water stands on it;
- **whether it may be turned.** What hides a tile's repeats is laying turned copies of it over one another (`shaders/displace.ts`). One that hands laid
  (`LAID_SCANS`: paving, setts, blocks, the lattice's cells, a cliff's beds) is never turned, since its courses run one way. One that the wind, a tide or
  its own flow has combed (`isCombed`: dunes, ribbed sand, silt) is only turned right about, never laid across itself.

## How one is made

`tools/ground` makes them. `scan.py` fetches a photograph with its height from Poly Haven or ambientCG (both CC0) into a folder outside the repository and
brings it to one tile; `recipes.py` has a function for each ground, which is the whole of its recipe; `bake.py` runs them.

```bash
python3 -I tools/ground/bake.py <folder for the photographs> [--sheet sheet.png] [name ...]   # needs pip install numpy pillow scipy
python3 -I tools/ground/credits.py                                                            # then: who is credited (public/ground/CREDITS.md)
```

1. **A photograph is laid over four, two or one metres of the tile**, by what is in it: a leaf has to be a leaf's size. A narrower one is quilted: four turned
   and shifted copies, met by their heights along a noise, so that it does not repeat inside the tile.
2. **Its broad light and dark are taken out** (`flat`), or the eye finds the same dark corner again every four metres.
3. **It is brought to the realm's own colour** (`tone`): a mean, how much of its own hues it keeps, how far its light spreads. The realm's tint
   (`data/regions.ts`) lies over this, so a mean is chosen beside that tint. Another world's ground is dyed along a ramp instead (`dye`).
4. **Two or three are laid over one another** (`over`) along a noise, and at the edge the higher of the two shows: leaves lie on turf, and turf stands out of
   cracks. Blended by share alone, both would only be thinned.
5. **Some are cut or strewn.** `laid` cuts stone into courses, rubble or six-sided cells, each block from another place of the photograph, turned its own
   way, some sunk and some canted; `strew` lets shells or stones fall, and `fallen` petals and flowers, each drawn as one; `wet` lets water or slime stand in its lows; `shelf` and `cap` grow Yuggoth's fungi.
6. **It is finished** (`done`): its hollows a little darker and its crests lighter, since a photograph taken on an overcast day has neither; its grain brought out; its mean light set.

To add one: a function in `recipes.py` and its name in `GROUNDS`; bake it; an entry in `DEFS` of `data/groundScans.ts`; its name where it is worn, in
`LANDS` of `render/groundFaces.ts`; then `credits.py`. `tests/groundScans.test.ts` fails for whichever was forgotten.

## The realms

*Ground* is what the land is; the *first* patch lies where the land's own noise is high; the *second* where it is low and wherever the land is steep, so that a
hillside shows its bones. *Cliffs* are `scarp` everywhere, in the colours of the realm's own stone.

| Realm | Ground | First, second | Road | Shore | What it is, and the words it is for |
|---|---|---|---|---|---|
| Miskatonic | `sod` | `drift`, `tread` | `cobbles` | `pebbles` | A New England autumn's turf, short and wet, leaves where the wind laid them, earth trodden bare |
| Arkham | `wither` | `ash`, `char` | `cobbles` | `silt` | Dead grey grass and the heath: "fine grey dust or ash which no wind seemed ever to blow about" (*The Colour Out of Space*) |
| Dunwich | `rank` | `stony`, `ledge` | `ruts` | `pebbles` | "the wild weeds, brambles, and grasses attain a luxuriance not often found in settled regions" (*The Dunwich Horror*); a hill farm's stones, the hills' rock |
| Innsmouth | `ooze` | `weed`, `shells` | `cobbles` | `shells` | The salt marsh: tidal mud, wrack over shingle, ribbed sand thick with shell |
| Providence | `lawn` | `litter`, `moss` | `cobbles` | `pebbles` | An old hill's burying-ground grass, red leaves on a walk nobody rakes |
| Vermont | `mould` | `moss`, `tor` | `ruts` | `pebbles` | The floor of the domed hills' forest, and their granite coming through its moss |
| The Mountains | snow | none | snow | `pebbles` | Snow is snow everywhere, at the author's word: a surface of its own (docs/SURFACE_MAPS.md, "Snow that gives way") |
| Pnakotus | `dune` | `claypan`, `gibber` | `blocks` | `sands` | The Great Sandy Desert over the Race's city: ribbed red sand, a pan of broken clay, wind-polished stones |
| K'n-yan | `pave` | `veld`, `scree` | `blocks` | `pebbles` | The blue-lit plains: the old folk's paving with the grass up through every joint, broken basalt |
| The Dreamlands | `meadow` | `petals`, `loam` | `cobbles` | `sands` | "amid scented grasses and brilliant flowers" (*Celephaïs*), "the perfumed jungles of Kled" (*The Dream-Quest of Unknown Kadath*): small flowers as thick as stars, fallen blossom, pale warm earth |
| R'lyeh | `titan` | `slime`, `barnacle` | `blocks` | `silt` | "a coast-line of mingled mud, ooze, and weedy Cyclopean masonry" (*The Call of Cthulhu*): blocks no two of whose angles agree |
| Yuggoth | `spawn` | `caps`, `jet` | `blocks` | `jet` | "that dark world of fungoid gardens and windowless cities" (*The Whisperer in Darkness*): crust over crust grown out in rings, caps of every size, the planet's black rock |
| The Shore Beyond | `nacre` | `shoal` | `flag` (painted) | `nacre` | Sand that was never rock: dark glass ribbed by a sea with no wind on it, and the hard pan between |
| The Cloud Summit | snow | none | snow | snow | As the Mountains |
| The Black Wood | `pall` | `sinew` (painted) | `ruts` | `silt` | Leaves that fell once and have not rotted |
| The Pale Lattice | `cells` | none | `cells` | `cells` | One stone cut in cells of six sides, and in some a sign no hand has cut the like of |
| The Piping Dark | `clinker` | `blocks` | `flag` | `clinker` | Cinders, and the great blocks of some floor under them |
| The Gate of Spheres | `shoal` | `nacre` | `flag` | `shoal` | The shore beyond turned about: the hard pan itself, in plates, and the ribs laid on it here and there |
| The Court at the Centre | `slag` | none | `flag` | `slag` | What has melted and set in ropes, and cracked, and melted, and set |

**Roads of earth.** Dunwich's and Vermont's have been worn by carts ("the ruts of the dusty, curving road", *The Dunwich Horror*): two ruts a cart's wheels apart, pressed down and
smooth, here and there an older pair beside them, the mud they pushed up along their sides, the land's own growth left between, and water that stays in them in stretches long after the
rain. `ruts` is only the earth; the wheels' work is the shader's (`shaders/cartRoad.ts`), since a tile would have laid them across every bend. Numbers: `MATERIAL.cart` in `data/fxTuning.ts`.

The demo's bare land past its realms (`d_edge` and the rest, docs/DEMO_BUILD.md) wears Miskatonic's and Arkham's.

## The code

| Where | What it does |
|---|---|
| `src/data/groundScans.ts` | The grounds: names, stand-ins, reliefs, which are laid and which combed |
| `src/render/groundFaces.ts` | `LANDS`: who wears what; `CLIFF_FACE`; `groundsOf` (what the demo ships) |
| `src/render/groundScans.ts` | Reads a file into its colour and its height |
| `src/render/madeWorker.ts`, `madeAhead.ts` | The files are read on the threads that make every other surface, before the menu opens, and each one's form is made there too |
| `src/render/textures.ts`, `reliefForm.ts` | `generateTexture` and the relief's forms answer from the file, or from the stand-in |
| `src/render/worldMaterial.ts` | `smooth`: how a photograph is read. `pairTexture`: a realm's two patches in one picture, the one above the other, so that the second costs the shader no sampler |
| `src/render/shaders/relief.ts` `reliefTexel` | One array holds every relief; a slope told below nothing (`reliefAtlas.ts`) is a photograph's, and blended, and any other is read a texel at a time |
| `src/render/shaders/patches.ts` | Where each patch lies, said once for the pixels and for the near field's points; and `inRow`, which keeps what is blended at the edge of the one tile of a pair from taking in the other |
| `src/render/shaders/cartRoad.ts` | What carts have made of a road of earth, for the pixels and for the near field's points |
| `src/render/terrainMesh.ts` | Lays them on the land |
| `src/render/groundsSent.ts` | Gives a near realm's pictures to the graphics card before its land is built, one a frame, and takes them back half a minute after the realm is left behind |
| `src/data/underfoot.ts`, `src/world/groundKind.ts` | What the three grounds of a realm are to a foot, and which of them lies where: the steps, the prints and the dust answer to what is drawn. And how much of the rain each holds (`HOLDS`) |

Four things to know before changing it:

- **The world shader has no uniform to spare.** Every WebGL2 device gives a fragment shader 224 vectors, and the land drawn near uses all of them
  (`tests/lanternShafts.test.ts` counts). The second patch's relief slot had taken the count to 225, which is a shader that does not link on the least of them. That there is no
  patch at all is therefore told by `uPatch.x` (2: none) and not by a flag of its own.
- **A ground may be worn before its file has come.** Then the land wears the stand-in, and the file takes its place in the same texture: alone, in every pair
  it is in, and in the relief's atlas (`keepTexture`, `keepForm`). The form once stayed the stand-in's, and turf was lit as the painted grass it had replaced.
- **A realm's ground in `data/regions.ts` keeps its name** (`grass`, `mud`): it says what grows. What a step sounds like and what it prints is said by `data/underfoot.ts`, for the land's own
  ground and for both its patches (2027-01-02: ash was heard as rot, and the bare rock of a slope as turf). `tests/groundKind.test.ts` holds it to what `LANDS` draws.
- **How much water a ground holds is not what it is called** (2027-01-02). The shader takes it of the photograph (`relief`'s last number in `data/groundScans.ts`), and the boot, the hoof, the rain's rings and R'lyeh's
  rising drops had it of the name: cobbles held as much as the old paving, and in the hub, Arkham and Innsmouth close to half of the puddles that were heard on the roads were not there to be seen; on Innsmouth's shells, called sand,
  none was heard at all. Now all of them ask `world/puddles.ts` `holdAt`, which goes by `HOLDS` in `data/underfoot.ts`, and for a floor that was laid there by its own texture. A photograph's number changed is changed there too:
  `tests/puddles.test.ts` compares the two, for every realm and face, and then asks the land itself.
- **A single patch tells of itself what a pair does**: whether it may be turned about or must lie as it is (`uPatch.z`, below −2). Blocks of black stone had been turned
  about, and ribs of sand laid across themselves, as the land's own ground is.

## How it is checked

- `node tools/ground_studio.mjs <out.png> [--views feet,eye,over,slope,road,shore] <region ...|all>`: the land alone, in seconds. `over` is where repeats show.
  `--nth 1,2,3` other places of the kind, `--wet 1` in the rain, `--phase` the hour, `--time 0,1,2` a row of frames.
- `node tools/ground_shots.mjs <out> --views floor,near,field,far --quick <region ...>`: in the running game, with all that stands and grows there.
- `tests/groundScans.test.ts`: a file of its size, a recipe, a stand-in and a use for each; that they are read smoothly and the painted ones not; a ground of its own for every realm
  and no two alike; every photograph credited.
  `tests/groundFaces.test.ts`: nothing of a room, a wall or a body underfoot, and no paved strand. `tests/madeAhead.test.ts`: how a file is read, what happens where there
  is none, and how one that comes late takes its place. `tests/demo/grounds.test.ts`: only the demo's own in the demo.

Measured on 2027-01-01: 45 files, 31.5 MB in all, out of 54 photographs; the demo ships ten of them, 6.9 MB.

## What was settled, and why

- **Smooth, not crisp.** For a day they were 512 texels a tile and shown a texel a square, as all the world is. That made of a photograph
  something it is not. They have four times as many texels now, and are blended.
- **Three ways of hiding repeats, not one.** Turned a quarter, ribbed sand crosses itself in plaids and paving's courses run into each other's sides. Hence the two lists above.
- **A patch's edge is nibbled.** Cut by the land's broad noise alone it ran straight for metres. A finer noise puts a leaf here and a tuft there past it, and where the
  two patches would meet, the land's own ground lies between.
- **Two patches in one picture, not one more texture.** The shader has no sampler to spare either.
- **The painted grounds stay.** They are what stands in for a file, and the rooms and arenas still wear some of them.
- **The Gate of Spheres no longer lies on the Shore Beyond's ribs.** Both had the same two grounds and were told apart by their light alone. They are turned about now, which tells them apart
  at a glance, out of the same photographs.
