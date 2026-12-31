# Dungeon layout and simulation (read-only report)

Paths are relative to `/home/user/Seventy_Steps/`. The counts come from the game's own `worldLayout()`, bundled and run in a scratchpad. I ran no tests, typecheck or dev server, and changed nothing in the repository.

## 1. How a room is represented

**Data: `src/data/dungeons.ts`**
- `ROOM_KINDS = ['corridor','hall','stair','pit','bridge','well']` and `Dir = 'n'|'e'|'s'|'w'`.
- `RoomDef {id, kind, from?, dir, wide?, rise?, abyss?, steps?, hidden?, boss?, bossAt?, variant?, spawns?, lurk?, ally?, allyAt?, sign?, gate?, tome?, hoard?, vial?, weapon?, words?, kit?}`. **There is no shape field.**
- `LinkKind = 'open'|'shortcut'|'drop'|'window'`. The builders `room/stair/link` are in `src/data/roomBuild.ts`.

**Layout: `src/world/dungeonKit.ts`**
- `RoomLayout {def,index,size:1|3,i,j,x,z,half,rect,level,rise,entry,axis,doors:Dir[],windows:Dir[]}`.
- A room is always a square: one 16 m cell, or 3×3 cells (48 m, halls only).
- `layoutDungeon()` places a child at `(parent.size-1)/2+(size-1)/2+1` cells along `dir`. So every doorway is at the exact middle of a side, with at most one per side.
- `byCell: Map<cellKey(i,j), RoomLayout>` holds one room per cell. A second one pushes the error `"overlaps …"`.
- `roomAt(d,x,z)` rounds to a cell. `floorAt(r,x,z)` is flat, or a linear ramp along `axis`. `roomPoint(r,u,v)` is the local frame (u across, v along).
- Stairs and bridges run straight on, to one room only.

**Numbers**
- `DUNGEON` (`src/data/tuning.ts:327`): cell 16, wall 1, height 6, door 3.2, lintel 3.4, lane 4, stairLane 6, ledge 3.5, deck 2.4, well 2.4, chasm 12.
- `LINK` (`src/data/levelTuning.ts`): drop 1.2–2.4 m, window ≤ 3.2 m.

**Pieces: `src/world/dungeonParts.ts`**
- `Part = BoxPart | CylPart`. A BoxPart is an axis-aligned min/max with `outer?: Dir`. There is no oriented or polygon part.
- Walls: `src/world/dungeonWalls.ts wallParts()` lays one straight segment per cell edge. It finds the neighbour with `roomAt` (:61); y runs from the lowest foot to the highest floor + 6.

**Two things already help you**
- *Interior shape is already solid fill inside the square lot.*
  - A corridor is four corner blocks plus plugs leaving 4 m lanes, so an L-bend exists whenever its doors are on adjacent sides.
  - Halls have `cornersOf` (a cross plan, small halls only) and `baysOf` (buttress bays).
  - Pits have 12 `PitForm`s (`src/data/dungeonTraps.ts:44`, `src/world/pitForms.ts`).
- *A yawed box collider exists.* `OrientedBoxCollider` ('obox') is handled in `src/world/colliders.ts` (pushOut, firstHit, colliderGap, colliderBounds) and in `hits()` of `src/systems/falls.ts`. Angled walls need a new Part, not new physics.

## 2. Ground, movement, foes, camera

