"""
Edward Hutchinson's page (docs/creature_models/edward_hutchinson.md): the texture Tripo AI painted on the body it made from the sheet's words, worn as it
was made (tripo_page.py; the author, 2026-12-24): the worn black cloak with the wear along its folds, the gaunt face and the grey beard in the hood, the
long hands with the heavy ring. The light painted into it is evened, and the flesh is held apart from the cloth (the hands burned out white by the moon).
Put right by the sheet's words: Tripo painted the hands and the face a living pink, taken half out ("long, pale"); the face is darkened toward the hood's
rim and its crown, so it lies in the hood's shadow; and the deep-set eyes keep a faint light of their own, the only light of his face (invented, fitting).
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

CLOAK = 0.115  # the black cloak's middle brightness: its folds told
FLESH = 0.33  # the face's and the hands'
WAN = np.array([0.95, 0.90, 0.82])  # "long, pale"
PALLOR = 0.55  # how far the pink goes to it
IRIS = 0.006  # each eye's lit spot (m)
EMBER = np.array([0.86, 0.8, 0.62])  # a pale, old light (his lights change colour; the eyes' does not)


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m, pos = surf.mask, surf.pos
    bone = np.array(sk.names)[surf.bone]

    def find(p, n):
        return body.colour(p)
    col, raw = page.worn(surf, find, CLOAK, share=0.6, knee=1.7, top=2.8)
    bare = m & np.isin(bone, ['head', 'jaw', 'neck', 'handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR'])
    skin = bare * np.clip(tp.reds(raw) * 4.0, 0, 1) * tp.ramp(0.15, 0.28, tp.luma(raw))  # what Tripo painted as flesh
    flesh, _ = page.worn(surf, find, FLESH, reach=0.05, share=0.4, knee=1.15, top=1.5, where=skin > 0.1)
    col = page.mixed(col, page.toward(flesh, WAN, PALLOR), skin)
    head = np.array(mod.J['head'])
    face = m & (pos[..., 1] > head[1] - 0.16) & (pos[..., 2] > 0.02)
    shade = tp.ramp(0.13, 0.06, pos[..., 2]) * 0.4 + tp.ramp(1.8, 1.86, pos[..., 1]) * 0.3  # deeper toward the hood's rim and its crown
    col = np.where(face[..., None], col * (1.0 - np.clip(shade, 0, 0.55))[..., None], col) * page.shade(surf)
    glow = np.zeros(m.shape)
    for k in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm((pos - e)[..., :2], axis=-1)
        lit = m & (np.abs(pos[..., 2] - e[2]) < 0.018) & (d < IRIS)
        col = np.where(lit[..., None], np.maximum(col, EMBER * tp.ramp(IRIS, IRIS * 0.3, d)[..., None]), col)
        glow = np.where(lit, 0.34 * tp.ramp(IRIS, IRIS * 0.3, d), glow)
    return np.clip(col, 0, 1) * m[..., None], glow * m
