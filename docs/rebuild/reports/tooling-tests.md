# Tools, model pipeline, tests, shipping

I read everything from source at `9246daba`. I took no photographs and ran no test suite, and the working tree is unchanged. What I did run is marked **ran**.

## 0. What matters most

1. **There is no path today for a textured static prop.** Baked set models (`src/data/models/*Pack.ts`, decoded by `src/render/modelKit.ts`) hold no UVs and no texture.
   - Each face is 4 bytes: a class, then r, g, b.
   - The source colour is kept "only as the light and dark of it" under a world texture. A Tripo model sent this way loses its texture, which breaks the author's rule of 2026-12-24.
   - A new reader and material are needed. The closest models to copy are the eye, mount and lantern loaders (§2).
2. **The audits only see what the piece builders return**: `propPieces()` (`src/render/propShapes`), `housePieces()` and `dungeonPieces()` (`src/render/siteMeshes`). Props drawn beside those functions, such as instanced GLBs, escape every check for floating, clipping and buried things. Props returned through them are held to all of it.
3. **bpy installs here.** Ready to use: `$S/bpyvenv/bin/python` (Python 3.13.18, bpy 5.3.1, numpy 2.6.0, scipy 1.18.1, Pillow 13.0.0, 1.2 GB).
4. **The Mac pack is already 3.0 GB**, because `public/` is stored twice in it (§4).

## 1. Photo tools

All need the dev server (`npm run dev`), except `menu_shots`, plus:
`export PLAYWRIGHT_MODULE="$(node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"` (resolves here to `/opt/node-tools/node_modules/playwright/index.js`).

Rendering is SwiftShader (`tools/shot_page.mjs:98`). Documented times, not measured by me:
- The world takes about 7 s to build and the first frame about 10 s. Later frames take 0.3-0.9 s.
- A view takes about 10 s.
- `scene_shots` takes 4-8 minutes a shot.
- Each page uses 1.5-3 GB plus 0.8 GB for its GPU process. This machine has 4 cores and 15 GB, so run 2-3 pages at most.

| Subject | Usage (`node tools/…`) |
|---|---|
| Rooms, halls | `room_shots.mjs <out> [--views in,back,up,high,out,p:u:v:h:tu:tv:th] [--bright .2] [--gain 3] [--frames n --gap ms] [--info f.jsonl] [--quick] <dungeon>[/<room>\|/boss] …` |
| Dungeon exteriors | `shell_shots.mjs <out> [--views front,mouth,left,right,back,near,air,p:…] [--phase .42] [--quick] <dungeon>…\|all` |
| Open arenas | `boss_shots.mjs <out> [--views approach,gate,fight,high,wall] [--hour deep] [--info f] [--quick] [boss…]` |
| Any place outdoors, towns | `town_shots.mjs <out> [--hour] [--phase] [--bright] [--info f] name:region:x:z:h:tx:tz:th …` |
| Monuments | `monument_shots.mjs <out> [--views front,high,inside] [--size 960x540] [id\|region…]` |
| POIs, **single props** | `poi_studio.mjs <out> [--views front,back,high,near\|a:c:h:ta:tc:th] [--bright] [--lamp] [--sheet n] [id… \| --pieces id[:v[:glow[:stuff[:w,d,h]]]] … \| --doors … \| --houses region:style[:n]]` |
| Ground, plants | `ground_shots.mjs <out> [--views field,near,floor,far,tree,crown,bush] [region…]` |
| Breaking | `break_shots.mjs <out> [--weapon cane] [--move light1] [--frames 4,10,18,30,60,150] [--res 1.6] [--list] [--info] [--then] <thing[@place][:nth]>…` (`barrel`, `fh_crate`, `stock:crate`, `stock:cask@witch_house`) |
| Foe loot | `loot_shots.mjs <out> things\|toss:<id>\|kill:<foe>\|take:<id>\|eye\|row\|column\|far\|seen` (`seen` prints how visible each is) |
| Menus, items | `menu_shots.mjs <out> [--check] [--jobs 4] [--query "lang=de&ui=1.5"] [state…]`. Item states: `arms_relic arms_keep sign_relics shop shop_vial find_weapon find_relic find_keepsake curios curios_errands curios_oils`. One or two seconds each |
| Light (measured) | `light_shots.mjs <out> --set land,rooms,halls [--info f] [--timed]` |
| Plans | `dungeon_map.mjs [--cells] [dungeon…]` prints text; no browser |

