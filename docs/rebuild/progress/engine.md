# Progress: the chambers' engine, part one (all that is pure)

Begun 2026-12-31. Branch `wip/engine`.

## Where it stands (2027-01-02, put down for the author's pause; nothing of mine is running)
- **Done and committed:** all the pure files, the proving ground, the map tool, the four test files (`09687332e` walking and walls, `f805b9b92` random plans and the three faults they found), docs/CHAMBERS.md, MAP, TOOLS, DECISIONS and the notices (`1b9631ed3`), four unused exports taken out (`93dd096ab`). No file is half written.
- **Checked:** both typechecks clean at `93dd096ab`. The four `tests/chambers*.test.ts` all green at `f805b9b92`, the fuzz then with 300 plans (175 sound, the rest refused with a fault); it runs 160 since, and no test was run after `93dd096ab`. `dungeon_map proving`: no faults. The 21 whole real plans: 38 faults, the plans' own (`plans/FAULTS.md` in the scratchpad lists them).
- **Not run yet:** any of the old dungeons' tests in this copy. A wide fuzz (1500 plans) was stopped after ten minutes, without a result: vitest says nothing before its end.
- **Next, in this order:**
  1. `slot.sh heavy npx vitest run tests/chambersOutline.test.ts tests/chambersWalls.test.ts tests/chambersWalk.test.ts tests/chambersFuzz.test.ts`.
  2. The old ones, in two parts through `slot.sh heavy`: dungeon, dungeonLinks, levelDesign, levelRuntime, levels, dungeonTraps, dungeonDry, roomStyle, corridorWalls, shellRooms; and terrain, colliderGap, colliderMesh, worldColliders, geom, gates, footing, falls, squeeze, checkpoints, worldBoundaries, moundHill, puzzleAccess, umrGateReach.
     (Shared code that changed: `colliders.ts` the flags `sheer`, `edge`, `side`, `under`; `dungeonKit.ts` `layoutDungeon`, `roomAt`, `floorAt`, `roomPoint`; `dungeons.ts` `DUNGEONS`.)
  3. Once, the wide fuzz: `CHAMBERS_FUZZ=1500 slot.sh heavy npx vitest run tests/chambersFuzz.test.ts` (300 plans cost 45 s of one core).
  4. The hand-over to the lead: done, notDone, tests, forNext (1,800 words at most, for the hand of the running world and the hand of the drawing), files.
- **Cost**, in CPU time here, of the proving ground (18 chambers): laying 66 ms, solids 95 (3,542 boxes), net 240 (11,930 places); `floorAt` 1.4 microseconds, `roomAt` 2.2, `ceilingAt` 2.7; a way of 210 places 0.9 ms.

## Traps for whoever uses it (they stand nowhere else)
- `gathered(plan)` first: `layoutDungeon` of a raw plan throws ("reading '0'"). It is laid unturned; one walks in toward -z. `room.rect` is only the box about a chamber, `level` its own floor, `rise` 0.
- `d.errors` is a getter that runs the validator (0.2 to 3 s): never in play, and never spread a layout (`{ ...d }`), which reads it. `floorsAt` and `floorsIn` give one shared array that the next call uses again: copy what is kept.
- `c.def.decks` holds more than the plan's: the mason's landings come after the drawn ones (`laid: true`). Ladders and lifts are among `c.decks` with no surface.
- Who moves with what: the investigator and a friend `resolveCapsule(..., openEdge true)` and `BY.all`; foes `false` and `BY.walk`. In `nav` a breadth `r` is a wish, not a promise, and doors are told by `shut(way)`.
- Shutters are colliders to switch by `world.off`: hidden ways, shortcuts, leaves, and a gate on each open side of a lift at each of its stops, open only where the car stands. `chambers.cars` is all that changes in play; the floors follow it, riders are not carried by themselves.
- A chasm's bottom is a floor like any other to `floorsAt`: that it kills is for the rules to say (`c.pits`). On a ladder one is on no floor. Feet walk a stair's slope, not its treads: the treads are to be drawn about that slope.
- For the drawing: `c.ground` is the floor; `c.roof` has the lunettes in it already, but not the hatches; an edge that is a `wall` with a `drop` has a side to draw; things stand at `placesOf`, lights, foes and finds at `placed` and `floorFor` (a cave's rock comes in from its drawn line).
- `tests/chambersKit.ts` walks and presses bodies through a layout (`placeOf`, `step`, `walkTo`, `go`, `pressWalls`, `pressEdges`): start from it.

## Learned
- The game's +z is the player's north, +x their west (`world/worldMap.ts`). The plans' frame is the world's x and z, moved to the entrance's doorway: seen from above with +x right, -z is up. The code's `Dir` 'n' is +z.
- The heights' hand asks a layout with floors over floors through `Storeys` (`world/storeys.ts` on `wip/heights`): `floorsAt(x, z)`, `roomAt(x, z, y)`, `cut`, `ceilingAt`, `roofed`. `surfaces.ts` answers in that shape.
- `pushOut` (colliders.ts) stops a body at any solid between its feet and head: it has no step. So a stair's treads and a deck's thickness must not push feet that climb on to them.

## Decided
- Outlines, offsets and cuts of polygons by `clipper2-ts` (BSL-1.0): galleries, decks cut to the walls and floors with holes need a true offset and a true difference.
- Beyond the contract, because the places being written need them: holes in decks, masses and partitions in a chamber, basins and pools as pits, ways of kind `hatch` (through a floor), a ring's gaps said as places.
- A wall is its chamber's own, half a metre behind its face; two chambers keep a metre. A way is a straight passage between the two outlines, its sides parallel, its ends cut by the two walls.
- Most of what the first 25 plans left out is mended by the engine, not sent back to whoever drew them: `world/chambers/mason.ts`. Of 642 faults in the 21 plans that were whole, 38 are left, and those are the plans' own.

## Left out
- Tests of their own for each fault of the validator, for the mason and for `gathered` (the derived rooms): they are only met on the way, by the proving ground, the real plans and the random ones. Not in the proving ground: a `follow` roof, a hatch with a `shape`, a `seen` floor (the real plans have all three).
