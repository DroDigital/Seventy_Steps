**ITEMS SURVEY.** Paths are under `/home/user/Seventy_Steps/`. Sizes are metres, W×H×D, measured by building each figure in node. No repo file was changed, no server started and no test suite run. A `~` before a tale means I inferred it from names or lines; the data does not state it.

## 0. State today
- **No item has a file-backed model.** Every find is code-made, vertex-coloured geometry.
- **Every menu picture is a live 3D render** of that geometry, or of a near copy, by a second small renderer (`src/render/showcase.ts`). No item uses a webp plate.
- **The HUD belt is SVG drawings** (`src/ui/beltArt.ts`: syringe, flask, cylinder, oil can). The loot feed uses font signs (`src/ui/lootFeed.ts:115` `SIGNS[LOOT_SIGN[id]]`).
- **The nearest file-backed precedent** is the investigator's lantern (`public/lantern/lantern.s7m`).

## 1. Counts
| Class | n | Data |
|---|---|---|
| Relics | 9 | `src/data/relics.ts` `RELICS` |
| Keepsakes | 11 | `src/data/keepsakes.ts`; names in `src/data/lang/keepsakes/en.ts`; placed by `keep:` in `src/data/pois{Waking,Beyond,Dream}.ts` |
| Weapons | 5 + revolver | `src/data/weapons.ts` `WEAPONS` |
| Quest things ("errands") | 12 | `src/data/errands.ts` `ERRANDS` {poi, name, found} |
| Foe loot | 18 | `src/data/foeLoot.ts` `LOOT_IDS` (`docs/MAP.md` says twelve: stale) |
| Wares | 14 | `src/data/wares.ts` `WARES`, `SHOPS`: morgan 11, curtis 2, dyer 3, wayside 10 |
| Lantern oils / salts | 6 / 3 | `src/data/lanternOils.ts`, `src/data/salts.ts` |
| Documents | 86 = 27 tomes + 59 notes | `src/data/documents*.ts` |
| Things menus can show (`ShowId`) | 56 = 32 curios (9 + 11 + 12), 5 weapons, 7 basics, 12 errands counted within the 32 | `src/render/showpieces.ts` |

There are no key items. The only physical quest goal is `fetch` (`src/data/quests.ts` 11-20).

**On the ground**, from `worldLayout().tomes`: 59 notes, 27 tomes, 63 ammo, 10 silver ammo, 44 caches, 3 shard caches, 11 Silver Vials, and one each of razor, axe and cutlass.

**From the 146 POIs:** 146 hoard chests (131 cache, 15 shardCache), 13 flask finds, 11 keepsakes, 12 errands and 6 oil vessels. The vessels are at hub_laboratory (olibanum), dunwich_old_plot (ghazi), providence_chapel (sanctuary), providence_festival (river), mountains_wrecked_camp (petrol) and dream_ib_shore (dothur).

**Relics never lie on the ground.** A horror's death grants one (`src/systems/relics.ts`, picked by name hash), so no relic belongs to a particular boss.

## 2. How a find gets its figure
1. `spawnTome` (`src/systems/insight.ts:223`) sets a model string: `errand:<id>`, `keepsake`, `vial`, `shardCache`, `cache`, `silverAmmo`, `ammo`, `flask`, `arm:<weapon>`, `note` or `tome`. Foe loot is `loot:<id>:<n>`.
2. `buildFigure(model: string): Figure` (`src/render/figures.ts:258`, table `BUILDERS` 253) builds it.
3. `src/render/actorViews.ts` draws it. The exceptions are tomes (`tomeViews.ts`), notes (`paperViews.ts`) and foe loot (`foeLootViews.ts`, pooled).
4. When it is taken, the event `Taken {model, at, yaw}` makes `src/render/lootTake.ts` **build the figure again** and draw it into the chest.

