"""
The Mi-Go's pages (docs/creature_models/mi_go.md): the textures Tripo AI painted on the two bodies it made from the sheet's words, worn as they were
made (tripo_page.py; the author, 2026-12-24), as grafted (mi_go_body.py): the third generation's body, head and legs, the first's wings: a pinkish,
mauve and horn-coloured hide, veined and folded. The light painted into them is evened, their highlights are held (by the moon and the lantern its
crown and its legs burned white), and the wings, made apart and a little redder, are brought to the body's own colour and brightness, so that the two
read as one hide ("pinkish things"; "a sort of huge, light-red crab"). The head's knotted rings are Tripo's own, their hollows deepened a little so
that they read from afar. The nippers (mi_go_nippers, the last triangles) are made in code and have no texture of Tripo's: a dull horn of the hide's
own hue, their teeth darker ("ill-coordinated surfaces of horn or hard rubber"). The eldritch page lights the head's rings and its feelers violet, a
glow on the rings' crowns and not in their hollows ("They talked with their heads, which changed colour in different ways"): never an eye, for it has
none.
"""

from __future__ import annotations

import numpy as np

import mi_go_nippers as nippers
import tripo_page as page
import tripo_paint as tp
from tripo_match import cast, matched

MIDDLE = 0.275  # the hide's middle brightness, the wings' too
# no pink that leans to magenta is more saturated than this: the night's grade takes a stronger one for an unearthly light, and red patches stood on the wings
PINK = {'eldritch': 0.17, None: 0.23}
HORN = np.array([0x62, 0x4c, 0x46]) / 255  # the nippers: a dull pinkish horn
TOOTH = np.array([0x2c, 0x22, 0x20]) / 255
VIOLET = np.array([0xb4, 0x6c, 0xff]) / 255
RINGS = 0.045  # the head's rings' spacing up the ellipsoid (m), for the eldritch light's bands


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    bone = np.array(sk.names)[surf.bone]
    wing = m & np.char.startswith(bone, 'wing')
    find = lambda q, n: body.colour(q)  # noqa: E731
    col = page.worn(surf, find, MIDDLE, reach=0.2, share=0.55, knee=1.35, top=1.95, rich=1.05, where=m & ~wing)[0]
    webs = page.worn(surf, find, MIDDLE, reach=0.2, share=0.55, knee=1.35, top=1.95, rich=1.05, where=wing)[0]
    col[wing] = matched(webs[wing], cast(webs[wing]), cast(col[m & ~wing]), 0.75)
    col = page.calm(col, PINK.get(skin, PINK[None]))
    head = m & ((bone == 'head') | np.char.startswith(bone, 'feeler'))
    col *= page.shade(surf)
    col = np.where(head[..., None], col * (0.6 + 0.48 * surf.ao)[..., None], col)  # (the rings' hollows deeper still)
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
