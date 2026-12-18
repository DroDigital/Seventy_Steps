# Investigator and townspeople

The game loads fifteen textured Tripo Studio bodies. The Trader by the Lamps shares Morgan’s body and smoking idle. The co-op companion uses a separate tint of the investigator. Each character keeps the game’s original joint positions, build scale and animation clock.

![Fifteen fitted actors in the game renderer](figure_models/cast.webp)

## Cast and reference sheets

The links give the literary passages, design choices, body prompts, Studio IDs and shipped files. The fourth column counts the near body, props, visible stock and furniture during the act. Peaslee’s count includes the moving page. The investigator’s count includes the lantern cage, belt equipment and a stocked oil flask in the original body budget. His separately drawn equipment depends on the clip.

| Character | Selected take | Body triangles near / middle / far | With equipment | Idle and contact work |
| --- | ---: | ---: | ---: | --- |
| [Investigator](figure_models/investigator.md) | 1 | 8,096 / 4,096 / 1,796 | 9,912 | Fitted gloves, contact-specific grips, gaze and blinks, planted steps and moving equipment |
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

- [Investigator actions](figure_models/moves.webp) and [left glove close-ups](figure_models/gloves.webp)
- [Holster and flash](figure_models/belt.webp) with frames 6 through 9 of the investigator’s shot
- [Reading, writing, smoking and drinking](figure_models/reading.webp)
- [Peaslee shifting his right boot](figure_models/shift.webp) from 14.9 to 17.4 seconds
- [Pipe, watch, survey chart and key](figure_models/town.webp)
- [Line, polishing cloth, whittling and seated cane](figure_models/sit.webp)
- [Side views of the canes and staff](figure_models/sticks.webp)
- [Lamp oil and the empty belt loop](figure_models/oil.webp)

![Equipment in the figure renderer](figure_models/kit.webp)

## Hands, feet and held objects

A seated character lowers onto the chair, crate or stump while each knee solves for a separate boot position in front of the seat. The stoop on Zadok and Akeley comes from above the waist while seated. Morgan and the Trader plant their boots in front of the post. Their cases and Willett’s hang from the measured left palm. Kuranes carries his staff around the side of the robe to rest behind his back. The right-hand cane grips persist between acts.

The top row shows the previous build at `1b0fef24`. The lower row shows the same moments after the correction. Zadok braces on his right boot, sets his left boot a little farther forward and settles back onto the crate. Morgan lifts the pipe while his left hand carries the case.

![Zadok taking his seat and Morgan holding his case, before and after the corrections](figure_models/contacts.webp)

The ground solver ignores differences below 10 nanometres in ankle height. This keeps roundoff from flipping a forward shin behind the knee when a boot already rests on the floor. The seated test samples Peaslee’s shift for 151 frames and checks both floor contact and the distance his boot moves from one frame to the next.

Peaslee reaches the edge before the leaf lifts and releases it after it settles. Johansen’s coil and Zamacona’s lap prop follow the hands as they sit down. The investigator’s left arm compensates for the difference between the animated grip and the mouth during the swallow. The label stays in the glove, with the rim touching the lips from frame 10 through 28.

## Investigator motion

![Investigator in the game renderer, at rest, walking, sprinting, guarding, firing, drinking and kneeling](figure_models/motion.webp)

[Upper-body motion](../src/render/playerActing.ts) uses the stride direction to balance the shoulders against the pelvis. The free arm swings with the opposite leg. The weapon arm bends according to the load and lets the point swing through a smaller arc. At rest the investigator stands with one boot forward and his free hand hanging just ahead of the lantern. His eyes lead occasional turns of the head, and his fingers, shoulders and chest follow the same breathing cycle.

During an action the head can anticipate a turn and the free wrist can lag behind the elbow. These offsets come from sampling nearby frames of the same clip, so jumping to a frame gives the same pose. The weapon arm returns to its authored track for the full hit or parry window. [Transitions](../src/render/poseBlend.ts) settle by the first gameplay cue. The investigator blocks with the intact cane. Attacking or parrying draws the blade. From guard the blade travels directly to the parry position. [Glove motion](../src/render/figureGrip.ts) follows each prop through its release, including a separate trigger pull for the revolver.

When the investigator stops, the last visible step eases into his resting stance. During [roll recovery](../src/render/playerPose.ts) the weapon arm relaxes as the second boot lands. He turns back toward the lock target and returns to the current breathing pose as he rises. If he walks out early, the turn continues over the first step.

