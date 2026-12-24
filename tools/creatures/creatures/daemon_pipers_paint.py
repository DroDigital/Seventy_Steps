"""
The Daemon Pipers' page (docs/creature_models/daemon_pipers.md, Phase 20c). What Tripo AI painted on each piece is found again where that piece was laid
(shells.py) and kept for its lights and darks, its folds and wrinkles; the colours are the sheet's: the grey of wet clay, a little violet low down,
thin and nearly see-through where it is stretched over a paw; the flutes old ivory, the crack black with a pale edge. No eye, no tooth, and nothing on
them glows.
"""

from __future__ import annotations

import numpy as np

import daemon_pipers_rig as rig_
from shells import hexed, mist, over, smooth

CLAY, PALE, DARK, PIT = hexed(0x4f4a47), hexed(0x6d6660), hexed(0x29252b), hexed(0x0d0b0f)  # (dark: a lantern a man's height off burnt a paler clay out to white)
VIOLET, SLIME = hexed(0x3d3048), hexed(0x7e7b77)
THIN, UNDER = hexed(0x705f5a), hexed(0x4f3340)  # stretched skin, and what shows through it
LIP, INNER = hexed(0x5e464c), hexed(0x1c1117)
IVORY, OLD, GRIME, CRACK, EDGE = hexed(0x978962), hexed(0x6d5a3b), hexed(0x35291a), hexed(0x060505), hexed(0xaba084)


def _clay(p, n, ao, own):
    col = over(np.tile(CLAY, (len(p), 1)), PALE, 0.65 * smooth(1.0, 1.4, own))
    col = over(col, DARK, 0.85 * smooth(0.92, 0.45, own))
    col = over(col, VIOLET, 0.62 * smooth(1.15, 0.10, p[:, 1] + 0.40 * (mist(p, 2.2, 3) - 0.5)) * smooth(0.30, 0.62, mist(p, 3.1, 5)))
    col = col * (0.44 + 0.62 * np.minimum(own, 1.4))[:, None] * (0.90 + 0.20 * mist(p, 16.0, 7, 2))[:, None]
    col = over(col, PIT, 0.8 * smooth(0.55, 0.18, ao) + 0.35 * smooth(0.62, 0.40, own))
    wet = smooth(0.62, 0.74, mist(p * [1.0, 0.35, 1.0], 9.0, 9)) * smooth(0.05, 0.6, n[:, 1] + 0.25) * smooth(0.9, 1.3, own)
    return over(col, SLIME, 0.38 * wet)


def _mass(p, n, ao, raw, own):
    col = _clay(p, n, ao, own)
    for side in rig_.SIDES:  # each closes on its flute like a lip: puckered, darker in, nothing in it that is a mouth
        at, d = rig_.lips(side)
        r = p - at
        along = r @ d
        off = np.linalg.norm(r - along[:, None] * d, axis=1)
        near = smooth(0.17, 0.11, off) * smooth(-0.05, 0.0, along) * smooth(0.3, 0.7, n @ d + 0.4)
        col = over(col, LIP * (0.35 + 0.65 * np.minimum(own, 1.3))[:, None], 0.65 * near)
        col = over(col, INNER, near * smooth(0.095, 0.060, off))
    return col


def _paw(p, n, ao, raw, own):
    col = _clay(p, n, ao, own)
    thin = smooth(0.42, 0.20, raw[:, 1])
    skin = over(np.tile(THIN, (len(p), 1)), UNDER, 0.75 * smooth(0.52, 0.66, 1.0 - np.abs(2.0 * mist(raw, 9.0, 21) - 1.0)) + 0.4 * smooth(0.10, 0.02, raw[:, 1]))
    skin = over(skin, DARK, 0.75 * smooth(0.85, 0.45, own)) * (0.45 + 0.62 * np.minimum(own, 1.4))[:, None]
    col = over(col, skin, 0.85 * thin)
    return over(col, PIT, 0.7 * smooth(0.45, 0.15, ao))


def _flute(p, n, ao, raw, own):
    grain = mist(raw * [1.0, 0.06, 1.0], 60.0, 31, 2)
    col = over(np.tile(IVORY, (len(p), 1)), OLD, 0.55 * smooth(0.42, 0.66, mist(raw, 7.0, 33)) + 0.30 * smooth(0.45, 0.65, grain))
    col = over(col, GRIME, 0.80 * smooth(0.88, 0.45, own))
    col = col * (0.62 + 0.42 * np.minimum(own, 1.35))[:, None]
    # the crack: down one side of it, from its foot to half its length, as a crack goes in bone; black, and its edges pale
    side = np.arctan2(raw[:, 2], raw[:, 0])
    r = np.hypot(raw[:, 0], raw[:, 2])
    goes = 0.62 + 0.16 * np.sin(23.0 * raw[:, 1]) + 0.10 * np.sin(61.0 * raw[:, 1] + 1.0) + 0.05 * np.sin(139.0 * raw[:, 1])
    off = np.abs((side - goes + np.pi) % (2 * np.pi) - np.pi) * r
    wide = 0.0062 * smooth(0.56, 0.10, raw[:, 1])
    col = over(col, EDGE, 0.7 * smooth(wide + 0.0070, wide + 0.0015, off) * (raw[:, 1] < 0.55))
    col = over(col, CRACK, smooth(wide + 0.0012, wide - 0.0004, off) * (raw[:, 1] < 0.55))
    return over(col, CRACK, 0.9 * smooth(0.42, 0.18, ao))


def paint(surf, kit, skin, mod, sk):
    page, which = np.zeros(surf.pos.shape), rig_.LAID.which(surf)
    of = {'mass': _mass, 'paw': _paw, 'flute': _flute}
    for k, shell in enumerate(rig_.LAID.shells):
        m = surf.mask & (which == k)
        if not m.any():
            continue
        p = surf.pos[m]
        raw = rig_.LAID.raw(shell, p)
        own, _ = rig_.PIECES.own(shell.kind, raw)
        page[m] = of[shell.kind](p, surf.nrm[m], surf.ao[m], raw, own)
    return np.clip(page, 0.0, 1.0), np.zeros(surf.mask.shape)
