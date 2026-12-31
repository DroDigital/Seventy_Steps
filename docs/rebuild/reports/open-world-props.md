# Open-world props: what they are, how they are drawn, where a Tripo model goes in

Paths are under `/home/user/Seventy_Steps/`; `R/` = `src/render/`, `W/` = `src/world/`, `D/` = `src/data/`.
The counts come from running the real planner (`chunkContent` over all 20 realms), not from the docs. Nothing was seen on screen: no server or tests were run.
**Total: 53,839 props** (48,864 plan, 3,999 coast, 976 on the dungeon hills). 20,784 of them are out of scope: tree 12,006, bush 6,566, pine 1,643, house 551, steeple 18. **33,055 are left to deal with.**

## 1. Types
- `D/regions.ts:11-17` holds `PROP_KINDS` / `PropKind` (26 kinds).
- `W/props.ts:26` is `interface Prop { kind,x,y,z,w,d,h,yaw,seed, …, set?: SetLook }`. `w`/`d` are half extents; for round kinds `w` is the radius.
- `W/props.ts:60` is `SetLook { id, scale?, tint?, round?, walk?, hung?, lit?, glow?, wax?, whole?, boxed?, wallSpan?, … }`.
- **Form is not data on the prop.** The renderer draws it: `formOf(lookOf(region)[…], createRng(p.seed*31+7)(), fallback)` (`R/propShapes.ts:223`). The weights per realm are in `D/propLooks.ts:83-102`.
- Sizes of `kind:'set'` ids come from one of two places:
  - `MODEL_INFO` (`D/models/index.ts`): baked packs, face colour only.
  - `SET_KITS` (`D/setKits.ts`, including `D/sceneKits.ts` and `D/lore/kits*.ts`): built in code.

## 2. Plain kinds
Nothing breaks except `fence`. Triangles are for one sample per form.

| kind | n | builder | forms (n) | size (m) | main realms | collider |
|---|---|---|---|---|---|---|
| rock | 12226 | `R/rockForms.ts:182 rockOf` | boulder 2142, shard 2104, columns 1638, strata 1495, cluster 1139, crystal 1017, porous 753, split 705, hoodoo 573, stalagmite 530, orb 130 (126-896 tris) | r .35-3.08, h .27-2.94 | all; mountains 1618, pnakotus 1157, rlyeh 1030, dreamlands 1011 | cylinder .8w; low if h ≤ .82 |
| monolith | 4807 | `R/stoneForms.ts:92` | slab 3209, skew 1374, menhir 224 (28-192) | .5-.9 × .35-.5, h 3-6 | beyond 1309, spheres 1195, yuggoth 873 | box |
| pillar | 2454 | `R/stoneForms.ts:67` | round 642, drums 635, square 602, twisted 575 (55-372) | r .5-.75, h 3-7 | rlyeh 555, kn_yan 446, pale_lattice 291 | cylinder |
| stump | 1891 | `R/shrubForms.ts:171` | cut 757, broken 678, hollow 371, fungal 85 | r .3-.5, h .4-.8 | dreamlands 673, innsmouth 204 | cylinder, low |
| ruin | 1819 | `R/ruinForms.ts:209` | slabs 627, colonnade 338, arch 323, wall 275, gable 170, chimney 86 (336-907) | half-length .83-4.98, h 1-3 | rlyeh 343, dreamlands 275, kn_yan 274 | ONE box, even for an arch |
| log | 1137 | `R/shrubForms.ts:215` | plain 461, branched 422, rotten 254 | half-length 1.2-2.2, h .45 | dreamlands 391, innsmouth 226 | box, low |
| **fence** | 753 | `R/fieldForms.ts:168` | picket 203, broken 197, rail 180, wattle 173 (89-464) | half-length 1.67-2.9, h 1 | dreamlands 205, vermont 137, dunwich 111 | box; **all break** |
| grave | 522 | `R/stoneForms.ts:25` | round 185, shoulder 156, tablet 94, peak 87 | .35 × .12, h .8-1.2 | arkham 113, black_wood 91 | box |
| lamp | 416 | `R/propShapes.ts:132` + `streetLantern.ts:25` | one (660 tris) | r .12, h 3.4 | dreamlands 92, providence 79, arkham 74, innsmouth 71 | cylinder .18; **light** `'lamp'` at the wick; traders stand at them |
| wall | 317 | `R/fieldForms.ts:86` | drystone 101, tumbled 88, slab 70, mortared 58 (140-933) | half-length 2.25-5.49, h .8-2.6 | dunwich 50, vermont 44, rlyeh 41 | box |
| obelisk | 200 | `R/propShapes.ts:71` | 28% broken | r .3-.6, h 2.1-5 | piping_dark 59 | cylinder |
| cross | 163 | `R/propShapes.ts:64` | half stone, half wood | h 1.1-1.6 | arkham 31, innsmouth 30 | cylinder .18; does NOT break (set `cross_wood` does) |
| firepit | 66 | `R/propShapes.ts:148` | one (880) | r .7, h .3 | 2-6 per realm | none; **light** `'fire'` at [0,.6,0] |
| altar | 39 | `R/propShapes.ts:163` | one | 1.2 × .7, h 1 | stone circles, 14 realms | box |

