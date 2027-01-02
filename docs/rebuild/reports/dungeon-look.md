# How dungeon rooms and boss halls look

**How I counted.** I ran the game's own layout and dressing code in Node, bundled outside the repo at `$S/hallstats/` (`run.mjs`, `run2.mjs`, output in `stats.txt`, `s2.txt`). I took no pictures: "empty" below is read from data, not seen.

**Totals:** 28 dungeons, 395 rooms, 28 boss halls (the library and slumber have none; curwen and ulthar_kadath have two each).

## 1. Nothing in dungeon rooms or halls carries its own texture

Everything solid is vertex colour multiplied by a shared procedural texture.

| Layer | Made in | Colliders | Count placed |
|---|---|---|---|
| Kit walls, floors, stairs | `world/dungeonParts.ts`, `dungeonWalls.ts` (boxes and cylinders), drawn by `render/siteMeshes.ts` | yes | – |
| Pillars, 20 forms | code, `render/pillarForms.ts` `FORMS` | plain cylinder, radius 0.55 (hall) or 0.9 (48 m hall) | 487 |
| Wall furniture, 24 `WallItem`s | code, `kitItems.ts` (11) and `loreItems.ts` (13), via `dungeonFurniture.ts` `place()` | **none**: "nothing it makes is solid" | 485 |
| Set pieces ("props") | baked pack models or code shapes | yes | 857, of 208 kinds |
| Boss-hall walls, roof and far piece | code, `hallWalls.ts` `DECO`, `hallRoof.ts` `THINGS`, `farPiece` | none | up to 6 slots a wall |
| One-room builders | code, `render/lore/*.ts`, keyed 'dungeon/room' in `ROOM_OWN` (`render/lore/index.ts`), 341 rooms | none ("Nothing here has a collider") | 341 of 395 rooms |
| Niche things, litter, friezes, ceilings | `data/nicheThings.ts`, `dungeonGreeble.ts`, `dungeonFriezes.ts`, `dungeonRoofs.ts` | none | – |

**Baked models** (`MODEL_INFO`, 342 ids, merged in `data/models/index.ts`):
- They are base64 text: one class byte and **one RGB colour per face**, no UVs, no texture.
- `render/modelKit.ts` `modelPiecesOf(look, stone)` keeps mostly the light and dark of that colour, laid over the colour of its class, unless the put sets `keep`. It then invents planar UVs (x/2, y/2, z/2).
- 108 of these ids stand in dungeons: 12 to 3,000 triangles, median 232.

**Set kits built in code** (`SET_KITS`, 242 ids, `data/setKits.ts` + `data/lore/kits*.ts` + `sceneKits.ts`):
- 89 stand in dungeons; `LORE_SHAPES` and `setShapes*.ts` draw them.
- The remaining 11 of the 208 kinds are plain `Prop.kind`s from `arenaDecor.ts`.

**There is no path today for a textured prop.** `propMeshes.ts` `OPTIONS: Record<PropMat, WorldMaterialOptions>` maps each material to a world texture and merges props per material. The existing precedents for own-texture assets are `.s7m` files:
- creatures: `render/models/modelBatch.ts` `pageTexture`. `MODELS.filter` defaults to `'nearest'` (`modelSwitch.ts`).
- people: `figureModels.ts`, nearest.
- the lantern: `lanternModel.ts:55`, **linear with mipmaps**. This is the one to copy for "not degraded".

## 2. Wall furniture

Lists per dungeon are in `data/dungeonLooks.ts` `DUNGEON_LOOKS[id].items`; fallbacks are `dungeonFurniture.ts` `ITEMS` by kit. It stands only in ordinary halls: `hall()` in `dungeonDressing.ts` returns early on `r.def.boss`.

