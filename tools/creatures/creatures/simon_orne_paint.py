"""
Simon Orne's page (docs/creature_models/simon_orne.md): the texture Tripo AI painted on the body it made from the sheet's words (the
pale, cold, shaven face, the low black brim, the long black coat, the waistcoat, breeches, dark stockings and plain shoes, the satchel),
found again on the baked mesh and held a little colder and paler ("a pale, white-faced" man, the frames'). The drawn smallsword (made by
hand, simon_orne_sword.py) painted by hand: a dull steel, its grip bound in dark cord. The eyes keep a faint cold light of their own (the
sheet's `eyeL`/`eyeR`: invented, fitting), so that they read under the brim.

Since 2026-12-28 he wears the generator's own picture, the pink of his face with it, and its eyes are what is lit (mends/simon_orne.py,
simon_orne_wear.py). Of this page only the smallsword is seen; the rest is only what build.py lays on the undressed model, and wear.py
takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

IRIS = 0.0065  # each eye's lit spot (m)
STEEL = np.array([0.56, 0.58, 0.6])  # a dull steel, a little blue
CORD = np.array([0.08, 0.07, 0.065])  # the grip's binding
COLD = np.array([0.93, 0.96, 1.0])  # the frames' pallor: a touch of blue in the white


def paint(surf, kit, skin_name, mod, sk):
    import simon_orne_sword as sword
    body = mod.made()
    m = surf.mask
    pos = surf.pos
    bone = np.array(sk.names)[surf.bone]
    blade = m & (bone == 'sword')
    flesh = m & ~blade
    col = np.zeros(pos.shape)
    col[flesh] = body.colour(pos[flesh])
    lum = tp.luma(col)
    bare = flesh & np.isin(bone, ['head', 'jaw', 'neck', 'handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR'])  # (not the satchel's leather)
    pale = bare * np.clip(tp.reds(col) * 4.0, 0, 1) * tp.ramp(0.18, 0.3, lum)  # his skin (Tripo painted it a living pink)
    white = np.clip(COLD * (0.42 + 0.72 * lum[..., None]), 0, 1)  # "very pale white face": the pink taken out, a touch of blue in the white
    col = col + (white - col) * (0.7 * pale)[..., None]
    if blade.any():  # the sword is posed on its bone, the rest pose's points are the made ones
        which = sword.which(pos[blade])
        fine = kit.noise(60.0, seed=9, octaves=1)[blade]
        steel = STEEL * (0.85 + 0.25 * surf.nrm[blade][:, 1:2].clip(-1, 1) * 0.5 + 0.1 * fine[:, None])
        col[blade] = np.where(which[:, None] == 0, steel, CORD * (0.9 + 0.2 * fine[:, None]))
    col *= (0.8 + 0.24 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    for k in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm((pos - e)[..., :2], axis=-1)
        front = flesh & (np.abs(pos[..., 2] - e[2]) < 0.016)
        lit = front & (d < IRIS)
        col = np.where(lit[..., None], np.maximum(col, np.array([0.72, 0.78, 0.82]) * tp.ramp(IRIS, IRIS * 0.3, d)[..., None]), col)
        glow = np.where(lit, 0.3 * tp.ramp(IRIS, IRIS * 0.3, d), glow)  # a faint cold light of their own
    return np.clip(col, 0, 1) * m[..., None], glow * m
