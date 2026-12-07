# The creatures' models: sources

Every creature model under this folder is made by code in `tools/creatures/` (docs/CREATURE_MODELS.md): its body from clay
described in its own file, its texture from the author's painted frames, free surface scans and detail made in code, its clips
keyed by hand in code. No model, part or motion of another's work is in any of them. What is taken from the web is listed
here, with its licence as read on its own page the day it was fetched (docs/CREATURE_MODELS.md §5: CC0 or CC BY only). The raw
downloads are fetched by `tools/creatures/fetch.py` into a work folder and never committed.

| source | author | licence | fetched | used in | what is taken, and what was changed |
|---|---|---|---|---|---|
| [Bark008](https://ambientcg.com/a/Bark008) | Lennart Demes (ambientCG) | CC0 1.0 | 2026-11-29 | ghoul | The colour map's light and dark only (its colour is not used), laid over the body by its own axes at 0.85 repeats to the metre: the cracks of a dry hide. Resized to 512 px, reduced to brightness, normalised, multiplied into the hide. |
| [Rock036](https://ambientcg.com/a/Rock036) | Lennart Demes (ambientCG) | CC0 1.0 | 2026-11-29 | ghoul | Where its colour map is green, as a mask of where mould lies on what faces up; the mould itself is painted in the ghoul's own colour. Resized to 512 px, thresholded. |
| [Concrete032](https://ambientcg.com/a/Concrete032) | Lennart Demes (ambientCG) | CC0 1.0 | 2026-11-29 | ghoul, reanimated corpse | The colour map's stains, as a damp mottle of light and dark (the corpse: where its settled blood lies, and its smock's damp). Resized to 512 px, reduced to brightness. |
| [Fabric030](https://ambientcg.com/a/Fabric030) | Lennart Demes (ambientCG) | CC0 1.0 | 2026-11-29 | ghoul, reanimated corpse | The colour map's weave, as the thread of the rags; their colour is the painted frames' rust (the corpse: the thread of its smock, its trousers and its bandage, their colours its own). Resized to 512 px, reduced to brightness. |

Licence page read: https://docs.ambientcg.com/license/ ("All ambientCG assets are provided under the Creative Commons CC0 1.0
Universal License"; no credit is required). The author's painted frames (public/creatures/reviewed) are the game's own art.

## Generated with Tripo AI (2026-12-07)

- `father_dagon.s7m`: body generated with Tripo AI on the author's account from the tale's words (text to model, task
  01a24fc9-8fb2-78fa-9fff-fa416e8de2e0; rigged by Tripo, task 01a24fd3-9d4e-740c-a0a1-c81762063f04). Decimated, re-skeletoned,
  repainted and animated in this repository (docs/creature_models/father_dagon.md).
- `mother_hydra.s7m`: the same (text to model, task 01a24fd3-99b1-7496-b74f-098318080b07; rigged, task
  01a24fd6-7110-72cd-a359-6e9aea1b8f93; docs/creature_models/mother_hydra.md).