| Item | n | Where (count) | Breaks |
|---|---|---|---|
| stele | 83 | slumber 24, ulthar_kadath 15, risen_rlyeh 12, tsath 10, elder_city 7, sentinel_hill 6, others ≤3 | no |
| bones | 50 | witch_house 19, hound 13, sentinel 7, whateley 6, yhanthlei 4, library 1 | no |
| crate (a group of 1–3) | 46 | waite 9, witch 8, deserted 6, shunned 5, akeley, red_hook, rue 4, old_man 3, munoz 2, whateley 1 | **yes** |
| rubble | 45 | slumber 19, akeley 9, sentinel 7, waite 4, elder 3, others | no |
| barrel | 42 | deserted 12, witch 10, old_man 5, alchemist 4, akeley, waite 3, munoz, red_hook 2, whateley 1 | **yes** |
| statue | 35 | ulthar 13, tsath 9, starry 6, slumber 5, sculptor 2 | no |
| growth | 28 | migo 18, slumber 10 | no |
| idol | 22 | tsath 11, ulthar 11 | no |
| slab | 20 | risen_rlyeh | no |
| coral | 19 | rlyeh 13, yhanthlei 6 | no |
| coffin | 18 | outsider 7, alchemist 3, hound 3, curwen 2, starry 2, library 1 | wooden variant only (6) |
| shelves | 16 | shunned 5, deserted 3, waite 3, munoz 2, others 1 | no |
| chains 13, roots 12, apparatus 11, cylinders 9, lectern 5, bust 4, pew 2, nets 2, pipes 1, ossuary 1, specimens 1 | | curwen; slumber/shunned; migo; migo; starry; sculptor; … | no |

Traps:
- An item may stand at most `DEPTH` = 1.1 m off its wall.
- Each item varies by the room's random stream. Drawing a different number of `rng()` values reshuffles the rest of the room.
- `RoomLedger.meets()` rejects overlaps, and geometry is tested before it is kept.

## 3. Set pieces

**Machinery:**
- Boss halls: `HALL_SETS` (27, keyed by first boss) in `data/hallSetsEarth.ts`, `hallSetsLairs.ts`, `hallSetsFar.ts`.
- Ordinary rooms: `ROOM_SETS` (38, 'dungeon/room') in `data/roomSets.ts`.
- Written as `put(id, at|ring|scatter|wall(...), opts)`, placed by `world/hallSet.ts` `setProps` → `world/arenaSet.ts`.
- Called from `world/roomFurnish.ts:90-96`, which also adds the older style heart and two `firepit`s (`arenaDecor.ts` `roomProps`). Those are generic, and 13 dungeons still have them.

| Group | Ids (count) | Origin |
|---|---|---|
| Books | bookcase 72, bookcase_low 25, bookshelf 18, bookpile 16 | code |
| Generic heart and fire | firepit 28, altar 9, block 3, pillar 3, monolith 2, one each of cross, stump, rock, cone, pyramid, obelisk | code props |
| Vessels | urn 25, ph_bottle 22, bowl 14, chalice 7, lb_retort 5, lb_round 4, lb_florence 4, lb_reagent 3 | baked |
| Containers | barrel 12, crate 11, coffin 11, chest 10, kf_barrels 4, fh_crate 3, rn_barrel 2 | baked |
| Columns and stone | column 17, kf_column 10, ca_column 4, statue_column 4, statue_head 3, sw_pipe_big 4 | baked |
| Joinery | rh_plank 18, rh_boarded_window 16, rh_shutter 14, rh_boarded_door 8, rh_door 3, fh_shelf 7, bench 9 | baked |
| Growth and wet | lily 17, ph_roots 12, mu_bracket 12, mu_reishi 8, mu_oyster 7, mu_morel 3, fish 5, yh_coral 3 | baked |
| Bespoke lore, code | ec_slab 19, ar_case 18, petrified 17, wa_kez_lamp 10, bones_laid 8, wa_sen_pillar 7, ak_shelf 7, lb_ooze 7, lb_sheets 7, lb_folios 6, mun_pipes 5, sw_image 4, sw_chair 4, ar_trap 4, nk_fungus 4, pipes 4, vent 4 | code |
| One-offs, code | mun_engine/coil/bath/desk/boiler, alc_athanor/table, out_arch, hnd_stone/daemon/case, swp_breach/slab/telephone, lb_pen, lb_gold_pedestal, lb_hypnos_head, sw_organ/pulpit/altar, wa_cur_altar, trapdoor, tyog, priest 2, sphinx 2, cleft, … | code |
| One-offs, baked | al_still, uv_armillary, uv_hourglass 2, og_gramophone, sh_altar, rl_priest, mg_case 4, mg_jar, pw_wheel 4, ph_mirror 3, ph_compressor, ba_bust 2, cu_curtains 14, ss_brazier 2, cannon, rowboat, … | baked |

`stats.txt` has every id with its count per dungeon.

