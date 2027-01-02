"""
Edward Hutchinson's page (docs/creature_models/edward_hutchinson.md): the texture Tripo AI painted on the body it made from the sheet's
words (the long black hooded cloak to the ground, worn and dull; the long pale gaunt face and the grey beard in the hood's shadow; the
long pale hands, the heavy ring), found again on the baked mesh. The face is darkened toward the hood's rim and under the brow, so it
lies in the hood's shadow as the sheet asks; the deep-set eyes keep a faint light of their own, the only light of his face (the
sheet's `eyeL`/`eyeR`: invented, fitting).

Since 2026-12-28 he wears the generator's own picture (mends/edward_hutchinson.py), and its eyes are what is lit
(edward_hutchinson_wear.py). Of this page only black cloth is seen, at the cloak's flared hem and in the mouths of the sleeves; the
rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

IRIS = 0.006  # each eye's lit spot (m)
EMBER = np.array([0.86, 0.8, 0.62])  # a pale, old light (his lights change colour; the eyes' does not)


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    pos = surf.pos
    col = np.zeros(pos.shape)
    col[m] = body.colour(pos[m])
    bone = np.array(sk.names)[surf.bone]
    bare = m & np.isin(bone, ['head', 'jaw', 'neck', 'handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR'])
    skin = bare * np.clip(tp.reds(col) * 4.0, 0, 1) * tp.ramp(0.15, 0.28, tp.luma(col))  # Tripo painted the hands and face a living pink
    wan = np.clip(np.array([0.95, 0.93, 0.88]) * (0.38 + 0.7 * tp.luma(col)[..., None]), 0, 1)  # "long, pale": the pink taken half out
    col = col + (wan - col) * (0.5 * skin)[..., None]
    head = np.array(mod.J['head'])
    face = m & (pos[..., 1] > head[1] - 0.16) & (pos[..., 2] > 0.02)
    shade = tp.ramp(0.13, 0.06, pos[..., 2]) * 0.45 + tp.ramp(1.8, 1.86, pos[..., 1]) * 0.35  # deeper toward the hood's rim and its crown
    col = np.where(face[..., None], col * (1.0 - np.clip(shade, 0, 0.6))[..., None], col)
    col *= (0.8 + 0.24 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    for k in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm((pos - e)[..., :2], axis=-1)
        lit = m & (np.abs(pos[..., 2] - e[2]) < 0.018) & (d < IRIS)
        col = np.where(lit[..., None], np.maximum(col, EMBER * tp.ramp(IRIS, IRIS * 0.3, d)[..., None]), col)
        glow = np.where(lit, 0.34 * tp.ramp(IRIS, IRIS * 0.3, d), glow)  # deep in the hood, the only light of his face
    return np.clip(col, 0, 1) * m[..., None], glow * m