Landmarks, all in `R/landmarkShapes.ts`:

| kind | n | line | h (m) | realms |
|---|---|---|---|---|
| spire | 25 | :39 | 8-26 | rlyeh |
| tower | 59 | :73 | 8-35 | yuggoth 36, piping_dark 23 |
| cone | 45 | :113 | 6.7-19.3 | mountains, cloud_summit, court_centre |
| pyramid | 43 | :157 | 4.4-11 | pale_lattice, kn_yan |
| block | 47 | :201 | 2.2-7 | pnakotus 27, court_centre 18 |
| globe | 130 | :238 | hangs at 3.4-10.9 | spheres 98, beyond 32; glows, no collider |

`cone` and `block` have several solids.

## 3. `kind:'set'`: 5,896 pieces, 378 ids
B = breaks, L = lit in places, w = walked over (no collider).

**Built in code**
- **Monuments and harbour, `work_*` / `house_*`** (1,443 pieces, 37 ids; `R/workShapesWalls/Towers/Figures/Colossi.ts`, `R/pierShapes.ts`): work_wall 583, column 242, pile 122, lintel 89w, drum 71, pier 45w, stair 37w, mole 30w, arch 28w, gable 21w, skiff 19, house_tower_round 19, colossus 18 (11k tris), roof 14w, dome 13w, house_crystal 13, wheel 10, and the rest ≤ 7 (clock, floor, star, galley, lighthouse, gallows, belfry, twist, frame, bell, horn, sails …).
- **Scene pieces `sc_*`** (1,309, 67 ids; `R/scenes/*.ts`, sizes in `D/sceneKits.ts`): **sc_light 329 has no mesh, only a light: skip it.** bank 138w, candles 84w, dream_lamp 74, bone_drift 62w, boards 58w, prints 58w, dancer 47, ivy 45w, fused 35w, cat 33w, mummy 29, brain 28, reeds 27w, monolith 27, slab 14, facet 14, bubbles 12, net_rack 11, cylinder_shelf 10, dais 10, the rest ≤ 9. They are bespoke to a tale and already 1-34k tris.
- **Older and lore kits** (677, 82 ids; `R/setShapes*.ts`, `R/lore/shapes*.ts`): hexped 63, skull_pole 58, swp_lantern 57Lw, banner 35, pipes 33, lb_sheets 31w, nk_fungus 27, slab 26, wa_cur_brazier 25, trilith 24, totem 23, horn_tree 22, shn_fungi 19w, sphinx 16, pylon 14L, lb_ooze 13w, wa_sen_embers 13w, bookpile 11w, hnd_grave 11, lb_gnarled_tree 11, the rest ≤ 9.

**Baked face-colour models** (2,467 pieces; `R/modelKit.ts`). These look most generic, so they are the best first targets.

| family | ids (n) |
|---|---|
| containers, furniture | fh_crate 39B, urn 18B, ms_barrel 18 (does **not** break), barrel 16B, bench 16B, tp_vase_3 14B, tp_vase_2 4B, crate 13B, fh_trunk 9B, coffin 8B, mg_jar 8, bedroll 8, ms_pallet 6, fh_table 5B, rn_barrel 3B, kf_barrels 3B, gy_coffin_lid 3B, lb_round 3B, ph_bottle 3B, fh_shelf 2B, lb_retort 1B, lb_reagent 1B |
| graveyard | gy_stone_4 52, gy_grave 33, gy_stone_7 26, grave_broken 24, grave_round 20, iron_fence 18, gy_stone_1 16, cross_wood 14B, grave_cross 14, grave_wide 13, iron_fence_broken 10, bowl 10, gy_wall 8, gy_rail 8, altar_stone 5 |
| lights | px_brazier 119L, lightpost 14L, lantern 11L, wk_candelabrum 2L |
| stones, rubble | nt_stone_flat 130, st_rock_1/3/5 105/84/80, tp_rubble_2/1 70/36, nt_menhir_a-d 47, rn_bricks 45, px_shard 36, px_fang_big 33, rock_tall 28, pd_debris 27, rocks_sand_a/b 28, px_obelisk_s 20, rocks_tall 13 |
| bones | bn_ribcage 62, bn_leg 47, bn_spine 32, bn_pile_skull 18, bn_skull_pyramid 8 |
| yard, harbour, camp | hedge 72, ms_rail 62, px_bollard 59, ms_pole 36, rh_plank 28, ms_barricade 27, fh_beam_lean 17, ms_rail_post 15, hay_bale 14, px_anchor 13, fh_wall 12, fish 10, cart 9, rowboat 9 (code), rn_cart 6, wk_well 5, tent 4, signpost 4, fountain 4 |
| ruins, statues, columns | tr_pillar* 27, hs_col_mid 26, statue_column 23, pd_pillar_broken 16, rn_arch_goth 15, pd_pillar_fallen 14, tr_statue_* 10, rn_wall_broken 9, statue_obelisk 7 |
| other | gt_dead_* 32 (dead trees, so out of scope), mushroom_tall 15, nt_stump 14, yh_coral_* 46, wk_egg 10, ay_console 8, ph_mirror 8, sh_altar 7, wf_flute 7; about 50 more ids at 1-6 |

