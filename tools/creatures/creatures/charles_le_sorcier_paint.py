"""
Charles le Sorcier's page (docs/creature_models/charles_le_sorcier.md): the texture Tripo AI painted on the body it made from the tale's words, worn as it
was made (tripo_page.py; the author, 2026-12-24): the brown-black wool of the "long mediaeval tunic of dark colour" and the cap, the black hair and beard,
the lines of the sunken face. The light painted into it is evened. The face and the hands are held apart from the cloth, at a brightness of their own: they
burned out white by moon and lantern, and lost every line. Put right for the tale's sake: Tripo painted them a living pink, and most of it is taken out to a
marble white ("of such a deathly, marble-like whiteness as I have never elsewhere seen in man"); the hair and the beard go a shade deeper than Tripo's
grey ("a terrible and intense black hue"); the eyes are "twin caves of abysmal blackness". Nothing keeps its own light.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

CLOTH = 0.12  # the wool's middle brightness, and all the body's but the flesh
FLESH = 0.46  # the face's and the hands': white beside it, under what the moon burns out
MARBLE = np.array([0xe4, 0xe0, 0xd8]) / 255
PALLOR = 0.75  # how far Tripo's pink goes to it
HAIR = 0.7  # what the hair and the beard keep of their light
CAVE = np.array([0x05, 0x04, 0x05]) / 255
SOCKET = 0.011  # each cave's half breadth (m)


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    bone = np.array(sk.names)[surf.bone]
    head = np.isin(bone, ['head', 'jaw', 'neck'])
    bare = m & (head | np.isin(bone, ['handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR', 'foreL', 'foreR']))

    def find(q, n):
        return body.colour(q)
    col, raw = page.worn(surf, find, CLOTH, share=0.6, knee=1.7, top=2.8)
    lum = tp.luma(raw)
    flesh = bare * np.clip(np.maximum(tp.reds(raw) * 4.0, tp.ramp(0.3, 0.45, lum)), 0, 1) * tp.ramp(0.16, 0.3, lum)  # what Tripo painted as flesh
    white, _ = page.worn(surf, find, FLESH, reach=0.05, share=0.4, knee=1.1, top=1.3, where=flesh > 0.1)
    hairy = m & (head | np.isin(bone, mod.BEARDS) | ((p[..., 1] > 1.2) & np.isin(bone, ['chest', 'clavL', 'clavR'])))
    black = hairy * tp.ramp(0.2, 0.08, lum) * tp.ramp(1.75, 1.73, p[..., 1])  # (the dark of the hair and the beard: not the cap above the brow)
    col *= (1.0 - (1.0 - HAIR) * black)[..., None]
    col = page.mixed(col, page.toward(white, MARBLE, PALLOR), flesh)
    for k in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm((p - e)[..., :2] * [1.0, 1.5], axis=-1)
        cave = m & (bone == 'head') & (np.abs(p[..., 2] - e[2]) < 0.03)
        col = page.mixed(col, CAVE, cave * tp.ramp(SOCKET, SOCKET * 0.55, d))
    col *= page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