**Studio for a single model: partly.** `poi_studio --pieces` (`tools/pois/studio.ts:181` `piece()`) stands one piece on a bare floor.
- It only accepts ids in `SET_KITS` or `MODEL_INFO`. Relics, keepsakes and ground pickups are not covered.
- The camera is one fixed three-quarter view.
- Extend this for new props. `lantern_studio.mjs` and `gate_studio.mjs` are richer, but each serves one subject.
- For a raw mesh, `tools/creatures/preview.py` `raster()` draws in numpy with a texture.

Traps:
- Restart the dev server after an edit, or `monument_shots` and `poi_studio` read stale modules.
- `--bright` and `--gain` are for seeing form only.

## 2. From a Tripo GLB to a game file

| Step | Existing code | Reusable for static props? |
|---|---|---|
| Download | `tools/eye/fetch.mjs <band> "<link>"`. Accepts only `*.tripo3d.com` or `.ai`; checks the sha256; never prints the signed link | Pattern yes. Ids are fixed to four eyes |
| Provenance | `tools/eye/sources.json`, `tools/mounts/sources.json`: prompt, negative, settings, `task_id`, `model_id`, `sha256` | Yes. **Each export has different bytes**, so record the hash you bake from |
| Unpack | `node tools/creatures/glb_plain.mjs in.glb out.glb` | Yes, as is. **Ran.** Blender's meshopt and Draco bridges are missing from this bpy wheel, so it is required |
| Read GLB | `tools/mounts/glb.py` `Sculpt(name, scale)`: numpy, sets y=0, no bpy. `tools/eye/bake.py read()` | Yes. `read()` accepts exactly one mesh node with one primitive, so it **fails on a "split into parts" GLB**. I did not test `Sculpt` with several parts |
| Decimate, keep Tripo UVs | `tools/eye/thin.mjs in.bin out.bin <tris>`: meshoptimizer `simplifyWithAttributes`; vertices never move, UVs kept | **Best choice.** Keeps the Studio's own texture layout |
| Decimate, new UVs | `tools/creatures/mesh_ops.py`: `decimate(points, faces, target_tris)`, `unwrap(...) -> (points, tris, corner_uv)`, `lighter(points, tris, corner_uv, target_tris)`, `occlusion(points, nrm, tris)` | Yes. **Ran:** 252k → 6,000 → 1,500 triangles with ambient occlusion in 4 s |
| Match separate pieces | `tripo_match.py` (`cast`, `matched`) | Yes, for sets |
| Container | `tools/creatures/s7m.py` (`S7CM`): `Blob`, `mesh_block`, `page_block`, `pack`, `unpack` | Yes, with the limits below |
| Texture | Eye: 1024 WebP q93 inside the blob. Lantern and mounts: own full-colour pages. Creatures: **256-colour palette** (`page_block`) | Use the WebP way. The palette would degrade the texture |
| Colliders, anchors | `ModelInfo.solids` / `.anchors` (`src/data/models/index.ts`); baker in `tools/models/boss/solids.py` | Format yes |
| Runtime | `src/render/instrument/eyeModels.ts` (WebP via `createImageBitmap`), `mountModels.ts` + `mountPages.ts` (three LODs, maps), `lanternModel.ts` | Patterns. The repo uses no `GLTFLoader` or KTX2 |

`export type Solid = readonly [cx, cz, hx, hz, y0, y1]`. An absent `solids` means the footprint is solid; `[]` means walk-through.

Traps:
- `s7m.mesh_block` asserts **fewer than 65,536 vertices per LOD** (indices are uint16). Large architecture must be split or use uint32.
- `mesh_block` also needs `bi`, `bw` and `part`. Give one bone; `part` (a uint8) can hold break pieces, as the eye does.
- `s7m.TOKEN` checks for bytes that spell an `hf_…` token, which GitHub's push protection refused once. Keep that assert in any new baker.
- `meshoptimizer` 1.1.1 is only a transitive dev dependency, not in `package.json`.
- `src/data` must not import Three.js. Keep sizes and colliders in data, meshes in `render`.

Existing sizes, for scale (LOD 0 vertices/triangles):