[Clip sampling](../src/render/playerClips.ts) uses normalized quaternion keys with sign correction and cubic interpolation between frames. The original 60 Hz cues and action durations stay in the clip data. [Foot placement](../src/render/playerStep.ts) uses the existing stride cadence to move the planted boot back at ground speed. A two-link leg solve includes the rise over the supporting boot, weight transfer, heel and toe roll, and a slope estimate. The direction comes from the actor’s displacement relative to facing. Side steps use a wider stance and a shorter ground contact. Backward steps land toe first. The boots bank across a slope as well as pitching along it.

[The investigator fit](../tools/people/fit.py) aligns each boot with its ankle before animation. The two soles in the source point out by different amounts, so the bake corrects each separately and fades the correction up the shin. The same pass lowers the ridge by the collar and rounds the sleeve caps on all three levels. The [final fit](../tools/people/tailor.py) smooths the shoulder seams, shapes the chest and coat tails, aligns the glove with the handle and lifts the brim above the eyes. The [satchel strap](../tools/player/model_body.py) runs from the bag around the hip and over the shoulder. [Equipment motion](../src/render/investigator.ts) bends it between the belt and collarbone as the satchel swings with the rear coat panel. The lamp hanger follows the existing lantern pivot.

At slow starts the legs blend from idle into the foot placement solve once. The hips rise and fall about 3.2 cm per walking step, 3 cm at a run and 3.6 cm at a sprint. The foot rolls around the heel at landing and the ball of the foot at push-off. Keep these contact points aligned with the sole when adjusting the fitted boots.

The investigator has thirteen more deformation bones beyond the 34 hand and forearm joints. One distributes torso movement through the lower back and two raise the collar with the arms. Two move the hat and scarf in response to acceleration. The other eight form four two-joint strips in the front and back of the coat. They inherit the animated skirt tracks and share the existing coat weights at all three distances. The [cloth simulation](../src/render/playerCloth.ts) uses damped springs with a maximum step of 1/180 second. Gravity, changes of direction, motion through the air and a slight outdoor breeze move the folds. A pause holds the cloth and a teleport clears its momentum. Each player in co-op has independent state.

### Neural Deformable Optimizer

