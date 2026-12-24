"""
The Mi-Go's pages (docs/creature_models/mi_go.md). The base: the textures Tripo AI painted on the two bodies it made from the sheet's
words, found again on the baked mesh as grafted (mi_go_body.py): the third generation's body, head and legs, the first's wings. Tripo
baked its own light into both, which is drawn in above the knee; the first's wings, a little redder, are drawn toward the body's own
pinkish mauve so the two read as one hide ("pinkish things"; "a sort of huge, light-red crab"), and the whole is brought to one mean
luma, the hollows shaded. The head's pyramided rings are its own Tripo folds; their hollows are deepened a little so the rings read
from afar. The nippers (mi_go_nippers, the last triangles) are a dull horn, their teeth darker ("ill-coordinated surfaces of horn or
hard rubber"). The eldritch page lights the head's rings and its feelers violet, a glow on the rings' crowns and not in their hollows
("They talked with their heads, which changed colour in different ways"): never an eye, for it has none.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

import mi_go_nippers as nippers

HIDE = 0.30  # the page's mean luma: a dull pinkish mauve
KNEE = 0.5  # lumas above this are drawn in (Tripo's baked light)
SOFT = 0.4
MAUVE = np.array([0.432, 0.328, 0.322])  # the body's own mean (gen. C), what the wings are drawn toward
WING_PULL = 0.5
HORN = np.array([0x8a, 0x6e, 0x62]) / 255  # the nippers: a dull pinkish horn
TOOTH = np.array([0x3a, 0x2c, 0x2a]) / 255
VIOLET = np.array([0xb4, 0x6c, 0xff]) / 255
RINGS = 0.045  # the head's rings' spacing up the ellipsoid (m), for the eldritch light's bands


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    bone = np.array(sk.names)[surf.bone]
    wing = m & np.char.startswith(bone, 'wing')
    tint = MAUVE / max(float(tp.luma(MAUVE)), 1e-6)
    drawn = tp.luma(col)[..., None] * tint
    col = np.where(wing[..., None], col + (drawn - col) * WING_PULL, col)
    head = m & ((bone == 'head') | np.char.startswith(bone, 'feeler'))
    col *= (0.66 + 0.4 * surf.ao)[..., None]  # shade in the hollows
    col = np.where(head[..., None], col * (0.55 + 0.5 * surf.ao)[..., None], col)  # (the rings' hollows deeper still)
    col = col * (HIDE / max(float(tp.luma(col[m]).mean()), 1e-6))
    nip = m & (surf.tri >= len(surf.lod['tris']) - nippers.TRIS)
    shut = tp.ramp(0.75, 0.35, surf.ao)  # (the teeth's gaps and the blade's under-edge, where the light is least)
    col = np.where(nip[..., None], HORN + (TOOTH - HORN) * shut[..., None], col)
    glow = np.zeros(m.shape)
    if skin == 'eldritch':  # the head's colour-changing rings and its feelers lit violet, never an eye
        crown = tp.ramp(0.45, 0.85, surf.ao)
        band = 0.5 + 0.5 * np.cos(2 * np.pi * (p[..., 1] - 1.0) / RINGS)
        lit = head & (band > 0.6) & (crown > 0.5)  # (bands round the rings' crowns, the hollows between left dark)
        feel = m & np.char.startswith(bone, 'feeler')
        light = np.where(feel, 0.8, 0.5 + 0.45 * crown * band)
        col = np.where(lit[..., None] | feel[..., None], col + (VIOLET - col) * (0.55 + 0.4 * band)[..., None], col)
        glow = np.where(lit | feel, light, glow)
    return np.clip(col, 0, 1) * m[..., None], glow * m