| File | LOD 0 | Page | Size |
|---|---|---|---|
| townsperson (gilman) | 7k/7k | 512 | 0.64 MB |
| lucid eye | 15k/22k | 1024 WebP | 0.56 MB |
| cthulhu | 22k/34k | 2048 | 9.9 MB |
| wagon | 41k/52k | 2048 + maps | 9.4 MB |
| car | 65k/68k | 4096×2048 + maps | 14.5 MB |

The WebP way costs about a tenth of the mounts' way, so use it for hundreds of props.

## 3. Tests that hold the work

There are 946 test files. GitHub runs all of them in 12 shares. Files marked A are slow audits, listed in `AUDITS` in `vitest.config.ts`. **No test checks `docs/MAP.md` coverage**; that is a written rule only. No test caps props' faces or file sizes. The only triangle caps I found are on people (`figureModels.test.ts`) and bodiless creature forms (`creatureModels.test.ts:116`).

**Licences and credits**

| File | Rule |
|---|---|
| `webModels` | Each web kit has a `## Web source <kit> ` heading and every id in backticks in `src/data/models/CREDITS.md`; no id in two sets |
| `bossPlaces` | `Pack NN` credited; nothing from packs 07 or 41 |
| `gateStyles` | `Gate source <kit>` credited |
| `credits` | Must mention "Tripo Studio". The line in `src/data/credits.ts:43` lists creatures, people, horse and car: extend it to props. Same in `THIRD_PARTY_NOTICES.md:9` and `docs/STORE_PAGE.md:64` |

**Set pieces and items**

| File | Rule |
|---|---|
| `arenaSets` | Every `MODEL_INFO` id is stood by some arena, hall, room, way or gate, or it fails as "baked but stood nowhere". Fight circle and entry lane clear; every arena has 10 or more pieces; **no `inlay_*` floor glyphs** |
| `hallSets` | A set for every boss hall and nothing else; pieces inside walls and under the roof; more than 80 baked models named, each really placed |
| `roomSets` | Names only baked models; middle of the room open |
| `groundPickups`, `foeLootFigures`, `foeLootViews` | Pickups finite, on the ground, within 1.5 m; casket lid open; shard above its casket; landing matches the simulation |
| `showcaseWebGL`, `shopMenu`, `keepsakes`, `relics`, `errandSpots` | Menu models draw; one spot per keepsake; errand items visible. Curio forms live in `src/render/curios.ts` (`CURIO_IDS`) |
| `propLooks` | Each realm form has a `color` attribute and stays within its size: reach < max(w,d)·2.2+2.6, height < h·2.4+1.5 |
| `propSettle`, `propMends`, `propsApart` | Feet meet slopes; specific repaired shapes stay |

**Breaking**

| File | Rule |
|---|---|
| `breakPieces` | Pieces are cut from **the very triangles drawn**, keep their texture and tint, cover the whole outer skin, are closed (mean open edges < 0.12 per piece) and are repeatable. Tripo parts must be capped |
| `breakableStock`, `breakableStockAll` (A) | `src/data/breakableStock.ts` must match what is drawn. After any room or dressing change: `node tools/break_stock.mjs --write` |
| `breakables` | Hit counts, half hold loot, broken state saved under stable keys |

**Geometry**

| File | Seconds | Rule |
|---|---|---|
| `assetAudit` (A) | 90 | No floating, buried, smeared or inside-out parts. At most 36% of the picture over 0.45 m outside colliders; colliders at most 0.7 m past the picture. **Skips `MODEL_INFO` props** |
| `planeFights` / `landFights` / `sceneFights` (A) | 91/172/100 | No two surfaces in one plane; nothing hanging |
| `afloat`, `clipping`, `swallowed`, `fireSeats` (A) | 70/90/88/79 | Nothing in air; nothing through anything or across a doorway; nothing hidden; every flame sits on something. Exceptions go in the `MEANT` list in `clipping.test.ts` |
| `dungeonView`, `roofView`, `outsideView`, `objectView` (A) | 45/53/51/24 | No holes, whole roofs |
| `enclosedAudit` (A) | 135 | No pocket one cannot walk out of |

One dungeon at a time, for example: `DUNGEON=witch_house npx vitest run --mode audit tests/clipping.test.ts`. I saw that variable in `clipping`; the other audits have an equivalent `only` filter, so check its name in each file.

**Layout (the floors and irregular rooms)**

