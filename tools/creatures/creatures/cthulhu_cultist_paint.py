"""
The cultist's page (docs/creature_models/cthulhu_cultist.md): the texture Tripo AI painted on the body it made from the sheet's words, worn as it was made
(tripo_page.py; the author, 2026-12-24): a naked man ("Void of clothing") under "the black morass"'s mud, caked black on the shins, the hips and one side,
thin and pale on the breast and the arms, the long matted hair, the open mouth. The light painted into it is evened. Put right: Tripo lit one leg orange by
the "monstrous ring-shaped bonfire" and left the bare skin a clean pink, and both go part of the way to the mud's grey, the man's flesh still under it; his
"staring mad eyes" (the sheet) are laid again, sockets sooted dark and the whites pale in them, for Tripo's were nothing at the game's distance. The back
laid under the hair's curtain (cthulhu_cultist_hair.py) takes the mud of the back below the hair, shaded. Nothing keeps its own light.

Since 2026-12-28 he wears the generator's own picture (mends/cthulhu_cultist.py), and of this page nothing is seen: it is only what build.py lays on the
undressed model, and wear.py takes off again. His eyes are the mend's.
"""

from __future__ import annotations

import numpy as np

import cthulhu_cultist_hair as hair
import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.15  # the page's middle brightness: a mud-caked body by firelight and moon
MUD = np.array([0.50, 0.46, 0.41])  # the morass's mud where it dries
CAKED = (0.45, 0.8)  # how far the bare skin's pink goes to it, and the fire's orange
UNDER = 0.7  # the back under the hair's curtain: the mud below it, this much of its light (in the hair's shade)
EYES = ((0.027, 1.634, 0.066), (-0.036, 1.632, 0.066))  # each eye's middle, a little behind the surface (Tripo's painted eyes)
EYE_R, WHITE = 0.0145, np.array([0.56, 0.53, 0.45])  # the ball's radius (a disc 2.1 cm across on the face); its white, a little yellowed
SOCKET = (0.024, 0.017, 0.8)  # each socket's half-width and half-height, metres, and how much of its light the soot there takes


def _under(body, p):
    """The back laid under the hair's curtain: the mud of the back below it, in the hair's shade but at its edges, where it meets the back."""
    low = p * [1.0, 0.0, 1.0] + [0.0, 1.0, 0.0] * (1.12 + (p[:, 1:2] - 1.24) * 0.3)
    band = np.round((p[:, 1] - hair.HIGH[0]) * 100).astype(int)  # its centimetre rows, each as wide as its widest texel
    o = np.argsort(band, kind='stable')
    rows, first = np.unique(band[o], return_index=True)
    side = np.abs(p[:, 0]) / np.maximum.reduceat(np.abs(p[o, 0]), first)[np.searchsorted(rows, band)]
    shade = tp.ramp(hair.HIGH[0], hair.HIGH[0] + 0.1, p[:, 1]) * tp.ramp(1.0, 0.6, side)
    return body.colour(low) * (1.0 - (1.0 - UNDER) * shade)[:, None]


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    under = surf.last[m] >= -hair.BACK_TRIS  # (the last triangles)

    def find(q, n):
        c = body.colour(q)
        c[under] = _under(body, q[under])
        return c
    col, raw = page.worn(surf, find, MIDDLE, reach=0.25, share=0.5, knee=1.4, top=1.9)
    warm = (raw[..., 0] - raw[..., 2]) / np.maximum(tp.luma(raw), 0.05)  # (a skin's pink about 0.5, the fire's orange one and over)
    col = page.toward(col, MUD, CAKED[0] * tp.ramp(0.1, 0.4, warm) + (CAKED[1] - CAKED[0]) * tp.ramp(0.8, 1.3, warm))
    col *= page.shade(surf)
    for c in EYES:  # the sockets sooted dark, then the whites over them
        ring = np.hypot((p[..., 0] - c[0]) / SOCKET[0], (p[..., 1] - c[1]) / SOCKET[1])
        col *= (1.0 - SOCKET[2] * tp.ramp(1.0, 0.55, ring) * (p[..., 2] > 0.05))[..., None]
    col, _ = tp.eyes(col, np.zeros(m.shape), surf, EYES, EYE_R, WHITE, None, shine=0.0)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