[The offline bake](../tools/people/coat.py) runs the pretrained [NeDO graph optimizer](https://github.com/zhojyu/nedo/tree/8124a20d8c7964363c15894e8ec17691702f2ab3) by Jingyu Zhou and colleagues on CPU. It solves a 21-vertex proxy for a 16 × 33.5 cm strip with a fixed top row. The energy includes stretch, bending, belt restraint, gravity, applied load and contact with a thigh. Each of 42 samples retains the lowest energy reached over 600 iterations. In the reference bake the greatest change in edge length was 1.25%.

The [table](../src/render/coatFolds.ts) stores the upper fold and relative hem angles. The runtime samples it by outward acceleration and the leg’s position relative to the coat. Damped springs track those angles, allowing the hem to lag and settle. Lateral sway is procedural. The game has no PyTorch, Python, checkpoint or GPU compute dependency for cloth.

To regenerate the table, use Python 3.12 with PyTorch 2.9.1 CPU, PyVista 0.49.3 and VTK 9.3.1. The source project is Apache-2.0 licensed. The script checks the SHA-256 of its December 5 checkpoint. Run from the game repository.

```sh
git clone https://github.com/zhojyu/nedo.git ../nedo
git -C ../nedo checkout 8124a20d8c7964363c15894e8ec17691702f2ab3
python tools/people/coat.py ../nedo
```

[Motion tests](../tests/playerMotion.test.ts) check the slow walk, midstance drift, sideways steps, action cues and all three skin levels. They also check the coat through a roll, stop, pause and teleport, and compare steady motion at 30, 60 and 144 Hz.

## Production

This port brings the people from #394 to `main` while keeping the newer player clips, carrying angles, lamp leans and ground pickups. The investigator’s previous 9,916 body triangles serve as the budget for his body, lantern and belt equipment. The visible handheld mesh varies by clip. With oil, the default loadout adds 540 triangles for a visible total of 10,452. An empty oil loop saves 166 triangles. Each NPC stays under the project’s 9,000 triangle limit including active props.

[Studio sources](../tools/people/sources.json) records the version, prompt variants, generation and export tasks, selected models and SHA-256 checksums. There were 31 generations across 15 characters. The investigator had one retry and Carter had three. Johansen used his first take. The others had one retry each. Carter’s earlier outputs had multiple figures, difficult arm orientation or open hands. The first investigator was retained for his appearance. All use textured HD text-to-model with a 150,000-face source limit. Tripo supplied no skeleton or clips. The equipment is built locally from the game’s geometry tools.

[The baker](../tools/people/bake.py) remeshes at 6 mm and keeps the largest component with [Wilbur’s shared procedure](../tools/creatures/mesh_close.py). It reduces the T pose locally, protecting faces and hands. The UV layout uses `DENSITY` of 1.8 on heads and 1.55 on hands and fingers. Each body shares one paletted 512 × 512 page across all three levels. The original source surface supplies colour before the arms come down. The renderer changes levels at 14 and 30 metres. The fifteen bodies total about 9.2 MiB. The demo ships only the investigator, Peaslee, Gilman and Morgan. Missing or incompatible files fall back to the original procedural figures.

[Hand weights](../tools/people/hands.py) add 17 joints on each side. Each forearm has a twist joint, the hand has a palm joint, the thumb has a base and two further joints, and the four fingers each have three. [The runtime](../src/render/figureGrip.ts) applies these over the original hierarchy. All 34 additions influence vertices in the near mesh. Distant levels share the rig with fewer vertices. Fitted NPCs use individual grip landmarks in their wrist frames. [Idle corrections](../src/render/npcContacts.ts) use fixed arm lengths to meet targets in chest, face, lap and ground coordinates. [Original act beats](../src/data/actBeats.ts) drive timing. The investigator retains the original clip data and gameplay joints. His coat tails overlap below the belt and use the existing skirt joints. The holster has a recessed lining, saddle stitching and a brass stud. The grip disappears when the hand prop is visible. The flash contracts across frames 7 and 8. Only its mesh changes, keeping the smoke and effects marker fixed in the wrist frame.

The game has an oil count per pilot and no separate oil slot. A stocked pilot shows one olive glass flask in the belt loop. Starting a throw spends one unit, hides the belt flask and presents the hand prop. The hand releases it on frame 17 even when stock is now zero. A spare appears on the belt after the action. The flight renderer reuses the bottle geometry. The ground pickup retains its own spilled oil, drip and ripple. The review tool can inspect a throw independently of the inventory toggle.

## Rebuilding

The shipped `.s7m` files are sufficient to play. To rebuild, install the repository dependencies and use the creature tools’ Blender, NumPy, SciPy and Pillow environment. The build used Blender 4.3.2. Put each original Studio GLB under `tools/people/build/<selected>.glb` using the selected stem in the source registry. That directory is ignored. The baker verifies each checksum before processing it.

```sh
node tools/people/plan.mjs --all
node tools/people/export_bind.mjs
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 blender -b --factory-startup --threads 2 --python-exit-code 1 --python tools/people/bake.py --
```

Append character IDs after `--` to bake a subset. The plan command prints requests offline. It makes no calls and spends no credits. The original exports stay with the authoring workspace and Studio account.

The full investigator bake includes the final fit automatically. To reproduce just that pass with Python and NumPy, start with the packed investigator from before the fit. Running it twice on the same model would duplicate the hat and scarf joints.

```sh
mkdir -p build
git show 59b4bec8:public/people/investigator.s7m > build/investigator-original.s7m
python3 tools/people/tailor.py build/investigator-original.s7m public/people/investigator.s7m
```

For the investigator’s equipment, preserve the original clips when rebuilding the pack.

```sh
node tools/player/export_data.mjs
OPENBLAS_NUM_THREADS=1 blender -b --factory-startup --threads 2 --python-exit-code 1 --python tools/player/build_blend.py --python tools/player/bake_player.py -- --no-clips
```

## Verification and remaining limitations

[Figure tests](../tests/figureModels.test.ts) exercise the poses against the fallback skeleton, check original pivots and heights, verify all page and triangle limits, and check the new finger influences. The idle sweep samples at 60 Hz through entry, 24 seconds of the act and exit. It checks arm continuity, hand geometry at selected beats, equipment visibility and specific contact points. The demo has its own file checks.

- Tripo fused adjoining fingers in several hands. The new joints bend the shared surface. The hands cannot spread into five fully separated digits everywhere, especially at the two lower levels. Small gaps or penetrations remain possible at narrow props, glove seams and the turning leaf.
- The coat uses a proxy for thigh contact and angular limits. Cuffs, hems, bags and furniture have no mesh collision detection. Steps on steep or broken terrain can still slide or float. Deep bends and seated poses can crease or overlap. Staff and cane contacts sample the terrain when available. Abrupt changes in elevation can still expose gaps.
- The investigator’s gaze and the cast’s blinks use measured eye positions in the shader. The eyelids are an approximation and the finer detail fades with distance.
- The Archive’s full page for *The Mound* returned an error. Wikisource and Project Gutenberg did not yield a complete replacement. Zamacona’s sheet uses the indexed Archive excerpt. His face remains provisional.
- The pose sweep verifies timing and sampled geometry. The proof images show representative moments. Complete visual clearance for every camera, transition and terrain combination remains unverified.
