"""
The page of one of the Ancient Ones (docs/creature_models/ancient_ones.md, Phase 20c): the colours Tripo AI made each piece with, found again where that
piece was laid (shells.py `coloured`; the author's rule, docs/DECISIONS.md 2026-12-24), the light it painted in taken out and the pieces brought to one
look: cloth like old linen in shadow, stone darker and greener, the mitre's uncertain colours that meet along no line, a carven head on a sceptre gone
dark. Laid over that, only what the tale asks: in the hood there is nothing, and it is dark; the hem has lain on wet stone. Nothing on it glows.

Since 2026-12-28 they wear the generator's own pictures (ancient_ones_wear.py, mends/ancient_ones.py), and of this page nothing is seen but the veils':
the dark in the hood and the damp of the hem went with it, and what makes the pieces one is done on the pictures.
"""

from __future__ import annotations

import numpy as np

import ancient_ones_rig as rig_
from shells import coloured, hexed, mist as noise, over, smooth

NOTHING, DEEP = hexed(0x070708), hexed(0x1c1a18)
OWN = {  # how light the middle of each piece is, how far about a point (piece heights) its broad light is judged, and how strong a colour is let stand
    'robe': dict(middle=0.30, reach=0.16, most=0.14, cast=(0.316, 0.300, 0.262)), 'fold': dict(middle=0.30, reach=0.20, most=0.14, cast=(0.316, 0.300, 0.262)), 'stone': dict(middle=0.20, reach=0.25, most=0.10),
    'mitre': dict(middle=0.43, reach=0.15, most=0.17), 'sceptre': dict(middle=0.33, reach=0.12, most=0.14, cast=(0.342, 0.329, 0.300))}


def _worn(col, ao, share=0.7):
    return over(col, DEEP, share * smooth(0.55, 0.22, ao))


def _robe(p, n, ao, col):
    col = _worn(col, ao)
    low = smooth(0.62, 0.20, p[:, 1] + 0.16 * (noise(p, 4.0, 9) - 0.5))
    col = col * (1.0 - 0.38 * low)[:, None]  # (the hem has lain on wet stone)
    # the hood: whatever faces in, or lies back inside its rim, is nothing
    r = p - rig_.CROWN * [0.0, 1.0, 0.0] - [0.0, -0.16, 0.0]
    inside = smooth(0.26, 0.17, np.hypot(r[:, 0], 0.72 * r[:, 1])) * smooth(0.10, 0.02, p[:, 2] - 0.10) * smooth(0.0, 0.45, n[:, 2]) * (p[:, 2] > -0.02)
    return over(col, NOTHING, inside)


def _stone(p, n, ao, col):
    return over(col, NOTHING, 0.45 * smooth(0.22, 0.0, p[:, 1]) + 0.4 * smooth(0.6, 0.25, ao))


def _other(p, n, ao, col):
    return _worn(col, ao)


def paint(surf, kit, skin, mod, sk):
    page, which = np.zeros(surf.pos.shape), rig_.LAID.which(surf)
    of = {'robe': _robe, 'stone': _stone}
    for k, shell in enumerate(rig_.LAID.shells):
        m = surf.mask & (which == k)
        if not m.any():
            continue
        p = surf.pos[m]
        col, _ = coloured(rig_.PIECES.raw(shell.kind)[:3], rig_.LAID.raw(shell, p), rig_.LAID.faced(shell, p), **OWN[shell.kind])
        page[m] = of.get(shell.kind, _other)(p, surf.nrm[m], surf.ao[m], col)
    return np.clip(page, 0.0, 1.0), np.zeros(surf.mask.shape)


def veils(ribs, page, seed=20):
    """The light's page: a light of no colour, a little warm in and a little cold out; lit of itself."""
    rgb, glow, mask = np.zeros((page, page, 3)), np.zeros((page, page)), np.zeros((page, page), bool)
    rng = np.random.default_rng(seed)
    for r in ribs:
        u0, v0, u1, v1 = r.uv
        x0, y0, x1, y1 = (int(round(v * page + s)) for v, s in ((u0, -0.5), (v0, -0.5), (u1, 0.5), (v1, 0.5)))
        w, h = x1 - x0, y1 - y0
        X, Y = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
        rays = 0.5 + 0.5 * np.sin(2 * np.pi * (9 * Y + 0.6 * np.sin(2 * np.pi * (2 * Y + rng.uniform())))) * np.sin(2 * np.pi * (4 * Y + rng.uniform()))
        t = (0.55 + 0.45 * rays)[..., None]
        rgb[y0:y1, x0:x1] = np.clip((np.array([0.72, 0.71, 0.65]) + (np.array([0.62, 0.66, 0.70]) - [0.72, 0.71, 0.65]) * X[..., None]) * t, 0, 1)
        glow[y0:y1, x0:x1] = 1.0
        mask[y0:y1, x0:x1] = True
    return rgb, glow, mask