## 3. World pickups (`src/render/`)
| id | what | file:function | size whole / body | meshes, tris |
|---|---|---|---|---|
| cache | Echo casket, green | `lootCasket.ts cacheFigure` | 1.13×.75×1.13 / .67×.75×.75 (lid open) | 13, 1876 |
| shardCache | the same, magenta, shard above | `shardCacheFigure` | 1.13×.91×1.13 | 16, 1952 |
| ammo, silverAmmo | open cartridge box, 3 spilled | `lootSupplies.ts:34 ammoFigure(silver)` | .76×.27×.81 | 5, 1956 |
| flask | two bottles of lamp oil | `lootSupplies.ts:92 oilFigure` | .35×.27×.34 | 7, 944 |
| keepsake | **one brass-bound box for all eleven** | `lootKeepsake.ts:20 keepsakeFigure` | .95×1.00×.95 / .63×.25×.48 | 9, 1060 |
| vial | Silver Vial, hangs at .88 m | `lootVial.ts:70 vialFigure`; light in `vialViews.ts` | 1.01×1.19×1.01 | 21, 9482 |
| arm:axe, razor, rapier, cutlass | weapon on a sawhorse | `lootArms.ts:19 armRackFigure(geo, texture)` | ~.9-1.2×.6×.39 | 4, 1896-6096 |
| tome | lectern .62×1.22×.44, book .30×.42 at 1.5 m; all 27 alike | `tomeStand.ts:123 buildBook` | | 7 draws |
| note | burning leaf; all 59 of one kind, seeded | `paperKit.ts:31 makeSheet` | | |
| echo | dropped Echoes: a fallen lantern | `echoFigure.ts:42` | .93×.75×.93 | 6, 1092 |

## 4. Foe loot
All are built by `foeLootFigure(id: LootId, n = 3): Figure` (`src/render/foeLootFigures.ts:290`), scaled by `LOOT_SIZE` 1.35. Breakables and the six POI vessels give the same figures.

| id | tale | ground size |
|---|---|---|
| reagent | Herbert West | .42×.16×.18 |
| laudanum | period medicine | .36×.20×.20 |
| oil | none | .51×.23×.20 |
| rounds (1-5 cartridges) | none | .68×.08×.33 |
| copper, verdigris, potash (salts) | none stated | .46×.21×.46 |
| olibanum | Silver Key / Cool Air | .18×.17×.38 |
| petrol | Mountains of Madness | .23×.13×.33 |
| sanctuary | Haunter of the Dark | .42×.22×.18 |
| river | The Festival | .36×.27×.25 |
| ghazi | Dunwich Horror | .33×.23×.20 |
| dothur | Doom That Came to Sarnath | .40×.19×.16 |
| gold (armlet, coins) | Shadow over Innsmouth | .56×.26×.57 |
| ruby | Dream-Quest, black galleys | .22×.24×.24 |
| leaf (folds on a crease) | none stated | .40×.09×.57 |
| star_stone | the Old Ones | .45×.16×.42 |
| shard (hangs) | Haunter of the Dark | .36×.52×.20 |

The six oils come from `oilVessels.ts:351 oilVessel(id)`. The same vessels are poured in hand through `openVessel` (358) and `lanternPour.ts`, so **the stopper must come off**.

**The same thing has different forms.** Laudanum and reagent in menus are his in-hand props (`prop_laudanum`, `prop_syringe`), not the ground models. Oil in menus is `oilFigure`; dropped by a foe it is one bottle with a rag. One model for each would mend that.

## 5. Relics (built in `src/render/curios.ts`, table `RELICS` line 35; menus only)
| id | name | tale | size |
|---|---|---|---|
| starHook | Hook of the Star-Stone | ~Mountains / Innsmouth | .20×.32×.05 |
| blackCoin | Coin of the Black Pharaoh | ~Nyarlathotep | .21×.21×.03 |
| paleLamp | Lamp of the Pale Watcher | not stated | .13×.21×.13 |
| yellowSeal | Seal of the Yellow Sign | ~Chambers / Whisperer | .16×.23×.04 |
| saltCharm | Charm of Salt and Brine | ~Innsmouth | .15×.26×.15 |
| heartwood | Heartwood Reliquary | not stated | .20×.19×.09 |
| drownedLung | Lung of the Drowned | not stated | .18×.24×.09 |
| dreamKnot | Knot of the Dreamer | ~Dream Cycle | .19×.20×.09 |
| bloodAmber | Blood in Amber | not stated | .11×.18×.11 |

