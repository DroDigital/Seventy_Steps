# Monuments

Asked (2026-11-28): "each region should include a minimum of several themed and accessible buildings, monuments, structures, etc.
containing enemies and/or loot. These elements should be designed to be visually striking and impressive."

Fifty-eight great works, three to a realm (four in the Dreamlands, which is four realms broad; none on the Stairs of Slumber, which has
no land). Each is a point of interest like the rest (`data/pois.ts`: a grey "?" on the map until found, its name and line read out, kept
in the save), with three things the older secrets do not have: ground of its own, a structure raised on it, and its guard and chest set
inside that structure.

## What stands where

| Realm | Monuments |
| --- | --- |
| Miskatonic University | The College Campanile · The Founders' Rotunda · The Dissecting Theatre |
| Arkham | Hangman's Hill · The Illegible Tomb · The Roofless Nave |
| Dunwich | The Tunnel of the Bridge · The Whateley Cattle Barn · The Mill at the Falls |
| Innsmouth | The Bygone Light · The Wreck of the Sumatra Queen · The Squat-Towered Church |
| Providence & Kingsport | The Ladd Observatory · The Old Arcade · The Mill on Kingsport Head |
| Vermont | The Outer Ones' Mine · The Stone Chamber on the Hill · The Cold Furnace |
| Mountains of Madness | The Five-Pointed Tower · The Bridged Towers · The Cluster of Needles |
| Pnakotus | The Vaulted Hall of the Great Race · The Watchers' Platform · The Avenue of the Crawling Kings |
| K'n-yan | The Temple of Tulu · The Amphitheatre of Tsath · The Coiled Father |
| Mu & R'lyeh | The Monolith-Crowned Citadel · The Hall of a Hundred Pillars · The Spire of Wrong Angles |
| Yuggoth | The Bridge over the Pitch · The Windowless Tower · The Cylinder Works |
| Beyond the Gate | The Court of Pedestals · The Titan Arch · The Towers of Yaddith |
| Dreamlands | Thon and Thal · The Palace of the Seventy Delights · The Sixteen-Sided Temple · The Winged Lions of Sarkomand |
| The Cloud Summit | The Stair Cut for Gods · The Empty Throne · The Bell above the Cloud |
| The Black Wood | The Vault of Ribs · The Mother of the Wood · The Effigy of the Black Goat |
| The Pale Lattice | The Nave of Prisms · The Gnomon of the Stilled Hour · The Cage of the Fourth Angle |
| The Piping Dark | The Organ of the Blind · The Listening Horn · The Henge of Chimes |
| The Gate of Spheres | The Engine of Conjunctions · The Ring That Is a Gate · The Congeries |
| The Court at the Centre | The Dance of the Other Gods · The Pyramid of the Black Pharaoh · The Spiral of Rising Pillars |

Fifty-eight blueprints, one for each: no structure is built twice.

## How one is made

1. **A row** in `src/data/monumentsWaking.ts`, `monumentsDeep.ts` or `monumentsDream.ts`: a `PoiDef` whose `at` is `{ site: [u, v, face] }`
   (metres from the realm's south-west corner, and the way its front looks: 0 north, 90 east) and whose `monument` names its blueprint
   (`form`), the hue of what glows in it, a tint for its stone where it is not the realm's, and a variant where the blueprint has one. Its
   name, tale, line, guard (`foes`), chest (`hoard`) and flasks are a secret's.
2. **A blueprint** in `src/world/monuments/*.ts`: a function given a kit (`world/monumentKit.ts`) in the monument's own frame, `a` out of
   its front and `c` to its left. It says how broad its level ground is (`k.radius`) and what it is paved with (`k.ground`), heaps or
   digs earth (`k.mound`: a podium, a barrow, a gully, a pit; the land's own slope is what is climbed, and `work_stair` lays treads along
   that very slope), stands its pieces, and says where its guard stands (`k.post`), where its chest lies (`k.chest`) and its flasks
   (`k.flask`). `monuments/common.ts` has what blueprints share: a hall with doorways and a roof, an arch, stairs, round walls,
   colonnades, braziers, pavings.
3. **Pieces** are of three kinds: a baked model already in the game (`k.model`, the arenas' and boss places' libraries), one of the
   world's own props (`k.prop`), or a built piece sized by its own box (`k.built`): the houses' walls and towers, the arenas' built
   pieces, and twenty-five new ones in `src/render/workShapes*.ts` (walls in stone, brick or boards, roofs, gables, lintels, arch
   spans, stairs, columns in four orders, belfries, lighthouses, drums, domes, caps, a twisted spire, a five-pointed shaft, colossi, a
   ring gate, a lattice, a horn, a gnomon, sails, a gallows, a bell, organ pipes, a mill wheel). No asset is added: everything new is
   geometry made in code.

## How it is laid on the world

- `world/monumentPlan.ts` resolves every monument once: its level (the mean of the land under it, never under the sea), its pads, its
  pieces, posts and chest.
- Its pads go to the terrain only (`world/placements.ts`), not among the sites the region plans keep off. A monument is **raised last**
  in its region (`raiseMonuments`, just before the secrets are planned): what the land had on its ground is taken up, a foe posted
  there is moved to its edge keeping its id, and its pieces are added. Nothing laid before it moves, and no id changes: the roads,
  towns, features, foes and older secrets of every realm are where they were.
- `world/poiPlan.ts` resolves a secret with a `site` to its monument: the chest at the blueprint's place, the guard at its posts.
- The paving is the arenas' floor mechanism (`world/arenaGround.ts`), which `render/terrainMesh.ts` and `world/groundKind.ts` now read
  for monuments too, so it is drawn and heard as stone.
- What is overhead (roofs, lintels, arch spans, domes) has no collider; a doorway is a gap between two lengths of wall, wide enough
  for the planners' own test of a way out.

## Tools

- `node tools/monument_sites.mjs [--n 5] [--r 24] [--apart 150] [--shore 60] [region ...]`: finds ground for monuments: dry, level,
  inside the realm, clear of every site, court, way, town, house, feature and secret, off the roads but near one. Prints `[u, v, face]`.
- `node tools/monument_shots.mjs <out> [--views front,high,inside] [--bright 0.25] [id or region ...]`: photographs them in the running
  game (Playwright, `npm run dev`).

## What holds it

`tests/monuments.test.ts`: three or more to a realm and no blueprint twice there; each on dry, level ground inside its realm, clear of
everything laid before it; nothing of the land left on its ground; ten pieces or more and seven metres or more (twenty of them over
twenty metres); its guard at its posts, its chest where the blueprint says, and a body walks out from each. The older tests of the
secrets, the walled-in audit and the hoards' worth read the monuments as they read every secret.

## Economy

A monument's chest is worth what a den's is in its realm (`tests/poiGifts.test.ts` keeps every hoard between a fifth of a level and a
level and a fifth where its realm is met). The gifts for secrets found (`POI.gifts`) are now at 6, 25, 55, 95 and all 146.