- **Ground is single-valued.** `HeightFn = (x,z)=>number` (`src/world/heightfield.ts`). `src/world/terrain.ts ground()` calls `roomAt` (:79), then `floorAt`. `inDungeon`, `dungeonRoomAt`, `roofedAt` and `hallAt` are xz-only too. **Two floors cannot overlap in plan today.**
- `.ground(` call sites: systems 90 (49 files), render 118 (65 files), ui 1, world 4, plus direct imports of `ground` from terrain.
- **Movement:** `src/systems/movement.ts:85-91` sets `pos.y` from the ground each step through `heldAt`/`fallStep` (`src/systems/drops.ts`; snap .6 m, gravity 22). A drop over .6 m is a fall. **Trap: there is no upward limit.** A body is lifted onto any higher floor; only a ledge's collider stops it.
- **Falls:** `fall:true` colliders (pit, bridge) are fatal. A well has a solid curb and cannot be entered.
- **Rays:** `raycast/meets` in `colliders.ts` samples `w.ground` at 12 points (`under()`). Under an upper storey every ray would read as underground, which breaks sight, shots, lights and the camera.
- **Camera trap:** `src/systems/camera.ts:168`, `p.y = Math.max(p.y, w.ground(p.x,p.z)+CAMERA.clearance)`, would hoist the lens onto the upper storey. The boom (:126) raycasts colliders; ceilings are solid boxes.
- **Foes have no pathfinding.**
  - `src/systems/tactics.ts:37 walk()` goes straight and slides on colliders.
  - Leash and home are `distXZ` (`brain.ts:107,183-212`).
  - `perception.ts` returns "seen" within `p.hearing` by `distXZ` alone, with no sight line. `callPack` is xz-only too. Foes would therefore sense and rouse through floors.
  - Concave rooms will make them stick. Only allies follow a trail (`src/systems/allyTrail.ts`).
- **Boss bound:** `ArenaCircle.gap`, made in `src/world/roomFurnish.ts` from the square inner wall line, is read by `src/systems/bossArena.ts` (`floorGap`, `within`, `holdInside`). A shaped hall only needs a different `gap` function; the slope is taken numerically.

## 3. Lifts and ladders today: none work

- Rooms named `lift` (library rise 4, akeley rise 8) are ordinary `stair` kinds. So are climb, sheer, trapdoor and turret.
- Ladders are only drawn: `src/render/lore/lairsAHound.ts:277`, `wakingALibrary.ts:268-292`, `roomsStarryWisdom.ts:67-68,171`, `placesAOrne.ts:175`.
- Patterns to copy:
  - *Scripted walks:* `g.player.fogPass`/`gatePass` (`components.ts:377-378`; `fogGates.ts:177`; input is emptied at `game.ts:274`). About 15 places test these two fields (mounts, coopLife:58, checkpoints:216, guidance:171, finds:45, developerCommands:168…). A `climbPass` must join each one.
  - *E-action with a toggled seal:* `src/systems/shortcuts.ts:81 shortcutAction` → `fightActions.ts:45`, with the seal collider switched in `g.world.off`.

## 4. Where an axis-aligned square is assumed