## 6. Keepsakes (menu form in `src/render/curios.ts`; ground form is the shared box)
| id | name | POI and tale | size |
|---|---|---|---|
| sextonBelt | Sexton's Cartridge Belt | arkham_ghoul_warren, Pickman's Model | .25×.07×.24 |
| oldGold | Whateley's Old Gold | dunwich_old_plot, Dunwich Horror | .20×.07×.18 |
| flaskCase | Refinery Flask-Case | innsmouth_refinery, Innsmouth | .19×.18×.14 |
| starryLens | Lens of the Starry Wisdom | providence_chapel, Haunter | .17×.29×.03 |
| fieldGlass | Akeley's Field Glass | vermont_cache, Whisperer | .19×.11×.14 |
| campBoots | Expedition Boots | mountains_wrecked_camp, Mountains | .18×.16×.17 |
| crawlWraps | Crawler's Wrappings | pnakotus_maze, Nameless City | .24×.07×.16 |
| tsathTally | Tally of Tsath | knyan_counting_house, The Mound | .12×.22×.03 |
| alertPouch | Johansen's Cartridge Pouch | rlyeh_landing, Call of Cthulhu | .14×.13×.09 |
| cylinderSling | Cylinder Sling | yuggoth_cylinder_vault, Whisperer | .14×.21×.11 |
| silverChain | Chain of the Silver Key | dream_leng_edge, Dream-Quest | .15×.24×.02 |

## 7. Errands
The thing is built by `errandForm(id, fine)` (`src/render/errandCurios.ts:670`; builder line per id below). On the ground `errandFigure(id)` (`errandFigures.ts:146`) adds a chalk ring, sign, 3 candles and motes, about .97×1.06-1.28×.96 in all. The exact description of each is its `found` line, `src/data/errands.ts` 14-25: use that as the prompt brief.

| id | name | POI, tale | builder | thing on the ground |
|---|---|---|---|---|
| ammonia | The Doctor's Ammonia | hub_theatre, ~Cool Air | 270 | .42×.48×.45 |
| counts_paper | The Old Count's Paper | hub_rotunda, ~The Alchemist | 308 | .26×.04×.22 |
| field_telephone | Carter's Field Telephone | arkham_hangmans_hill, ~Randolph Carter | 343 | .59×.36×.38 |
| merwins_lantern | Merwin's lantern | arkham_blasted_well, Colour Out of Space | 374 | .45×.37×.28 |
| jade_amulet | jade amulet | see `errands.ts`, ~The Hound | 411 | .25×.29×.25 |
| signed_leaf | signed leaf | arkham_meadow_hill, Witch House | 426 | .25×.14×.33 |
| easter_candle | Easter candle | providence_observatory, ~Haunter | 466 | .36×.72×.31 |
| vitriol | The Sixth Carboy | providence_pawtuxet, Charles Dexter Ward | 500 | .55×.64×.56 |
| marshs_canvas | Marsh's canvas | dunwich_round_stones, ~Medusa's Coil | 537 | .59×.26×.89 |
| wilburs_diary | Wilbur's diary | dunwich_covered_bridge, Dunwich Horror | 591 | .38×.06×.33 |
| marble_head | marble head, lettered ΥΠΝΟΣ | dream_leng_edge, ~Hypnos | 627 | .19×.32×.22 |
| green_idol | The Idol of Ib | dream_wamp_fen, ~Sarnath | 631 | .19×.19×.23 |

Jade, marble and idol are carved at runtime in a worker (`errandCarveAhead.ts`, 65-80k triangles). Files would replace that for them, but the flat stone under the errands is carved the same way.

