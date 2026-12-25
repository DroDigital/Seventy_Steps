"""
The page of the Voice in the Tomb (docs/creature_models/voice_in_the_tomb.md). The tale's "immense granite slabs", its "black aperture"
with the stone steps going down, the wire, and the "miasmal gases": the tale gives none of them a colour, so the stone is a grey granite,
the aperture black with its first step barely caught by the light, the wire a dark line, and the gases a grey air with nothing lit
of itself (the game's bank of poisoned air, when the gases rush, keeps the colour the game marks every such bank by). Each ribbon has its
rectangle of the page (formkit.layout): across it is x, along it is y; a whole ribbon (stone, wire) uses only the first `MOST` of its
length (voice_in_the_tomb.py), so its grain is painted there.
"""

from __future__ import annotations

import numpy as np

GRANITE = np.array([84, 83, 80], float) / 255
FLECK = np.array([112, 111, 107], float) / 255
MICA = np.array([44, 43, 42], float) / 255
PIT = np.array([5, 5, 7], float) / 255
STEP = np.array([40, 39, 38], float) / 255
WIRE = np.array([30, 27, 24], float) / 255
AIR = np.array([120, 122, 116], float) / 255  # a grey with nothing added: dark enough that a lantern on it does not make a flame of it
AIR_EDGE = np.array([80, 82, 78], float) / 255
MOST = 0.4


def paint(ribs, page, skin='base', seed=11):
    """The page's colour (S, S, 3) in 0..1, how far each texel is lit of itself (S, S: nought everywhere), and which texels any ribbon covers."""
    rgb = np.zeros((page, page, 3))
    glow = np.zeros((page, page))
    mask = np.zeros((page, page), bool)
    rng = np.random.default_rng(seed)
    for r in ribs:
        u0, v0, u1, v1 = r.uv
        x0, y0 = int(round(u0 * page - 0.5)), int(round(v0 * page - 0.5))
        x1, y1 = int(round(u1 * page + 0.5)), int(round(v1 * page + 0.5))
        w, h = x1 - x0, y1 - y0
        X, Y = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
        if r.name == 'aperture':
            t = np.clip(Y / MOST, 0, 1)  # along the aperture: the steps go down from its far end
            col = np.broadcast_to(PIT, (h, w, 3)).copy()
            col[(t > 0.78)] = STEP  # the first step under the lip
            col[(t > 0.58) & (t <= 0.78)] = STEP * 0.45  # the second, almost gone
        elif r.name == 'wire':
            col = np.broadcast_to(WIRE, (h, w, 3)).copy()
        elif r.part == 'tomb':
            grain = rng.random((h, w))
            col = np.broadcast_to(GRANITE, (h, w, 3)).copy() * (0.9 + 0.2 * rng.random((h, w, 1)))
            col[grain > 0.86] = FLECK
            col[grain < 0.10] = MICA
            if r.name.endswith('Side'):
                col *= 0.72  # a slab's sides stand in its own shade
            else:
                edge = np.minimum(np.minimum(X, 1 - X) * 9, np.minimum(Y / MOST, 1 - Y / MOST).clip(0, 1) * 9).clip(0, 1)
                col *= (0.7 + 0.3 * edge)[..., None]  # worn darker at its edges
        else:  # the gases: long soft streaks, thinner and greyer toward the sides and the tip
            edge = 1.0 - np.abs(X - 0.5) * 2
            streaks = np.interp(np.linspace(0, 7, w), np.arange(8), rng.normal(0, 1, 8))[None, :] * 0.05 + rng.normal(0, 0.02, (h, w))
            fold = np.clip(0.7 * (1 - edge) ** 1.5 + 0.35 * Y ** 1.5, 0, 1)
            col = AIR[None, None] * (1 - fold[..., None]) + AIR_EDGE[None, None] * fold[..., None] + streaks[..., None]
        rgb[y0:y1, x0:x1] = np.clip(col, 0, 1)
        mask[y0:y1, x0:x1] = True
    return rgb, glow, mask