| Area | Places |
|---|---|
| Core | `world/dungeonKit.ts` (layoutDungeon, roomAt, along); `dungeonLinks.ts` (sideBetween, layLinks); `dungeonWalls.ts`; `dungeonParts.ts` (local, localSide, roomParts, ceiling, roomSpots); `abyssStair.ts` |
| Plan of a room | `world/roomStyle.ts:84,103,157,172,178,194`; `roomFurnish.ts:77` + bossRing, gap, spread; `hallSet.ts` (`taken`, doors); `dungeonContacts.ts:30-45`; `trapPlan.ts:48,56-66,83,90`; `openings.ts:43,77`; `gatePlan.ts:93`; `candlePlan.ts:35,74`; `shortcutPlan.ts` |
| Box-only geometry | `world/wallJoins.ts`; `wallFlush.ts` (rayToSolid, sunk) |
| Outside and land | `world/moundBanks.ts:25-50`; `moundHill.ts:123,144-161,223,259,302,356`; `hillParts.ts:26-107`; `hillOutside.ts:44,57,69,133`; `relief.ts:56,72`; `regionPlan.ts:116`; `thickets.ts:25`; `planSpawns.ts:196`; `validateWorld.ts:107-113`; `placements.ts` (addPad, bucket); `bossStages.ts:32-35`; `roomAir.ts:35` |
| Systems | `leadWay.ts:25`; `roomWords.ts:20,28`; `save.ts:252`; `dungeonTraps.ts:103,135,149,213` |
| Map | `ui/mapSurvey.ts:161-167` (floorOf), `:211`, `:233-259` (inside), `:277`. One layer, no storeys |
| Wall dressing (**choke point**) | `render/roomWalls.ts` (`wallOf`, `doorsOn`, `Side='u+'\|'u-'\|'v+'\|'v-'`; side literals in 16 files); `hallWalls.ts:46,193,212`; `wallRuns.ts`; `roomWindows.ts`; `dungeonFriezes.ts:57`; `wallTorches.ts:22-33`; `torchWay.ts:53`; `dungeonDressing.ts:104,119,122,150,216` |
| Floors, roofs, shells | `render/floorInlay.ts:182-289`; `dungeonRoofs.ts:45-135`; `hallRoof.ts:49-166`; `vaults/{vaultPieces.ts:32,83-162, hang.ts:92-115, vaultView.ts:38}`; `ruinTops.ts:26-48`; `dungeonShell.ts:32-79`; `shellHouse.ts:21-141`; `hillCover.ts:35,42`; `hillWorks.ts:402,421`; `stairNewels.ts:55` |
| Meshes, light, air | `render/siteMeshes.ts:149,180,362,442-487,568`; `roofMap.ts:48-60`; `rainShelter.ts:47-54`; `lightSight.ts` (`Home.half`); `keyLights.ts:43`; `worldScene.ts:72,89` (sea holes); `doorClear.ts:36,53`; `roomLedger.ts:82-110`; `roomOwn.ts:80` (`RoomCtx.half`) |
| Hand-drawn rooms | about 30 `render/lore/*` files use `half` (Waite 14, wakingAWitch 13, Zann 13, RedHook 13, Whateley 12, deepTsath 11, deepSkyline 10); `render/yaddithGho/*` (Ghatanothoa's hall) |
| Audio | `render/audio/furnishing.ts:46`; `hallPlan.ts:41`; `haunts.ts:94`; `placeSites.ts:54,100` |
| Tools | `tools/dungeon_map.mjs`, `room_shots.mjs`, `shell_shots.mjs` |

Wide use: `alongX` 122 lines in 30 src files, `DUNGEON.height` 22 in 18, `DIRS[`/`yawOfDir` 101 in 48. This list came from grep and reading, so treat it as near-complete, not proven complete.

## 5. The 28 dungeons

395 rooms: 96 halls (28 wide), 157 corridors, 82 stairs, 11 pits, 11 wells, 10 bridges. Layout errors: 0. Floors are metres from the entrance level, stairs excluded. "Edge" is metres left to the region border, W/E/S/N.

| id | kit, realm | rooms | floors | boss (room) | entrance | footprint | edge |
|---|---|---|---|---|---|---|---|
| library | library, hub | 15 | 0,-4 | none (sign in archive) | foyer, hall, s | 80x80 | 200/232/296/136 |
| munoz_rooms | townhouse, hub | 12 | 4,0,-4 | dr_munoz (cold) | hall, corridor, s | 80x96 | 424/**8**/296/120 |
| alchemist_cellars | crypt, hub | 10 | 0,-4 | charles_le_sorcier (laboratory) | gate, corridor, e | 96x64 | 56/360/260/188 |
| outsider_crypt | crypt, hub | 12 | 4,0 | the_outsider (mirror) | door, corridor, n | 80x112 | 320/112/368/**32** |
| witch_house | timber, arkham | 17 | 4,0,-2.4 | keziah_mason + brown_jenkin (garret) | hallway, corridor, e | 64x160 | 272/176/268/84 |
| hound_churchyard | crypt, arkham | 10 | 0,-4 | the_hound (coffin) | lychgate, corridor, n | 64x96 | 56/392/304/112 |
| deserted_house | timber, arkham | 12 | 2.4,0,-4 | the_unnamable (attic) | porch, corridor, w | 112x80 | 140/260/260/172 |
| swamp_tomb | crypt, arkham | 10 | 0,-5 | voice_in_the_tomb (vault) | slab, corridor, s | 64x96 | 376/72/400/**16** |
| sentinel_hill | hill (open), dunwich | 16 | 8,4,0 | dunwich_horror (summit) | path, corridor, s | 80x112 | 240/192/120/280 |
| whateley_farm | timber, dunwich | 12 | 4,0 | wilbur_whateley (upstairs) | yard, corridor, s | 64x112 | 56/392/100/300 |
| yhanthlei | drowned, innsmouth | 15 | 0,-4,-8 | father_dagon + mother_hydra (temple) | mouth, corridor, e | 112x96 | 288/112/200/216 |
| waite_house | timber, innsmouth | 12 | 4,0,-4 | ephraim_waite (study) | stoop, corridor, n | 80x112 | 80/352/288/112 |
| curwen_catacombs | crypt, providence | 17 | 0,-4 | curwen_pit_thing (pits), joseph_curwen (laboratory) | cellar, corridor, n | 80x128 | 160/272/72/312 (arena 36 m off) |
| starry_wisdom | church, providence | 18 | 8,3,0,-4 | haunter_of_the_dark (steeple) | nave, hall, s | 96x144 | 300/116/244/124 |
| shunned_cellar | townhouse, providence | 11 | 2.4,0,-4 | shunned_house_entity (cellar) | doorway, corridor, e | 80x112 | 52/380/344/56 |
| red_hook_vaults | brick, providence | 12 | 0,-5 | lilith (shrine) | dance_hall, hall, n | 80x96 | 164/268/332/84 |
| old_man_house | timber, providence | 9 | 4,0 | terrible_old_man (bottles) | gate, corridor, w | 80x96 | 412/**20**/200/216 |
| akeley | timber/mine, vermont | 16 | 0,-4,-8 | whisperer (study) | porch, corridor, s | 96x144 | 296/120/96/272 |
| elder_city | elder (open), mountains | 16 | 4,0,-4 | shoggoth (abyss) | gate, corridor, s | 80x128 | 200/232/140/244 |
| archives | basalt, pnakotus | 16 | 0,-4,-8 | flying_polyp (vault) | stacks, corridor, e | 112x112 | 248/152/216/184 |
| tsath | tsath, kn_yan | 16 | 0,-4 | tsathoggua (nkai) | blue_gate, corridor, s | 112x128 | 184/216/140/244 |
| ulthar_kadath | onyx, dreamlands | 20 | 6,5,0 | high_priest (leng), great_ones (kadath) | ulthar_gate, corridor, s | 176x128 | 360/488/300/596 |
| sculptor_studio | marble, dreamlands | 11 | 5,0 | hypnos (studio) | foot, corridor, s | 80x96 | 160/784/360/568 |
| risen_rlyeh | cyclopean, rlyeh | 20 | 8,4,0,-4 | ghatanothoa (mu) | shore, corridor, s | 96x144 | 80/336/120/248 |
| migo_cities | fungoid, yuggoth | 16 | 0 only | rhan_tegoth (cylinders) | landing, corridor, w | 96x112 | 140/276/80/320 |
| ultimate_void | void, beyond | 10 | 0,-5 | umr_at_tawil (ultimate) | first_gate, corridor, s | 112x96 | 184/216/112/304 |
| rue_dauseil | timber, beyond | 10 | 8,4,0 | zann_window_thing (garret) | street, corridor, s | 64x112 | 56/392/220/180 |
| slumber | dream*, slumber_stairs | 24 | 0 to -123.2 (6 levels) | none (priests; gate to dream) | threshold, hall, sealed | 64x240 | 200/248/120/152 |

**Shells**
- House built over it: library, munoz, witch, deserted, whateley, waite, starry, shunned, old_man, akeley, sculptor, rue.
- Hill heaped over it: alchemist, outsider, hound, swamp, yhanthlei, curwen, red_hook, archives, slumber.
- None: sentinel, elder_city, tsath, ulthar, rlyeh, migo, void.

**Room to grow:** rooms fill 41–75% of each footprint's cells, so most dungeons can gain rooms inside the current rect. Growing `layout.rect` moves the land pad and reflows roads, props and points of interest. `validateWorld.ts:107-113` refuses a footprint within 8 m of the border (2 m margin + 6 m inset) or overlapping a site. Munoz therefore cannot grow east at all.

## 6. What names rooms (ids and local u,v are load-bearing)

- **Content tables**
  - `ROOM_SETS` 38 keys, `ROOM_OWN` 341 (`src/render/lore/index.ts`), `ROOM_AIR` 101, `HALL_SETS` 27 by boss id, `HALL_VAULTS` 19.
  - `inRoom(room,u,v,h)` in `src/data/places/{lairs,waking,deep}.ts`; `src/data/dungeonTraps.ts`; `src/data/demoContent.ts:17-19`; `LIBRARY_FLOORS` in roomStyle.
  - `src/world/descent.ts` looks for `threshold` and `cavern`.
- **Order trap:** `roomStyle()` counts earlier rooms of the same kind, and shade, wall motif and the door ids `${dungeon}:${i}` use indexes. **Append new rooms at the end of `rooms`**; inserting reshuffles existing rooms.
- **Saves**
  - Position is `at:{x,z,yaw}` **without y** (`save.ts:128`, loaded at :346).
  - `ow.told` holds `cut:<dungeon>:<from>><to>` and `trap:<dungeon>:<index>`.
  - `ow.read` holds `Echoes: d/room`, `Reliquary: d/room`, `Cartridges: d/room`, and tome and vial names.
  - Fog and candle ids are `${dungeon}:${bossRoom}:${doorIndex}`, so a door added earlier in the list changes them.
  - A cache that moves to a new dead end is granted again to old saves.
- **Quests name no room ids.** Goals are talk, give, slay, reach (sign), read (tome), step, seals, hunt, fetch, ending. `lead.ts docPlace` finds the room by `tome.name`. Keep sign ids, tome names and boss ids.
- **Speech pins geography** (`tests/levelDesign.test.ts`):
  - witch_house: the sign is on the landing, the closet west of it, the garret reached from it.
  - tsath: temple_stair → span → nkai.
  - migo: fungus east of landing.
  - void: antechamber → span (north) → ultimate.
  - archives: reading has the sign, and deep lies further in.
  - slumber: 70 then 700 steps, one way.

## 7. Light, occlusion, cost

- `src/render/roofMap.ts` is one 2D texture (roof share, roof height, floor height), read by the mist shader. It holds one storey per x,z.
- A dungeon is one job (`siteMeshes.dungeonJob`, from `worldScene.ts:72`), merged by material and **not culled per room**, apart from vaulted boss halls (`vaultView`). More rooms means more always drawn. Split the meshes per room or storey before growing much.
- `terrainMesh.ts:241` cuts the land by `inDungeon`.

## 8. Tests that pin layout

- `dungeon.test.ts` (16 m cells, slumber's steps) and `dungeonLinks.test.ts`.
- `levelDesign.test.ts`:
  - no layout errors, and no link on a boss room;
  - a shortcut or drop everywhere but slumber and ultimate_void; a shortcut saves ≥ 2 rooms;
  - an Echo cache in every dungeon, and lurker counts;
  - the speech geography above.
- `crowds.test.ts`: ≤ 2 foes in a passage, ≤ 3 in a hall; a quiet room after two peopled ones; ≥ 30% of rooms peopled; ≥ 2 enemies per 5 rooms.
- Shape and picture: `hallSets`, `roomSets`, `roomStyle`, `passageShapes`, `dungeonTraps`, `wallJoins`, `wallCracks`, `moundHill`, `moundBanks`, `shellRooms`, `furnishing`, `inlays`, `openings`, `roomWindows`, `roomLamps`, `torchWay`, `lightSight`, `yaddithGho`, `witchHouse`, `whispererStudy`.
- Audits (CI only): `dungeonView`, `roofView`, `outsideView`, `planeFights`, `afloat`, `clipping`, `swallowed`, `enclosedAudit`, `roam`. `tests/rayAudit.ts`, `planeAudit.ts` and `clipAudit.ts` read box/cyl parts directly.

## 9. Recommended design, cheapest and safest first

**1. More rooms (d): data only, low risk.** Append `room()`s in free cells, with foes, sets, own dressing, air and sound. The content is the bulk of the work.

**2. Lift and ladder as new `RoomKind`s inside one cell (c): medium cost, low risk, no overlap needed.**
- `lift`: `level` at the entry, `rise` to the far door. The cell's ground is the car's height, kept per game; the pure layout keeps the rest value. `movement.ts` re-reads the ground each step, so riders are carried. Add solid shaft walls, a gate seal in `world.off` at the level the car is absent from, and E to ride or call it.
- `ladder`: a two-level cell with a solid ledge face, climbed by a `climbPass`. Foes and mounts do not climb; `fallStep` already allows dropping down.
- Touch: `LINK.dropMost`, edgeLevel and sideBetween, dungeonParts, dungeonWalls, mapSurvey, trapPlan, roomSpots, `dungeon_map.mjs`, the levelDesign graph.
- Convert the `lift` rooms of library and akeley first.

**3. Shaped rooms inside the square lot (a): medium-large, but contained and rolled out room by room.**
- Add `RoomDef.shape?` (round, octagon, hexagon, cross, L, apse, wedge, or a `[u,v][]` polygon) and a pure `outlineOf(r)`. Keep the cell, `half`, `rect`, door middles and ground unchanged; fill between outline and lot, as corridors do now. The default stays the square.
- Add a third Part shape with an obox collider per edge, with solid backing. Then fix every `p.shape === 'box' ? … : cyl` ternary, **which would silently treat it as a cylinder**: wallFlush, candlePlan, gatePlan, trapPlan, siteMeshes `partGeometry`, wallJoins, hillParts, the ray audits.
- Generalise `roomWalls.wallOf` from 4 sides to N edge frames, keeping `u±/v±` as aliases. Replace `half` tests with `insideOutline`/`gapToOutline`.
- Bent and curved halls and spiral stairs: a lane polyline between door middles, with `along()` measured on it.
- Add a small waypoint graph (doors and bends as nodes) for foes' chase and return.

**4. Multi-cell footprints** (galleries, 2×3, L/T, 5×5 colossal halls): **large.** `size` becomes a cell list, `half` splits into halfU/halfV, and doors may sit on any boundary cell. This touches everything in section 4.

**5. Stacked storeys (b): highest risk, last.**
- `byCell` becomes `RoomLayout[]`. `roomAt(d,x,z,y?)` and `ground(x,z,y?)` return the highest floor ≤ y + a step. **Without y they return the first-laid room**, so existing callers keep today's answer.
- Must pass y: movement, drops, falls, camera:168, `under()`, room queries for player and lens, spawns, projectiles (:171), strikes, lock-on, perception, fogGates (:195,220), gateWalk, checkpoints (:47,68).
- Must gain y: `Place {x,z,yaw}` (`src/data/arena.ts:9`) for spawns and tomes, and an optional `at.y` in saves.
- Pitch: use 8 m (two 4 m flights). 7 m is the floor, given height 6 plus slabs.
- Never stack over a raised-vault boss hall (crowns 8.6–33 m) or an open-roofed room, nor under a pit or well (12 m chasm).
- `roofMap` needs a slice per storey, `mapSurvey` a sheet per storey; hills and house roofs must use only the topmost rooms.

Steps 1–3 give irregular rooms, real lifts and ladders, and more floors offset in plan, without touching the ground function's signature. My advice is to ship those first, and do step 5 only where a dungeon's story needs floors directly above each other (tower, castle, city).

## 10. Not verified

- Whether every E-interaction (signs, tomes, candles) checks height. `nearShut` in `shortcuts.ts` does (|dy| < 1.5), as does `strikes.ts:147,154`. Many others use `distXZ` and need an audit before storeys.
- 27 of the 101 `ROOM_AIR` keys are not `dungeon/room` ids. I assume they are boss ids; I did not check.
- Frame cost of added rooms was not measured.
