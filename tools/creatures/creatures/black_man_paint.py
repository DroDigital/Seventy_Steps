"""
The Black Man's page (docs/creature_models/black_man.md): the texture Tripo AI painted on the body it made from the tale's words, worn as it was made
(tripo_page.py; the author, 2026-12-24): the charred matt skin of the bare skull and the long hands, the small mask of a face, the folds and the coarse
weave of the robe. The light painted into it is evened and it is laid dark, but not so dark that the robe's folds and the face are lost. Put right for the
tale's sake: Tripo's black is an olive one, and goes part of the way to a cold black ("a tall, lean man of dead black colouration", "some heavy black
fabric"), the skin a shade under the robe, so that head and hands read against it. Nothing keeps its own light.

Since 2026-12-28 he wears the generator's own picture (mends/black_man.py), and of this page nothing is seen: it is only what build.py lays on the
undressed model, and wear.py takes off again. What makes its black a cold one is the mend, and the skin is no darker than the robe.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page

MIDDLE = 0.095  # black, with its folds still told
DEAD = np.array([0x22, 0x20, 0x25]) / 255  # a black with no warmth in it
COLD = 0.6  # how far Tripo's olive goes to it
SKIN = 0.8  # the skin's light to the robe's


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    bone = np.array(sk.names)[surf.bone]
    skin = np.isin(bone, ['head', 'jaw', 'handL', 'handR', 'f1L', 'f2L', 'thL', 'f1R', 'f2R', 'thR']) | ((bone == 'neck') & (surf.pos[..., 1] > 1.6))
    col, _ = page.worn(surf, lambda p, n: body.colour(p), MIDDLE, share=0.6, knee=1.6, top=2.6)
    col = page.toward(col, DEAD, COLD)
    col = np.where(skin[..., None], col * SKIN, col) * page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
