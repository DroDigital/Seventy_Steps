"""
The Terrible Old Man's page (docs/creature_models/terrible_old_man.md). The base: the texture Tripo AI painted on the body it made from
the tale's words (the long white hair and beard, the thin spotted skin, the old captain's dark coat and its buttons, the beige-grey
shirt and breeches, the knotted cane), found again on the baked mesh. Tripo painted his eyes unlike (the right darker, hardly yellow):
the right is painted from the left, mirrored (a hand change), and both irises are brought to "a dull old yellow" ("now he saw that they
were yellow") and keep a faint light of their own, so they read in the bottle room's dark (invented, fitting: the sheet).

Since 2026-12-28 he wears the generator's own picture, and its eyes, as yellow as they came, are what is lit
(mends/terrible_old_man.py, terrible_old_man_wear.py). Of this page nothing is seen: it is only what build.py lays on the undressed
model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

IRIS = 0.0065  # each iris's size on the ball (m)
SPAN = 0.018  # the eye's opening, about each pupil (m)
SOCKET = 0.016  # the shadowed hollow about each eye (m)
YELLOW = np.array([0.78, 0.62, 0.2])  # a dull old yellow


def _eyes(mod):
    return [np.array(mod.ANCHORS[k][1]) for k in ('eyeL', 'eyeR')]


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    pos = surf.pos
    col = np.zeros(pos.shape)
    col[m] = body.colour(pos[m])
    eL, eR = _eyes(mod)
    near_r = m & (np.linalg.norm(pos - eR, axis=-1) < SPAN) & (pos[..., 2] > eR[2] - 0.03)
    if near_r.any():  # his right eye painted from his left, mirrored, eased into the lids
        mirrored = body.colour(pos[near_r] * [-1.0, 1.0, 1.0])
        k = tp.ramp(SPAN, SPAN * 0.6, np.linalg.norm(pos[near_r] - eR, axis=-1))[..., None]
        col[near_r] = col[near_r] * (1 - k) + mirrored * k
    col *= (0.84 + 0.2 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    for e in (eL, eR):
        d = np.linalg.norm((pos - e)[..., :2], axis=-1)
        front = m & (pos[..., 2] > e[2] - 0.012) & (np.abs(pos[..., 2] - e[2]) < 0.015)
        iris = front & (d < IRIS)
        k = tp.ramp(IRIS, IRIS * 0.4, d)
        socket = front & (d < SOCKET) & ~iris  # the hollow about each eye under the white brows (look pass, 2026-12-08: by lantern his face, hair and
        col = np.where(socket[..., None], col * (1 - 0.5 * tp.ramp(SOCKET, IRIS, d))[..., None], col)  # beard ran into one white, no eye in it)
        lum = tp.luma(col)[..., None]
        yellowed = YELLOW * (0.55 + 0.6 * lum)
        col = np.where(iris[..., None], col + (yellowed - col) * (0.75 * k)[..., None], col)  # the irises a dull yellow
        col = np.where((iris & (d < IRIS * 0.3))[..., None], col * 0.35, col)  # the pupil dark in it
        glow = np.where(iris, 0.26 * k, glow)  # a faint light of their own
    return np.clip(col, 0, 1) * m[..., None], glow * m
