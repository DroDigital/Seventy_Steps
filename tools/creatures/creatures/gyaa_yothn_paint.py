"""
The Gyaa-yothn's page (docs/creature_models/gyaa_yothn.md): the texture Tripo AI painted on the body it made, worn as it was made (tripo_page.py; the
author, 2026-12-24): the thin white hide with its veins and folds, the coarse black pelt of the hump, the soft nose. The light painted into it is evened
and its highlights are held, hide and pelt each at a brightness of its own. Put right for the tale's sake: "great floundering white things, with black fur on
their backs": Tripo laid its black over the head and the hump only, and the same pelt, read off the hump, runs on down the spine to the rump, its edge broken
into coarse tufts (the sheet: no shell seam). The hooves Tripo gave it are drawn round into pads (gyaa_yothn_body.py) and painted a soft grey; the
horn's boss is a dull bone.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

HIDE = 0.43  # the white hide's middle brightness
PELT = 0.075  # the black fur's
PAD = np.array([0x6e, 0x68, 0x62]) / 255 * 0.7  # the soft grey pads
BONE = np.array([0xb8, 0xae, 0x98]) / 255 * 0.6  # the horn's dull boss
HUMP = (0.35, 0.75)  # along the spine, where Tripo's own pelt lies


def _tufts(p):
    """A coarse broken edge: the fur's lower line wanders by a few centimetres along the body and round it."""
    x, z = p[..., 0], p[..., 2]
    return 0.05 * np.sin(z * 23.0 + 1.3) * np.sin(x * 17.0 + z * 7.0) + 0.03 * np.sin(z * 51.0 + x * 31.0)


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    along = tp.ramp(-1.0, -0.85, z) * tp.ramp(0.72, 0.6, z)  # from the rump to behind the head
    low = 1.18 + 0.1 * tp.ramp(0.1, -0.6, z) + _tufts(p)  # the fur's lower edge, a little higher over the rump
    back = along * tp.ramp(low - 0.04, low + 0.04, y) * tp.ramp(0.42, 0.3, np.abs(x))

    def find(q, n):  # down the back the pelt of the hump, taken forward and back again over its length
        span = HUMP[1] - HUMP[0]
        there = np.stack([q[:, 0], q[:, 1] + 0.16, HUMP[0] + np.abs((q[:, 2] - HUMP[0]) % (2 * span) - span)], 1)
        c = body.colour(q)
        on = back[m] > 0
        c[on] += (body.colour(there[on]) - c[on]) * back[m][on, None]
        return c
    raw = np.zeros(p.shape)
    raw[m] = find(p[m], None)
    black = m & (tp.luma(raw) < 0.3) & (y > 0.55)
    white, _ = page.worn(surf, lambda q, n: raw[m & ~black], HIDE, reach=0.25, share=0.6, knee=1.1, top=1.3, where=m & ~black)
    fur, _ = page.worn(surf, lambda q, n: raw[black], PELT, share=0.3, knee=1.6, top=2.6, where=black)
    col = white + fur
    pad = np.maximum(tp.ramp(0.14, 0.06, y) * (tp.luma(col) < 0.2), 0.9 * tp.ramp(0.07, 0.02, y))  # the hoof's marks, and the sole's rim
    col = page.mixed(col, PAD, pad)
    col = page.mixed(col, BONE, tp.ramp(0.05, 0.025, np.linalg.norm(p - np.array(mod.J['hornTip']) + [0.0, 0.02, 0.02], axis=-1)))
    col *= page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