## 8. Weapons
- `src/render/armsMeshes.ts` `ARMS` calls `partGeometry(['arm_axe'])` and so on, from `src/data/player/playerPack.ts` (baked by `tools/player/model_arms.py`).
- Lengths: cane 1.00 (parts `arm_cane`, `arm_cane_drawn`), axe 1.18, razor .33, cutlass .78, rapier 1.13, revolver .27.
- **Frame:** grip on the line (0, y, .02), business end −y, edge +z.
- The same geometry serves hand, rack and menu. `PLAYER_WEAPON_ENDS` (`src/data/player/playerIndex.ts`) feeds floor clearance (`weaponGround.ts`). Stowing (`weaponStow.ts`) and the swing's edge also depend on it. A Tripo weapon must be brought to this frame and length, or the ends regenerated.

## 9. Menu pictures
`src/ui/leafArt.ts` `item(id)` (turning) and `icon(id, dark, size = 46)` (cached still) → `showpiece(id: ShowId): Exhibit` (`showpieces.ts:174`, `build` 149) → `paint` (`showcase.ts:301`).
- Callers: `src/ui/` `shopMenu.ts`, `armsPage.ts`, `findCard.ts`, `signRelics.ts`, `signMenu.ts`, `journal.ts`, `pauseLedger.ts`, `fieldGuide.ts`.
- **Changing `build` changes every menu at once.** The no-WebGL fallback is SVG glyphs (`relicGlyphs.ts`, `keepsakeGlyphs.ts`, `weaponGlyphs.ts`).
- Merchants wear small tokens for limited-stock wares (`npcFigures.ts` `wareToken`), hidden when sold (`personLife.ts`).

## 10. How they are drawn
- **World:** `lootKit.ts:73` `put(f, parent, geo, mat: LootMat, emissive?)`. `LootMat` is wood, metal, cloth, stone, smooth, glow, glass or liquid, each a `createWorldMaterial` with a procedural texture.
- **Menus:** `showMaterial(map, matter, {glow, opacity, uv, gloss})` (`showcase.ts:192`).
- **Motion is by named groups** (`lootPose.ts` `NAMES`, `foeLootPose.ts`): `casket-lid`, `casket-lock`, `cache-light`, `cache-orbit`, `shard-stone`, `shard-chips`, `ammo-gleam`, `oil-drip`, `keep-lid`, `keep-seam`, `vial-*`, `arm-gleam`, `errand-alive`, `loot-lie`, `loot-shut`, `loot-open`, `loot-half-0/1`, `loot-bit-i`.
- **Glow lives outside the models:** `glints.ts`, `corpseLights.ts`, `vialViews.ts`, `createErrandGlow`, with hues in `src/data/lootTuning.ts` and `foeLootTuning.ts`. New models inherit it if their size and position match.

## 11. Where a file model goes in
1. **Loading:** add an entry to `FILES` in `src/render/assets.ts:17`. For "missing file keeps the code-made one", copy `mountModels.ts`. For static textured parts, copy `lanternModel.ts`. The HUD eyes (`src/render/instrument/eyeModels.ts`, `tools/eye/bake.py`) are already Tripo models with their own textures.
2. **Swap points:** `showpieces.build`, the `curios.ts` tables, `errandForm`, `oilVessel`, `foeLootFigure`, `keepsakeFigure`, `casket`, `armsMeshes.ARMS`. Swap the solid parts; keep glass, liquid, glow and the named groups in code.
3. **Missing piece:** `createWorldMaterial` takes only a procedural `TextureKind`, and those are nearest-filtered (`worldMaterial.ts:251`). There is no option for a file's texture.
   - The working precedent is `mountSkin` in `mountModels.ts`: it builds with `faced: true`, overwrites `uMap` with the colour page and `uMap2` with the form page (rgb lean, a gloss), sets `uUvScale` to 1,1, and defines `MOUNT_FORM` (`shaders/playerShade.ts`). That path is skinned (`figure: true`). A static one needs the same without the bones; I have not tried it.
   - `showcase.ts:218 onShow` copies only certain defines (line 232), and `MOUNT_FORM` is not in that list, so the menu renderer needs its own support for the form page.

