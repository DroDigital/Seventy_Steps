"""
The winged hybrid's page (docs/creature_models/winged_hybrid.md). The base: the texture Tripo AI painted on the body it made from the
sheet's words (the crow's black, the ragged grey membranes, the dead grey skin where the feathers fail, the buzzard's horn bill), found
again on the baked mesh as squared by hand (winged_hybrid_body.py). Tripo left its eyes black in the black head, lost: each is given a
small dim film, a rheumy grey-yellow about a dark pupil ("dim eyes", the sheet), with the faintest wet light of its own so they read in
the festival's dark (invented, fitting: the sheet).

Since 2026-12-28 it wears the generator's own picture (wear.py) as it came. Of this page only the two eyes are seen; the rest is only
what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp
import winged_hybrid_body as made_by

IRIS = 0.024  # each eye's film on the ball (m): two texels and more of its page at the head's density, so it reads (look pass, 2026-12-08: at 0.011 it was one texel, lost)
FILM = np.array([0.78, 0.74, 0.48])  # a rheumy grey-yellow (raised from 0.62, 0.6, 0.42 in the look pass of 2026-12-08: three texels an eye on its page, it read as the black head)


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m = surf.mask
    pos = surf.pos
    col = np.zeros(pos.shape)
    col[m] = body.colour(pos[m])
    col *= (0.82 + 0.22 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    for k, side in (('eyeL', 1.0), ('eyeR', -1.0)):
        e = np.array(mod.ANCHORS[k][1])
        rel = pos - e
        d = np.linalg.norm(rel, axis=-1)
        out = m & (d < IRIS) & (side * rel[..., 0] > -0.006)  # the ball's outer side, as a bird's eye looks out
        t = tp.ramp(IRIS, IRIS * 0.45, d)
        lum = tp.luma(col)[..., None]
        film = FILM * (0.85 + 0.3 * lum)
        col = np.where(out[..., None], col + (film - col) * (0.8 * t)[..., None], col)
        col = np.where((out & (d < IRIS * 0.32))[..., None], col * 0.25, col)  # the pupil dark in it
        glow = np.where(out, np.maximum(glow, 0.7 * t), glow)  # (0.14, then 0.4, read as nothing at four metres, by moon or lantern: look pass, 2026-12-08)
    return np.clip(col, 0, 1) * m[..., None], glow * m