| File | Rule |
|---|---|
| `dungeon` | Rooms on **16 m cells**; stairs change the floor |
| `levelDesign` | `errors` empty for every dungeon; shortcut or drop in all but the `ONE_WAY` ones; shortcuts save two rooms or more; at most two ambushes a room, none by a sign; Echo cache everywhere. **Pins named positions:** witch_house landing/closet/garret, tsath, migo_cities, ultimate_void, archives |
| `dungeonLinks`, `world` | A boss keeps one doorway and its fog; `world` validates the whole layout and that every spot is walkable |
| `placeSounds` | Every room in one sound zone or stage; every sounding thing has a real piece. New rooms need `DUNGEON_SOUND` entries |
| `dungeonTraps`, `torchWay`, `sconces`, `roomWindows`, `doorSills`, `wallJoins`, `shellRooms`, `openings`, `kits` | Traps clear of doors; a light in every room; roof higher than its tallest creature |
| `arenaHouse`, `bossPlaces`, `enclosure`, `bossStand` (A) | Arena wall closed but for its gate; no two arenas share a model set; boss reachable |
| `placePlan` and `furnishing` | Zones and rustling things tied to rooms |

**Shaders and textures**
- `textureParity.test.ts` pins a hash of **every** generated texture's RGB (and RGBA for the parallax kinds). Improved textures mean updating those lines on purpose. `surfaceRelief` needs relief that wraps.
- `tests/shaderUniforms.ts` `LEAST`: 224 fragment vectors, 256 vertex vectors, **16 samplers**. It is applied to creature, lantern and water programs. A prop variant with its own map must fit too.
- `hygiene`: no Three.js in `systems`, `core`, `data`; no `AdditiveBlending`; no `packUnorm2x16`; the system order in `stepGame` is pinned (a **lift system** changes that list on purpose); every `src/systems` file is loaded by a test.

**Languages and saves**
- `storyI18n`, `i18n`: new words in all four languages, none left over.
- `save`, `saveVersion`: old saves load; every version bump has a step. Renaming rooms, signs or breakable keys risks saved state.

## 4. Shipping and size

- **Full build:** Vite copies all of `public/`. electron-builder packs `dist/**` into an asar (`package.json` `build`).
- **Demo:** ships only what `demoShip()` in `tools/demo/assets.ts` lists; `copyPublicDir` is false. A new `public/props/` must be added there, cut by `KEEP` (`src/data/demoContent.ts`).
  - `demoLeak` (53 s) fails on any unlisted file, any file **name** containing a cut id as a whole word, and any cut id in JS, HTML, JSON or CSS. Text inside `.s7m` files is not read.
  - New content tables go in `tools/demo/leak/catalog.ts`; new prune rules in `tools/demo/rules/`. A stale rule fails the build.
  - The build throws if a listed file is missing. Run `npm run check:demo` after adding assets.
- **`docs/WEB_PARTS.md`** is not about shipping. It is the record of 23 CC0 web models in `webPack.ts`.

| Size now | |
|---|---|
| `public/` | 770 MB: music 277, creatures 211 (models 193), audio 149, voice 65, mounts 37, people 14, lantern 13, eyes 3.2 |
| `src/data/models` | 3.8 MB, base64 inside JS |
| Largest tracked file | `public/mounts/car.s7m`, 14.9 MB |
| `.git` | 2.4 GB |
| CI artifacts, latest completed runs | **Mac 3,039 MB, Windows 900, Linux 763**; demo Mac 1,178, Windows 392, Linux 298 |

`docs/RELEASE.md:27` still says 913 MB for the Mac and `docs/STEAM.md:32` 615 MB for Linux; both are stale.

- Each MB added to `public/` adds about 1 MB to Windows and Linux and 2 MB to the universal Mac build.
- **GitHub:** the 100 MB per-file limit is far off. The real cost is history: every re-bake of a binary stays for good. Commit final bakes only, and never raw GLBs (`build/` is git-ignored).
- **itch and Steam:** the repo records no size limit. I could not confirm itch's (its docs page is behind a bot check). Uploads go through butler (`tools/itch_push.mjs`), and 3 GB is already produced for it.
- **Load time:** the baked set models are one JS module read as the world is made. Hundreds of textured props should load per realm or dungeon, not all at start.
- **Open for the author:** `docs/ASSETS.md` says whether his Tripo plan grants commercial use is his to confirm before a release.
