# Hand-over at the pause of 2027-01-02: bench

**This is a pause report, not the hand-over.** The bench is unfinished: nothing has been through its three rounds of looking, and the docs and the test are not begun. I stopped at the author's word and am sending this only because the harness requires a report.

**State**
- Everything in my copy is committed on `wip/variants` (b74bef2ef) and the tree is clean. Nothing of mine is running.
- I have not pushed, as my task forbids it, so these commits exist only on this machine until you push them.
- These lie outside git and would be lost with the machine:
  - the mended `$S/bin/split_row.py`
  - the raw results in `$S/raw`
  - my sheets in `$S/variants_work`
- To go on, read `$S/wt/variants/docs/rebuild/progress/variants.md`. It has the commands, part numbers, chosen needs, half-done places and next steps.

**Done**
- **`split_row.py`:** it pads pages to sides that divide by 64 and resamples nothing. Tried on `row_built_low`, it gave 1408, 1152, 1536 and 1088.
- **`tools/props/pages.py`:** it takes pages of any side. `rack_halberds_rusted` (1192) and `brigandine_pole` (1504) both baked into a scratch folder.
- **Those two records are wrong, and the bake says so:**

| Model | Width x depth, true | Width x depth, in the record | Also |
|---|---|---|---|
| `rack_halberds_rusted` | 0.33 x 0.91 m | 2.30 x 0.60 m | uses 34% of its page |
| `brigandine_pole` | 0.60 x 0.74 m | 0.75 x 0.55 m | 0.3% of its page had an anomaly's hue |

- **The bench** (`tools/props/variants.py`, `tools/props/bench/`) makes things from data. It now has its own page packer, because Blender's took minutes. Falling things are no longer flung apart at the start.

**The things**
- **Six made:** only `stones_pulled_rank` and `stones_pulled_flat` are from the designers' lists (both simon_orne). The other four are general ones from my task.
- **Looked at once** (`variants_work/s1.png`):
  - `stones_pulled_flat` is very good, but the stones' feet are black.
  - `halberd_a` is good.
  - `hat_kettle_a` reads as what it is, but its rim is torn behind.
- **Made, not looked at as they are now:**
  - `halberds_corner_a`
  - `brigandine_a`, which was still moving 105 mm/s when it was frozen
  - `stones_pulled_rank`, which is 3.43 m broad where the need says 2.6
- **Described in data, never made:** `chairs_heap_a`, `table_plank_down_a`, `bookcase_fallen_a`, `chairs_bound_exchange`, `chests_heap_shrouded`, `coffin_roof_foot`, `handcart_long_box`.

**Still open**
- **Page size:** both stone things came out with 4096 pages, and `stones_pulled_flat` took 148 s. The game's shelf takes 2048 at most, so I mean to cap the record's page there. The flat stones would then have about 494 pixels to the metre, just under the 512 rule.
- **Never run:** heap, drape, tie, cord, lump, ring, join, copy, parts for things that break, the Blender scenes, and baking anything the bench made.
- **Not begun:** `docs/BENCH.md`, the MAP, TOOLS and DECISIONS entries, and the vitest test. I have run no typecheck or vitest on this branch.

**After the restart:** only the running batch was lost. Both stone things were made again, and the packer was rewritten.

**Outside my copy:** I added one line, `node_modules`, to the shared git `info/exclude`, and installed `py-spy` in the shared `venv`.

**Next when woken:** draw the remaining part sheets, cap the page size, make the house and coffin groups, then write the remaining needs and start the rounds of looking.