**Who places the sets:** scenes 2,621, monuments 2,407, boss courts' marks 336, harbours 151; the remainder is on the coast, the hills and one POI.
**Order of the planner** (`W/regionPlan.ts buildPlan`): `townPlan`/`civics` → field walls → `thickets` → `features` → `planFill` → `piers` → `arenaWay` → `monumentPlan` → `scenePlan` → `poiPlan` → tidying → `traderPlan` → `shutInPlan`. Added outside the plan: `coastPlan`, `hillOutside`.

**Not `Prop`s, each with its own renderer (not counted):**
- Elder Sign shrines: `R/signMeshes.ts`.
- Portals: `R/gateFrame*.ts`. Tomes: `R/tomeStand.ts`.
- Chests and pickups: `R/groundPickups.ts`, `lootCasket.ts`, `lootSupplies.ts`, `lootVial.ts`.
- NPC gear: `R/npcFurniture.ts`, `npcBaggage.ts`, `npcProps.ts`.
- Shortcut doors: `R/shortcutViews.ts`. Barrow fronts: `R/hillWorks.ts`.
- Pebbles and litter: `R/groundCover.ts`, `baseCover.ts`, `coverPieces.ts`, `strandCover.ts`.

## 4. Data to mesh
1. `chunkContent(cx,cz)` → the chunk job at `R/worldScene.ts:148` → **`propJob`** (`R/propMeshes.ts:182`, sliced, `BUDGET` 8).
2. `propPieces(p, tint, region)` (`R/propShapes.ts:223`) returns `Piece[] {mat, geo?, light?, at?, …}` in the prop's own frame: feet at the origin, +z front.
3. `matOf` (:57) lays UVs at true size with `layTrue` for the `BUILT` materials and swaps stone for the realm's stone.
4. `placed` (:161) bakes foot shading and damp into vertex colour, turns and moves the piece. Then `settleOnLand` (:213).
5. **`mergeGeometries` makes one mesh per material per batch per 64 m chunk (:274). Nothing is instanced and there are no groups.** The batches are `groups`, `walls` (no vertex snap or near fade), `laid`, `movers`. One merged shadow mesh is added (:294).

The same two functions also draw the hill outsides and the boss-room and arena decor (`R/siteMeshes.ts:605, 613, 637`), so **one swap in `propPieces` / `setPieces` reaches those too**.

**Props have no LOD and no distance thinning.** 5×5 chunks are loaded and up to 7×7 kept (`D/tuning.ts` `WORLD`). In-scope props in one 5×5 window: median 257 (hub) to 898 (rlyeh), **worst 1,049**. Summing distinct forms chunk by chunk gives 125-270 typical, 307 worst, so one material per model would mean about that many extra draws. Put models on shared atlas pages by family. As an illustration, 1,000 props at 5k tris is 5M, doubled by the shadow mesh.

## 5. Where the swap goes
1. **Lookup.** Copy the precedent in `propPieces`, `case 'tree'` (:228): `floraProp(...) ?? treeOf(...)`, a synchronous library lookup with the code form as fallback. Do the same per kind and form. For set ids, do it at the top of `setPieces` (`R/setShapes.ts:85`), before `MODEL_INFO` (:88) and `KITS` (:102). Keep `modelLantern` (:91, `LANTERN_MODELS`), the `lit`/`glow`/`wax` lights and `wallSpan`.
2. **Loading.** Add an entry to `FILES` in `R/assets.ts:17`. Existing textured loaders are `R/lanternModel.ts` (`public/lantern/lantern.s7m`) and `R/mountModels.ts` with `parseModel` (`R/models/modelFormat.ts:84`, pages and LODs). `modelKit` packs cannot carry UVs or textures.
3. **Material.** Add a `Mat` key per atlas page (`R/propMeshes.ts:49-50`, `OPTIONS` :74). Put it in `CASTS`, optionally in `MOSSY`, **never in `BUILT`** (`layTrue` would destroy the atlas UVs). `createWorldMaterial` (`R/worldMaterial.ts:322`) only knows procedural, nearest-filtered textures, so it needs a file-page option:
   - own `uMap`, linear with mipmaps; no pattern offset, no relief slot, `vary` 0;
   - `vertexSnap: false`, and explicit `coat`, `grime` and gloss, because `coatable()` (:221) refuses it by default.
