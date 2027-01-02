# Performance

How the game is measured, what it sets by itself, and what to expect. **Numbers for real machines are not in here yet:**
every run so far was in a cloud container with software rendering (about 1 frame a second), which says nothing about hardware.
Run the benchmark below on the machines you care about and write the results into the table at the end.

## Measuring

- **F3** (or `?perf`): the frame meter, in any build: frames a second, the 1% low (the frame rate of the slowest hundredth of
  the frames: stutter, which an average hides), the worst frame, and draw calls and triangles.
- **`?bench`** (with `?fresh`, for a new world): carries the camera through eight places in turn (the town's lamps, the moor
  and its weather, the reef's water, the ice city, the vaults and their torches, the sunken city and its colossus, the fungus
  cities, the court beyond), 5 s to settle (the land is being made about it) and 8 s measured at each, and prints a table and a verdict in plain words. The result is
  also in `window.__bench`. In the desktop shell: `npm run desktop`, then open the game with the benchmark's address, or run the
  dev build in it (`npm run desktop:dev`, `http://localhost:5173/?fresh&bench`).
- **Targets:** the verdict is *smooth* at 55 fps average with a 1% low of 40 or more everywhere; *playable* at 40 / 25.

### Comparing simulation changes

Run `node tools/sim_bench.mjs` with Node 24.2+ in each checkout, using the same Node version, dependencies and machine.
The replay follows the eight benchmark stops above, with 1,500 fixed steps of movement, attacks, dodges and rest at each.
It reports CPU milliseconds on the simulation thread, excluding world creation, travel, rendering and the state checks.
Every 30 steps it samples the player, camera, transforms, health, actors, movement, AI and fights. Compare the SHA-256
values per stop before interpreting the timings. A match covers those samples only. Use `?fresh&bench` for frame rates.

### Comparing fixed views

With `npm run dev` running and Playwright installed, run `node tools/render_bench.mjs 5173` (use the actual server port).
Set `PLAYWRIGHT` to the module path or `CHROMIUM` to the browser executable if needed. Run both builds in the same browser
version on the same GPU. The script seeds randomness, settles streaming at each stop with the simulation held still and
draws one complete frame per stop in order. During warmup it advances lamp fades independently of the frozen clock.
It checks for nearby water at the settled camera position before each draw. The run fails if the town has no lamp
shadows, any assigned shadow is still fading, or the reef skips its sea reflection. Each row gives draw calls,
triangles and a SHA-256 hash of the final PNG.
Comparing the same frame sequence matters because shadow maps refresh on different schedules. The counts measure work
submitted across all passes. Skipping hidden portions of large meshes can trade more draws for fewer triangles.

### Reference comparison against `94eda1e3` (2026-12-14)

These are local workload checks on Node 24.22.3 and Chromium with SwiftShader at 640 × 360.
For the baseline, run the same scripts against the older checkout.

| Measure | Before | After |
| --- | ---: | ---: |
| Simulation CPU per step, 12,000 steps | 2.370 ms | 1.123 ms |
| Triangles across eight full frames | 9,876,926 | 6,960,218 |
| Draw calls across those frames | 1,643 | 1,810 |

The eight sampled state hashes and eight PNGs matched. These checks cover fixed views and one replay.
Measure frame rates separately on target hardware, especially where draw-call overhead is significant.

## What the game sets by itself

The default resolution is 640 × 360 (1.6× the picture's own 400 × 225) and the standard maximum is 800 × 450 (2×). Settings ›
Display offers 320 × 180, 480 × 270, 640 × 360 and 800 × 450 directly; an optional higher resolution (960 × 540, 2.4×) is
collapsed by default and carries an immersion warning. Choices from before that warning return to 640 × 360 once; lower
choices and a newly chosen optional resolution are kept.

On a first launch (no settings kept, no choice made) the first seconds of play are measured (4 s to settle, 5 s measured). If the
average is under 55 fps, or the 1% low under 40, the picture steps down a rung of this ladder, and is measured again (1.5 s to
settle, 5 s measured), at most two steps; under 28 fps, or with too few frames to judge at all, it steps down two. Fog and
shadows are always on. With the resolution go the creatures' models (how far the finest reach, and whether they are drawn into the shadow maps) and
the lamps' shadows (2026-12-28), which cost the same whatever the picture's size; and the growth of the land (2027-01-02): how far off it is still drawn in full. `render/autoQuality.ts`:

| Rung | Resolution | Lamps that throw shadows | Faces of their maps in a frame | Growth: reach of its nearer drawings | Its moon shadows |
| --- | --- | --- | --- | --- | --- |
| 0 (default) | 1.6× (640 × 360) | 8 | 9 | 15 m and 48 m | yes |
| 1 | 1.2× (480 × 270) | 6 | 6 | three quarters | yes |
| 2 | 0.8× (320 × 180) | 4 | 4 | a little over half | no |

It says so once (*PICTURE SET FOR THIS COMPUTER · SETTINGS › DISPLAY*). A player who has any setting kept is never touched, and one
who changes a setting while it measures is left alone. A page that was not showing while it measured is measured again from the
start. It does not run in `?debug`, `?bench` or the arena.

## Where the time goes (read from the code, not measured)

The picture is drawn in one pass at 400 × 225 × the resolution setting, then graded and upscaled. No setting turns the rest off. Always drawn are:

- **the shadow maps**: the moon's (a near one every frame and a coarser far one every third), the lantern's, and the lamps' (`render/lampShadows.ts`: the eight nearest, six faces to a lamp in one sheet of 3072 × 4096, about 50 MB;
  the nearest two are drawn afresh every other frame and the rest every fourth, and never more than nine faces in one frame). These are paid in draw calls and triangles, by what stands about the investigator. To read one costs a point twelve looks into it for each lamp whose light gets there, and sixteen more
  at a shadow's soft edge (`shaders/softShadow.ts`), which is paid by the size of the picture;
- **what seats things on their ground** (`render/grounding.ts`, 2026-12-28): the shaded corners, the shadow at a thing's foot toward the lights that matter to it, and their smoothing. Some 220 texture reads to a pixel at the most, so it is paid by the size
  of the picture and by nothing that stands in it. A graphics card that cannot draw into half floats does without;
- the volumetric fog (a march against the depth buffer), and the sea's reflection (only where the sea is about).

The sea's mirror and a hall's mirror are sized from the picture, so a lower resolution setting pays less for them too, as it does for the grounding and the fog. The sim runs at 60 Hz and the draw count of a busy place is in the low hundreds.

## Results (to fill)

| Machine | GPU | Result | 1% low | Notes |
| --- | --- | --- | --- | --- |
| | | | | |
