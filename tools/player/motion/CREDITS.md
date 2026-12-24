# Credits: the investigator's motion

> Seventy Steps itself is © 2026 Alessandro A. Foddis (DigitalDro), all rights reserved (see `LICENSE`). This file credits the work of others:
> the licences named here (CC0, CC BY, OFL, Apache and the like) apply to that work only, never to the game.

Fifteen clips of a performer's motion lie under some of the investigator's clips: how a man's weight goes over his boots, his hips and his ribs. They are from the human animation
library of **Mesh2Motion** (https://mesh2motion.org, its files under https://app.mesh2motion.org/assets/human/animations/), which says of it: "Free for personal or commercial use.
Licensed under CC0", and "Featuring many human animations from **Quaternius**" (https://quaternius.com). **Creative Commons Zero (CC0 1.0)**,
http://creativecommons.org/publicdomain/zero/1.0/ , asks for no credit; it is given.

`sources.npz` holds, for each, where 29 bones are and how they are turned on each of its own frames (`decode.mjs` reads a file, `pack.py` packs it). None of them is played as it is:
each is laid on his own frame, timed to the game's move, his boots set down and held, both hands put on what he carries, and most of the arms' work is keyed anew (`take.py`, `../clips`).

| Clip | What it lies under |
| --- | --- |
| `idle-subtle` | how he stands and breathes at his ease, and how his collarbones lie with the arms hanging |
| `idle-sword`, `idle-shield`, `fighting-idle` | his five stances on guard: the first the sword-cane's, the second the axe's and the cutlass's, the third the razor's and the rapier's |
| `walk-relaxed` | the walk |
| `polearm-run`, `sprint`, `jog` | the run: the hips and legs of the first two between them, the arms of the last two |
| `sprint` | the sprint |
| `sword-regular-a`, `sword-regular-b` | the sword-cane's first and second light blows |
| `sword-attack-rm`, `sword-regular-c-rm` | the sword-cane's two heavy blows |
| `roll-rm` | the roll |
| `kneel` | going down on one knee at an Elder Sign |
| `death-a` | his fall |

Everything else (the sword-cane's thrust, the axe's, razor's, cutlass's and rapier's blows, the parries and guards, the step back, the shot, the draughts, the reactions, the rites) is keyed in `../clips`.
