# Investigator and townspeople

The game loads fifteen textured Tripo Studio bodies. The Trader by the Lamps shares Morgan’s body and smoking idle. The co-op companion uses a separate tint of the investigator. Each townsperson keeps the game’s original joint positions, build scale and animation clock. Since 2026-12-22 the investigator has a body, a frame, clips and tools of his own: [PLAYER.md](PLAYER.md). This document is about the townspeople, and about where all fifteen came from.

![Fifteen fitted actors in the game renderer](figure_models/cast.webp)

## Cast and reference sheets

The links give the literary passages, design choices, body prompts, Studio IDs and shipped files. The fourth column counts the near body, props, visible stock and furniture during the act. Peaslee’s count includes the moving page. What the investigator carries is drawn beside his body and depends on the weapon and the move.

| Character | Selected take | Body triangles near / middle / far | With equipment | Idle and contact work |
| --- | ---: | ---: | ---: | --- |
| [Investigator](figure_models/investigator.md) | 1 | 43,676 / 14,749 / 5,340 | by weapon | Rebuilt on 2026-12-22 on a frame of his own, with a clip for every move of every weapon: [PLAYER.md](PLAYER.md) |
| [Wingate Peaslee](figure_models/peaslee.md) | 2 | 5,346 / 2,646 / 1,196 | 8,976 | Right hand supports the bound book, left follows the turning leaf. Upholstered armchair, side table, stacked books, cup and saucer |
| [Walter Gilman](figure_models/gilman.md) | 2 | 7,196 / 3,496 / 1,596 | 8,328 | Replacement without the unwanted loops. Pen traces the notebook, lifts during his pause and returns to the page |
| [Francis Morgan](figure_models/morgan.md) | 2 | 7,196 / 3,496 / 1,596 | 8,462 | Pipe reaches lips on the draw. Ember and smoke follow the bowl. The left hand carries the case by its handle |
| [Kuranes](figure_models/kuranes.md) | 2 | 7,196 / 3,496 / 1,596 | 7,638 | Hands meet behind the robe around the ringed staff while his gaze wanders |
| [Zadok Allen](figure_models/zadok.md) | 2 | 7,196 / 3,496 / 1,596 | 8,786 | Uncorked bottle tilts toward his beard. Mouth pipe put away during the drink, flask at the belt |
| [Albert Wilmarth](figure_models/wilmarth.md) | 2 | 7,196 / 3,496 / 1,596 | 8,556 | Seated pipe draw and return, free hand rests on the knee, satchel over the coat |
| [Marinus Willett](figure_models/willett.md) | 2 | 7,196 / 3,496 / 1,596 | 8,246 | Watch turns from an inspection to his ear. The other hand meets the bag handle |
| [Curtis Whateley](figure_models/curtis.md) | 2 | 7,196 / 3,496 / 1,596 | 8,946 | Hand follows the wood on each stroke and separates during the original pause. Stump and pipe |
| [William Dyer](figure_models/dyer.md) | 2 | 7,196 / 3,496 / 1,596 | 8,936 | Both hands support the rolled chart. The left lowers it while the right gestures |
| [Nathaniel Wingate Peaslee](figure_models/nathaniel.md) | 2 | 7,196 / 3,496 / 1,596 | 7,522 | Hands stack over the planted cane and follow its tap |
| [Pánfilo de Zamacona](figure_models/zamacona.md) | 2 | 7,196 / 3,496 / 1,596 | 8,054 | Cloth follows the lap prop, the other hand steadies it |
| [Gustaf Johansen](figure_models/johansen.md) | 1 | 7,196 / 3,496 / 1,596 | 8,448 | Line spans the moving hands and returns to the coil in his lap |
| [Henry Wentworth Akeley](figure_models/akeley.md) | 2 | 7,196 / 3,496 / 1,596 | 8,448 | Cane rests at an angle from his seat, hands stay low through the sudden head turns |
| [Randolph Carter](figure_models/carter.md) | 4 | 7,196 / 3,496 / 1,596 | 8,302 | Left hand turns and lowers the silver key. The cane stays planted at his right |

## Review in motion

With the Vite development server running, visit `/tools/people/review.html?live`. Select any member of the cast, including the Trader by the Lamps. Switch between near, middle and far detail without changing the framing. NPCs have their usual act, a transition into and out of the act, standing and walking. The investigator has all five equipment sets, guarding, kneeling and close-up cameras for the face, hands and coat hem. Choose **walk**, **run**, **sprint**, **strafe** or **retreat** and toggle **Simulate coat** to compare the moving hem with the underlying pose. The viewer simulates travel on a level floor and keeps the actor centered. Scrubbing rebuilds up to 0.65 seconds of motion history. Toggle **Carry lamp oil** to inspect the loaded or empty belt. Drag to orbit, scroll to zoom, or pause and scrub time. The tool calls the same pose, skinning, shading and equipment code as the game under neutral light. It isolates the figure from terrain, other actors, camera effects and combat reactions.

- [Reading, writing, smoking and drinking](figure_models/reading.webp)
- [Peaslee shifting his right boot](figure_models/shift.webp) from 14.9 to 17.4 seconds
- [Pipe, watch, survey chart and key](figure_models/town.webp)
- [Line, polishing cloth, whittling and seated cane](figure_models/sit.webp)
- [Side views of the canes and staff](figure_models/sticks.webp)

![Equipment in the figure renderer](figure_models/kit.webp)

## Hands, feet and held objects

