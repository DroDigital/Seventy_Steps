"""
The Terrible Old Man's page (docs/creature_models/terrible_old_man.md): the texture Tripo AI painted on the body it made from the tale's words, worn
as it was made (tripo_page.py; the author, 2026-12-24): the long white hair and beard, the thin spotted skin, the old captain's dark coat, worn
through and its buttons gone green, the beige-grey shirt and breeches, the knotted cane. The light painted into it is evened and its highlights are
held; his skin is kept a shade under the white of his hair, for by the lantern face, hair and beard ran into one white with no eye in it. Put right
for the tale's sake: "thin spotted skin", so old that none remember him young, goes from Tripo's ruddy tan part of the way to a pale one, its spots
kept. Tripo painted his eyes unlike (the right darker, hardly yellow): the right is painted from the left, mirrored, and both irises are brought to a
dull old yellow ("now he saw that they were yellow"), a hollow shadowed about each, and keep a faint light of their own, so they read in the bottle
room's dark (invented, fitting: the sheet).
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.125  # the coat's
FACE = 0.93  # what his skin keeps of its light, under his white hair
OLD = np.array([0.66, 0.56, 0.49])  # very old skin, thin and pale
IRIS = 0.0065  # each iris's size on the ball (m)
SPAN = 0.018  # the eye's opening, about each pupil (m)
SOCKET = 0.019  # the shadowed hollow about each eye (m)
YELLOW = np.array([0.78, 0.62, 0.2])  # a dull old yellow
BARE = ['head', 'jaw', 'neck', 'handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']  # (where his skin may be)


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m, pos = surf.mask, surf.pos
    eL, eR = (np.array(mod.ANCHORS[k][1]) for k in ('eyeL', 'eyeR'))

    def find(p, n):
        """The body's own colour, his right eye painted from his left, mirrored, eased into the lids."""
        c = body.colour(p)
        d = np.linalg.norm(p - eR, axis=-1)
        near = (d < SPAN) & (p[:, 2] > eR[2] - 0.03)
        if near.any():
            k = tp.ramp(SPAN, SPAN * 0.6, d[near])[:, None]
            c[near] = c[near] * (1 - k) + body.colour(p[near] * [-1.0, 1.0, 1.0]) * k
        return c
    col, raw = page.worn(surf, find, MIDDLE, reach=0.2, share=0.3, knee=2.6, top=3.7)
    bone = np.array(sk.names)[surf.bone]
    pink = tp.ramp(0.12, 0.28, (raw[..., 0] - raw[..., 2]) / np.maximum(raw[..., 0], 1e-3)) * tp.ramp(0.2, 0.35, tp.luma(raw))
    pink *= np.isin(bone, BARE)
    col = page.toward(col, OLD, 0.6 * pink) * (1.0 - (1.0 - FACE) * pink)[..., None]
    col *= page.shade(surf)
    glow = np.zeros(m.shape)
    for e in (eL, eR):
        d = np.linalg.norm((pos - e)[..., :2], axis=-1)
        front = m & (pos[..., 2] > e[2] - 0.012) & (np.abs(pos[..., 2] - e[2]) < 0.015)
        iris = front & (d < IRIS)
        k = tp.ramp(IRIS, IRIS * 0.4, d)
        socket = front & (d < SOCKET) & ~iris  # the hollow about each eye under the white brows
        col = np.where(socket[..., None], col * (1 - 0.6 * tp.ramp(SOCKET, IRIS, d))[..., None], col)
        col = np.where(iris[..., None], page.mixed(col, YELLOW * 0.8, 0.8 * k), col)  # the irises a dull yellow
        col = np.where((iris & (d < IRIS * 0.3))[..., None], col * 0.35, col)  # the pupil dark in it
        glow = np.where(iris, 0.26 * k, glow)  # a faint light of their own
    return np.clip(col, 0, 1) * m[..., None], glow * m
