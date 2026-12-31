# How a textured model from a file is drawn today, and what hundreds of static Tripo props need

I read the code and changed nothing. The uniform and prop counts come from throwaway scripts that bundled the repo's own modules. No frame was drawn and no GPU was measured. Lines marked **[proposal]** are my design, not existing code.

## 1. The `.s7m` container

Writer: `tools/creatures/s7m.py`. Reader: `src/render/models/modelFormat.ts` (`parseModel(buffer: ArrayBuffer): CreatureModel`).

`'S7CM'` | u32 LE version = 1 | u32 LE metaLength | JSON meta, space-padded to 4 bytes | blob. Every array is 4-byte aligned and its offset is relative to the blob.

| Section (meta key) | Encoding |
|---|---|
| `box` | `[x0,y0,z0,x1,y1,z1]` in metres |
| `lods[i]` | `{verts,tris,pos,nrm,uv,ao,bi,bw,part,idx}` |
| `pos` | i16×3, quantised over `box`; the reader expands it to Float32 |
| `nrm` | i8×4 (x, y, z, pad), ÷127 |
| `uv` | u16×2, ÷65535, v up. **Only 0..1: no tiling** |
| `ao` | u8 per vertex |
| `bi`, `bw` | u8×4 bones, u8×4 weights summing to 255 |
| `part` | u8 per vertex (**at most 256 parts**; useful for Tripo's split) |
| `idx` | **u16×3** |
| `pages[]` | `{name,size,colours,palette,texels}`: at most 256 RGBA colours plus square u8 indices, top row first. Alpha = how far a texel is lit of itself |
| `clips[].tracks[]` | u16 times, i16 values |

- **Vertex limit:** under 65,536 a level (`mesh_block` asserts it). The LOD count is free.
- **Token trap:** compressed bytes can spell `hf_` plus 34 characters, and GitHub push protection then refuses the push. Check with `s7m.TOKEN`, as `relief.py` and `eye/bake.py` do.

The palette page is only one of four texture routes in use:

| User | Picture | Filter | Reader |
|---|---|---|---|
| Creatures (108 files) | 256-colour pages (ghoul 256²; largest 2048²) | `MODELS.filter`, default `'nearest'`, NearestMipmapNearest | `modelBatch.ts:80 pageTexture` |
| Mounts | `meta.maps {width,height,colour,lean,sheen}`: deflate-raw, each row stored as the difference from the row above; no palette. Horse and car 4096×2048, wagon 2048² | Linear / LinearMipmapLinear | `mountPages.ts openMountPages`, `mountTextures` |
| Lantern | Its own meta (float positions, i16 normals), 3 RGBA pages of 2048, 2048 and 1024 | same | `lanternModel.ts`; its own shader `shaders/lanternMetal.ts` |
| HUD eyes | **WebP q93, 1024², 76 KB** (lucid), in the blob (`meta.eye.picture {type,size,bytes,at}`), decoded by `createImageBitmap(..., {imageOrientation:'flipY', premultiplyAlpha:'none', colorSpaceConversion:'none'})` | trilinear, anisotropy 4 | `instrument/eyeModels.ts` |

- The eye route is the one to copy: about 50× smaller than deflate, and decoded by the browser.
- Mount levels (verts/tris): horse 36,408/52,370, then 18,274/22,677, then 8,433/8,504. Each file is 9.7 to 14.9 MB, and about 90 MB of GPU memory for the horse and for the car (DECISIONS:8109).
- `openMountPages` also keeps the raw pages in CPU memory.
- `tools/mounts/glb.py` (`Sculpt`) reads a Tripo GLB: the Studio's +x is ahead, its longest side is 1 m, and one unrigged mesh is expected. `relief.py pages()` makes lean and gloss. `sources.json` records prompt, model id and sha256. **The Studio writes different bytes at each export**, so record the hash of the one you keep.
- The older static models (`src/data/models/*Pack.ts`) are base64 inside the JS bundle, with class bytes and no texture. Do not extend that route.

## 2. "Wearing the Studio's picture" (mounts)

- `mountModels.ts mountSkin()` calls `createWorldMaterial({texture:'cloth', vertexColors:true, character:'player', figure:true, faced:true})`.
- It then sets `uMap` = colour, `uMap2` = form, `uUvScale` = (1,1), and `defines.MOUNT_FORM` and `FITTED_FIGURE`.
- The form page is rg = lean (`MOUNT_LEAN` 1.25 tangent at the byte's end), b unused, a = gloss.
- `mountForm()` (`shaders/playerShade.ts`) finds the page's tangents from pixel derivatives, so no tangent attribute is needed. `mountMirror()` gives metal and lacquer a fake environment.

**Do not reuse `character:'player'` for props.** It sets `uCharacter = 2`, which means:
- alpha mark 0.75 (a person: posterised, 0.3 of the realm's grade);
- the investigator's own lantern share and the `uSelfMax` cap;
- light taken from `uFlamePos`;
- no realm coat, no floor streak, no puddles, and no near-lens dither (`nearFade`).

## 3. What the world shader needs (`shaders/world.ts`, `worldMaterial.ts:322 createWorldMaterial`)

**Attributes:** `position`, `normal`, `uv`, `color` (tint × AO, multiplies all light). `aSplat` and `aEdge` are always declared but only matter with `uHasMap2/3/4`, or as gloss under `FIGURE_LIT`.

**Uniforms:** spread `...worldUniforms` (shared objects updated once a frame) plus the per-material set at `worldMaterial.ts:367-404`. Going through `createWorldMaterial` gives you all of it.

| Light or effect | Where |
|---|---|
| Ambient, moon diffuse, anomaly glow | Per **vertex** (`gouraud`, :341) → `vLight`, `vMoon`, `vGlow` |
| Lantern, 12 lamps, moon shadow, gloss | Per pixel |
| Shadow lookups | Moon near and far maps, lantern map, lamp atlas |
| Distance fog | Per vertex `vFog` (:1202); volumetric fog in post by depth |
| Sanity warp | `displace()` (:311), PS1 snap (:317, off with `vertexSnap:false`) |
| Realm grade proofing of lamplight | `keepWhole` (:1098) |
| Rain, coat, grime, puddles | Only while `uCharacter < 0.5 && uEmissive < 0.5` |

**The hook for a prop's own normals already exists.** At :925 `nl` and `nh` start as `fn`; for relief, `nl = n - grad`. With `relief = true`, `reliefLight` applies them to the lantern (:997) and to the moon's per-vertex light (:1037), and `lampLightGloss` takes them for the lamps. `cav` (:926) with `hollowed` (:956, :1038) darkens the ambient: put the page's AO there.

**[proposal]** `#ifdef PROP_MODEL`: `grad` from a `mountForm`-style lean, `cav` from the page's AO, `formGloss` and `uGloss` from its gloss/metal, optionally `mountMirror`. `uCharacter` stays 0.

**Traps**
- `solid` materials get a `reliefSlot` for their named `texture`. Passing `gloss:` stops that (`&& !o.gloss`), or set the slots to -1. Otherwise another texture's relief is pressed into the prop.
- `uUvScale` defaults to 1/`UV_PER_TEXTURE` (½). Set (1,1).
- `glossShift` uses the mean of the *named* texture. It is 0 where `gloss` is given.
- `affineUv(vec2(textureSize(uMap,0)))` (:649): the wobble is counted in texels (1.25 calm, 10 mad). On a 1024 page it almost vanishes by itself, but the size must be read from the texture you sample.
- `vertexSnap` moves points to 1 low-res pixel. On millimetre triangles that crumbles; pass `vertexSnap:false`.
- `groundShade` (darkening and moss at the foot) is baked per vertex in **placed** position, so instances lose it. `render/grounding.ts` still seats them.
- `displaceField.ts:486` skips instanced meshes and `placed` excludes `instanced`, so there are no near-field patches on such props. That is right for them.

## 4. Limits already reached (`tests/shaderUniforms.ts`: 224 fragment vectors, 16 samplers, 256 vertex vectors)

| Program | Vectors | Samplers |
|---|---|---|
| World, plain (props today) | **212** | **11** |
| Mount | 215 | 10 |
| Person | 222 | 11 |
| Built thing, near (test's upper bound) | 217 | 14 |
| `SURF_MIRROR` | 219 | 12 |
| Land, near (test's upper bound) | **224** | 15 |
| **Post pass** | 211 | **16 (full)** |

- A static prop has 12 vectors and 5 samplers spare. Two array samplers fit, and `uMap`..`uMap5` can be compiled out under `PROP_MODEL`.
- **The post pass cannot take one more sampler**, so a per-pixel mask cannot be a second texture there. It must ride in the scene's alpha.
- `tests/lanternShafts.test.ts` fails if a new `#ifdef` guards a uniform that is not listed in its `KINDS`.

## 5. The retro filter, and where an opt-out could go (`shaders/post.ts`)

The scene is half-float at 640×360 with no antialiasing (field of view 66°: about 3.6 mm per pixel per metre of distance). Per pixel:

1. `toneMap`.
2. `isolate`: the realm's gradient map at the look's share. A character takes 0.3 of it.
3. Then one of three (:324-326):
   - **person** (alpha < 0.9): `posterize`, 14 levels a channel, hue kept;
   - **in the lantern's light** (range 8.5 m, dithered out from 0.7 of it): `trueStep`, 20 brightness steps, **hue kept**;
   - **everything else**: `quantize`, nearest colour of the realm's palette, with Bayer dither.

The palette array is 285 colours in every realm; 64 are the realm's own ramp, the rest are plain colours, land tones, anomaly and fire. So a Tripo texture already keeps its colour near the lantern. It loses it in moonlight and street-lamp light. That last branch is the "degrading".

**What alpha means**

| Alpha | Meaning |
|---|---|
| < 0.5 | The Colour: no grade, no quantise |
| 0.69 to 0.75 | A body |
| 0.905 | Burning (±0.006) |
| 0.92 to 1 | A surface (below 1: how wet its shine is) |
| up to 1.06 | Self-lit (`OWN_MARK` 0.06) |
| about 1.25 | A leaf (`LEAF_MARK`; read as 1.1 to 1.5) |
| 2 | A flame (read as > 1.5) |

**[proposal] opt-out:** a mark of about 1.085 for textured surfaces.
- Write it at world.ts:1190-1196.
- In post.ts beside :258: `bool kept = centre.a > 1.07 && centre.a <= 1.1`. Give it a smaller grade share (0.3 to 0.6) at :281 and `trueStep` or `posterize` at :324.
- **`grounding.ts:38-45` must change too:** `ownShare` would read 1.085 as wholly self-lit and take the seating shadow away.
- Haze blended over it falls back to a plain surface, which is harmless. A mark above 2 would pass through "flame" when blended. Do not use 0.75: grounding would treat the thing as a body.
- Cost: a kept pixel loses its wet-shine value, unless soaked props return to 0.92..1.
- Simpler and global: use `trueStep` for all surfaces. That changes every realm's look, so put it to the author as a choice.

**Anomaly rule.** Magenta 0.911, purple 0.764 and green 0.425 (hue 0..1) are "anomaly" within ±0.05, fading out by ±0.1, at saturation above 0.3. Those pixels are **boosted, not graded**. Verdigris, moss-green, violet and blue-red Tripo pages will glow. Measure each page at bake and turn or dull offending hues, except on real anomalies.

## 6. Three.js facts for the design (three 0.188, WebGL)

- `InstancedMesh` works in every pass: `DEPTH_ONLY` and `SOLID` (`casterScene.ts:29`), the sky map (`skyMap.ts:54`), and the world with `instanced:true` (`WORLD_INSTANCED`, world.ts:253).
- `BatchedMesh` gives one multi-draw for many geometries, culling per instance in each pass, `setVisibleAt`, `setGeometryIdAt` (levels of detail) and `setColorAt`. **None of the game's shaders has a `USE_BATCHING` branch.** Without it every shadow lands at the origin. All geometries in a batch need the same attributes and must all be indexed.
- Texture arrays: use `DataArrayTexture` with `generateMipmaps = true` (this also decides how many mip levels are allocated), `mipmapsAutoUpdate = false`, `source.dataReady = false`. Then `renderer.copyTextureToTexture(src, array, null, {x:0,y:0,z:layer}, 0, level)` takes an ImageBitmap. Otherwise each new layer regenerates mips for the whole array. `flipY` must be done while decoding.
- `reliefAtlas.ts` is the precedent for an array that is promised at once, filled later, and grows by doubling.

## 7. How the world is built, and its scale

- `propMeshes.ts:182 propJob` merges each 64 m chunk into one mesh per material, plus one position-only `shadowMesh`. `siteMeshes.ts:605,613,637` use it for sites. 5×5 chunks are loaded, 7×7 kept.
- `streamCulling.ts` submits only the triangle runs in view.
- Breakables depend on the merge: `markThings` and `hideThing` (`breaks/drawnThings.ts`) collapse a thing's index range, and `pieceMesh.ts` reuses the thing's own material with position, normal, uv and colour.
- My count over the 704 region chunks, excluding tree, pine, bush and house: **15,729 props, 319 kinds**. In a 5×5 window: median 395, **at most 1,049 props and 97 kinds**. Most common: rock 5,032, monolith 2,445, pillar 1,316, ruin 1,040, stump 974, log 611, fence 358, grave 309, lamp 250. Dungeon interiors are not in this count.

## 8. Cheapest correct design **[proposal]**

| Option | Verdict |
|---|---|
| Merge per chunk, page layer as a vertex attribute | Breaking, culling and shadows keep working as they are. But about 3,000 points × 48 B × 395 = 57 MB at the median and 150 MB at the most, no levels of detail, and copying inside a 2 ms slice. Good for **small dungeon and hall sets** |
| `InstancedMesh` per kind and level | No depth-shader work. But up to 97 kinds × levels × passes (world, two moon maps, lantern, up to 9 lamp faces, mirrors, sky map): around a thousand draws |
| **`BatchedMesh` per page-size bank** | **Best for the open world**: a few draws per pass, levels of detail and per-thing hiding built in. Needs the `USE_BATCHING` branches |

**Files.** One `public/props/<kind>.s7m` each, no bones: extend the format with a `plan:'prop'` that omits `bi`/`bw`, or fill them with zeros. 3 levels, `part` = Tripo's split parts, and two WebP pages, colour and form (rg lean, b AO or metal, a gloss). Test WebP on the form page: lossy chroma and alpha can harm leans, and lossless may be needed.

**Page size by surface area.** Texels per metre ≈ 0.84 × P / √area. For a 1 m crate (6 m²), 512 gives about 175/m, one texel a pixel from 1.6 m; 1024 gives about 350/m, good from 0.8 m. RGBA8 with mips costs 1.4 MB (512) or 5.6 MB (1024) a page. 97 kinds with two pages each: **271 MB at 512, 1.08 GB at 1024**. So:
- 512 for common props; 1024 for showpieces, quest items and anything inspected close; 2048 one by one for great set pieces.
- Form pages at half size.
- To go higher, use KTX2/BC7 at a quarter of the memory. `KTX2Loader` and the basis transcoder ship with three. An encoder is not used anywhere in this repo today.

**Arrays, not a texture a kind.** An array needs one material and one program, and batching requires it. Keep one array per size and per page, with a layer allocator that frees the least recently used. Write the layer into a vertex attribute (`aPage`) when a kind is loaded.

**Lazy loading by realm.**
- `render/assets.ts` reads *everything* before the menu (creatures alone are 211 MB). Do not add props to `FILES` whole.
- Have a small manifest (kind → box, levels, page sizes, realms). Load the hub and the current realm under the veil; ask for the next realm's kinds when a gate or a neighbouring region comes near.
- Until a kind has arrived, draw the code-built prop. That is the pattern of mounts and lantern: warn once, fall back.
- Await `still()` (`core/jobs.ts`) before parsing, and upload within a per-frame budget as `reliefTick` does.

**Levels.** `MODEL_LOD` is [14, 30] m; scale by `MODELS.detail`, so the quality ladder reaches props. Cast shadows from the middle or lightest level.

**Places to change**

| File | Change |
|---|---|
| `worldMaterial.ts:322` | A `prop` option: define, arrays, neutral relief and gloss |
| `shaders/world.ts` | :253 batching; :368-373 samplers; :649 page size; :701-722 colour sample; :925-956 lean, AO; :1130 gloss; :1190 mark |
| `casterScene.ts` `CASTER_POINT`, `skyMap.ts heightOf` | `USE_BATCHING` |
| `casterScene.ts aOwn` | It is per vertex: a prop with a fire in it (`BURNS_THROUGH`) needs a per-instance number, or stays merged |
| `propMeshes.ts propJob` | Hand kinds with a model to the batch. **Keep the light spots, mirrors, chimneys and `settleOnLand`**: lamps, flames and smoke come from the pieces |
| `worldScene.ts` `add`, `drop` | Register and release instances per chunk key |
| `breaks/drawnThings.ts`, `breakView.ts` | Hiding by instance id; pieces from `part` |
| `kindsAhead.ts`, `programsAhead.ts` (`lies`, `twinOf`, `lightly`) | Ask for the new program ahead and add a batched twin. `isGreat` only swaps plain `DataTexture`s, so an array is uploaded as it stands: keep it empty then. `tests/kindsAhead.test.ts` fails otherwise |
| `post.ts`, `grounding.ts:38-45` | The new mark |
| `tools/demo/assets.ts` | List the props the demo ships, or the leak check fails |
| Tests | `lanternShafts` `KINDS`; a browser test like `mountWebGL.test.ts`; a format and licence check |

Order: one crate through `InstancedMesh` proves file, page, light, shadow and mark. Batching follows without touching the files.

## 9. Lessons of `docs/PERFORMANCE.md` and `SURFACE_MAPS.md`

- **No result from a real GPU exists**; the table is empty. Software rendering says nothing about hardware. Use `?bench` and F3 on a real card.
- Shadow maps cost draws and triangles by what stands near the player: near moon every frame, far every third, 8 lamps, at most 9 faces a frame. Each new prop is drawn many times.
- Fewer triangles can mean more draws. The 2026-12-14 change went from 9.88 M to 6.96 M triangles and from 1,643 to 1,810 draws over eight frames.
- **Triangles smaller than a 2×2 pixel block pay the heaviest shader for the whole block.** This took the game from 40-60 fps to 20-25 (SURFACE_MAPS, 2026-12-22). At 360 lines a 5,000-triangle prop at 20 m is all such triangles. Levels of detail are the main performance control, not a luxury.
- Mirrors should draw the lighter form; the sea once drew the near field a second time.
- A program compiled at first sight stops the frame. Points without a normal, or with other attributes, make a different program.
- An attribute a geometry lacks reads stale GPU state (`casterScene.ts asked()`): give every geometry all of them.
- Never use `packUnorm2x16` or its kin, nor `THREE.AdditiveBlending`: the latter breaks the alpha marks (`render/blend.ts ADDED`).
