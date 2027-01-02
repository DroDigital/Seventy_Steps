"""
The blind albino penguin's page (docs/creature_models/albino_penguin.md): the texture Tripo AI painted on the body it made, worn as it was made
(tripo_page.py; the author, 2026-12-24): the heavy clumped down, the closed pink slits where eyes were, the horn of the beak, the pale fleshy webs of the
feet with their dark claws. The light painted into it is evened and its highlights are held (a white body burns out by lantern and moon). Put right for
the tale's sake: Tripo left the back a blue-grey and the breast a cream; both go part of the way to one bone white ("white, waddling thing", "combined
albinism"). No eye and no glow ("atrophied their eyes to mere useless slits").

Since 2026-12-28 it wears the generator's own picture (wear.py), and of this page nothing is seen: it is only what build.py lays on the undressed model,
and wear.py takes off again. So its back keeps its faint cold and its breast its cream.
"""

from __future__ import annotations

import numpy as np

import albino_penguin_body as made_by
import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.39  # white, under what the lantern burns out
BONE = np.array([0.80, 0.77, 0.72])  # one white for the breast and the back
WHITE = 0.6  # how far the down goes to it


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m = surf.mask
    col, raw = page.worn(surf, lambda p, n: body.colour(p), MIDDLE, share=0.65, knee=1.1, top=1.3)
    col = page.toward(col, BONE, WHITE * (1.0 - tp.reds(raw)))
    col *= page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
