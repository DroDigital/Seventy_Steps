# Paused on 2027-01-02, 00:30 UTC, at the author's word

Nothing runs. Everything that was under way is committed in the working copies and lies in the bundles (`wip.bundle`, `wip/*.bundle`; how to unpack them: the command at the end). To go on:

| Hand | Branch | Where it stands, and what comes next |
|---|---|---|
| The layout of the rooms (engine, part one) | `wip/engine` | whole; `reports/pause-layout.md` is its hand-over for the next two hands (launch `runs/chambers-engine-d.js` with it); before that its four test files once more, the old dungeons' tests (never run in this copy), the wide fuzz |
| The masonry (kit) | `wip/kit` | the parts are made, 408 tests green; `progress/kit.md`: round r10 of pictures, `docs/CHAMBERS_KIT.md`, `npm run check:shell`, two small light leaks |
| The Tripo props in the game (finish) | `wip/finish` | 121 models in the game's files, 43 of 192 baked by the new rule (512 pixels to the metre); pillars, monoliths, altars, crosses and ruins can wear models, but nobody has looked at them yet; `progress/finish.md`, `reports/pause-props.md` |
| The photographed textures (surfaces) | `wip/surfaces` | the tool is rebuilt for 512 pixels to the metre, no page is made with it yet (103 kinds, about half a gigabyte by its estimate); `progress/surfaces.md` |
| The bench (one model made into others) | `wip/variants` | six things made, none through its rounds; `progress/variants.md` |
| Floors over floors (heights) | `wip/heights` | its rest goes to the hand of the running world (`runs/chambers-engine-d.js`) |
| The models | `wip/assets` | 223 of 300 generations ordered; 18 of them not yet looked at: `progress/assets.md` names them with their task ids. Lanes not begun: furniture, loot, built, places_land |
| The designs | `wip/design` | 25 of 48 books (`places/`), their plans in `plans_json/`, the faults in them in `plans_notes/FAULTS.md` |

Order of the work after the pause:
1. Wake the hands of the layout, the kit, the props and the textures (they keep their memory as long as the machine lives; otherwise new ones start from the notes above) and let them finish.
2. `runs/chambers-engine-d.js`: the world in chambers, and their drawing. Then everything together in one copy.
3. `runs/models-d.js` again for the rest of the models; then the bench.
4. The things one finds, buys and carries (`runs/finish-second.js`, its third part only); the photographed textures on what stays built in code.
5. The first place, the alchemist's cellars, with pictures before and after; then the others, and the 23 designs still missing.

To be settled first: **the order of the form page's channels.** The surfaces write the lean in A and G, openness in R, gloss in B (WebP returns the lean 1.8 degrees wrong that way, and 4.0 with R and G); the props' pages still have R and G
lean, B openness, A gloss. One order for both, or the shader is told which it reads. Half a gigabyte of pages is a matter for the author too: the download grows by it.

To be mended when the models are taken up: in the records `rack_halberds_rusted` is 0.33 x 0.91 m on the ground, not 2.30 x 0.60, and `brigandine_pole` 0.60 x 0.74, not 0.75 x 0.55; in the sheet `loot_s3` four things stood in the
wrong order (rapier_a and sawhorse_a, cane and lectern): see whether their ids are right.

```bash
for f in docs/rebuild/wip.bundle $(ls docs/rebuild/wip/*.bundle | sort); do git fetch -q "$f" '+refs/*:refs/back/*'; done   # then: git checkout -b wip/<name> refs/back/sending/<name>
```
This folder is a working paper of the pull request and goes before the merge.
