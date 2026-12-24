"""
The Hound's page (docs/creature_models/the_hound.md, "Remade with Tripo"): the texture Tripo AI painted on the body it made from the tale's words,
worn as it was made (tripo_page.py; the author, 2026-12-24): the dry tan-grey of old bone, dark and faintly red in the gaps between the bones, the
"web-wings" a dull mauve, the dark band at the throat, the fangs reddened at the gums. The light painted into it is evened and its highlights are held
(its bone was pale on every face seen, and by the moon it read white). The jade at its throat ("green jade") keeps its own colour and its own light.
Painted still, for the tale asks it: the "phosphorescent sockets", black, with a green light deep in each (the frames' glint, data/reviewedLook.ts),
the one thing that keeps its own light.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.235  # old bone, by night
JADE = 0.22
SOCKET = np.array([0x10, 0x0c, 0x0a]) / 255
GLINT = np.array([0x2b, 0xff, 0xa0]) / 255  # the sockets' phosphorescence (REVIEWED_GLINT)
DEEP = 0.034  # each socket's dark about its anchor (m)
LIGHT = 0.017  # and the green light in its depths


def _jade(col):
    """The jade by its own green (Tripo painted it)."""
    return (col[..., 1] > col[..., 0] + 0.08) & (col[..., 1] > col[..., 2] + 0.03)


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    col, raw = page.worn(surf, lambda q, n: body.colour(q), MIDDLE, reach=0.2, share=0.45, knee=1.3, top=1.75)
    jade = m & _jade(raw)
    if jade.any():
        col[jade] = raw[jade] * (JADE / max(float(np.median(tp.luma(raw[jade]))), 1e-3))
    col *= page.shade(surf)
    glow = np.zeros(m.shape)
    head = m & (surf.bone == sk.index('head'))
    for name in ('eyeL', 'eyeR'):
        r = np.linalg.norm(p - np.array(mod.ANCHORS[name][1]), axis=-1)
        sock = head & (r < DEEP)
        col = np.where(sock[..., None], page.mixed(col, SOCKET, tp.ramp(DEEP, DEEP * 0.6, r)), col)
        lit = sock & (r < LIGHT)
        deep = tp.ramp(LIGHT * 0.35, LIGHT, r)
        col = np.where(lit[..., None], GLINT * (1.0 - 0.45 * deep)[..., None], col)
        glow = np.where(lit, 0.95 - 0.35 * deep, glow)
    return np.clip(col, 0, 1) * m[..., None], glow * m
