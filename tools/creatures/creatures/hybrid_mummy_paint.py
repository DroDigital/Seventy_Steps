"""
The Hybrid Mummy's page (docs/creature_models/hybrid_mummy.md): the texture Tripo AI painted on the body it made from the sheet's words, worn as it was made
(tripo_page.py; the author, 2026-12-24): the tea-stained, sand-dusted linen with the dark between its bands, the dried green-black hide of the crocodile's
head with its yellow teeth, the cracked gold plates of the collar. The light painted into it is evened and its highlights are held. The frayed strips made
in code wear the linen they hang beside. Painted still: the pitch the head is joined on with ("the artificial union of human trunks and limbs with the
heads of animals"; the sheet: "black asphaltum resin"), the sunk black sockets with nothing lit in them, and the clay jar it offers, which is code's own.

Since 2026-12-28 it wears the generator's own picture (wear.py) as it came, the pitch and the sockets with it. Of this page only the clay jar and the frayed
strips are seen (hybrid_mummy_wear.py); the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import hybrid_mummy_body as made_by
import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.27  # the linen's middle brightness
PITCH = np.array([0.06, 0.055, 0.05])
CLAY, OXIDE, LID = np.array([0.30, 0.17, 0.12]), np.array([0.11, 0.09, 0.08]), np.array([0.33, 0.29, 0.22])  # the jar, its bands, its stopper


def _jar(y, noise):
    """The sun-baked offering jar: dark bands on terracotta, a limestone stopper."""
    band = (np.abs(np.sin((y - 1.50) * 58.0)) > 0.82) & (y < 1.62)
    col = np.where(band[..., None], OXIDE, CLAY)
    return np.where((y > 1.63)[..., None], LID, col) * (0.86 + 0.24 * noise)[..., None]


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m, p = surf.mask, surf.pos
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]
    jar = m & (surf.bone == sk.index('urn'))
    linen = m & ~jar  # (a strip's nearest place on the body is the linen it hangs beside)
    col, _ = page.worn(surf, lambda q, n: body.colour(q), MIDDLE, share=0.5, knee=1.25, top=1.6, where=linen)
    joint = linen * tp.ramp(0.045, 0.0, np.abs(y - 1.615)) * (x < 0.16)
    col = page.mixed(col, PITCH, 0.5 * joint)
    socket = linen & (y > 1.85) & (y < 1.94) & (z > 0.0) & (z < 0.15) & (x > 0.04) & (x < 0.12)
    col = page.mixed(col, PITCH * 0.6, 0.8 * socket)
    col = np.where(jar[..., None], _jar(y, kit.noise(44.0, seed=29, octaves=3)), col) * page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