4. **Shader** (`R/shaders/world.ts`). Add a define beside `CREATURE_MODEL` that samples plainly (about :718) and skips `affineUv` (:542, :649), the UV wobble; with vertex snap, that is the retro distortion. **Snow, sand and brine coat (:973-985), grime and moss (:969) and wetness act later, by world position and normal, so they work unchanged on a textured page.**
5. **Attributes.** Every geometry in a bucket needs the same set (position, normal, uv, color), or the merge returns null. Set colour to white × shade.

**Colliders** (`W/props.ts:164, 219, 269`) come from `w/d/h/id`, never from the mesh. Keep those, fit the model to the box, and planning, colliders and saves are untouched. In the open world a set is ONE solid unless `set.boxed` (scene pieces). So an arch cannot be walked through today, whatever model it wears.

**Settling** (`R/propSettle.ts:21`)
- Rigid kinds have their foot vertices (within 2 cm) dropped to the land, and `layFurther` (:73, :85) rewrites those UVs, which on an atlas samples a neighbouring island. Give the model a buried skirt, or skip `layFurther` for the new material.
- wall, fence and log are draped vertex by vertex: they need cuts along their length.
- **Sets are never settled**, only sunk by `propDrop` (≤ 0.15 m or 12% of height).

## 6. Breaking: 928 things
753 are fences and 175 are sets. Two crates and three tables stay whole because something unbreakable stands on them.

- `D/breakables.ts:44 BREAK_FORMS`, `:61 FORM_OF` (id → form); `W/breakables.ts:42 formOf`.
- The save key is `what@x,z,y` (`:37`): **keep ids and positions, change only the picture.**
- `markThings` stores each prop's index range in the merged mesh and `hideThing` collapses it (`R/breaks/drawnThings.ts:25, 69`). **Instancing would break this.**
- `comeApart` (`R/breaks/comeApart.ts`) cuts the drawn triangles, UVs included, and the pieces use the same material, so textures survive.

Traps:
- Matter is read from the material **name**: `WOOD = /^(wood|trim|bark|polishedWood)/` (:31). Name pages `wood:…`, `metal:…`, `glassware:…`.
- Fences, crosses, tables and benches split by **connected components**. A one-shell Tripo mesh is one component, so it only snaps where struck. Export Tripo's parts as unwelded components.
- Crates, trunks and coffins are recut by planes from the outer skin, and casks into staves, only if a component `isBody` (over 55% of the size on two axes). Hoops are found by `hoopOf` and must be separate, non-wood parts.
- `MADE` holds per-id exceptions (`crate` posts, `kf_barrels` racked).
- To use Tripo's parts directly, branch early in `comeApart` and return `Piece[]` (parts, hulls, matter).
- `components` matches corners to half a millimetre: quantise parts more finely than that.

## 7. Keep in step
- **Code:** `R/audio/struckSurface.ts` (every set sounds as stone), `D/burns.ts BURNING_MODELS`, `W/lanternModels.ts`, `R/streetLantern.ts` with `lampPostRadius` (`R/propShapes.ts:124`), `R/perches.ts` (critters sit on the drawn mesh), `W/walkOver.ts` (reads words in the **id**: slab, rubble, stair …, so never rename ids), `src/editor/editorKinds.ts`, `CREDITS.md`, and the demo asset rules under `tools/demo`.
- **`D/breakableStock.ts`** is generated: run `tools/break_stock.mjs` again if sizes change.
- **Tests likely to bite:** propLooks (reach < max(w,d)·2.2+2.6, height < h·2.4+1.5, rock tops ≤ h+.15, `color` attribute required), propForms, propSettle, propMends, breakPieces, breakables, modelSolids, modelTwins, lanternModels, webModels.

## 8. Suggested order by effect
1. About 38 forms (rock 11, monolith 3, pillar 4, stump 4, ruin 6, log 3, wall 4, plus cross, obelisk and firepit) cover about 25,000 props. They need strong decimation, LODs and per-realm tint.
2. Lamp, fence, graves and the baked containers, graveyard and yard ids: closest to the player, and the breakables.
3. `work_wall` and `work_column` are modular and sized per placement (825 pieces). A fixed model would stretch, so keep them in code with better textures, or tile Tripo modules.
4. `sc_*` and the lore kits: one by one, only where Tripo's version wins side by side.

No static Tripo prop exists in the repo yet, only creatures, mounts and people.