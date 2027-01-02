# Hand-over at the pause of 2027-01-02: layout

**State: paused, not finished.** The coordinator asked for a pause with no hand-over yet. The harness now requires a report, so this is where the work stands, with the full `forNext` in case I am not woken again. After the restart nothing had to be redone. Still missing are the old dungeons' tests, a last run of my own tests, and one wide fuzz run.

Working copy: `$S/wt/engine`, branch `wip/engine`, HEAD `516241871`, tree clean. I have not pushed. I stopped my runs by process id.

## done
1. **Walking and wall tests are green** (`09687332e`). A lift's stop now counts as a floor up to the sill of its doorway. Drops lead only where a body has room.
2. **Seeded fuzz** (`f805b9b92`). The first run over 300 random plans found 175 sound, but a body went wrong in six places. There were three causes, all mended, and the same 300 plans then passed:
   - A stair closed right up to its landing had no back.
   - A narrow crack between a stair and a wall had no side.
   - A drop could lead to a place under the next gallery.
3. **Documents** (`1b9631ed3`). `docs/CHAMBERS.md` is rewritten, above all sections 1 and 2. I also updated the progress note, MAP, TOOLS, LEVEL_DESIGN, DECISIONS and THIRD_PARTY_NOTICES (for the new dependency `clipper2-ts`).
4. **Clean-up** (`93dd096ab`). Four unused exports removed.

## notDone
- **The old dungeons' tests have never been run in this copy.** I changed shared code: `colliders.ts`, `dungeonKit.ts` and `dungeons.ts`. DECISIONS.md says the old dungeons are laid "bit for bit" as before; until these tests pass, that rests only on my reading of the diff. Run them through `slot.sh heavy` in two parts:
  - dungeon, dungeonLinks, levelDesign, levelRuntime, levels, dungeonTraps, dungeonDry, roomStyle, corridorWalls, shellRooms
  - terrain, colliderGap, colliderMesh, worldColliders, geom, gates, footing, falls, squeeze, checkpoints, worldBoundaries, moundHill, puzzleAccess, umrGateReach
- **My four test files were not re-run after `93dd096ab`**, only typechecked. The fuzz now draws 160 plans, and I have not timed it at that number.
- **The wide fuzz** (`CHAMBERS_FUZZ=1500`) was stopped after ten minutes without a result.
- **No tests of their own** for each validator fault, the mason, or `gathered` (derived rooms, reversed hatch). They are only met on the way.
- **Not in the proving ground:** a `follow` roof, a hatch with a `shape`, a `seen` floor.
- **Nothing in the running game uses chambers yet.** `PLANS` is empty.

## tests
- `npx tsc --noEmit` and `npm run check:shell`: clean on the final code.
- `tests/chambersOutline`, `chambersWalls`, `chambersWalk` and `chambersFuzz` (300 plans): 4 files passed, before the clean-up commit. Together they took 50 s of CPU, 111 s by the clock at load 20.
- The proving ground has no faults (the first test in `chambersWalk`).
- The 21 complete real plans: 38 faults. `plans/FAULTS.md` was written at 39. The one in simon_orne (`tomb_house`, "cannot leave it again") was the engine's and is gone.

## forNext
Read `docs/CHAMBERS.md` sections 1 to 3 first. Below is what it does not give. Files without a path are in `src/world/chambers/`, and all of them are pure.

**Getting a layout**
- `gathered(plan): DungeonDef` (`src/data/chamberRooms.ts`) always comes first. `layoutDungeon` on a raw plan throws "reading '0'".
- `layoutDungeon(def, door: XZ, base): DungeonLayout` (`src/world/dungeonKit.ts`). It is laid unturned: the entrance's doorway stands at `door`, its floor at `base`, and one walks in toward -z.
- The test place is `PROVING` (`src/data/plans/proving.ts`). A plan named in `PLANS` (`src/data/plans/index.ts`) replaces the square-room dungeon of its id.
- `d.chambers = { list: ChamberLayout[], ways: WayLayout[], cars: Map<lift id, world height now>, cells }`. `list[i]` is `d.rooms[i].chamber`. `d.doors[i].way` is walked, `d.windows[i].way` is not.
- For a chamber, `room.rect` is only the box about it, `level` its own floor, `rise` 0. Some eighty files in `src` use `dungeonKit.ts`; any that takes `rect` for walls or `level` for the ground is wrong in a chamber.
- CPU cost of the proving ground (18 chambers): laying 66 ms, solids 95 ms (3,542 boxes), net 240 ms (11,930 places). `floorAt` 1.4 µs, `roomAt` 2.2, `ceilingAt` 2.7. A path of 210 places 0.9 ms.

