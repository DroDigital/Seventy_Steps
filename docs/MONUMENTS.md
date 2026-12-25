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
| Miskatonic University | The College Campanile · The Founders' Rotunda · The Commencement Theatre |
| Arkham | Hangman's Hill · The Illegible Tomb · The Roofless Nave |
| Dunwich | The Tunnel of the Bridge · The Whateley Cattle Barn · The Mill at the Falls |
| Innsmouth | The Bygone Light · The Wreck of the Sumatra Queen · The Rowley Branch Station |
| Providence & Kingsport | The Ladd Observatory · The Old Arcade · The Mill on Kingsport Head |
| Vermont | The Outer Ones' Mine · The Stone Chamber on the Hill · The Cold Furnace |
| Mountains of Madness | The Five-Pointed Tower · The Bridged Towers · The Cluster of Needles |
| Pnakotus | The Vaulted Hall of the Great Race · The Watchers' Platform · The Avenue of the Crawling Kings |
| K'n-yan | The Temple of Tulu · The Amphitheatre of Tsath · The Sealed Gate of Yoth |
| Mu & R'lyeh | The Copper Temple of the Goat · The Hall of a Hundred Pillars · The Spire of Wrong Angles |
| Yuggoth | The Bridge over the Pitch · The Tower of Black Tiers · The Cylinder Works |
| Beyond the Gate | The Coffin-Shaped Clock · The Titan Arch · The Spires of Kythanil |
| Dreamlands | Thon and Thal · The Palace of the Seventy Delights · The Sixteen-Sided Temple · The Winged Lions of Sarkomand |
| The Cloud Summit | The Stair Cut for Gods · The Last Hermitage · The Bell above the Cloud |
| The Black Wood | The Vault of Ribs · The Mother of the Wood · The Effigy of the Black Goat |
| The Pale Lattice | The Nave of Prisms · The Gnomon of the Stilled Hour · The Cage of the Fourth Angle |
| The Piping Dark | The Wall That Answers · The Listening Horn · The Harp Strung to the Dark |
| The Gate of Spheres | The Key Left in the Lock · The Three Pillars · The Court of Returning Faces |
| The Court at the Centre | The Pit Where It Gnaws · The Unlighted Chambers · The Spiral of Rising Pillars |

Fifty-eight blueprints, one for each: no structure is built twice.

## What they are not (asked: "make sure this doesn't overlap with #324 in any way")

#324 lays the land again (every road, feature and foe elsewhere), gives every town named buildings, and rebuilds the open boss places
toward their texts. Three kinds of overlap were looked for, and removed:

- **The same subject.** Twelve monuments named what #324, or a horror's own place, already builds, and were replaced: Innsmouth's
  squat-towered church (one of #324's three steeples) is the Rowley branch station; R'lyeh's monolith-crowned citadel (Cthulhu's place
  is that citadel) is Mu's copper temple; the towers of Yaddith (Zkauba's place is Yaddith) are the spires of Kythanil; the court of
  pedestals (the Ancient Ones' place) is the coffin-shaped clock; the coiled serpent (Yig's place has the same stone cobra) is the
  sealed gate of Yoth; the empty throne (Azathoth's) is a hermitage; the organ and the chimes (the pipers' place is the organ) are a
  sound mirror and a harp; the orrery, the ring gate and the congeries (Yog-Sothoth's gate, armillaries and globes) are a great key,
  three pillars and a court of mirrors; the dancers and the Black Pharaoh's pyramid (Azathoth's dancers, Nyarlathotep's pyramids) are a
  pit and the unlighted chambers. The university's theatre is the college's commencement theatre, not the School of Medicine's (#324
  names that building); Dunwich's mill is a fieldstone water mill with no stack, not #324's brick mill with one; the wreck no longer
  uses the hull, mast and anchor Martin's Beach is built of; the Pnakotus avenue ends at a front of living rock with low doors, not at
  a pylon and obelisks as the Sphinx's temenos does; the nave of crystal has no prisms (the Ancient Ones' wall is of them).
- **The same ground.** On #324's land 30 of the 58 fixed sites stood on a road, a feature or a rebuilt court. A monument no longer has
  a fixed site: its row names a place it would like, and it finds its own ground when its realm is laid (below). Merged with #324 in a
  trial, all 58 stand clear of every road, town, feature and court.
- **The same lines of code.** Both add a kind of place to `PoiAt` and a line to `regionPlan.ts` and `poiPlan.ts`; the merge is four
  small conflicts where both are kept (`{ civic }` and `{ site }`; `civics` passed to `planPois` and `planMonuments` called before it).

What is left shared, knowingly: the Black Wood's three use the wood's own vocabulary (pods, roots, horns), as Shub-Niggurath's grove
does; the Piping Dark's horn stands in a ring of the realm's flutes.

