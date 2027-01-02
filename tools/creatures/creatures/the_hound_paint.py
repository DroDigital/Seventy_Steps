"""
The Hound's page (docs/creature_models/the_hound.md, "Remade with Tripo"). The base: the texture Tripo AI painted on the body it made from
the tale's words (the dry tan of old bone, darker in the hollows between the bones, the "web-wings" a dull mauve-brown, the dark band at
the throat and the green jade on it, the fangs reddened at the gums, the sockets black), found again on the baked mesh as grown
(the_hound_body.py). Its hue is taken a share of the way to the painted frames' balance (`MATTER`, what its realm tone is measured on),
its baked highlights drawn in (Tripo laid its pale bone on the faces seen), and the page brought to a share of their mean; the jade
keeps its own colour. The "phosphorescent sockets": a green light deep in each (the frames' glint, data/reviewedLook.ts), the
one thing that keeps its own light.

Since 2026-12-28 it wears the generator's own picture, its bone as light as it came, and the green in the sockets is drawn and lit there
(mends/the_hound.py, the_hound_wear.py). Of this page nothing is seen: it is only what build.py lays on the undressed model, and wear.py
takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

MATTER = np.array([0.378, 0.319, 0.26])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER)
EXPOSURE = 0.9  # the page's mean brought to this share of theirs: Tripo's bone is pale on every face seen, and by the moon it reads white
HUE = 0.5  # how far each channel is taken toward the frames' balance of colour (Tripo's bone is already their tan; its web mauve)
KNEE = 0.36  # Tripo baked its own light into the bone: lumas above this are drawn in
SOFT = 0.45  # the share of each luma above the knee that is kept
SOCKET = np.array([0x10, 0x0c, 0x0a]) / 255
GLINT = np.array([0x2b, 0xff, 0xa0]) / 255  # the sockets' phosphorescence (REVIEWED_GLINT)
DEEP = 0.034  # each socket's dark about its anchor (m)
LIGHT = 0.017  # and the green light in its depths


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    bone = np.array(sk.names)[surf.bone]
    own = m & ((bone == 'amulet') | _jade(col))  # the jade keeps its own colour (the band is near black either way)
    kept = m & ~own
    have = col[kept].mean(0)
    balance = (MATTER / tp.luma(MATTER)) / (have / tp.luma(have))
    toned = col * (1.0 + (balance - 1.0) * HUE)
    lum = tp.luma(toned)
    toned = toned * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    toned *= (0.82 + 0.24 * surf.ao)[..., None]  # shade in the hollows, as a texture of its time carries
    toned = toned * (tp.luma(MATTER) * EXPOSURE / max(tp.luma(toned[kept]).mean(), 1e-6))
    col = np.where(kept[..., None], toned, col * (0.82 + 0.24 * surf.ao)[..., None])

    glow = np.zeros(m.shape)
    head = np.isin(bone, ['head'])
    for name in ('eyeL', 'eyeR'):
        r = np.linalg.norm(p - np.array(mod.ANCHORS[name][1]), axis=-1)
        sock = m & head & (r < DEEP)
        col = np.where(sock[..., None], col + (SOCKET - col) * tp.ramp(DEEP, DEEP * 0.6, r)[..., None], col)
        lit = sock & (r < LIGHT)
        col = np.where(lit[..., None], GLINT * (1.0 - 0.45 * tp.ramp(LIGHT * 0.35, LIGHT, r))[..., None], col)
        glow = np.where(lit, 0.95 - 0.35 * tp.ramp(LIGHT * 0.35, LIGHT, r), glow)
    return np.clip(col, 0, 1) * m[..., None], glow * m


def _jade(col):
    """The jade by its own green (Tripo painted it)."""
    return (col[..., 1] > col[..., 0] + 0.08) & (col[..., 1] > col[..., 2] + 0.03)
