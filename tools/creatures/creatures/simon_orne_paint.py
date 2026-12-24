"""
Simon Orne's page (docs/creature_models/simon_orne.md): the texture Tripo AI painted on the body it made from the sheet's words, worn as it was made
(tripo_page.py; the author, 2026-12-24): the low black brim, the long black coat, the waistcoat, breeches, dark stockings and plain shoes, the brown
satchel, the cold shaven face. The light painted into it is evened and its highlights are held. Put right: his skin goes most of the way from the living
pink Tripo gave it to a cold white ("a pale, white-faced" man, the frames'), and no brighter than the lantern bears. Made in code, with no texture of
Tripo's: the drawn smallsword (simon_orne_sword.py), a dull steel, its grip bound in dark cord. The eyes keep a faint cold light of their own (the
sheet's `eyeL`/`eyeR`: invented, fitting), so that they read under the brim.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

COAT = 0.078  # the black cloth's middle brightness
SKIN = 0.36  # the face's and the hands'
IRIS = 0.0065  # each eye's lit spot (m)
STEEL = np.array([0.40, 0.42, 0.44])  # a dull steel, a little blue
CORD = np.array([0.08, 0.07, 0.065])  # the grip's binding
COLD = np.array([0.91, 0.95, 0.98])  # the frames' pallor: a touch of blue in the white
BARE = ['head', 'jaw', 'neck', 'handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']  # (where skin may be: not the satchel's leather)


def paint(surf, kit, skin_name, mod, sk):
    import simon_orne_sword as sword
    body = mod.made()
    m, pos = surf.mask, surf.pos
    bone = np.array(sk.names)[surf.bone]
    blade = m & (bone == 'sword')
    own = m & ~blade
    raw = np.zeros(pos.shape)
    raw[own] = body.colour(pos[own])
    skin = own & np.isin(bone, BARE) & (tp.luma(raw) > 0.2)
    find = lambda p, n: body.colour(p)  # noqa: E731
    col = page.worn(surf, find, COAT, share=0.5, knee=1.8, top=3.4, where=own & ~skin)[0]
    col += page.toward(page.worn(surf, find, SKIN, reach=0.08, share=0.4, knee=1.15, top=1.4, where=skin)[0], COLD, 0.72)
    if blade.any():  # the sword is posed on its bone, the rest pose's points are the made ones
        steel = sword.which(pos[blade]) == 0
        fine = kit.noise(60.0, seed=9, octaves=1)[blade][:, None]
        col[blade] = np.where(steel[:, None], STEEL * (0.9 + 0.2 * fine), CORD * (0.9 + 0.2 * fine))
    col *= page.shade(surf)
    glow = np.zeros(m.shape)
    for k in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm((pos - e)[..., :2], axis=-1)
        lit = own & (np.abs(pos[..., 2] - e[2]) < 0.016) & (d < IRIS)
        spot = tp.ramp(IRIS, IRIS * 0.3, d)
        col = np.where(lit[..., None], np.maximum(col, np.array([0.72, 0.78, 0.82]) * spot[..., None]), col)
        glow = np.where(lit, 0.3 * spot, glow)  # a faint cold light of their own
    return np.clip(col, 0, 1) * m[..., None], glow * m