A seated character lowers onto the chair, crate or stump while each knee solves for a separate boot position in front of the seat. The stoop on Zadok and Akeley comes from above the waist while seated. Morgan and the Trader plant their boots in front of the post. Their cases and Willett’s hang from the measured left palm. Kuranes carries his staff around the side of the robe to rest behind his back. The right-hand cane grips persist between acts.

The top row shows the previous build at `1b0fef24`. The lower row shows the same moments after the correction. Zadok braces on his right boot, sets his left boot a little farther forward and settles back onto the crate. Morgan lifts the pipe while his left hand carries the case.

![Zadok taking his seat and Morgan holding his case, before and after the corrections](figure_models/contacts.webp)

The ground solver ignores differences below 10 nanometres in ankle height. This keeps roundoff from flipping a forward shin behind the knee when a boot already rests on the floor. The seated test samples Peaslee’s shift for 151 frames and checks both floor contact and the distance his boot moves from one frame to the next.

Peaslee reaches the edge before the leaf lifts and releases it after it settles. Johansen’s coil and Zamacona’s lap prop follow the hands as they sit down.

## Production

[Studio sources](../tools/people/sources.json) records the version, prompt variants, generation and export tasks, selected models and SHA-256 checksums. There were 31 generations across 15 characters. The investigator had one retry and Carter had three. Johansen used his first take. The others had one retry each. Carter’s earlier outputs had multiple figures, difficult arm orientation or open hands. The first investigator was retained for his appearance. All use textured HD text-to-model with a 150,000-face source limit. Tripo supplied no skeleton or clips. The equipment is built locally from the game’s geometry tools.

[The baker](../tools/people/bake.py) remeshes at 6 mm and keeps the largest component with [Wilbur’s shared procedure](../tools/creatures/mesh_close.py). It reduces the T pose locally, protecting faces and hands. The UV layout uses `DENSITY` of 1.8 on heads and 1.55 on hands and fingers. Each body shares one paletted 512 × 512 page across all three levels. The original source surface supplies colour before the arms come down. The renderer changes levels at 14 and 30 metres. The fourteen townspeople’s bodies total about 8.6 MiB, and the investigator’s is 4.8 MiB. The demo ships only the investigator, Peaslee, Gilman and Morgan. Missing or incompatible files fall back to the original procedural figures.

[Hand weights](../tools/people/hands.py) add 17 joints on each side. Each forearm has a twist joint, the hand has a palm joint, the thumb has a base and two further joints, and the four fingers each have three. [The runtime](../src/render/figureGrip.ts) applies these over the original hierarchy. All 34 additions influence vertices in the near mesh. Distant levels share the rig with fewer vertices. Fitted NPCs use individual grip landmarks in their wrist frames. [Idle corrections](../src/render/npcContacts.ts) use fixed arm lengths to meet targets in chest, face, lap and ground coordinates. [Original act beats](../src/data/actBeats.ts) drive timing.

The game has an oil count per pilot and no separate oil slot. A stocked pilot shows one olive glass flask in the belt loop. Starting a throw spends one unit, hides the belt flask and presents the hand prop. The hand releases it on frame 17 even when stock is now zero. A spare appears on the belt after the action. The flight renderer reuses the bottle geometry. The ground pickup retains its own spilled oil, drip and ripple. The review tool can inspect a throw independently of the inventory toggle.

## Rebuilding

The shipped `.s7m` files are sufficient to play. To rebuild, install the repository dependencies and use the creature tools’ Blender, NumPy, SciPy and Pillow environment. The build used Blender 4.3.2. Put each original Studio GLB under `tools/people/build/<selected>.glb` using the selected stem in the source registry. That directory is ignored. The baker verifies each checksum before processing it.

```sh
node tools/people/plan.mjs --all
node tools/people/export_bind.mjs
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 blender -b --factory-startup --threads 2 --python-exit-code 1 --python tools/people/bake.py --
```

Append character IDs after `--` to bake a subset. The plan command prints requests offline. It makes no calls and spends no credits. The original exports stay with the authoring workspace and Studio account.

The investigator is not made here: `tools/player/body/build.py` builds him from the same kind of export ([PLAYER.md](PLAYER.md), “The body”).

## Verification and remaining limitations

[Figure tests](../tests/figureModels.test.ts) exercise the poses against the fallback skeleton, check original pivots and heights, verify all page and triangle limits, and check the new finger influences. The idle sweep samples at 60 Hz through entry, 24 seconds of the act and exit. It checks arm continuity, hand geometry at selected beats, equipment visibility and specific contact points. The demo has its own file checks.

- Tripo fused adjoining fingers in several hands. The new joints bend the shared surface. The hands cannot spread into five fully separated digits everywhere, especially at the two lower levels. Small gaps or penetrations remain possible at narrow props, glove seams and the turning leaf.
- Cuffs, hems, bags and furniture have no mesh collision detection. Deep bends and seated poses can crease or overlap. Staff and cane contacts sample the terrain when available. Abrupt changes in elevation can still expose gaps.
- The investigator’s gaze and the cast’s blinks use measured eye positions in the shader. The eyelids are an approximation and the finer detail fades with distance.
- The Archive’s full page for *The Mound* returned an error. Wikisource and Project Gutenberg did not yield a complete replacement. Zamacona’s sheet uses the indexed Archive excerpt. His face remains provisional.
- The pose sweep verifies timing and sampled geometry. The proof images show representative moments. Complete visual clearance for every camera, transition and terrain combination remains unverified.
