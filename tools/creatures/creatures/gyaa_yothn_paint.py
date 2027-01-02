"""
The Gyaa-yothn's page (docs/creature_models/gyaa_yothn.md): the texture Tripo AI painted on the body it made ("white ... a thick black
pelt follows the spine over its shoulders"), found again on the baked mesh, and carried where the tale has it: "white things, with black
fur on their backs". Tripo laid its black over the head and the hump only; here the black runs on down the spine to the rump, its edge
broken into coarse tufts down the flanks (the sheet: no shell seam). The feet, drawn round into pads (gyaa_yothn_body), are greyed soft, a shade lighter than the
chin so the leading foot stays apart from it; the horn's boss is a dull bone; the baked highlights are drawn in.

Since 2026-12-28 it wears the generator's own picture (mends/gyaa_yothn.py), where the black is laid down the back in its own mane, and of this page nothing
is seen: it is only what build.py lays on the undressed model, and wear.py takes off again. The feet are as they were generated.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

KNEE = 0.6  # Tripo baked its own light into the hide: lumas above this are drawn in
SOFT = 0.5
PELT = np.array([0x1c, 0x1b, 0x1d]) / 255  # the black fur
PAD = np.array([0x6e, 0x68, 0x62]) / 255  # the soft grey pads
BONE = np.array([0xb8, 0xae, 0x98]) / 255  # the horn's dull boss
TOP = 1.45  # the back's height along the spine, about


def _tufts(p):
    """A coarse broken edge: the fur's lower line wanders by a few centimetres along the body and round it."""
    x, z = p[..., 0], p[..., 2]
    return 0.05 * np.sin(z * 23.0 + 1.3) * np.sin(x * 17.0 + z * 7.0) + 0.03 * np.sin(z * 51.0 + x * 31.0)


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    along = tp.ramp(-1.0, -0.85, z) * tp.ramp(0.72, 0.6, z)  # from the rump to behind the head
    low = 1.18 + 0.1 * tp.ramp(0.1, -0.6, z) + _tufts(p)  # the fur's lower edge, a little higher over the rump
    back = along * tp.ramp(low - 0.04, low + 0.04, y) * tp.ramp(0.42, 0.3, np.abs(x))
    col = col + (PELT * (0.85 + 0.3 * tp.ramp(TOP - 0.3, TOP, y))[..., None] - col) * back[..., None]
    pad = np.maximum(tp.ramp(0.14, 0.06, y) * (tp.luma(col) < 0.3), 0.9 * tp.ramp(0.07, 0.02, y))  # the hoof's marks, and the sole's rim
    col = col + (PAD - col) * pad[..., None]
    horn = tp.ramp(0.05, 0.025, np.linalg.norm(p - np.array(mod.J['hornTip']) + [0.0, 0.02, 0.02], axis=-1))
    col = col + (BONE - col) * horn[..., None]
    col *= (0.82 + 0.24 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
