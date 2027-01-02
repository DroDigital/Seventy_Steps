# The water (2026-12-23)

Asked for: "improve all the water". Every water in the game now goes through one look. What the simulation reads did not change: the sea's
great waves (`world/seaSurface.ts`), where a body floats, falls or drowns, the depth of a flood and the lane of a surge are as they were.

## What was wrong
- **The mist hid it.** The low mist lies deepest in what is lowest, and the lowest ground of a realm is its shore. From the beach at
  Kingsport or R'lyeh the sea was a grey sheet with no water in it, and so was every pool sunk in a court.
- **Only the sea was water.** The pools, the black river, the flood, the surge and all that stands in a dungeon were stone surfaces in a
  sliding texture: opaque, level, lit as a floor is. The canal under Red Hook was a black slab with bars of light swaying on it.
- **The sea was glass near and flat far.** Its ripples were two sines, its mirror was as sharp at the horizon as at the foot, the moon was
  one spot, and the lantern laid an olive disc on it.

## The look, once: `render/shaders/water.ts`
- **Small waves** come from a tile made in code (`render/waterWaves.ts`: fifty-six waves whose crests all meet at the edges, so it has no
  seam), laid four ways at four sizes (`WAVE_LAYERS`). Its fourth channel is the lace that foam is cut from.
- **What is too small to draw is not lost.** As a layer falls under a pixel its slopes pass into a spread, `s2`. The spread widens the
  moon's image into a path and a lamp's into a column, and keeps the far sea from being a perfect mirror. So nothing shimmers at a distance.
- **Light:** the moon glitters only where it reaches (one look at its shadow maps), each lamp and the lantern have a gleam of their own,
  and what they lit is kept from the realm's grade (`shaders/lightKeep.ts`) so lamplight on water is the colour of the lamp.
- **The moon's glint** is laid over the water and not added to it, and loses most of its own colour (`WATER_LIGHT.pale`): added to bright water,
  a realm's tinted moonlight came out in an anomaly's mint and pink. `tests/waterGlint.test.ts` holds this for every realm.
- **A flash of lightning** is held (`WATER_LIGHT.flash`): the water gleams, it does not turn white.

## The waters
| Water | Where it is drawn |
| --- | --- |
| The sea | `render/sea.ts`, `shaders/sea.ts`: rollers, foam drawn out along the wind, lines that break at the shore; its four rings of grid share their edges corner for corner, or a hair of the bed shows between two of them as the waves pass |
| A court's pools, the black river | `render/poolMesh.ts` |
| A horror's flood | `render/fightViews.ts`; it hides at most `REALITY.floodOpacity`, so the marks of a blow are read through it as before |
| A tidal surge | `render/surgeView.ts`, `shaders/surge.ts`: a breaker with its lip thrown forward, lit a little of itself. It reaches no further than the simulation's front |
| The canal, the swamp tomb, Hypnos's basins, the foot of a dungeon's well | a room's `pool` list, `render/waterSheet.ts` `waterPlane`, `waterBlot`, `waterCross`, `waterDisc` |
| What a blow leaves lying: venom, ichor, slime, muck | `render/spatPools.ts`, `shaders/spatPool.ts` (2026-12-28; they were flat bright rounds that lay on a dark floor like paper): a thin sheet darker than the floor it lies on, that ran out in tongues, with soaked ground and flung drops about it and bubbles in it; the floor shows through its edge. It is thicker stuff than water and has a light of its own: it takes the water chunk's gleams (`lampGlints`, `glitter`), each broken small by its uneven skin, and mirrors little else. It covers all of the round it hurts on but for a hand's breadth here and there, and its edge glows in its maker's colour, so it is seen where to stop; it lies over a carpet and under the marks of a coming blow. Numbers: `SPAT` in `data/fxTuning.ts` |
| Puddles | `shaders/world.ts`: the lantern lies in them as a broken gleam, and so does every lamp and great light (`lampsInWater`, `shaders/common.ts`, 2026-12-27: they took three quarters of all the light that fell on them, and lay in a lit court as white panes), and the drops ring (2026-12-31: where they stand, their level, their waves and their rings are `shaders/puddle.ts`, docs/RAIN.md, and the sea, the pools and the flood ring by the same `rainRings`) |
| The marsh of Dunwich, the pools on R'lyeh's slabs, the Dreamlands' small still waters, the black water in the Mountains' ice | `data/marsh.ts` (a realm's row: how high the land must stand about a hollow, how deep, how wide, how soon it hides its bed), `world/marsh.ts` (finds the hollows that nothing runs out of; `standingWater` is the height of any water on the land), `render/wonders/marsh.ts` (2027-01-01) |

An inland water is a level mesh whose vertices carry its tint and `aWater`: the way it runs (m/s), metres in from the waterline, metres deep.
`shaders/waterSheet.ts` does the rest: it thins at its bank until the bed shows, frets there, and a current carries two pictures of the waves,
each begun again while the other is at its fullest, so nothing stretches however long it runs.

To stand water in a dungeon's room: `L.add('pool', waterPlane(w, d, x, y, z, tint, deep))`. Nothing else is needed.

## Where the water is
- `render/waterSheets.ts` keeps the inland waters that stand now, by their meshes; a water is forgotten when its geometry is disposed of.
- `render/waterMap.ts` draws them and the sea into a small map about the investigator (96 cells of 2.5 m). The mist reads it and lies thin
  over water (`WATER_MIST`): the low mist at a twentieth, the rolling banks at a sixth. A sea cliff's face and foot count as water
  (`WATER_MIST.cliff`), or the mist stands before the rock like a wall. On the rest of the land it is as it was.
- `render/reflection.ts` mirrors the world in one level: that of the nearest inland water in sight, within `SHEET.mirror` metres, or else
  the sea's. Every other water shows the sky's haze.
- `world/inlandWater.ts` is the simulation's side (no Three.js): the height of a court's water over a point; `standingWater` of `world/marsh.ts`
  asks it and the land's own pools together, and is what a step, a splash and a plant ask. A step in a pool or the river
  sounds and splashes as one in the sea's shallows, wets the boots, and a creature standing there is drawn wet to its depth.
- `render/wading.ts` rings the water about a body that goes through it, any water.

## Seeing it
`node tools/water_shots.mjs <out> [name or group ...]` (Playwright, `npm run dev`) photographs every water at its hour and weather: groups
`sea`, `pool`, `flood`, `surge`, `room`, `rain`. The numbers are all in `src/data/waterTuning.ts`; `tests/water.test.ts` holds what must stay
true.