- Named in a set but never placed (no clear floor): `ar_lectern`, `hnd_grave`, `lb_music_rack`, `ec_table`.
- **Prefix trap:** `lb_*` is both a baked pack (p46) and lairsB's code kits. `sw_*` is both baked sewers (p43) and Starry Wisdom's code pieces.

## 4. What breaks

**Set pieces: 124 placed.** `FORM_OF` in `data/breakables.ts` lists 25 model ids, turned into a form by `world/breakables.ts` `formOf(p)`. A piece with `whole`, `lit`, `glow`, `wax`, `standsFor` or `plays` never breaks.

**Wall stock: 213 things (119 crates, 88 casks, 6 coffins) in 14 dungeons.**
- `data/breakableStock.ts` is **generated** by `node tools/break_stock.mjs --write` from `thing()` marks in `kitItems.ts:66`. Tuple: `[form, x, y, z, yaw, hx, hz, h]`.
- Re-run it after any layout or furniture change; `tests/breakableStock.test.ts` fails otherwise.
- `breakKey` is the position, so moved things get new save keys.

**How they come apart.** `render/breaks/comeApart.ts` rebuilds staves, boards and shards from the drawn triangles, sorted by form. A single fused Tripo mesh has no such components, so Tripo's split parts have to feed the `Piece[]` contract there (`{parts, hulls, matter, stays}`).

**Not breakable today:** chest, bookcases, bookpiles, chalice, bowl, statues, columns, `lb_stand`, all other wall items.

## 5. How a hall's size is set

`DUNGEON` (`data/tuning.ts:327`): `cell: 16`, `wall: 1`, `height: 6`, `door: 3.2`, `lintel: 3.4`, `lane: 4`, `stairLane: 6`, `chasm: 12`, `relief: 0.18`.

- `RoomLayout.size` is typed `1 | 3`: rooms are 16 × 16 m or 48 × 48 m squares, nothing between (`dungeonKit.ts`). 27 boss halls are 48 m; `curwen_catacombs/pits` is 16 m.
- Pillars run `y0: L, y1: L + H - 0.6` = 5.4 m (`dungeonParts.ts`).
- The ceiling slab is at `floorRange(r)[1] + DUNGEON.height`, `solid: true` ("the lens stays under it").
- **19 halls already have a raised roof** (`data/hallVaults.ts`, 2026-12-25, `render/vaults/`), with crowns from 8.6 m (shunned) to 33 m (steeple).
  - It is **only a picture**: the 6 m slab stays as an invisible `vaulted` collider, so neither camera nor player gets up there.
  - `vaultView.ts` shows it only while the lens is inside a roofed room.
- Nine halls are open to the sky: sentinel_hill, yhanthlei, elder_city, tsath, leng, kadath, mu, migo, void. Their walls are 6 m, drawn broken (`finish: 'ruin'`, 2.8 m at least).

## 6. Textures

- 256 × 256 texels over 4 m = 64 texels a metre (`GROUND_SIZE`, `render/groundPaint.ts:13`), generated in code (`textureBuilt.ts`, `texturePlaces.ts`).
- Still 128: hide, water, cloth, bark and the two library floor pieces (`COARSE`, `textures.ts`).
- Relief atlas: still **128** layers (`reliefAtlas.ts`, `TEXTURE_SIZE`).
- Colour maps: `NearestFilter` / `NearestMipmapNearestFilter` (`worldMaterial.ts:264`).
- World shader: affine warp (`shaders/world.ts:542`). `post.ts` then quantises the palette with 4×4 Bayer dither.
- Wall and floor per dungeon: `data/kits.ts` `KITS`, overridden by `data/dungeonSkins.ts`. Tint: `dungeonLooks.ts`.
- `docs/SURFACE_MAPS.md` is stale: it says 128 px and PSX patterns, and `data/psxDetail.ts` no longer exists.

## 7. What limits how monumental a hall is