**Parts that must stay separate (Tripo segment, or code):** casket body, lid and lock; keepsake box and lid; vial glass, arms, hoops and stopper; vessel stoppers; salts shut and open; armlet and coins; leaf halves; cartridge box and rounds; sword-cane stick and blade; book boards and leaves; the lantern errand's flame, the canvas's loose end.

**Models needed, about 60:** 9 relics, 11 keepsakes, 12 errands, 5 weapons + revolver, 6 vessels, reagent, laudanum, oil bottle, cartridge box, salts, star-stone, shard, armlet + coin, ruby, casket, keepsake box, Silver Vial, tome + lectern, sawhorse, flat stone. The largest visible gain is probably showing each keepsake itself on the ground in place of the one shared box.

## 12. Traps
1. **Disposal.** `actorViews.ts:138-145` disposes every geometry without `userData.lantern`; `lootTake.ts:65` disposes all but foe loot. Shared file geometry must be cloned or flagged, or the first pickup destroys it. Materials are disposed too, so shared textures must not be tied to a material's dispose, as the mount's are.
2. `lootTake.ts:132-133` writes `uGhost` and `uEmissive` and reads `userData.emissive` on every entry of `f.materials`. A new material needs all three.
3. The tests require a `color` attribute on every mesh. Glass and liquid need their own meshes, renderOrder 1 and 2.
4. The figure in `lootTake` is posed like the ground copy, so the group names must match.
5. Icon stills are cached by id and size. A model that arrives late leaves the old picture, so load before the menu.
6. **Author's words** (`docs/DECISIONS.md`): the vial's "fancy new model and floating animation" (~8458); "make the new loot more visible" (~8787); lights "dithered and more subtle" (2026-12-29); notes are "animated floating and flowing burning paper". Keep caskets green, shard caches magenta, keepsakes warm. Tripo models keep Tripo's own textures, not baked and not painted over.
7. **Demo.** `demoShip` in `tools/demo/assets.ts` lists every file shipped, so `public/items/` needs an entry there, without what the demo lacks. Add credits beside the assets, and lines in `docs/MAP.md` and `docs/ASSETS.md`.
8. **Saves** keep finds by name. Change looks, never ids or names.

## 13. Tests
- `tests/groundPickups.test.ts` covers casket, ammo, flask, keepsake, vial, 4 arms and 12 errands: more than 3 meshes, `color`, lowest point within −.03 to .02 (vial .07), height under 1.5, breadth under 1.4, lid open and light visible from above (raycast), `shard-stone` only on shardCache, pose a pure function of time.
- `tests/foeLootFigures.test.ts` covers all 18: more than 1 mesh, `color`, **two builds share the same geometry objects**, resting height under .45×1.35, breadth .15-.6×1.35, n cartridges = n `loot-bit-`, no jumps between frames.
- Also: `foeLootViews`, `keptVials`, `errandCarve`, `keepsakes`, `relics`, `lootFeed`, `shopMenu`, `weaponGround`, `tomeBook`, `paperViews`, `playerArms`, `lanternDrive` (shut against open vessel), `demo/lantern` (each vessel more than 1 part), and `showcaseWebGL` (axe, vial and oil fill over 2% of their picture).
- Unless a test loads the files itself, a file-with-fallback design leaves these checking the old code-made forms. Add tests that parse the shipped files and run the same bounds on them.
- Photograph with `tools/loot_shots.mjs`, `vial_shots.mjs`, `menu_shots.mjs`, `foe_loot.mjs` and `hud_shots.mjs loot`.

## Not verified
Line numbers marked `~`; whether the static `faced` + `MOUNT_FORM` material compiles; frame cost of textured items.