# Investigator and townspeople

The game loads fifteen textured Tripo Studio bodies, and since 2026-12-28 each wears the very picture the Studio made with it, 2048 × 2048 and not baked (“The pictures they wear”, below). The Trader by the Lamps shares Morgan’s body and smoking idle. The co-op companion uses a separate tint of the investigator. Each townsperson keeps the game’s original joint positions, build scale and animation clock. Since 2026-12-22 the investigator has a body, a frame, clips and tools of his own: [PLAYER.md](PLAYER.md). This document is about the townspeople, and about where all fifteen came from.

![Fifteen fitted actors in the game renderer](figure_models/cast.webp)

## Cast and reference sheets

The links give the literary passages, design choices, body prompts, Studio IDs and shipped files. The fourth column counts the near body, props, visible stock and furniture during the act. Peaslee’s count includes the moving page. What the investigator carries is drawn beside his body and depends on the weapon and the move.

| Character | Selected take | Body triangles near / middle / far | With equipment | Idle and contact work |
| --- | ---: | ---: | ---: | --- |
| [Investigator](figure_models/investigator.md) | 1 | 51,509 / 16,369 / 6,143 | by weapon | Rebuilt on 2026-12-22 on a frame of his own, with a clip for every move of every weapon: [PLAYER.md](PLAYER.md) |
| [Wingate Peaslee](figure_models/peaslee.md) | 2 | 9,716 / 4,466 / 2,176 | 13,346 | Right hand supports the bound book, left follows the turning leaf. Upholstered armchair, side table, stacked books, cup and saucer |
| [Walter Gilman](figure_models/gilman.md) | 2 | 13,848 / 5,756 / 2,642 | 14,980 | Replacement without the unwanted loops. Pen traces the notebook, lifts during his pause and returns to the page |
| [Francis Morgan](figure_models/morgan.md) | 2 | 12,220 / 5,476 / 2,630 | 13,486 | Pipe reaches lips on the draw. Ember and smoke follow the bowl. The left hand carries the case by its handle |
| [Kuranes](figure_models/kuranes.md) | 2 | 12,292 / 5,252 / 2,526 | 12,734 | Hands meet behind the robe around the ringed staff while his gaze wanders |
| [Zadok Allen](figure_models/zadok.md) | 2 | 16,142 / 6,402 / 2,896 | 17,732 | Uncorked bottle tilts toward his beard. Mouth pipe put away during the drink, flask at the belt |
| [Albert Wilmarth](figure_models/wilmarth.md) | 2 | 12,276 / 5,242 / 2,580 | 13,636 | Seated pipe draw and return, free hand rests on the knee, satchel over the coat |
| [Marinus Willett](figure_models/willett.md) | 2 | 11,518 / 5,020 / 2,342 | 12,568 | Watch turns from an inspection to his ear. The other hand meets the bag handle |
| [Curtis Whateley](figure_models/curtis.md) | 2 | 13,082 / 5,406 / 2,504 | 14,832 | Hand follows the wood on each stroke and separates during the original pause. Stump and pipe |
| [William Dyer](figure_models/dyer.md) | 2 | 13,714 / 6,008 / 2,756 | 15,454 | Both hands support the rolled chart. The left lowers it while the right gestures |
| [Nathaniel Wingate Peaslee](figure_models/nathaniel.md) | 2 | 11,832 / 5,376 / 2,546 | 12,158 | Hands stack over the planted cane and follow its tap |
| [Pánfilo de Zamacona](figure_models/zamacona.md) | 2 | 11,844 / 4,948 / 2,244 | 12,702 | Cloth follows the lap prop, the other hand steadies it |
| [Gustaf Johansen](figure_models/johansen.md) | 1 | 12,178 / 5,244 / 2,480 | 13,430 | Line spans the moving hands and returns to the coil in his lap |
| [Henry Wentworth Akeley](figure_models/akeley.md) | 2 | 13,030 / 5,748 / 2,722 | 14,282 | Cane rests at an angle from his seat, hands stay low through the sudden head turns |
| [Randolph Carter](figure_models/carter.md) | 4 | 12,464 / 5,600 / 2,698 | 13,570 | Left hand turns and lowers the silver key. The cane stays planted at his right |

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

