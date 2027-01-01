# Surface relief maps: Phase 1 audit (2026-12-20)

> **Since then (2026-12-31).** The open land's grounds are photographed now, and not painted: 1,024 texels to a tile of four metres, each with its height in its own file
> (docs/GROUNDS.md), and they and their relief are read smoothly, where D3 below chose a facet to a texel: that is still so of all that is painted. Where this audit says that all the world's surfaces are procedural, that the ground has 32 texels to the metre, or what its grounds' forms are made from, it says what was so on
> 20 December. The relief itself works as told here: a photographed ground's form is read from its file where a painted one's came from what it was painted with.

This audit covers adding height, normal and cavity-AO data to the world's procedural textures. It is read-only: no code was changed. Measurements came from Node (Vitest) and from the running game in Chromium SwiftShader (`?fresh&debug`, 640 × 360) at `53194d4`. File references are `path:line` at that commit.

## Corrections to the brief
- **Texel density is half what the brief assumed.** The ground has 32 texels per metre, not 64. Terrain UVs advance one unit every 2 m (`render/terrainMesh.ts:26` `TILE = 2`). A 128-texel texture covers two UV units (`render/textures.ts:24` `UV_PER_TEXTURE = 2`), so it repeats every 4 m.
- **`stone`, `slab` and `wood` draw no procedural structure.** Their texel function returns the procedural texture's *mean colour* multiplied by a 64 × 64 PSX pattern (`render/textures.ts:114-133`). The laid courses in `textureMasonry.ts` (`stone`, `slab`, `wood`) only supply that mean colour. All structure on these three kinds comes from Goblinatron's patterns. Their height must therefore come from the pattern, which is what `packHeight` already does for `stone` and `slab`.
- **Samplers: 11 in every world program, 12 with a mirror.** Measured in the live game: 19 world programs, at most 12 active samplers (`gl.getActiveUniform`). The 11 are `uMap`–`uMap5`, two moon cascades, the lantern's map and three lamp maps. The mirror adds `uMirrorMap` behind `#ifdef SURF_MIRROR` (`render/shaders/surfaces.ts:10-11`). SwiftShader reports 32 units, but only 16 are guaranteed.
- **The lamp loop uses one normal for two jobs.** `lampLightGloss` (`render/shaders/common.ts:86-110`) uses `n` for the diffuse facing, for the highlight, *and* for the lamp shadow's normal offset (`lampShadowOf(k, p, n)`, `render/shaders/lampShadow.ts:22-23`). Giving it a perturbed normal means splitting its signature.
- **Two more surfaces use their own shaders.** The car body (`render/mountAutomobile.ts`) and Azathoth's floor (`render/azathothFloor.ts`) have their own `ShaderMaterial`s. Both are excluded.