**Shapes** (`types.ts`; every coordinate is the world's)
- `Poly = readonly XZ[]`, clockwise with +x right and -z up, so the inside is on the right hand of a→b. `wayOut(p, edge)` is the outward normal. `Region { outer, holes }`; `linesOf(regions)` gives every line with the surface on its right.
- Frames (`outline.ts`, `c.frame`): `toWorld(f, u, v): XZ`, `toFrame(f, x, z): [u, v]`, `frameIn(f, at, degrees)`, `yawIn(f, degrees)` (a plan's degrees to the game's yaw).
- `ChamberLayout { def, skin, index, frame, base, floor, outline, box, ground, surfaces, decks, pits, ladders, lifts, mouths, lunettes, hatches, columns, masses, features, low, spring, top, open, roof(u, v), cars }`.
  - `base` is the height of the plan's 0, and `outline` the faces of the walls.
  - `ground: Region[]` is the floor to draw, with pits, hatches and solid things cut out.
  - `roof` is metres over `floor`, Infinity under the sky.
- `Surface { kind, room, of, region, box, y0, y1, thick, solid?, climb?, spiral?, closed? }`. Kinds: floor, deck, ring, flight, spiral, basin, pool, chasm, way.
  - `solid`: filled down to that height; otherwise a slab `thick` thick.
  - `climb { x, z, dx, dz, long }` starts at the low end.
  - `spiral { x, z, r0, r1, from, sweep }` is in radians, 0 toward -z, clockwise. Its region is one turn at most; its heights are many.
  - `closed`: metres (radians) from the foot in which it is solid beneath.
- `DeckLayout { def, index, laid?, surface | null, edges }`. Ladders and lifts have no surface.
- `DeckEdge { a, b, ya, yb, is, rail?, drop }`, with its floor on the right of a→b. `is` is one of:
  - `wall`; with `drop` over 0.45 there is a crack before the wall: draw the side, nobody falls
  - `join`, another floor within a step
  - `rail`
  - `open`, where one falls `drop`
  - `gate`, a lift's well
- `PitLayout { def, index, region, floor, water | null, edges }`.
- `LadderLayout { deck, x, z, yaw, y0, y1, look, foot, head }`: `foot` and `head` are where one stands before and after.
- `LiftLayout { deck, id, floor: Poly, reach, box, x, z, yaw, stops, look, call }`: `stops` are world heights, the first its rest.
- `WayLayout { def, index, id, kind, head, a, b | null, x, z, out, yaw, sill, wide, high, long, throat, reach, box, jambs, mouths, walked, drop }`: a straight passage from a to b, level at `sill`, `high` all the way.
- `Mouth { way, room, left, right, line, out, x, z }`: `line` is the wall's line across the opening and may bend. `left` and `right` give `edge` and `s` on `c.outline`; cut the wall there.
- Opening heads (`ways.ts`): `halfAt(head, wide, high, up)` is half the breadth `up` metres over the sill. The curve begins at `high - riseOf(head, wide, high)`.
- Hatch: `throat` is the hole, `sill` the floor of `a`, `long` the metres down to `b`'s roof. It is in `a.hatches` with `up: false` and in `b.hatches` with `up: true`.

**Asking** (`surfaces.ts`)
- `floorsAt(d, x, z)` and `floorsIn(c, x, z)`: every height one can stand at.
- `floorAt(d, x, z, y): number | null`: the highest not above y + 0.45, else the lowest; null outside the plan.
- `ceilingAt(d, x, z, y)`, `roomAt(d, x, z, y?)`, `roofAt(c, x, z)`, `inThroat(way, x, z)`.
- `storeysFrom(d, land): { floorsAt, roomAt, cut, ceilingAt, roofed }` fills the `Storeys` of `wip/heights`. `cut` says where the land's mesh has a hole.
- In `dungeonKit.ts`, `roomAt(d, x, z, y?)`, `floorAt(room, x, z, y?)` and `roomPoint(room, u, v)` answer for both kinds of dungeon.

**Solids** (`solids.ts`)
- `solidsOf(d): { parts, shutters }`. A part is `{ what, room, way?, deck?, collider }`. A shutter is `{ what: 'hidden' | 'shortcut' | 'leaf' | 'gate', room, way?, lift?, stop?, collider }`.
- Put both into the world's colliders. A shutter is open while its collider is in `world.off`.
- A lift has a gate on each side that leads somewhere, at each stop. Open only the gates where the car stands.
- Flags (`src/world/colliders.ts`):
  - `edge`: an unseen stop that holds foes, but not whoever is moved with `openEdge`
  - `side`: stops only who comes at its front
  - `under`: a tread's or deck's thickness, which feet on their way up pass
  - `sheer`: stops bodies, not shots, eyes or the lens
  - `fall`: a chasm's filling
- `worldOf(d, solids, shut = false): CollisionWorld`: a small world for tests and tools.

**Paths** (`nav.ts`)
- `navOf(d, solids): Nav`.
- `straight(nav, a, b, r?, shut?): boolean`: ask this first.
- `wayTo(nav, from, to, { by = BY.walk, r = 0.4, shut?: (way) => boolean, most? }): NavStep[] | null`. Steps are `{ x, y, z, by: 'walk' | 'ladder' | 'lift' | 'drop', way? }`, the few places one goes straight between.
- `nodeAt(nav, x, y, z, reach = 3)` gives an index or -1. Also `nodesTo`, `reached(nav, from[], by, { back, shut })`, `navPoint(nav, n)`.
- The net never changes in play. Doors are told by `shut`, and a lift counts as if its car came. `r` is a wish, not a promise.

**For the running world**
- Investigator and friends: `resolveCapsule(w, pos, r, h, true)` and `BY.all`. Foes: `false` and `BY.walk`.
- Lifts: set `d.chambers.cars.set(id, height)` each tick and the floors follow. Riders are not carried by themselves. Speeds are in `CHAMBER.lift` and `CHAMBER.ladder` (`src/data/chambers.ts`).
- On a ladder one is on no floor, so do not ask the ground.
- A chasm's bottom is an ordinary floor to `floorsAt`. That it kills is yours to say (`c.pits`, `def.kind === 'chasm'`). `drowns(pit)` (`lay.ts`) is true where water is too deep to wade.
- Saves: room ids, and `way.id` for shortcuts (`<dungeon>:<a>><b>` unless the plan names one).

**For the drawing**
- `c.roof` already includes the lunettes (`c.lunettes[].plan`), but not the hatches. Cut those with `up: true` yourself. Also in `roofs.ts`: `crownOf`, `slopeOf`, `followed`, each of a `def`.
- `c.features`, `c.columns` and `c.masses` are placed. A feature's `yaw` looks out of the wall into the chamber, and `deep` under 0 goes into the wall. Those with `standsOut(f)` are solid, so draw them exactly there.
- `placesOf(c, ways, put): { x, y, z, yaw }[]` (`puts.ts`) for `def.set`. For lights, foes and finds use `placed(c, uv)` and `floorFor(c, x, z)`, because a cave's rock comes in from its drawn line.
- Feet walk a stair's slope, not its treads. Draw the treads about that slope. Landings with `laid: true` belong to the stair they end.

**Traps**
1. `floorsAt` and `floorsIn` return one shared array that the next call reuses. Copy what you keep.
2. `d.errors` is a getter that runs the validator (0.15 to 3.4 s). Never read it in play, and never spread a layout (`{ ...d }`), which reads it.
3. `c.def.decks` holds more than the plan's. The mason's landings come after the drawn ones.
4. A hatch deeper than 7 m is no way. Whatever lies beneath needs another.
5. Other copies need `npm ci` for `clipper2-ts`.

Start from `tests/chambersKit.ts` (`lay`, `placeOf`, `step`, `walkTo`, `settle`, `go`, `pressWalls`, `pressEdges`) and `randomPlan(seed)` in `tests/chambersRandom.ts`. `node tools/dungeon_map.mjs proving --out <dir>` draws every storey. You should not need to open `mason.ts`, `decks.ts` or `validate.ts`.

## files
Under `$S/wt/engine/`:
- `src/data/chambers.ts`, `src/data/chamberRooms.ts`, `src/data/skins.ts`, `src/data/plans/index.ts`, `src/data/plans/proving.ts`
- `src/world/chambers/`: `types`, `outline`, `ways`, `roofs`, `mason`, `decks`, `features`, `puts`, `lay`, `surfaces`, `solids`, `nav`, `validate` (all `.ts`)
- changed: `src/data/dungeons.ts`, `src/world/dungeonKit.ts`, `src/world/colliders.ts`, `package.json`
- `tools/dungeon_map.mjs`, `tools/chambers/draw.mjs`
- `tests/chambersOutline.test.ts`, `tests/chambersWalls.test.ts`, `tests/chambersWalk.test.ts`, `tests/chambersFuzz.test.ts`, `tests/chambersKit.ts`, `tests/chambersRandom.ts`
- `docs/CHAMBERS.md`, `docs/rebuild/progress/engine.md` (what comes next, and the traps)

Map sheets: `$S/engine/map/`. The SVGs were redrawn today; the PNGs are older.
Plan faults: `$S/plans/FAULTS.md`.