[The baker](../tools/people/bake.py) remeshes at 6 mm and keeps the largest component with [Wilbur’s shared procedure](../tools/creatures/mesh_close.py). It reduces the T pose locally, protecting faces and hands. Its own UV layout uses `DENSITY` of 1.8 on heads and 1.55 on hands and fingers, and one paletted 512 × 512 page baked from the source; both are replaced by the next step. The renderer changes levels at 14 and 30 metres. The fourteen townspeople’s bodies total 10.9 MB with 13.3 MB of pictures, and the investigator’s 5.8 MB with 1.3 MB. The demo ships only the investigator, Peaslee, Gilman and Morgan, with their pictures. Missing or incompatible files fall back to the original procedural figures.

[Hand weights](../tools/people/hands.py) add 17 joints on each side. Each forearm has a twist joint, the hand has a palm joint, the thumb has a base and two further joints, and the four fingers each have three. [The runtime](../src/render/figureGrip.ts) applies these over the original hierarchy. All 34 additions influence vertices in the near mesh. Distant levels share the rig with fewer vertices. Fitted NPCs use individual grip landmarks in their wrist frames. [Idle corrections](../src/render/npcContacts.ts) use fixed arm lengths to meet targets in chest, face, lap and ground coordinates. [Original act beats](../src/data/actBeats.ts) drive timing.

The game has an oil count per pilot and no separate oil slot. A stocked pilot shows one olive glass flask in the belt loop. Starting a throw spends one unit, hides the belt flask and presents the hand prop. The hand releases it on frame 17 even when stock is now zero. A spare appears on the belt after the action. The flight renderer reuses the bottle geometry. The ground pickup retains its own spilled oil, drip and ripple. The review tool can inspect a throw independently of the inventory toggle.

## The pictures they wear

[The dresser](../tools/people/dress.py) (2026-12-28, the author: “Also improve the player characters’ and NPC textures as well”) keeps the baked body’s shape, bones and weights and gives it the generator’s own picture. The generated body is laid into the same rest pose by the same fit, the mesh is cut along the seams of its unwrap at every level, and each corner takes its place on the original from there. It is the creatures’ way ([docs/CREATURE_MODELS.md](CREATURE_MODELS.md), “The generator’s own picture, worn as it was made”) with a finer measure: one speaks to a person from two metres. The bodies grew by it from 7,196 to between 11,500 and 13,900 triangles near (Zadok to 16,142, Peaslee from 5,346 to 9,716), for the seams and nothing else.

| | baked page | the generator’s picture |
| --- | ---: | ---: |
| Texels to a metre of body | 149 to 200 | 753 to 1,005 |
| Colours | 192 to a townsperson, 256 to the investigator | the photograph’s own |
| Off the original’s colours, on average | | 0.4 to 0.8 % |

