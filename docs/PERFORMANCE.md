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

## What the game sets by itself

The default resolution is 640 × 360 (1.6× the picture's own 400 × 225) and the standard maximum is 800 × 450 (2×). Settings ›
Display offers 320 × 180, 480 × 270, 640 × 360 and 800 × 450 directly; an optional higher resolution (960 × 540, 2.4×) is
collapsed by default and carries an immersion warning. Choices from before that warning return to 640 × 360 once; lower
choices and a newly chosen optional resolution are kept.

On a first launch (no settings kept, no choice made) the first seconds of play are measured (4 s to settle, 5 s measured). If the
average is under 55 fps, or the 1% low under 40, the picture steps down a rung of this ladder, and is measured again (1.5 s to
settle, 5 s measured), at most two steps; under 28 fps, or with too few frames to judge at all, it steps down two. Fog and
shadows are always on: only the resolution moves. `render/autoQuality.ts`:

| Rung | Resolution |
| --- | --- |
| 0 (default) | 1.6× (640 × 360) |
| 1 | 1.2× (480 × 270) |
| 2 | 0.8× (320 × 180) |

It says so once (*PICTURE SET FOR THIS COMPUTER · SETTINGS › DISPLAY*). A player who has any setting kept is never touched, and one
who changes a setting while it measures is left alone. A page that was not showing while it measured is measured again from the
start. It does not run in `?debug`, `?bench` or the arena.

## Where the time goes (read from the code, not measured)

The picture is drawn in one pass at 400 × 225 × the resolution setting, then graded and upscaled. No setting turns the rest off:
the moon's shadows (a near map every frame and a coarser far one every third), the lantern's, the volumetric fog (a march
against the depth buffer), the sea's reflection (only where the sea is about) and the nearest lamps' shadow maps (each drawn
every other frame) are always drawn. The sea's mirror and a hall's mirror are sized from the picture, so a lower resolution
setting pays less for them too. The sim runs at 60 Hz and the draw count of a busy place is in the low hundreds.

## Results (to fill)

| Machine | GPU | Result | 1% low | Notes |
| --- | --- | --- | --- | --- |
| | | | | |
