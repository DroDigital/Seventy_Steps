"""
The winged hybrid's page (docs/creature_models/winged_hybrid.md): the texture Tripo AI painted on the body it made from the sheet's words
(winged_hybrid_body.py), worn as it was made (tripo_page.py; the author, 2026-12-24): the crow's black with its cold sheen, the ragged grey membranes
and their raw, flesh-coloured undersides, the dead grey skin where the feathers fail, the buzzard's horn bill. The light painted into it is evened and
its highlights are held. Put right: its sheen, a strong blue that the moon's own made bluer still, goes half way to a cold black. Painted still: Tripo
left its eyes black in the black head, lost; each has a small dim film, a rheumy grey-yellow about a dark pupil ("dim eyes", the sheet), with a faint
wet light of its own so that they read in the festival's dark (invented, fitting: the sheet).
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp
import winged_hybrid_body as made_by

MIDDLE = 0.105  # crow-black, its feathers and its folds still told by night
CROW = np.array([0.40, 0.42, 0.43])  # the crow's black, a little cold
IRIS = 0.024  # each eye's film on the ball (m): two texels and more of its page at the head's density, so it reads
FILM = np.array([0.78, 0.74, 0.48])  # a rheumy grey-yellow


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m, pos = surf.mask, surf.pos
    col, _ = page.worn(surf, lambda p, n: body.colour(p), MIDDLE, reach=0.25, share=0.45, knee=1.7, top=3.2)
    blue = np.clip((col[..., 2] - col[..., 0]) / np.maximum(col[..., 2], 1e-3) * 4.0, 0.0, 1.0)
    col = page.toward(col, CROW, 0.65 * blue)
    col *= page.shade(surf)
    glow = np.zeros(m.shape)
    for k, side in (('eyeL', 1.0), ('eyeR', -1.0)):
        rel = pos - np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm(rel, axis=-1)
        out = m & (d < IRIS) & (side * rel[..., 0] > -0.006)  # the ball's outer side, as a bird's eye looks out
        t = tp.ramp(IRIS, IRIS * 0.45, d)
        col = page.mixed(col, FILM * 0.88, 0.8 * t * out)
        col = np.where((out & (d < IRIS * 0.32))[..., None], col * 0.25, col)  # the pupil dark in it
        glow = np.where(out, np.maximum(glow, 0.7 * t), glow)
    return np.clip(col, 0, 1) * m[..., None], glow * m