The picture lies in `public/people/textures/<name>.jpg`, byte for byte as it was downloaded, and is fetched before the body is seen; the body’s file holds a small page in the same layout that is worn until then. Four pictures are [mended](../tools/people/mend.py) first, for faults of the generator’s own, at full size and only where it lies: the weave of Nathaniel’s coat ran out on its back and sides into pale smears and is carried on from his back above (10.7 % of the picture); a fold of Kuranes’s robe was drawn black (0.3 %); Carter’s hair was drawn plum and is near-black brown, as his prompt has it (its tint alone), and a lamp's glare, drawn on his temples as a white blot with no skin in it, is the skin of his own face, every pore of it kept, and his waistcoat, a dull mauve that a lantern made the brightest violet on him, is a warm grey, its tint alone (3.1 % in all, the last two since 2027-01-02); and the investigator had been lit blue from his left, so that half his hat, a shoulder, a pocket and a flank of his skirt were navy and the rest grey, while his boots were brown in front and grey behind and his belt nearly the grey of his coat: coat and trousers are of the one grey all round now, the hat a quiet brown felt as he has always worn in the game, boots and belt one brown leather, with every thread, scuff and stitch where it was. Since 2027-01-02, seen in the game beside the body he had before and measured against it place by place, four more things are: coat and hat are as light as they have always been (the coat by a third, and a little more at his back, which the generator drew darkest and the player looks at; the hat by an eighth) with their folds drawn harder; the coat's pale and dark blots, each a hand wide, are calmed under its weave and folds; his scarf is the deeper red he has always worn; and his ten buttons, his buckle and its keeper, drawn as dull as the cloth they are on, are brass, each in its own modelled outline and with its own light and dark drawn further apart. And he has back what he had always been known by and the Studio's picture had not: khaki trousers, lighter than the coat (they had come in its grey, near black), with every fold where it was and drawn harder; pale laces; brown hair, where it had come fox-red and glowed by the lantern; the dark band of his hat; a face whose own light and shadow are drawn harder, for it is seen from five metres under a brim, and of one colour on both sides, where the left had come ashen and the right orange; and the mud of the road on the coat's hem, the trousers' ends and the boots (93.6 % of the picture in all: the generator’s drawing, in the colours and the light he has in the game). A mend goes on a little past the edge of each island of the picture: the game’s mesh is cut along those edges and shows some of what lies beyond. Beside Nathaniel’s, Carter’s and the investigator’s lies a second, small one, `<name>_laid.jpg`: about a hundredth of each body (two of the investigator’s), scattered triangles at the brims and folds, comes out right by no cutting along the generator’s layout, and has the same colours laid out for it there (tools/creatures/wear_anew.py). The others were tried so too and no difference could be seen, so they stay as they were.

The co-op companion and the tall man wear the investigator’s picture through a table of what every colour becomes ([figureSheet.ts](../src/render/figureSheet.ts)), so their cloth has the same threads as his.

## Rebuilding

The shipped `.s7m` files are sufficient to play. To rebuild, install the repository dependencies and use the creature tools’ Blender, NumPy, SciPy and Pillow environment. The build used Blender 4.3.2. Put each original Studio GLB under `tools/people/build/<selected>.glb` using the selected stem in the source registry. That directory is ignored. The baker verifies each checksum before processing it.

```sh
node tools/people/plan.mjs --all
node tools/people/export_bind.mjs
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 blender -b --factory-startup --threads 2 --python-exit-code 1 --python tools/people/bake.py --
python3 -I tools/people/dress.py
```

Append character IDs after `--` to bake a subset, and name the same ones to `dress.py`, which is to be run after every bake (a body without its picture fails `figureModels.test.ts`). The plan command prints requests offline. It makes no calls and spends no credits. The original exports stay with the authoring workspace and Studio account.

The investigator is not made here: `tools/player/body/build.py` builds him from the same kind of export ([PLAYER.md](PLAYER.md), “The body”).

## Verification and remaining limitations

[Figure tests](../tests/figureModels.test.ts) exercise the poses against the fallback skeleton, check original pivots and heights, look for every picture at the size its body says, and check the new finger influences. The idle sweep samples at 60 Hz through entry, 24 seconds of the act and exit. It checks arm continuity, hand geometry at selected beats, equipment visibility and specific contact points. The demo has its own file checks.

- Tripo fused adjoining fingers in several hands. The new joints bend the shared surface. The hands cannot spread into five fully separated digits everywhere, especially at the two lower levels. Small gaps or penetrations remain possible at narrow props, glove seams and the turning leaf.
- Cuffs, hems, bags and furniture have no mesh collision detection. Deep bends and seated poses can crease or overlap. Staff and cane contacts sample the terrain when available. Abrupt changes in elevation can still expose gaps.
- The investigator’s gaze and the cast’s blinks use measured eye positions in the shader. The eyelids are an approximation and the finer detail fades with distance.
- The Archive’s full page for *The Mound* returned an error. Wikisource and Project Gutenberg did not yield a complete replacement. Zamacona’s sheet uses the indexed Archive excerpt. His face remains provisional.
- The pose sweep verifies timing and sampled geometry. The proof images show representative moments. Complete visual clearance for every camera, transition and terrain combination remains unverified.
