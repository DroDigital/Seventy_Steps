"""
The Man of Leng's page (docs/creature_models/man_of_leng.md): the textures Tripo AI painted on the body it made from the sheet's words, on the spear and
on the torch (man_of_leng_arms.py), worn as they were made (tripo_page.py; the author, 2026-12-24): the grey skin, the dark turban and robe, the robe's
rust edge, the short black shoes, the pitted iron, the charred rags. The light painted into them is evened and their highlights are held: by the lantern
his arms and his brow burned white. Put right for the tale's sake: the skin goes part of the way to grey, for Tripo's leans to pink. Painted still: the
torch's wrapped head smoulders whatever light there is; the iron's point takes the torch's orange as reflected light alone.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

CLOTH = 0.125  # the robe's middle brightness
SKIN = 0.28  # the skin's: a grey face over a dark robe, and not a lamp by the lantern
GREY = np.array([0.50, 0.51, 0.49])  # "grey-skinned"
IRON = 0.17
WRAP = 0.12  # the torch's rags and its handle
EMBER = np.array([0xd8, 0x6a, 0x22]) / 255  # the smoulder in the torch's head


def _skin(raw, p, bone):
    """Where his skin is: the face under the turban, the arms, the hands and the shins, lighter than any cloth of his."""
    bare = np.isin(bone, ['head', 'jaw', 'neck']) & (p[..., 1] < 1.87)
    for part in ('arm', 'fore', 'hand', 'f1', 'f2', 'th', 'shin', 'foot'):
        bare |= np.char.startswith(bone, part) & ~np.char.startswith(bone, 'thigh')
    return bare & (tp.luma(raw) > 0.2)


def paint(surf, kit, skin, mod, sk):
    import man_of_leng_arms as arms
    body = mod.made()
    m, p = surf.mask, surf.pos
    bone = np.array(sk.names)[surf.bone]
    held = {kind: m & (bone == kind) for kind in ('spear', 'torch')}
    own = m & ~held['spear'] & ~held['torch']
    raw = np.zeros(p.shape)
    raw[own] = body.colour(p[own])
    bare = own & _skin(raw, p, bone)
    find = lambda q, n: body.colour(q)  # noqa: E731
    col = page.worn(surf, find, CLOTH, share=0.4, knee=1.7, top=3.0, where=own & ~bare)[0]
    col += page.toward(page.worn(surf, find, SKIN, reach=0.12, share=0.5, knee=1.25, top=1.6, where=bare)[0], GREY, 0.45)
    for kind, middle in (('spear', IRON), ('torch', WRAP)):
        if held[kind].any():
            theirs = lambda q, n, k=kind: arms.source(k).colour(arms.back(q, k, mod.J))  # noqa: E731
            col += page.worn(surf, theirs, middle, share=0.4, knee=1.8, top=3.0, where=held[kind])[0]
    col *= page.shade(surf)
    glow = np.zeros(m.shape)
    head = np.zeros(m.shape, bool)
    head[held['torch']] = arms.along(p[held['torch']], 'torch', mod.J) > arms.TORCH_LONG * (0.74 - arms.TORCH_GRIP)
    ember = head & (tp.luma(col) < 0.12)
    col = np.where(ember[..., None], col * 0.4 + EMBER * 0.6, col)
    glow[ember] = 0.55
    return np.clip(col, 0, 1) * m[..., None], glow * m