1. One global `DUNGEON.height`. Every fixed height follows it: `roomOwn.ts` `top`, `hallRoof.ts` (`LOWEST` 3.5), the friezes' `BAND` 4.2–4.9, pillars, `LINK`.
2. The solid slab at 6 m, even under a 33 m spire.
3. Tests: `tests/hallSets.test.ts:50` and `roomSets.test.ts:36` demand `p.h <= DUNGEON.height - 1`, so **no set piece over 5 m**. `hallLore.test.ts:85` keeps lore geometry under 6.05 m in roofed halls. Style hearts are not held to it (obelisk 8.7 m, umr's pillar 11.4 m).
4. `SET_RULES.inner: 0.78` (`arenaSet.ts`): nothing solid within 78% of the radius unless `heart: true`. Hence bare middles by design; ordinary rooms use `ROOM_INNER` 0.5. Also a 2.5 m gap between pieces and a 2.6 m lane.
5. One storey: one room per grid cell, no balconies, galleries or walkable upper level inside a hall.
6. Doors are 3.2 × 3.4 m everywhere: no portal announces a hall.
7. Every hall is a square. Only `cornersOf` (small halls' cross plan) and `baysOf` vary it, with axis-aligned boxes.
8. Outside:
   - Windows exist but look onto nothing. Vault `panes` are coloured glass; `roomWindows.ts` puts moonlit windows in house-kit rooms.
   - Real scenery past the walls exists only for open dungeons: `deepSkyline.ts` `crown()` and `beyond()` (tsath, kadath, rlyeh, void, yuggoth), and towers in `roomsElderCity.ts:85`.
   - It is unreachable and has no colliders.

## 8. Emptiest boss halls

Pieces and share of the 48 × 48 m floor they cover. **No foe stands in any boss hall except leng (1)**, and nearly all are single-door dead ends (doors: leng 3, shunned 2, curwen pits 2, the rest 1).

| Hall | Pieces | Cover | Note |
|---|---|---|---|
| akeley/study | 15 | 0.5% | a 48 m "farmhouse study"; tallest piece 3.1 m |
| ultimate_void/ultimate | 9 | 0.8% | 6 columns, 1 ring; its picture is all beyond the wall |
| starry_wisdom/steeple | 11 | 1.0% | only 5 of its 7 lore pillars survive placement; 33 m roof over a bare floor |
| ulthar_kadath/leng | 16 | 1.0% | prayer wheels and thin columns |
| risen_rlyeh/mu | 19 | 1.0% | 17 are 1.1 m petrified men |
| outsider_crypt/mirror | 13 | 1.1% | a castle ballroom with 4 loose columns and 2 feasts |
| old_man_house/bottles | 36 | 1.1% | 14 are bottles |
| waite_house/study | 14 | 1.2% | set is benches, a telescope, a mirror |
| ulthar_kadath/kadath | 20 | 1.3% | the gods' castle, built of 4.2 m Kenney columns |
| witch_house/garret | 37 | 1.5% | tallest piece 2.0 m |
| rue_dauseil/garret | 25 | 1.6% | sheets and book piles |
| elder_city/abyss | 11 | 4.3% | only 4 of its 5 lore pillars stand |
| curwen_catacombs/pits | 0 | 0% | a boss room with no set at all |

Best filled: tsath/nkai 9.9%, shunned 9.8%, swamp_tomb 6.9%, red_hook 5.3%, whateley 5.0%.

- **Scale against lore:** house halls (akeley, waite, zann, witch, old_man) share the 48 m square with temples. They read empty because the room is too large for its tale, not only for lack of props.
- **No scenery beyond:** sentinel_hill/summit is open but stands only on its hill. For yhanthlei/temple (roof fallen, "under the sea") a grep of its builder found no surroundings. Check both in pictures.

## 9. Traps for the replacement

- `propColliders` reads `MODEL_INFO[id].solids`. An empty `solids: []` means "laid as walked through" (143 placed pieces), then filled from `solidsFill.ts`. New models need x0..z1, `round`, `solids` and `anchors`.
- Pieces that burn: `BURNING_MODELS`, `BURNING_ITEMS` and `FIRE` in `data/burns.ts` keep fires away. Register new wooden or paper ids.
- `standing.ts` `tellStanding` tells the sound engine which cask creaks. Keep the call.
- Baked class bytes drive glass, liquid, wax and the **working mirror** (`mirrorView.ts`). A textured replacement for jars, bottles, `ph_mirror` or `mg_case` must keep those surfaces as separate materials.
- `risen_rlyeh/mu` is drawn mostly by its own code (`render/yaddithGho/`). `dressRooms` skips it (`cryptOf(d)`), so its `HALL_LORE` entry is ignored.
- `tests/arenaSets.test.ts` requires every baked model to be stood by some set, so retired ids must leave the index too.
- Demo: only `library` and `witch_house` rooms ship (`roomsWakingA.ts`, `__DEMO__`).