## 1. Verification of the brief's facts
| # | Fact | Verdict and evidence |
|---|---|---|
| 1 | No stock PBR; one world `ShaderMaterial` | Confirmed. `createWorldMaterial` is at `render/worldMaterial.ts:259`. Shaders are `WORLD_VERT`/`WORLD_FRAG`, `render/shaders/world.ts`. 36 files call it, and 39 files create their own `ShaderMaterial` (sky, sea, sprites, particles, skyline, the car, Azathoth's floor…). The only stock materials are `MeshBasicMaterial`s: the debris chips' base (`render/debrisMaterial.ts:10`), the sparks, and two hidden caster stand-ins. |
| 2 | Lighting split | Confirmed, with the lamp correction above. The vertex shader computes moon diffuse `world.ts:201`, ambient + fill `:203`, then `vLight` `:217`, `vMoon` `:221`, `vNormal` `:222`. The fragment shader computes lantern facing `:519` and lamps `:533`; moon visibility `:536` is applied in `:537`; gloss is at `:579-584`. |
| 3 | 128² RGBA8 `DataTexture`, lazy cache, Nearest, GPU mips, stateless texel functions | Confirmed: `worldMaterial.ts:198-217`, key `kind:seed[:plain]`. `flipY` is left false (`DataTexture` default). There is no `CanvasTexture` anywhere in `src/render` and no GPU-generated surface. Two generators keep module-level memo maps (`psx()` means and quiet starts; `scatter()` in `textureGround.ts:121`), and both are deterministic. |
| 4 | Height in alpha; parallax; `reliefRay` | Confirmed: `render/relief.ts:6-31` and `render/shaders/parallax.ts`. Parallax runs on slots 1 and 2 only (`uRelief` = base and road), out to 14 m. Measured: alpha is 0–255 for `stone`, `slab` (13–255), `brick` and `cobble`, and 255 everywhere else. |
| 5 | PSX patterns are the only non-procedural source; models carry face colours | Confirmed: `data/psxDetail.ts`, credited at `data/models/CREDITS.md:361` and in `data/credits.ts`. Models carry no textures of their own (`render/modelKit.ts:1-8`). The patterns' baked light is mild (measured below). |
| 6 | Colour already carries relief | Confirmed: see §7. |
| 7 | About 12 of 16 samplers | Confirmed: 11, or 12 with a mirror (measured). |
| 8 | Coordinates | Confirmed. The affine `uv` is at `:383`; `sampleMap` with pattern offset and bombing at `:308-327`; `tileCopy` (eight copies, turned in 90° steps, offset) at `:301-306`; base with parallax at `:392-394`; edge at `:409`; road `:416-417`; road edge `:420`; patch at `:437` (`uv * 0.9 + (0.31, 0.57)`, gradients × 0.9). Mip choice uses `dFdx(vUv)` (`:384`), not the affine `uv`. |
| 9 | Scale | Corrected above. The default target is 640 × 360 (`ui/settings.ts:17`; `RENDER` is 400 × 225 × 1.6), with a 66° vertical FOV (`data/tuning.ts:20`). That gives about 0.0032 rad per pixel, so a 3.1 cm texel spans one pixel at about 10 m face-on. On the ground, seen from a standing eye, that distance drops to about 4–5 m. The lantern reaches 8.5 m (`data/tuning.ts:105`). Relief will be legible mostly inside the lantern's and the lamps' pools. |
| 10 | No skinning, no `uv2`; no vertex displacement | Confirmed. Figures move rigid parts through a bone texture (`FIGURE_SKIN`). |

## 2. Inventory
Generation time is measured per texture, in Node, after warm-up, as the mean over six seeds of `generateTexture`.

| Kind | Source | Form (becomes height) | Paint only (not height) | Relief now | Used for | Verdict |
|---|---|---|---|---|---|---|
| stone | PSX `TEX_Wall_03` × the procedural stone's mean | blocks, joints (pattern luma) | tint, 6% procedural grain | alpha, parallax 0.036 | walls, props, arenas, monuments (277 refs) | **canary** (PSX fallback) |
| slab | PSX `TEX_Ground_04` | flags, joints | tint, grain | alpha, parallax 0.022 | floors, flags | eligible |
| wood | PSX `TEX_Planks_01` | planks, seams, grain | tint | none | props, dungeon parts, floors | eligible |
| rock | procedural | strata, cracks, pits | lichen, tone | none | standing stones, features | eligible |
| cobble | procedural (Voronoi) | sett dome `1-d1·1.4`, gap `d2-d1`, sunk and missing setts | grit, moss, tone | alpha (luma), parallax 0.04 | roads, monuments (road slot) | **canary** |
| brick | procedural | running bond, washed mortar, spalls | tone, soot, salt | alpha (from bond), parallax 0.018 | houses, monuments | eligible |
| clapboard | procedural | laps (`fy`), butt joints | peel, streak, **painted lap shadow** | none | house walls | eligible, gentle |
| shingle | procedural | slate rows, gaps | moss, tone, **painted lower-edge shade** | none | roofs | eligible |
| plaster | procedural | cracks, fallen patches to the lath, slats | stains | none | dungeon walls | eligible, gentle |
| panel | procedural | panels, stiles, rails | grain streak, **bevel painted lit from top-left** | none | dungeon walls | eligible: the height is the panel; the painted bevel stays |
| tile | procedural (laid) | tiles, grout, chips, cracks, missing tiles | glaze tones, crazing, grime, wear | none | dungeon floors | **excluded** in the first rollout (glazed, as in the 2026-12-16 list) |
| parquet | procedural | boards, seams | grain tone | none | library floor | **excluded** (polished; a smooth control in the roughness test) |
| libraryCrest | procedural | engraved rings | brass tones | none | floor inlay | **excluded** (brass inlay) |
| libraryRunner | procedural | weave | lozenges | none | floor runner | **excluded** (woven cloth; #423's weave dominated) |
| grass | procedural | clumps, blades, hollows | specks, tone | none | ground (bombed) | eligible, gentle (the near grass mostly covers it) |
| dirt | procedural | clods, hollows, small stones | tone, **painted stone shadow on +u** | none | ground (bombed) | **canary** |
| mud | procedural | ruts, clods | standing water (should stay flat) | none | ground | eligible |
| rot | procedural | blots, fine grain | spores | none | ground | eligible, gentle |
| sand | procedural | wind ripples | drift, grain | none | ground | eligible |
| snow | procedural | drifts, crust | glitter | none | ground | eligible, gentle |
| gravel | procedural (scatter) | each stone's dome | tones, **painted side light** | none | ground, roads | eligible |
| leaves | procedural (scatter) | overlapping leaves, veins | tones | none | ground | eligible |
| flesh | procedural | veins, meat | sheen | none | flesh walls | eligible, gentle |
| water | procedural | ripples | — | none | shore ground | **excluded** (water) |
| hide | procedural | — | mottle | none | the draft horse | **excluded** (a creature's material) |
| cloth | procedural | folds | patches | none | figures; neutral base for glass and panes | **excluded** in the first rollout |

Generation time per kind (Node, ms): stone 8.4, slab 8.9, wood 8.6, cloth 2.1, rot 17, flesh 26, hide 19, water 18, grass 25, mud 24, sand 24, snow 17, cobble 24, brick 33, clapboard 16, shingle 11, rock 34, dirt 25, gravel 82, leaves 68, plaster 33, panel 18, tile 75, parquet 15, libraryCrest 12, libraryRunner 10.

**Other 3D texture paths, all excluded:** the foliage atlas (`worldMaterial.ts:222`), the creature and critter sprite atlases (`creatureViews.ts`, `fauna.ts`), the particle masks and flames (`markAtlas.ts`, `flames.ts`), the sea (`sea.ts`, `seaMask.ts`), data fields that are not surfaces (`trample.ts`, `mistCurrent.ts`, `figureBones.ts`), figures (`figureModels.ts`), the car body, Azathoth's floor, the skyline, decals, and the debris chips.

**Measured in the hub:** 43 world `kind:seed` sets referenced by 2,501 materials, plus 15 sprite atlases and the foliage atlas. 63 textures are in memory in all.

## 3. The revert, and how this design differs
**What #423 did** (`47964f4`, `bb99c3b`, merged `84e5f66`; reverted by `182feb0` in #424):
- It added `shaders/pbr.ts` (about 250 lines) behind a `PBR` define.
- It derived a grain normal and roughness from mathematical noise on three world planes. That grain was unrelated to the texture's drawn structure. A per-mesh grain axis came from vertex covariance (`grainAxis.ts`, 6 bytes per vertex).
- **It replaced the shading model.** Direct light became GGX + Smith + Schlick with a gamma-2 approximation, for the lantern, the lamps, *and the moon*. The moon, which is otherwise per-vertex Lambert, was re-lit per pixel: `col += grainShare * (reflected - warm + (moon - tex * vMoon) * visibility)`. The floor streak and the gloss lobes were removed under the grain.
- It applied to every stone, wood, metal and fabric surface by material class, up to the footprint fade.
- Measured: 5.2% of the pixels of the university view changed, mostly lamplight on the cobbles. The SwiftShader frame cost rose by 11–22% (218 → 265 ms and 260 → 289 ms in the two runs logged).

**What "too broadly" meant:**
1. The whole world's response to light changed: a new BRDF, a per-pixel moon, and new specular shapes. It was not just relief being added.
2. The relief was generic noise. It did not line up with the joints and planks drawn in the colour. The first pass even moved them, and the cloth weave dominated.
3. It reached the moonlit far field, where the vertex-lit look lives.

**How this design differs:**
- **Same shading model.** The existing Lambert facing terms and Blinn lobes stay; only the normal fed to them changes.
- **Relief from each texture's own texels.** It registers with the drawn colour at the same texel grid, filter and wobble.
- **Light intensity only, never masks** (§5).
- **Mean-preserving.** Each slot carries a correction constant. Ambient-only renders don't change unless cavity is on.
- **Opt-in by kind, canaries first.** Nothing changes for an un-opted kind, byte for byte.
- **Confined to the lantern and lamp pools by default.** It fades by footprint. Whether the moon takes any relief is a decision (D2).

## 4. Storage options
| | Samplers | VRAM | Taps added per slot sample | Quality | Notes |
|---|---|---|---|---|---|
| **A**: derive in the shader from an alpha height, extended to every eligible kind | +0 | +0 | 4 (central differences) + 1 for cavity from a coarser mip | 8-bit height, so slopes come out in 1/255 steps (fine at these relief depths); multi-scale costs more taps | Simplest. The parallax already reads this alpha. Worst ground pixel: about 8 slot samples × 5 = 40 taps |
| **B**: one `DataArrayTexture` of derived data, one layer per `kind:seed` | +1 (12 or 13 of 16) | 85 KiB per layer with mips; 3.7 MiB for the hub's 43; about 17 MiB at 200 | 1 | Float on the CPU, multi-scale, wrapped exactly | Layers are made lazily with `addLayerUpdate` (three r186). Growing past capacity re-creates the array (doubling, so rare). Each slot's layer index is a uniform |
| **C**: companion textures for `uMap` and `uMap2` only | +2 (13 or 14) | as B | 1 | as B | The patch and both edge slots get no relief, so it fades wherever a patch or border blends over |

**Recommendation: B, storing slopes rather than normals.** Each layer's RGBA8 holds:
- **RG:** the height slope (dh/du, dh/dv), signed, scaled per kind;
- **B:** cavity;
- **A:** height, a copy kept for the debug view; the parallax keeps reading the colour's alpha.

Slopes average linearly, so the GPU's box mipmaps of a slope are the slope of the averaged height: there is no renormalisation problem. Slopes also blend linearly across slots with the colour's own masks, which is the correct way to blend bump. In the shader, the UV-space slope becomes a surface gradient through the same screen-space cotangent frame `reliefRay` builds (Mikkelsen's surface-gradient bump mapping). That needs no tangents, and it handles mirrored UVs, non-uniform scale, moving parts and wobble. **A** is the fallback if you want zero added samplers and VRAM.

## 5. Where each term enters the shader
- **Sampling.** Beside each colour sample, sample the derived data at the identical coordinates and gradients:
  - base `:394` (through a `sampleSlope` that mirrors `sampleMap`, including the pattern-offset blend and `tileCopy`);
  - edge `:409`;
  - road `:417` at `roadUv`;
  - road edge `:420`;
  - patch `:437` (same transform, gradients × 0.9).

  For a turned `tileCopy`, rotate the slope back by `transpose(turn)` before blending. Blend with the same weights as the colour: `vEdge`, `on * (1 - gone)`, `dirt * 0.6` toward the base's slope, and `pm`. `gone` (missing cobbles) takes the earth's slope.
- **Two normals.** At `:467`, `n` stays geometric. A new `nb = normalize(n - strength * surfaceGradient)` is formed beside it.
- **`nb` feeds intensity only:**
  - lantern facing `:519`;
  - lamp facing and highlight, with `lampLightGloss` split to take `n` for `lampShadowOf` and `nb` for `face`/`streak` (`common.ts:86-110`);
  - floor streak `:534`;
  - moon and lantern gloss `:582-583`.
- **`n` stays for everything that masks or biases:** grime `:493`, the coat (`:496-508`), puddles, wet and shine (`:470-490`), `floorish` `:528`, `lanternLit` `:526`, `moonLit` `:536`, rim and arch-rim `:541`/`:547`, the surface tag written to the target's alpha, and fog.
- **Mean preservation.** Divide each lit term's facing by the slot-blended mean of `nb·n` over the tile. This is one constant per layer (`E[1/√(1+s²|g|²)]`), computed on the CPU at strength `s` and passed with the layer index.
- **Cavity.** Rewrite `:537` as `lit = (vLight - vMoon) * mix(1.0, cav, (1.0 - uEmissive)) + vMoon * … + lamp`. Cavity never multiplies `vMoon`, `lamp`, emissive, or the `warm` path that `keepWhole` (`:556-557`) takes.
- **Optional moon factor (D2).** Multiply the `vMoon` share by `clamp(max(dot(nb, L), 0) / max(dot(n, L), 0.05), 0, 2)`, mean-corrected as above. It is mostly sub-pixel beyond about 10 m, so it is distance-faded like the parallax (6–14 m).
- **Cost gate.** Skip the derived samples entirely where `falloff == 0`, no lamp reaches (`outsideLamps`), and the moon factor is off or the point is beyond 14 m. The effect then costs nothing outside the pools.
- **No new defines.** A uniform per slot (layer index, strength, correction) gates it, so the 19 world programs stay 19.

## 6. Filtering
- **Texel-faceted, recommended (D3).** Sample the derived array with the colour's filter (Nearest / NearestMipmapNearest). Each lit texel then reads as a flat facet on the same grid as its colour. It wobbles and snaps exactly as the colour does, so it adds no new shimmer, and it suits the PS1 look. Filtered slopes would draw smooth gradients across crisp texels, which is a different look.
- **Footprint fade.** Strength × `1 - smoothstep(0.5, 2.0, lod)`, where `lod = log2(max(|gx|, |gy|) · 128)`. Detail stops when a texel falls below about a quarter of a pixel, so it doesn't crawl under the 4 × 4 dither. Add the parallax's distance fade (6–14 m) as a ceiling.
- **Slopes are stored per UV unit,** so a box-mipped level still means the same thing.

## 7. Double-counting
**What already darkens:**
- painted joints, cracks and gaps in nearly every generator (for example `stone` joints at 0.6 × charcoal, `cobble` gaps, `brick` mortar);
- `surfaceDetail.ts`'s relief, bevel and grain, baked into the RGB of every kind;
- painted directional light: `panel`'s bevel lit from the top-left, `gravel` lit from one side, `dirt`'s stone shadows on +u, `clapboard` and `shingle` lower-edge shade;
- the PSX patterns' baked light, which is mild: on `stone`'s horizontal joints the texels two below are 7% brighter than those two above, left and right are symmetric, and `slab` and `wood` are within 3%;
- the grounding (`render/grounding.ts`, since 2026-12-27; before it an SSAO of 0.75 m radius and up to 0.85 strength in the post pass): how much of the light from all round a point is shut off from, out to 2.4 m (`LIGHTING.ao` in `data/fxTuning.ts`), and a short march toward the light that is strongest there;
- `groundContact` at prop feet on open land.

**The plan:**
- Cavity scales only the indirect share, with a floor of **0.6**. Its blur radius stays under 4 texels (about 12 cm), so it works at texel scale, well below SSAO's 0.75 m.
- Per kind, cavity strength goes down where the colour is already dark in the same texel. The CPU multiplies it by the texel's luma against the tile mean, so a painted joint doesn't darken twice.
- Height comes from form only. Painted shadows and bevels are never read as height, so the dynamic light and a painted bevel can at worst disagree; they never double.
- `panel` keeps its painted bevel. Its height is the raised panel, so lamplight from below lights the panel's lower lip while the paint still says top-left. Judge this at Phase 4.

## 8. Measurement plan
**Baselines.** These are taken first in Phase 2 from untouched `main`, with the commit recorded. Each still is taken twice (the 2026-12-16 runs differed at 0.14% between identical renders).

**Fixed views.** Exact arguments are recorded in this file when pinned.
| View | Tool | Conditions |
|---|---|---|
| V1: the university's cobbled street under lamps (the 2026-12-16 view) | `node tools/town_shots.mjs <out> uni:<region>:x:z:h:tx:tz:th` | deep night, clear |
| V2: a `stone`-walled dungeon room | `node tools/room_shots.mjs <out> --views in,back <dungeon>/<room>` (chosen with `tools/dungeon_map.mjs`) | lantern only |
| V3: a `dirt` or `grass` field | `town_shots.mjs` | moonlight, and again in rain (`window.game` weather) |
| V4: the WebGL fixture | `tests/renderRoughness.ts`, extended with planes and spheres per light | each light alone, dry and wet |

**Thresholds (proposed, D4):**
1. **Feature off:** 0 bytes differ from `main` in V1–V4.
2. **Base colour:** RGB hashes of every kind × 8 seeds are identical.
3. **Brightness:** mean luminance of each still, on against off, within ±2%.
4. **Colour spread:** palette-index histogram L1 distance ≤ 4%.
5. **Ambient:** V4 ambient-only Δ = 0 with cavity off. With cavity on, no pixel goes below 0.6 × its original indirect share.
6. **Per light, in V4:** mean signed Δ ≤ 1/255, with the maximum Δ reported.
7. **Moon:** with the moon factor off, a frame lit by the moon alone differs only by cavity.

## 9. Cost
- **CPU.** Colour generation already costs 2–82 ms per texture (measured above). A derived set reuses the structural terms, then runs three scales of central differences and a separable two-pass blur over 16,384 texels: estimated 3–10 ms, to be measured in Phase 2. That adds about 0.2–0.4 s for the hub's 43 sets. **Recommendation:** generate synchronously on first use inside `createTexture`, as the colour is. The colour is the larger cost, so no worker is needed. If streaming hitches show in F3, slice it.
- **GPU.** One tap per slot sample (at most about 8 on bombed ground) plus the cotangent frame `reliefRay` already computes. Only inside the pools.
- **Programs and samplers.** No new program variants; +1 sampler; about 17 MiB VRAM at 200 layers.
- **Timing.** Compare `?bench` against `main`, on the same machine, in one run. SwiftShader timings are relative only: hardware GPU cost was never measured, before or now.

## 10. Canaries and tuning
- **Canaries:**
  - **`cobble`:** procedural, on the road slot, already has height in alpha, and has parallax. Its height comes from the Voronoi dome and gap, not from luma.
  - **`stone`:** the PSX fallback, on walls; height from the pattern's luma after an edge-preserving smooth.
  - **`dirt`:** bombed `ORGANIC` ground, so it tests the turned copies.

Default tuning, in a `src/data/` table keyed by `TextureKind`:
| Kind | normalStrength | cavity | cavityFloor | bevel (texels) | invertHeight | parallax | exclude |
|---|---|---|---|---|---|---|---|
| cobble | 1.0 | 0.5 | 0.6 | 1.5 | no | existing 0.04 | no |
| stone | 0.8 | 0.35 (painted joints) | 0.6 | 1.0 | no | existing 0.036 | no |
| dirt | 0.6 | 0.3 | 0.7 | 2.0 | no | none | no |
| *others* | — | — | — | — | — | — | yes, until Phase 4 |

## Decisions needed
- **D1: storage.** B, one slope/cavity array texture (+1 sampler, about 4–17 MiB), recommended. Or A, derived in the shader from alpha (+0, more taps).
- **D2: the moon.** Relief under the lantern and lamps only (recommended for the canaries, the least change of mood). Or also a mean-corrected per-pixel factor on the vertex moon, faded by 14 m.
- **D3: look.** Texel-faceted (nearest), recommended. Or filtered, smooth relief.
- **D4: thresholds.** The §8 list as proposed, or your numbers.
- **D5: scope.** Canaries `cobble`, `stone`, `dirt`; first-rollout exclusions `tile`, `parquet`, `libraryCrest`, `libraryRunner`, `cloth`, `water`, `hide`.

---

# Phase 2–3: the canaries (2026-12-20)
**Decisions taken** (asked to choose; also in docs/DECISIONS.md): D1 = B (one array texture), D2 = the lantern and lamps only, D3 = texel-faceted and nearest, D4 = the §8 thresholds, D5 = `cobble`, `stone`, `dirt`. **The switch is off by default.** Turn it on with `?relief` or, under `?debug`, `window.relief.set(true)`.

## What was built
- **`render/reliefForm.ts`** (pure): each canary's height from its structural terms, never its paint:
  - `cobble`: the Voronoi dome and gap of `cobbleForm`.
  - `dirt`: `dirtForm`'s ruts, clods and stones.
  - `stone`: the PSX pattern's luma after an edge-preserving smooth, with the paint taken out.
- **`render/reliefMaps.ts`** (pure): wrapped central differences summed over three scales give the slopes; a separable wrapped blur gives the cavity, normalised to a tile mean of 1 with its floor. Float throughout.
- **`render/reliefAtlas.ts`**: one `DataArrayTexture` (RG slopes, B cavity, A height), its layers made on first use and cached per `kind:seed`.
- **`shaders/relief.ts`** + `world.ts`: sampled at the colour's exact coordinates through bombing, the pattern offset, patches and road edges.
  - The perturbed normal (the unnormalised `n − gradient`, mean-preserving) reaches only lantern facing, lamp diffuse and gloss, lantern gloss and the floor streak.
  - The cavity scales only the indirect share (the vertex light less the moon and the anomaly glow).
  - Both fade with footprint (lod 0.5–2) and distance (6–14 m).
- **Tunables:** `data/surfaceRelief.ts`.
- **Debug views** (normals only, cavity only, split): `?debug` H panel `reliefCycle`, DEV only, absent from the release bundle (checked).

## Thresholds
| # | Threshold | Result | Pass |
|---|---|---|---|
| 1 | Off: 0 bytes differ from `main` | WebGL fixture: 12 renders byte-identical (main vs branch: cobble, road with bomb/patch/edges, dirt, stone, stoneOffset, brick; dry and wet). In the game, held A/B off→on→off restores exactly; across separate sessions main vs off is at run-to-run noise. | yes |
| 2 | Base colour RGB identical | `tests/textureParity.test.ts`: every kind × 8 seeds, plus `packHeight` for stone, slab, brick, cobble | yes |
| 3 | Mean luminance within ±2% | largest +0.09% (V2 crypt-in) | yes |
| 4 | Colour L1 ≤ 4% | largest 1.17% (V1c) | yes |
| 5 | Ambient: no pixel below 0.6 × its indirect share | ambient-only on/off ratio 0.627–1.082 on cobble (floor 0.6); slopes-only ambient changes 0 bytes | yes |
| 6 | Per light mean Δ ≤ 1/255 | lantern +0.50/255 (max 51), lamp +0.42/255 (max 46) | yes |
| 7 | Moon: differs only by cavity | slopes-only layer under the moon alone: 0 bytes changed | yes |

**Orientation** (fixture, a stud's crown brighter on its lit side): floor 100/100, wall 100/100, the four turned copies 112/112, 109/110, 111/111, 113/114.

## Stills
Held A/B in one session: `window.fxlab.hold(true)`, then off, off, on, off with `window.relief.set()`. Separate sessions differ in 14–25% of pixels from frame noise alone, so they cannot measure this. At 1280×720, deep night:

| View | Arguments | Pixels changed | Luminance | L1 | Max Δ |
|---|---|---|---|---|---|
| V1b College Street kerb | `hub:291:181:1.4:286:175:0` | 1.93% | +0.08% | 0.26% | 32 |
| V1c College Street lamp | `hub:284:179:1.6:279:174:0` | 4.11% | +0.05% | 1.17% | 36 |
| V2 crypt, in | `curwen_catacombs/crypt` `in` | 1.00% | +0.09% | 0.22% | 78 |
| V2 crypt, back | `back` | 0.77% | +0.03% | 0.20% | 79 |
| V3 Dunwich field, moon | `dunwich:200:200:1.7:208:210:0` | 0.09% | 0.00% | 0.03% | 21 |
| V3 the same, rain | `--rain` | 0.02% | 0.00% | 0.01% | 15 |

**What it looks like:** subtle. Cobbles gain a lit rim toward the lantern and lamp and deeper joints. Moonlit fields barely change, as D2 meant. In the off still, offA and offB differ by 0% (the crypt by 0.01–0.05%, from torch flicker).

## Cost
- **Making a set:** 11–50 ms each in Node, 11–55 ms in the browser; the Phase 1 estimate was 3–10 ms. The hub's first switch-on made 7 sets in 134 ms; each crypt layer took 39–48 ms. This is made on the frame that first needs it, so slice it or move it to a worker before Phase 4 brings in every kind.
- **VRAM:** 1.33 MiB at the first capacity of 16 layers (85 KiB a layer), doubling as needed.
- **Programs:** 19 world programs with the switch on or off; no new variants.
- **Samplers and uniforms:** samplers 13 at most in use (12 on `main`). The world shader declares 203 uniform vectors and 13 samplers, held at ≤ 224 and ≤ 16 by `tests/lanternShafts.test.ts`.
- **Shader** (SwiftShader, 320×180 full coverage, alternating): about +12% with the switch on at worst. The switch off costs about +4% against `main`, near run-to-run spread.
- **In the game** at 1280×720, held frames: within noise.
- **`?bench`:** cannot resolve the difference here. Under SwiftShader at 640×360 every row reads 1 fps with the switch off and on. The worst frames are 861–1630 ms off and 888–1864 ms on, and the two ranges overlap. Run it on a hardware GPU before Phase 4.
- **Relative only:** SwiftShader numbers compare to each other, not to hardware; hardware GPU cost is still unmeasured.

## Found on the way (not this work)
- **The doubled slab lines in the crypt's floor are on `main`.** The room plan's floor inlays (`render/floorInlay.ts`, slabs drawn a shade darker or paler with polygon offset) are laid on a grid of their own, while the `slab` texture paints its joints on the texture's grid. The two grids do not meet. Hiding the inlays removes the rectangles; parallax and the affine warp are not the cause. Before `slab` gets relief in Phase 4, snap the inlays to the joint grid, or the relief will deepen both sets of lines.
- **A three.js quirk:** once any `addLayerUpdate` is queued, three uploads only those layers, even on an array's first upload. `reliefAtlas` queues layers only after the first send.

## Phase 4
Done in Phase 4 (below): every kind's form, sets made off the frame, the inlays laid on the flags. The exclusions of D5 were lifted for every kind but `hide`, `water` and `cloth`.

---

# Phase 4: every kind (2026-12-20)
**Order:** the inlays first (the doubled lines), then the making off the frame, then the forms, kind by kind against a contact sheet. **The switch:** Settings › Display › Surface relief, on by default; `?relief=0` or `?relief` overrides it for a session (docs/DECISIONS.md).

## The doubled lines, mended first
A stone inlay's edge (`render/floorInlay.ts`) is now laid on the `slab` pattern's own joints before it is built (`inlayLay`): an edge within 0.4 m of a joint moves onto it, the nearest edge only and only while the room's edges keep their order; a fillet narrower than 0.3 m is centred on its joint. The joints are read from the pattern (`textures.ts` `psxJoints`) at the material's seed, scale and origin (`siteMaterials.ts`), so the lay follows the texture. `tests/inlays.test.ts` holds that no stone edge in any dungeon is left within reach of a free joint.

## Made off the frame
Each set's making is a generator that yields after every row (`reliefMaps.ts` `reliefSteps`, `reliefForm.ts` `formSteps`); the atlas makes what waits within `SURFACE_RELIEF.budget` (2 ms) of each frame (`reliefAtlas.ts` `reliefTick`, from main.ts). While the loading veil covers the screen it has as much of a frame as the chunks have (`ui/journeys.ts` `budget`, 24 ms), and what still waits is made at once with the near chunks, just before the veil lifts (`reliefFinish`; 2026-12-22). A layer asked for is filled level at once and reads as no relief until its set is done, so nothing pops darker or lighter while it is made. No step takes more than about 2 ms; `tests/reliefSlices.test.ts` holds that the sliced set equals the whole one and that a tick keeps near its budget. A main-thread slice, not a worker: the demo's prune rules cut the texture modules out of its bundle, and a worker chunk would be built apart from them.

## The forms
Each kind's height comes from the fields its colour is drawn from, never its paint. What is painted a tile at a time lays its height down with its colour (`render/builtPaint.ts`, `render/groundPaint.ts`: a `GroundTile`'s `h`), and the Library's inlays and the bark have a `…Form` beside theirs.

**2026-12-23: the built kinds were painted anew** (`render/textureBuilt.ts`: stone, slab, wood, brick, cobble, rock, plaster, panel, tile, parquet, clapboard, shingle, flesh, and since 2026-12-31 `joinery`, wood with no joint in it, painted or bare, kept or worn, a quarter each, for what is cut to a size: the houses' doors; `render/texturePlaces.ts`: twenty-one more, each what one place alone is built of), at 256 texels to the tile. `stone`, `slab` and `wood` read no PS1 pattern now: their joints, chips, cracks and grain are drawn, and are where the height says. A floor's square joints are given by the painting (`FLAG`), so an inlay is still laid on them (`render/floorInlay.ts`). The rows below that name the PS1 patterns, and the audit above, are as they were on 2026-12-20; the numbers in force are `SURFACE_RELIEF.kinds`. That a texture's colour lies on its own form is held by `tests/reliefRegister.test.ts` (every kind, laid over its form at each offset of up to four texels). What shines faintly (`emissive` to 0.3, `SHEEN` in `render/worldMaterial.ts`: a hidden door's frame, a bridge, a floating step) has the relief too now: only what is a light has none.

| Kind | Height from | Strength | Depth (tx) | Cavity / floor |
|---|---|---|---|---|
| cobble | Voronoi dome, gaps | 1 | 2.2 | 0.5 / 0.6 |
| stone | PS1 brightness, unpainted | 0.8 | 1.8 | 0.35 / 0.6 |
| slab | PS1 joints, 15% of brightness | 0.8 | 1.6 | 0.35 / 0.6 |
| brick | faces proud of mortar, wash-outs, spalls | 0.9 | 2 | 0.4 / 0.6 |
| rock | strata, grain, cracks, pits | 0.9 | 2.4 | 0.45 / 0.6 |
| tile | each tile off true, grout, chips, a tile gone | 0.7 | 1.2 | 0.35 / 0.65 |
| plaster | coat, hairlines, lath where it fell | 0.6 | 1.4 | 0.35 / 0.65 |
| wood | PS1 joints, 20% of brightness | 0.6 | 1 | 0.3 / 0.7 |
| bark | plates, each as proud as it is, the furrows and breaks between | 0.9 | 2 | 0.45 / 0.6 |
| clapboard | boards as wedges, butt joints | 0.8 | 2.5 | 0.35 / 0.65 |
| shingle | slates as wedges | 0.8 | 2.2 | 0.4 / 0.6 |
| panel | frame, margin, bevel, raised field | 0.8 | 2.4 | 0.35 / 0.65 |
| parquet | blocks and joints | 0.5 | 0.8 | 0.25 / 0.75 |
| libraryCrest | brass raised, bronze cut in | 0.6 | 1 | 0.3 / 0.7 |
| libraryRunner | the weave | 0.35 | 0.6 | 0.2 / 0.8 |
| dirt | ruts, clods, stones | 0.6 | 1.4 | 0.3 / 0.7 |
| grass | blades, clumps, bare hollows | 0.5 | 1.6 | 0.3 / 0.7 |
| mud | ruts; standing water one level sheet | 0.5 | 1.4 | 0.3 / 0.7 |
| rot | the litter of decay | 0.5 | 1.2 | 0.3 / 0.7 |
| sand | ripples | 0.5 | 1 | 0.15 / 0.85 |
| snow | drifts | 0.4 | 1.2 | 0.15 / 0.85 |
| gravel | a dome as high as each stone is big | 0.8 | 2 | 0.45 / 0.6 |
| leaves | each over the last, curled rims, veins | 0.6 | 1.2 | 0.35 / 0.65 |
| flesh | veins raised | 0.5 | 1.6 | 0.3 / 0.7 |

## Thresholds
| # | Threshold | Result | Pass |
|---|---|---|---|
| 1 | Off: 0 bytes differ from `main` | WebGL fixture: off, a material with a layer draws as one without (0 bytes), and one without draws the same on or off. In every held still below, off → on → off comes back to 0 bytes (the crypt's torch flicker aside: 0.07–0.08% between any two off frames). | yes |
| 2 | Base colour RGB identical | `tests/textureParity.test.ts`: every kind × 8 seeds, after the forms were added beside every colour and gravel's and leaves' cell index | yes |
| 3 | Mean luminance within ±2% | largest −0.47% (Arkham brick wall) | yes |
| 4 | Colour L1 ≤ 4% | largest 3.09% (the same wall, which fills the frame under a lamp) | yes |
| 5 | Ambient: no pixel below 0.6 × its indirect share | every kind's floor is 0.6 or more (`SURFACE_RELIEF.kinds`); `tests/surfaceRelief.test.ts` holds each set's cavity at or over its floor and at a mean of 1; the WebGL fixture's sky-only ratio on cobble 0.6 or more | yes |
| 6 | Per light mean Δ ≤ 1/255 | each set's slopes sum to nothing (`tests/surfaceRelief.test.ts`); the fixture's lantern and lamp means within 1/255. The shader is unchanged since Phase 3. | yes |
| 7 | Moon: differs only by cavity | the fixture: the moon alone and the sky alone change 0 bytes with slopes only | yes |

**Stills** (held A/B in one session, 1280×720, deep night; `offA` vs `on`):

| View | Arguments | Pixels changed | Luminance | L1 | Max Δ |
|---|---|---|---|---|---|
| Arkham, brick wall under a lamp | `arkham:372:266:1.6:376:273.5:1.8` | 12.87% | −0.47% | 3.09% | 30 |
| Arkham, the same house's roof | `arkham:369:259:2.2:375:274:5.5` | 0.18% | +0.01% | 0.02% | 19 |
| Dunwich field, moon | `dunwich:200:200:1.7:208:210:0` | 0.47% | 0.00% | 0.07% | 16 |
| College Street kerb | `hub:291:181:1.4:286:175:0` | 3.30% | +0.12% | 0.53% | 26 |
| Library, reading room | `library/reading` `in` | 1.36% | +0.08% | 0.20% | 61 |
| Witch House, parlour | `witch_house/parlour` `in` | 2.11% | +0.01% | 0.26% | 30 |
| Rue d'Auseil, lodging | `rue_dauseil/lodging` `in` | 0.61% | +0.33% | 0.16% | 18 |
| Curwen's crypt | `curwen_catacombs/crypt` `in` | 3.24% | +0.07% | 0.44% | 105 |

**What it looks like:** still subtle, and only near a light. Brick shows its mortar sunk and its faces catching the lamp; cobbles read rounder; the crypt's flags show one joint line each where the inlays used to double them. The roof and the moonlit field barely change: the roof is about 16 m off, past the 14 m fade, and the moon takes no slopes (D2). No relief crawls at a distance: the stills hold none past the fade, and the footprint fade takes it out before a texel falls under a quarter of a pixel.

## Cost
- **Making a set** (Node, ms, colour / set): cobble 24/39, stone 11/12, slab 9/12, brick 32/21, rock 33/35, tile 72/47, plaster 33/38, wood 9/12, clapboard 16/11, shingle 11/11, panel 17/11, parquet 14/13, crest 12/13, runner 10/11, dirt 24/32, grass 23/28, mud 23/31, rot 17/25, sand 23/31, snow 19/26, gravel 16/19, leaves 11/15, flesh 25/27. Gravel's set was 88 ms before the cell index.
- **Made off the frame:** 2 ms a frame, no step over about 2 ms. A new game's first place asks for 28 layers, about 0.7 s of making, all of it done when the loading veil lifts (2026-12-22). It lifted with 26 of the 28 still to make, and the ground stayed flat for 9 to 10 s more. The veil stays about 0.3 s longer for it (5.1 to 5.4 s in Chromium here, with nothing drawn or compiled). What is asked for later, as far chunks are built, is made 2 ms a frame, before one is near enough to see it.
- **VRAM:** 85 KiB a layer; 2.67 MiB at a new game's first place (room for 32 layers), doubling as needed.
- **Samplers and uniforms:** unchanged since Phase 3: 13 samplers at most (12 on `main`), 203 uniform vectors.
- **Shader:** unchanged since Phase 3, about +12% at worst on SwiftShader with the switch on, and about +4% off.
- **`?bench`:** cannot resolve it here, as in Phase 3. Under SwiftShader at 640×360 every row reads 1 fps with the relief off and on; the worst frames are 907–1663 ms off and 834–1897 ms on, and the two ranges overlap. At 1 fps the sets are barely made during a run (2 ms a frame), so it measures the shader's sampling more than the relief itself.
- **Hardware GPU:** still unmeasured. The setting turns it off where it costs.

---

# The parallax (2026-12-21)
**Why:** asked after Phase 4: "the creases just look a little darker but not actually going into the material". The relief turned a normal and darkened the hollows, and that was all. The old colour-alpha parallax (`render/relief.ts`) moved only two slots by about 2 cm, faded out within 14 m and below a cosine of 0.25, and its shift was clamped to 0.045 of a tile. A joint looked painted at any angle you would stand at.

## What was built
- **The eye's ray marched into the form** (`shaders/relief.ts` `reliefMarch`).
  - Every map slot (base, road, road edge, patch) carries the depth of its kind (`SURFACE_RELIEF.kinds.<kind>.deep`, metres from the form's lowest to its highest) beside its layer (`uReliefSlot`, a `vec4` each).
  - The uv the eye's ray crosses per metre of depth comes from the screen derivatives of the uv and the world point (`reliefRays`), so no tangents are needed and the four turned copies of bombing are marched in their own frames (`world.ts` `tileCopy`).
  - The march is a linear search over the atlas's form (A, 1 = high) with one interpolation between the last two steps. It takes 10 to 40 steps, about one and a half per texel of the ray's length, and the ray is held to 16 texels.
  - The colour and the relief are read where the ray meets the form, so a joint's far wall hides its floor and a flag stands proud.
- **The key light's ray from there** (the same march, rising: 10 steps, up to 24 texels).
  - The key light is the lantern, the lamps and the moon, summed as directions weighted by how much of each reaches the point (`reliefKeyLight`).
  - Where a crest stands over the ray, the key light's share falls (`rel.w`). That share scales the lantern's facing, the lamps' light and gloss, the floor streak and, now, the moon.
- **The slopes in full.**
  - The lantern, the lamps and the moon each take the Lambert ratio of the turned normal to the face's own: `1 − dot(grad, L) / max(dot(n, L), 0.25)`, held to 0..2.5.
  - A wall lit along its face then shows its joints, where a halved normal had left them faint.
  - The moon now takes slopes (D2 widened): moonlit cobbles and flags were the flattest thing on screen.
- **The forms deepened where a joint is the point.**
  - `slab`'s joints are flat-floored slots 2.2 texels wide (`joints.floor`), and each flag leans a little on its own (`joints.tilt`, hashed per cell: `reliefForm.ts` `cellOf`, `leanOf`), so neighbouring flags catch the light apart.
  - `wood`'s boards the same, more gently.
- **The fades loosened.**
  - The parallax eases in between cosines of 0.035 and 0.12: none along the face itself, where it would smear.
  - It eases out between 12 and 26 m.
  - The slopes now ease out between 9 and 20 m (was 6–14 m), and by a texel's area on screen, not its longest side, which a glancing look stretches (`lod` 0.75–2.5).
- **An unmade layer gives none.** The level layer, and a layer before its set is made, is `[128, 128, 128, 255]`: the form at its top, so the ray meets it at once.
- **Off is unchanged.** With the relief off, the old parallax (`shaders/parallax.ts`) is drawn as before, and the frame is still `main`'s.

## Thresholds
| # | Threshold | Result | Pass |
|---|---|---|---|
| 1 | Off: 0 bytes differ from `main` | the WebGL fixture's off cases unchanged; the old parallax keeps its own path when off | yes |
| 2 | Base colour RGB identical | `tests/textureParity.test.ts` unchanged (the colour is read at the moved uv, never altered) | yes |
| 3 | Mean luminance within ±2% | the crypt's three views: −0.33%, +1.08%, +0.15% (off → on, held) | yes |
| 4 | Colour L1 ≤ 4% | 4.86%, 4.33%, 2.63%: two views over it | **relaxed** |
| 5 | Ambient: no pixel below 0.6 × its indirect share | the cavity is unchanged; the sky-only fixture (relief with no depth) still 0.6 or more | yes |
| 6 | Per light mean Δ ≤ 1/255 | **now ≤ 2/255**, and each light must change more than 10% of the pixels it lights (the fixture: moon, lantern, lamp) | relaxed |
| 7 | Moon: differs only by cavity | **withdrawn**: the moon takes the slopes and the self-shadow now | — |

Thresholds 4, 6 and 7 held the relief subtle, which is what was found wanting. Threshold 4 measures how far the frame's colours move, and a joint that truly sinks moves them; luminance (3) is the one that still guards against a darker or lighter world.

**New fixture checks** (`tests/surfaceReliefWebGL.test.ts`, `tests/renderRelief.ts`):
- **Parallax.** Hollows seen aslant move toward the eye by the amount the depth and the view give: at least 40 marks matched, 95% of them shifted the right way, and the median within 0.6–1.4 × the expected shift.
- **Self-shadow.** Studs under a moon at 35° each darken the floor on their far side (by more than a quarter of the floor's light) and leave the near side within 8%.

## Stills
Curwen's crypt, held A/B in one session at 1280×720, ×2.5 gain (`window.relief.set`), off → on:

| View | Arguments | Pixels changed (`main` → now) | Mean |Δ| luminance (`main` → now) |
|---|---|---|---|
| Third person, the flags | `p:0:-7:2.6:0:-1:0` | 4.84% → 31.26% | 0.79 → 8.24 |
| Along the wall | `p:4:-6:1.7:5.6:6:1.6` | 4.37% → 17.77% | 0.61 → 3.37 |
| Toward the torches | `p:1:0:2.2:5:4:0` | (`main` on only) → 19.00% | → 4.57 |

**What it looks like:**
- The flags stand proud, and their joints sink with a lit far wall and a shadowed near lip.
- A low look along the floor shows the joints as grooves, not lines.
- Toward a torch, the lit rims are bright: the strongest the relief gets.

## Cost
- **Held frames in the game** (SwiftShader, 1280×720, the crypt; off → on): `main` +3% to +6%; now +10% to +17%. The march is the cost: up to 40 steps on the base and the patch, more on a road with its edge.
- **Samplers:** unchanged, 13 at most.
- **Uniforms:** `uReliefSlot` is five `vec4`s, where it was five `vec2`s, each of which already took a vector.
- **Making the sets:** unchanged.
- **Hardware GPU:** still unmeasured. The setting turns all of it off.

# The review (2026-12-21)
**Why:** asked after the parallax: "Review the update again and make it look even better in every way". Stills of every material, light, weather and angle (held A/B in one session each), and the shaders read line by line.

## What was found
- **A glowing seam.** In the Outsider's nave, a joint's wall facing the lantern took up to 2.5 times the flat wall's light: more than any wall facing the lantern, a bright line at every joint. The lamps took the turned normal in their facing alone, unbounded.
- **Joints like piping.** The crypt's joints caught the highlight on their floors and on the facets' rims, so they read as raised rims, not grooves.
- **Dashes on the Library's runner.** The parallax moved a 4 mm pile, less than a texel, and stirred the weave into dashes.
- **Flat brick, alike setts.** Each brick's face was flat, and every sett a dome like the next.
- **Ghosts.** Where the ground's turned copies cross-fade, each copy marched its own way, so both showed at once, one beside the other.
- **Pools of sky** (found while this was being done). With water in every kind's hollows, the low view in the rain stood pale pools in the leaf litter and turf, 31% brighter there than with no relief.
- **The far faces took the near faces' steps**, counted in texels of the full-size tile, when the mip they read has a quarter or fewer of them.

## What was done
- **Each light bounded** (`shaders/common.ts` `turnedShare`).
  - The facet is `n − gradient`, unnormalised, so a tile takes in what the flat face would.
  - Its light over the flat face's, both lifted by `wrap` (0.15), eases toward what a face turned full to the light takes, and never passes it.
  - The lantern, the lamps and the moon all take it, and it is exactly 1 where there is no relief.
- **Highlights toward the crests** (`gloss`: from 0.3 of the form, whole at 0.75), the moon's glint on the facets as the lantern's.
- **Water where the ground holds it.**
  - In rain, a realm's damp, a road's ruts or a drowned hall, the hollows fill to `water` (0.25 of the form at the wettest), times the kind's `pool` (`data/surfaceRelief.ts`).
  - The water is a puddle: flat, darker by 0.3, a mirror to the post pass, ringing under the rain.
  - What is laid or hard holds it whole: cobble, stone, slab, brick, rock, tile, mud, flesh. Wood and dirt hold 0.6 of it, rot 0.5.
  - Turf, leaf litter, sand, gravel and snow drink it.
  - **Since 2026-12-31 (docs/RAIN.md)** a joint away from a puddle is dark and damp and no more: the mirror and the waves in every crack read as water under the paving. A puddle has one level for
    joints, stones and all, and turf, leaves and gravel hold a little (0.3 to 0.4), so that their deepest dips are puddles, seen, with the grass gone under.
- **The hollows filled first.** A road's drifted dirt fills its joints to 0.85 of the form at the dirtiest, the setts' tops clean. A realm's coat lies in the hollows first, its crests showing through (`coat`).
- **Layers meeting by their forms** (`shaders/relief.ts`).
  - Where two layers meet, the higher form shows over a band `blend` (0.12) deep. This applies to the ground's turned copies, a road's ragged edge (setts standing out of the turf), a patch (in the ground's hollows first) and a region's border.
  - Two copies of one layer compare their forms as they stand (`heightShare`).
  - Two layers compare each about its own mean (`heightShareAbout`), read from the atlas's last mip: one texel, made by the GPU as the layer is.
- **The Library's runner** has no parallax (`deep` 0); its slopes and cavity stay.
- **The march's steps** are counted in texels of the mip the form is read at: from 6 to 40 into the form, from 3 to 10 toward the light.
- **The forms** (`textureMasonry.ts`).
  - A brick's face is pillowed and leans a little its own way, and a few are spalled.
  - A sett is tilted its own way, one in seven sunk lower, its top pitted.
  - The colours are unchanged to the byte.

## A second look (Codex's review)
- **The key light weighs only what reaches the point.** The self-shadow is marched toward one key light, the lights summed by direction. Each was weighed by its falloff and colour alone, so a torch behind a wall, or a lit window on a house's far side, could turn the shadows of the lights that do reach. Each light is now weighed as the lighting takes it: the face's turn to it, its shadow map (lantern, moon, each lamp), a window's glass and opening, and the lamps' ceiling. In the fixture a lamp whose glass faces away from the floor moved 8,774 pixels of the moon's shadows; it moves none now.
- **No glint where the form keeps the light off.** The moon's and the lantern's glints now take the self-shadow, as the lamps' and the floor's streak already did. A plateau in a ridge's shadow glinted at 178 of 255 with its diffuse light gone; it shows nothing now.
- **Cost:** none added. The moon's, the lantern's and the lamps' shadow lookups moved ahead of the relief and are read once; the key light reads the lamps' shadows from `lampShade`.

## Thresholds
| # | Threshold | Result | Pass |
|---|---|---|---|
| 1 | Off: 0 bytes differ | the fixture's off and no-layer cases unchanged | yes |
| 2 | Base colour RGB identical | `tests/textureParity.test.ts` unchanged | yes |
| 3 | Mean luminance within ±2% | held stills, off → on: the hub's low view +0.5% dry, +0.2% in the rain; the cobbles in the rain +0.8%; Dunwich +0.5% | yes |
| 6 | Per light mean Δ ≤ 2/255 | **within 1/255 again**: moon −0.33, lantern −0.65, lamp +0.10; each changes 84–96% of what it lights | yes |
| new | No lit pixel past a face turned full to the light | 0 of 139,854 read (22,669 with the bound taken away); the most 1.022 of the ceiling | yes |
| new | Water at a pit's floor, none where the ground drinks it | in a drowned hall's damp a pit's floor is a mirror (alpha 235, against 240.6 dry); the same pits in a kind that drinks it 240.6; the floor between them unchanged | yes |
| new | Two layers meeting at an even share keep half each | 0.495, one form lying 0.35 higher than the other (0.954 compared as they stand) | yes |

One lean is left. Leaf litter is bare between its leaves, and turf is not, so their forms are shaped unlike each other. Compared about their means (0.525 and 0.503), the litter still shows a little more than its share where the two meet: in the hub's low view its fringe is 10% brighter, as leaves lit by the lantern where a brown smear was. The frame moves 0.5% and the ground 0.9%.

## Stills
Held A/B in one session each, at 1280×720 (SwiftShader):
- **The nave's seam:** the bright line along each joint is now a lit lip, as on the wall beside it.
- **The crypt, low:** the joints read as sunk grooves, the flags' rims lit and their floors dark.
- **The Library, low:** the runner is clean (its yellow rails are the room's own, in the picture with no relief too).
- **The wall:** each brick pillowed, a few chipped, leaning apart.
- **The cobbles:** each sett tilted its own way; at the road's ragged edge the setts stand out of the turf.
- **The rain:**
  - The setts' joints hold water that mirrors the sky, as the game's own puddles do. (Until 2026-12-31: docs/RAIN.md.)
  - The leaf litter and turf beside the road hold none: the low view +0.2% over no relief, where it was +31%.

## Cost
- **Held frames** (SwiftShader, the sum over fifteen views, off → on): +8.3% at the parallax, +7.9% now. A single view moves ±15–25% between identical runs, so only the sum is read.
  - The bound, the gloss and the water are a few operations each.
  - Where layers meet, each reads its mean once from the atlas's last mip: up to four taps of one texel.
  - The far faces march fewer steps.
- **Uniforms:** unchanged. A slot's `pool` rides in `uReliefSlot`'s fourth component, which was 0.
- **Samplers:** unchanged.
- **Hardware GPU:** still unmeasured. Settings › Display › Surface relief turns it all off.

# The faces displaced up close (2026-12-21)
**Why:** asked after the review, with two pictures of straight edges seen steeply (a brick house's corner in Arkham, a dungeon doorway's jamb): "It's still flat". Depth and height should be "visually apparent from the sides", on every texture. Asked too was whether the parallax should stay, since it "appears to increase the thickness of the creases". Both were right. A parallax moves the picture on a flat face, so the face's edge stays a ruled line from every side; and far off, where a joint is a pixel or two, moving the uv only widened it.

## What was built
- **Near the eye, every face with a form is truly sunk by it** (`shaders/displace.ts`).
  - Within 10 m it is drawn again as patches of fine grids, each point moved into the face by the form (a kind's `deep`, metres). A joint is a groove, and a corner, a jamb or a kerb shows its notches against what lies behind it.
  - The faces only sink: nothing stands out of its collider, or of the wall as it was.
  - The form is read as the colour is: the road, the border, the patches and the ground's turned copies, blended by the same shares.
  - What is lit, shadowed and patterned is still the flat face (`vWorld`). The slopes, the cavity and the form's own shadow go on as they were.
- **Where faces meet** (`displaceMesh.ts`, read once a mesh).
  - Two faces at an angle are joined where their sunk planes cross, so a joint runs round a corner and cuts it back.
  - A seam and an open edge are held still, and so is a piece too thin for its form (a board's edge, a rod).
  - What goes round (a limb, a post) goes in by a fifth of the radius it has there at the most (`GIRTH`, 2026-12-22).
  - A sheet laid on another face (a stain, an inlay) is not pinned at its rim. Laid by the same uv it goes in with what it lies on; by another it lies flat on it.
- **Patches, not a finer world** (`displaceTess.ts`).
  - A face is cut once into cells of half a metre at most, kept in a table on the GPU (2,048 × 512 texels of 16 bytes: 16 MB).
  - Each look then only says how finely each cell is drawn: a point every 6 mm for each metre from the eye (about two pixels), every 3.2 mm along a corner (one). The counts come from a short ladder, so a view takes few draws.
  - The vertex stage reads the form at the mip that spacing can carry, and is told the spacing with the picture (`uNearStep`): a picture of fewer rows has coarser grids.
  - Two cells meet at the very same points whatever their grids, so no crack opens between them.
- **Off the frame** (`nearEngine.ts` in a worker, `nearWorker.ts`). Reading and cutting a street takes the better part of a second. It is done ahead of the eye, the nearest first; the scene's side (`displaceField.ts`) takes each finished picture whole, in one frame. Where there is no worker the same work is done 2 ms a frame.
- **No further in than there is room** (`displaceRoom.ts`, 2026-12-22; below).
- **The flat faces give way to the patches** (`aNearCut`, `uNearRelief`). They are cut away inside the reach and the patches past it. Toward the rim the form eases out, and both are drawn over the last 25 cm, where neither is displaced. Two meshes of one geometry (a room's door frames) are cut both or neither, but for one whose box lies wholly past the reach: it is drawn flat there either way.
- **What moves is flat.** A mesh that moves, changes or goes is dropped at once and drawn flat, and taken again once it has stood still 0.4 s. It then sinks to its depth over 0.35 s. What is only hidden is kept, and none of its patches is drawn until it is shown, even where its first picture comes meanwhile.
- **Only what is seen, and each pixel lit once** (2026-12-22; "What a frame of it costs", below).
- **A texel on a steep side is blended** into those beside it, from a slope of 0.4 to 0.7 (`flank`). Crisp, it hung down a joint's side as a tooth. What is face keeps its texels crisp: three quarters of a brick's lies under 0.36.
- **The parallax is gone.** With the relief on, no uv is moved. The key light's ray is still marched for the form's own shadow. With it off, the old colour-alpha parallax is drawn as on `main`.
- **Brick's joints deepened,** from 3.5 cm of form to 5.5. A brick's joints lie at a quarter of its form and not at its floor, so 3.5 sank them only 2.8 cm, in bricks half a metre long. They now lie 4.4 cm deep, as the stone's do (4.3).

## Thresholds
| What | Bound | Measured |
|---|---|---|
| Relief off: the picture as `main` drew it | the same to the bit | 0 pixels |
| Relief on: a uv moved by a parallax, a form or none | none, to the bit | 0 pixels |
| The base textures' colours (`tests/textureParity.test.ts`) | unchanged | unchanged |
| A corner seen side on: how deep a joint cuts it | most of 8.4 px (a 4 cm form) | 0 at a crest to 9 at a joint |
| Pixels seen through, in five views and walking | 0 | 0 |
| What a mesh that moved leaves behind | the flat face, to the bit | 0 pixels |
| The sky's light alone: what the slopes change | none | 0 pixels |

## Cost
Measured in the game on a software renderer, 640 × 360, the reach its whole 10 m. What a graphics card makes of it can't be told here: the triangles and draws can. The triangles are those cut for each place, all of them drawn at first; what is drawn of them since is in the next section.

| View | Patches | Their triangles | Their draws | The whole frame |
|---|---|---|---|---|
| House corner, Arkham | 3,216 | 1,319,584 | 58 | 1,874,779 in 242 draws |
| The same, two metres from it | 3,993 | 1,905,416 | 64 | 2,216,056 in 223 |
| Street, Arkham | 1,847 | 596,008 | 26 | 1,125,984 in 256 |
| Open ground, Arkham | 1,867 | 663,336 | 28 | 1,628,697 in 263 |
| Doorway, Red Hook vaults | 5,896 | 2,352,288 | 58 | 3,209,542 in 276 |
| Floor, Red Hook vaults | 5,859 | 2,877,212 | 55 | 3,770,541 in 279 |

Walked, with nothing drawn, so the near field's own work alone is timed:

| Walk | Reach | A look's answer comes after (median / most) | Work in a frame (median / 95 % / most) | Triangles (median / most) |
|---|---|---|---|---|
| Arkham, 30 m at a walk | 10 m throughout | 19.8 / 35.9 ms | 0.1 / 2.1 / 2.8 ms | 843,090 / 967,184 |
| Arkham, 30 m at a sprint | 10 m throughout | 18.8 / 28.7 ms | 0.2 / 2.2 / 2.7 ms | 815,082 / 952,568 |
| Red Hook vaults, 20 m at a walk | 10 m throughout | 18.8 / 35.5 ms | 0.1 / 2.1 / 2.9 ms | 2,127,452 / 3,182,372 |
| Out of the vaults, 20 m at a sprint | 10 m throughout | 22.2 / 40.9 ms | 0.3 / 2.3 / 2.5 ms | 847,186 / 904,364 |

- The first look at a new place: it is read in 0.2 to 0.8 s and cut in 0.1 to 0.25 s, in the worker, and spreads out from the eye at 20 m a second. The worst frame while a dungeon first loads is 10 ms, 2 to 3 ms after.
- Memory: the table's 16 MB on the GPU, and as much again in the page and in the worker.
- Settings › Display › Surface relief off takes all of it away: the worker is let go and the table thrown.

## What a frame of it costs (2026-12-22)
**Why:** asked: "The game got from 40-60fps to 20-25fps, please fix the performance without compromising quality." The table above says why it could: millions of triangles. A software renderer had shown only a fifth more a frame in an open place, and that was taken for the cost of it. It is not one: a graphics card pays for small triangles in ways a processor hides.

**What was found** (seven views, the patches of each taken out and counted):
- Of a picture's patches 45 to 69 % were outside the screen, and each still ran the heavy vertex stage in every frame: a picture is cut for a cone 30° wider than the view, so that turning shows no hole.
- What was seen was lit 3.2 to 3.6 times over. A card shades in blocks of two by two pixels, and a triangle smaller than a block pays for the whole of it, with the heaviest shader in the game. Each point carried some thirty numbers to it besides.

**What is done instead:**
- **Which patches the camera sees is found each frame** (`nearSight.ts`, 0.2 to 1.3 ms here), and those alone are given to the GPU. The room round the edge of the view is kept for turning, and costs nothing while it is not seen.
- **The patches are drawn first to two targets of the field's own** (`draw`, called by `render/pipeline.ts` just before the picture), which say of each pixel only which patch it shows and where on it. That shader does next to nothing, so small triangles are cheap. Where on it is put in sixteen bits by plain arithmetic (`nearShareBits`, `nearShareOf`), never by `packUnorm2x16` and `unpackUnorm2x16`: some Macs give nothing for those, and showed each patch as a block of one colour (2026-12-23).
- **Then each pixel is lit, once.** A rectangle for each material, about what is seen of it, runs the world shader over its own pixels, and finds from the table what the vertex stage used to hand on (`nearResolve`). It is drawn before the world, so what lies behind is not lit at all.
- **A flat face that gives way to a patch is parted by a branch** (`nearLeft`) and not discarded and then run on with: some cards light a discarded pixel to its end.
- **In the sea's mirror and a hall's the faces are flat** (`aside`): those pictures are half the size and less, where a joint's depth is under a pixel. This and a thin picket's grain (below) are all that is not drawn as it was.

**The picture is as it was.** Fourteen views were drawn by the old code and the new with the same camera, clock and lights. Between two pictures of the old code alone 0 to 7 % of the pixels differ, by what moves.

| View | Old against new | Old against old |
|---|---|---|
| House corner, Arkham | 0.49 % | 0.51 % |
| Doorway, Red Hook vaults | 4.22 % | 4.00 % |
| Floor, Red Hook vaults | 6.78 % | 6.61 % |
| Nave, Starry Wisdom | 0.17 % | 0.01 % |
| Barrel, wood | 0.27 % | 0.01 % |
| Shore by Y'ha-nthlei, a house in the water | 0.21 % | 0.00 % |
| Before the mirror, the Waite house | 5.62 % | 0.26 % |
| Fence, Arkham | 7.01 % | 0.09 % |
| The same, two things off | 0.18 % | 0.10 % |

(Pixels more than 2 of 255 apart.) Before the mirror all that differs is in the glass: the investigator's own reflection, which had moved, and the grain of the floor. The two things are why the round pickets differ. The damp's streaks run along a face by its normal times the place in the world, so on what is round each pixel falls on another number of the noise, before as now: the speckle is as strong and otherwise dealt. And a picket too thin to be cut was one large patch, whose grain the PS1 wobble moved by up to a texel: it is mapped truly, as the rest of the field is.

**What it costs now** (640 × 360, the software renderer; the field's own share is the frame with it less the frame without):

| View | Patches seen, of all | Triangles, before | Now | The field's share, before | Now |
|---|---|---|---|---|---|
| House corner, Arkham | 1,804 of 3,206 | 1,314,496 | 731,864 | 1.1 s | 0.3 to 0.5 s |
| Doorway, Red Hook vaults | 1,806 of 5,896 | 2,302,702 | 799,354 | | |
| Floor, Red Hook vaults | 1,503 of 5,859 | 2,877,212 | 736,716 | 1.2 to 1.4 s | 0.3 to 0.5 s |
| Nave, Starry Wisdom | 2,905 of 5,720 | 1,895,964 | 849,152 | | |
| Trunk, Dunwich | 4,243 of 6,955 | | 603,972 | 1.3 to 1.7 s | 0.4 to 0.5 s |
| Shore by Y'ha-nthlei | 750 of 4,902 | 3,357,484, and again in the sea | 617,352 | | |

- By the sea the whole frame went from 7,353,343 triangles to 1,188,773: the reflection had drawn the field a second time.
- The relief on the flat faces, without the field, is 0 to 3 % of a frame there.
- The seconds are a processor's, playing a graphics card. What a card gains has to be read on one (F3).
- **Left as it is:** a grid no finer than a pixel *as seen* (a floor running away from the eye has its points closer than that). It would save 15 to 25 % of the triangles, on the faces seen steeply, for which all of this was asked.
- `?debug` `window.near.stats`: `seen`, `drawn` (their triangles), `lit` (materials) and `seeMs` are the last frame's; `patches` and `triangles` the whole picture's.

## No further in than there is room (2026-12-22)
**Why:** the first build sank a face by its form whatever lay right behind it. Where that was nearer than the form is deep, it came through the joints. In Innsmouth a barrel's hoop, two centimetres before its staves, was chewed to pieces, the setts hung in rags over a deck buried a centimetre under them, and a stone panel on the boards had a ragged rim.

- **The rule** (`displaceRoom.ts`; `displace.room` in `data/surfaceRelief.ts`): a face goes in no more than 85% of the way to the nearest surface behind it.
  - The way is measured at the corners of a face's patches and kept in the table, a byte a corner. The vertex stage takes that share of the depth (`nearRoom`).
  - Surfaces within 6 degrees of level are measured to the plane behind, so it is exact between the corners too. From 6 to 20 degrees the nearest point counts as well. What crosses more steeply holds nothing: only a strip along the crossing is as near.
  - Where faces meet, a point has the least room of theirs, so no crack opens.
- **In step, nothing is held.** Two surfaces of one form whose uv read the same texel, or whole tiles from it (a brick frame 2 cm before a brick wall), have their joints in the same places and stay as far apart as they were.
- **A sheet laid in another's very plane** lies flat on it, unless the two go in step.
- **What has no form holds too** (`userData.nearHolds`: a pane, a rug, iron, a glow). The engine reads it and never cuts or draws it. What moves, sways or is a body holds nothing.
- **What is buried is not drawn.** A patch that lies whole under the ground, or under one smooth surface of its own mesh, is left out, and holds nothing over it. Another mesh never buries a thing: it may be hidden by itself, and the hole would be seen.
  - Its own mesh buries only what no one sees into from the side: what it touches (within 2 mm), or stands on closed all round. From the middle of the patch a line of sight goes out sixteen ways, a hair over it and half way up the gap, twelve times as far as the gap is wide (past that one sees in at less than five degrees). Where one gets out from under what is over it, past nothing that stands in the way, the patch is drawn.
- **What stands about a mesh is read before the mesh is cut.** Where one comes later, or goes, what it changes is cut again, and its last patches stand until then: a panel whose backing has gone goes in whole again.

Measured on the game's own meshes, every patch sampled at its middle. "Comes through" is where a joint is deeper than the way to what is drawn behind it, the two within 20 degrees of level:

| Where | Displaced | Comes through, before → now | By more than 1 cm | Buried, not drawn |
|---|---|---|---|---|
| The 28 dungeons and the land under them | 3,453,000 m² | 21,080 → 88 m² | 12,903 → 21 m² | 2,729 m² |
| The 20 open arenas | 1,228,000 m² | 2,698 → 170 m² | 2,081 → 46 m² | 5,158 m² |
| 95 chunks, the busiest of every realm | 560,000 m² | 2,246 → 252 m² | 1,715 → 135 m² | 793 m² |

- What is left is mostly ring walls and round towers whose sections run into each other at 15 and 18 degrees: a joint is 2 cm past in a strip along the crossing, the same stone on both. The rest is small lumpy stones folded over themselves, and faces meant to be one plane that rounding sets half a millimetre apart.
- Held in part: 3.2% of the dungeons' surface, 0.9% of the arenas', 2.5% of the chunks'. The rest is as deep as it was.

What the engine does in the worker, without the rule and with it (Node, the code warm; three runs with it):

| Place | First load | A look while walking, mean | The longest look | The longest step |
|---|---|---|---|---|
| House corner, Arkham | 252 → 295 to 319 ms | 4.3 → 2.9 to 4.8 ms | 12 to 30 ms | 4 to 6 ms |
| Red Hook vaults | 613 → 571 to 814 ms | 7.4 → 6.9 to 10.0 ms | 25 to 31 ms | 6 to 10 ms |

## Wood and bark (2026-12-22)
**A texture of its own.** The trees wore the planks' (`wood`). Its joints run straight up a trunk, and sunk 1.2 cm the pictures of them on and off were alike. What grows now wears `bark` (`render/textureBark.ts`):
- Long plates some 9 cm wide, between furrows that wander, meet and part again, 5 cm deep on a trunk half a metre through and thicker, less on a thinner limb. Breaks cross them every 25 cm or so, at a slant, each ridge's at its own height.
- A furrow that runs up a round trunk is hardly seen from the side: 4 cm wide, it takes under a millimetre off the outline, for the next ridge stands before it. So each plate stands out by its own measure and lifts at its lower end. On a trunk 60 cm through, the outline comes and goes by up to 4 cm.
- Its colour is the planks' on the average (89, 65, 55), so no wood is darker or lighter than it was. It is worn with the relief off too: that, and sawn wood that stands still in the wind, is all that then differs from before.
- It is on every tree, conifer and growing bush, their roots, fallen logs and stumps, the grove's and the horned tree, the gallows oak and the Gorgon's. What was sawn or broken through is the planks' still: a stump's top, a log's ends (`propKit.ts` `flankAndEnds`).
- It runs straight along each limb at one size on every tree, a metre and a half to a repeat (85 texels to a metre). The library's own UVs were its rings' girths in metres as modelled: the lines drifted round a narrowing trunk, and one fitted to a wide collider had them twice as broad as long. `floraData.ts` `straighten` lays them anew as a model is read, and `floraKit.ts` by the metre as it stands.

**Sawn wood.** Fences, crates, carts, barrels and porches shared one material with the trunks, which the wind bends, and so had no form. Now `wood` bends in no wind and is sunk like any wall.

**In the wind.** What sways has a form too, but for grass and leaves (`worldMaterial.ts`). The wind moves a trunk in the vertex stage, at the flat faces' own corners and straight between them, so its patches must go exactly as those corners do.
- What the wind does with each corner (its lean, its plant's phase, its bough's reach and phase) is packed in 32 bits (`displaceMesh.ts` `packBend`), in the number a face's own corners had to spare in the table.
- The wind, the bodies' parting, the trodden lane and a blast are one function of the world shader (`swayed`). The flat vertices call it with their attributes, and a patch with its face's own corners (`nearCarried`), as it already took a failing mind's warp.
- How much of a point each of those corners has is written down as the face is cut (`displaceTess.ts` `packPlace`, one texel a patch), not worked out in the shader from where the point stands (2026-12-29). That took a division by the face's area, and the baked stones have triangles a hundredth of a millimetre wide and a metre long: their points came out at tens of thousands of times a corner's share, and were thrown across the sky.
- Such a sliver faces no way of its own either: `displaceMesh.ts` `SLIVER` takes its facing from its corners' normals, and `nearSight.ts` never gives one up as seen from behind.
- Two triangles are one face only where the wind treats the corners they share alike.
- A twig thinner than 5 cm stays as it was.

**What it costs.** The busiest woods of Dunwich, the Dreamlands and the Black Wood (Node, in the worker): 0.4 to 0.8 s to read the first time, 4 to 8 ms a look on a walk of 12 m, the reach 10 m throughout; 1.2 to 1.6 million triangles in 8,000 to 11,200 patches at the most, all round the eye. The table is under a third full.

## What it leaves
- Past the reach the faces are flat, and so is what the eye turns to within a frame or two of turning, eased in.
- Fine mortar away from corners is coarser than its texels at 6 m and more: the grids are two pixels there, one along a corner.
- Seams in the uv and open edges stand unsunk for 3 cm. Trim and dressed stone sink only as far as they stand out (9 and 24 mm).
- What moves of itself (a turning wheel, a swinging sign) and what is drawn as instances has the slopes and the form's shadow, and stays flat. What is pressed down, a body, a blade and a leaf have no form at all, as before.
- A smaller picture has a shorter reach and coarser grids, in proportion to its rows.

`?debug`: `window.near` (`stats`; `hold(false)` shows the flat faces, `hold(true)` the displaced; `finish()` makes the whole field at once and says when; `clear()` begins it again). Tests: `displaceMesh` (what a mesh is made of), `nearEngine` (that every point two cells share is one point, for grids of any fineness, and that a picture taken in steps is the one taken at once), `nearField` (the scene's side: what is taken, dropped, cut and grown) `nearReliefWebGL` (drawn: the notches of an edge, no pixel seen through, off the same to the bit) and `nearPlaceWebGL` (drawn: each point of a wall where the flat wall has it, on a card that cannot unpack sixteen-bit shares too).

# The open land's grounds painted anew (2026-12-23)

**Since 2026-12-31 the realms wear photographed grounds instead (docs/GROUNDS.md).** What is told here is still so of the painted ones: they are what stands in for a photograph until its file has
come, the snow is one of them, and so are the sinew of the Black Wood and the flags of the outer places' roads. The table says where each *was* worn.

The eight natural grounds (grass, dirt, mud, rot, sand, snow, gravel, leaves) are 256 texels a side, 64 to the metre, twice a wall's, and are
painted thing over thing (`render/groundPaint.ts`): the soil, then every blade, stone, leaf and flake on it, each laying its colour and its
height at once. So the colour and the form the relief reads are one picture. The relief's own sets stay at 128: `heightAt` gives the mean of the
four texels a form's texel covers.

Ten realms' open land was drawn with what was made for something else: a room's flags, a wall's stone, a creature's flesh, the sea's
water. `render/groundFaces.ts` gives each a ground of its own (`render/textureGroundFar.ts`), and every road of cobbles its setts:

| Face | Where | What it is |
| --- | --- | --- |
| `flag` | K'n-yan, the Piping Dark, slab roads | great flags in courses, dished, chipped, cracked, moss in their joints |
| `cyclops` | R'lyeh | faces of green stone that meet at no right angle, slime and barnacles |
| `lattice` | the Pale Lattice | six-sided plates of clouded crystal, each cut with a figure of its own |
| `lava` | the Court at the Centre | black glass that ran and cooled in ropes, cracked in plates, ash in the cracks |
| `fungus` | Yuggoth | bracket upon bracket of fungus over black grit, threads through the soil |
| `sinew` | the Black Wood | sinew in bands, membrane between, veins and roots over it |
| `mere` | the Beyond, the Gate of Spheres | still black water, rings meeting rings, a net of thin light |
| `crag` | a shore of bare rock (it was the Cloud Summit's bare patches too, until its snow lay whole) | rock split by frost into shards, snow in the clefts |
| `setts` | every cobbled road and town | setts in rough courses, domed by wheels, some sunk or gone |

A realm's ground in `data/regions.ts` keeps its name, so what it sounds like, what it prints and what grows on it are as they were.

Snow's mean is 0.72 of what it was: the land's tints are doubled for grounds half as pale, so the lantern had burnt it to plain white.

The atlas and the seventeen grounds take 0.7 s and 0.06 to 0.2 s each to paint, so they are painted on other threads. Since 2026-12-28 so is every
other surface of the world, with the form it is lit by, all of it before the menu opens (`render/madeAhead.ts`, `madeWorker.ts`; docs/TITLE.md). Name
a new surface, or an old one worn with a new seed, in `render/wornSurfaces.ts`: what is not there is painted where it is first wanted, and that frame
waits for it (`tests/wornSurfaces.test.ts`).

# Snow that gives way (2026-12-23)

Reported: "I don't like the snow texture, can you make the whole floor look and behave like real snow please?", "but also make sure it doesn't
affect FPS a lot". The snow was a painted tile of scales, found again every four metres, with prints laid on it as flat marks.

## What was built

- **A surface, not a picture.** The tile is loose powder now, all but even (`textureGround.ts` `powder`). What the eye reads is height: the wind's
  swells, ridges and ripples, one tile of slopes made in code (`render/snowDrifts.ts`), laid over the land at two sizes that never fall in step and
  lit by the true lights (`render/shaders/snow.ts`). Facets of it glitter by the moon and the lantern; before a gale powder races over it.
- **A field of what has pressed it** (`render/snowField.ts`, pure): metres of depth on a grid of 2.5 cm, kept in pieces where they were pressed (some
  two kilometres of trail), with a lip of what was pushed aside. It fills in by a clock of its own: a print is half gone in five minutes and whole again
  in twenty on a calm night, seven to twelve times as fast in a gale or a storm.
- **What presses it** (`render/snowPrints.ts`), each in its own shape: the very soles of the investigator, a companion and the people, as they are
  posed, who stand down in it to the bottom of their prints; knees, hands, hips and backs in a roll or a fall; creatures by their stride and breadth, a
  crawling one in a trough; wheels and hooves; a blast's crater with its clods; oil that burns and melts it; the dead, limbs flung as they fell.
- **A road through it** is a trail many feet have used: half as deep, dented all over by old prints, duller, and so seen from far off.
- **How it is drawn.** One texture of three layers (near, far, drifts; the ground's shader has room for no second). Within the near field the faces are
  truly sunk by it (`shaders/displace.ts`), to 46 m it turns the slopes, throws the light's shadow into a print and lets some light through, blue.
- **Tones of its own.** The palette's greys turned blue snow slate-green, lilac and mint. A realm that is all of one matter may name up to 24 tones
  (`Look.tones`, `render/realmPalette.ts` `TONES`); the Mountains and the Cloud Summit do, chosen by measure from the game's own pictures.

## What it costs

Whole frames of the game (640 by 360, the software renderer here, the median of twenty, the investigator at one spot in the Mountains):

| View | Before | Now |
| --- | --- | --- |
| the game's own camera | 920 ms | 844 ms |
| at eye height | 932 ms | 875 ms |
| down at the snow | 848 ms | 730 ms |
| from above, far | 786 ms | 779 ms |

- **Trodden all over**, 1600 prints edge to edge under that third view: 795 ms, against 780 with none in the same run.
- **The processor**: 0.19 ms a frame at a walk (0.06 of it the prints, 0.09 the texture's bytes), and 3.6 KB a frame sent to the
  graphics card. The drifts take 0.15 s, once, laid 1 ms at a time over some 150 frames or made whole behind the loading
  veil; and 12 MB are kept, only once there has been snow.
- **The shader** of a ground that is snow and nothing else is built in 1.7 s where the old took 10.5, for it holds none of the other grounds' code.
- On a graphics card it was not measured.