## How one is made

1. **A row** in `src/data/monumentsWaking.ts`, `monumentsDeep.ts` or `monumentsDream.ts`: a `PoiDef` whose `at` is `{ site: [u, v, face] }`
   (the place it would like, metres from the realm's south-west corner, and the way it faces where no road is near: 0 north, 90 east) and whose `monument` names its blueprint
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
   pieces, and twenty-six new ones in `src/render/workShapes*.ts` (walls in stone, brick or boards, roofs, gables, lintels, arch
   spans, stairs, columns in four orders, belfries, lighthouses, drums, domes, caps, a twisted spire, a five-pointed shaft, colossi, a
   ring, a lattice, a horn, a gnomon, sails, a gallows, a bell, a coffin-shaped clock, a stone in its band, a mill wheel). No asset is added: everything new is
   geometry made in code.
4. **Its dressing** (2026-12-25) is laid after the blueprint by `world/monumentDress.ts`: the moon on its front and over its heart, lights
   on the way in, drifts and growth against its walls, fallen stone, the litter of its kind, mist. Each realm's own; a blueprint asks for
   nothing. The same day the pieces were drawn again in courses, frames, slates and flutes (`render/workMasonry.ts`) and the figures as
   figures (`render/workShapesColossi.ts`), in the sizes they had.

## How it is laid on the world

- **It finds its own ground.** `world/monumentPlan.ts` `planMonuments` runs inside a region's plan once everything else stands, and
  `world/monumentSite.ts` `findSite` searches outward from the place the row names for the nearest ring of its radius that is dry, level
  enough, inside the realm, 30 m and more outside a sign's or a gate's peace, off every site's ground and the slope about it, off every
  open arena and the court before its gate, clear of every feature, road and thing built (a house, a steeple, a court's piece: anything
  that is not the land's own scatter), and apart from the realm's other monuments. A crowded realm is searched again with narrower
  margins, never with none. So however the land is laid, now or after a change to it, no monument stands in a town or on a road.
- Its pads are laid then (`WorldLayout.lay`), to the terrain only, not among the sites the region plans keep off. What the land had on
  its ground is taken up, what stands on the slope about it is set on the land as it now lies, and a foe posted there is moved to its
  edge keeping its id. Nothing laid before it moves, and no id changes.
- **It faces the nearest road, and a path runs to it.** Its front is turned to the nearest point of the realm's roads; a path of the
  road's own ground is laid from there to its front (`layPaths`, among the plan's road pieces), cleared of the trees that stood on it.
- **The land comes back about it.** Its floor is the middle 70% of its ground, ragged at the edge and leaned toward the realm's own
  colour, with no drawn circle or rim; beyond it the realm's ground cover grows again (`Pad.grows`), and the realm's own trees and
  stones (its biome's, in its realm's forms) are stood about its rim, off its way in.
- `world/poiPlan.ts` resolves a secret with a `site` to its monument: the chest at the blueprint's place, the guard at its posts; a
  secret found on the land (a shore, a cliff, a clearing) keeps off a monument's ground.
- The floor is the arenas' floor mechanism (`world/arenaGround.ts`, which gained `ragged`), which `render/terrainMesh.ts` and
  `world/groundKind.ts` read for monuments too, so it is drawn and heard as stone.
- What is overhead (roofs, lintels, arch spans, domes) has no collider; a doorway is a gap between two lengths of wall, wide enough
  for the planners' own test of a way out.

## Tools

- `node tools/monument_sites.mjs [--n 5] [--r 24] [--apart 150] [--shore 60] [region ...]`: suggests places for a new row to name:
  dry, level, inside the realm, clear of every site, court, way, town, house, feature and secret, off the roads but near one.
- `node tools/monument_shots.mjs <out> [--views front,high,inside] [--bright 0.25] [id or region ...]`: photographs them in the running
  game (Playwright, `npm run dev`).

## What holds it

`tests/monuments.test.ts`: three or more to a realm and no blueprint twice; each on dry, level ground inside its realm, clear of every
site, court, feature, road and thing built; nothing of the land left on its floor; ten pieces or more and seven metres or more; its
guard at its posts, its chest where the blueprint says, and a body walks out from each; each faces the nearest road with a path to it;
the realm's own things at its rim and none in its way in; and `findSite`, given a place on a road, on a court or in a town, answers
with ground clear of them. The older tests of the secrets, the walled-in audit and the hoards' worth read the monuments as they read
every secret.

## Economy

A monument's chest is worth what a den's is in its realm (`tests/poiGifts.test.ts` keeps every hoard between a fifth of a level and a
level and a fifth where its realm is met). The gifts for secrets found (`POI.gifts`) are now at 6, 25, 55, 95 and all 146.
