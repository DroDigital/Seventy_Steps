# Progress: the chambers' engine, part one (all that is pure)

Begun 2026-12-31. Branch `wip/engine`.

## Learned
- The game's +z is the player's north, +x their west (`world/worldMap.ts`). The plans' frame is the world's x and z, moved to the entrance's doorway: seen from above with +x right, -z is up. The code's `Dir` 'n' is +z.
- The heights' hand asks a layout with floors over floors through `Storeys` (`world/storeys.ts` on `wip/heights`): `floorsAt(x, z)`, `roomAt(x, z, y)`, `cut`, `ceilingAt`, `roofed`. `surfaces.ts` answers in that shape.
- `pushOut` (colliders.ts) stops a body at any solid between its feet and head: it has no step. So a stair's treads and a deck's thickness must not push feet that climb on to them.

## Decided
- Outlines, offsets and cuts of polygons by `clipper2-ts` (BSL-1.0): galleries, decks cut to the walls and floors with holes need a true offset and a true difference.
- Beyond the contract, because the places being written need them: holes in decks, masses and partitions in a chamber, basins and pools as pits, ways of kind `hatch` (through a floor), a ring's gaps said as places.
- A wall is its chamber's own, half a metre behind its face; two chambers keep a metre. A way is a straight passage between the two outlines, its sides parallel, its ends cut by the two walls.

## Steps
- [ ] types, skins
- [ ] outline
- [ ] lay, surfaces
- [ ] solids
- [ ] nav
- [ ] validate
- [ ] rooms derived, front door
- [ ] proving ground
- [ ] dungeon_map
- [ ] tests, fuzz
- [ ] CHAMBERS.md told of what changed
