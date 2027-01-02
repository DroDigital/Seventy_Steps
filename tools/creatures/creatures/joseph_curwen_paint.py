"""
Joseph Curwen's page (docs/creature_models/joseph_curwen.md): the texture Tripo AI painted on the body it made from the portrait's words
(the dark-blue coat, the embroidered waistcoat, the black satin breeches, the white silk stockings and buckled shoes, the powdered wig, the
thin calm face), found again on the baked mesh. Two hand changes: the face and hands taken toward "that lean, pallid visage" (Tripo
painted them a living pink), and the "slight scar or pit in the smooth brow above the right eye", which Tripo set above the left, put
where the tale has it (the brow's two sides exchanged about the middle within a small round). The eyes are left as painted: the tale
gives them no light.

Since 2026-12-28 he wears the generator's own picture (mends/joseph_curwen.py), where his pallor and the pit are now, and of this page
nothing is seen: it is only what build.py lays on the undressed model, and wear.py takes off again. What burns in his eyes is the game's
(src/data/eyeLights.ts).
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

PIT = np.array([0.045, 1.69, 0.11])  # where Tripo painted the pit (his left brow); joseph_curwen.py's `scar` is its mirror
PIT_R = 0.016  # the round whose two sides are exchanged
PALLOR = np.array([0.93, 0.92, 0.9])  # "pallid": the pink taken toward an old, bloodless white


def _sides(pos, m, body):
    """The texture's colour, the brow's sides exchanged within PIT_R of the pit and its mirror: the pit goes over to his right brow."""
    col = np.zeros(pos.shape)
    col[m] = body.colour(pos[m])
    for c in (PIT, PIT * [-1.0, 1.0, 1.0]):
        d = np.linalg.norm(pos - c, axis=-1)
        near = m & (d < PIT_R)
        if near.any():
            mirror = pos[near] * [-1.0, 1.0, 1.0]
            k = tp.ramp(PIT_R, PIT_R * 0.55, d[near])[..., None]
            col[near] = col[near] * (1 - k) + body.colour(mirror) * k
    return col


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    pos = surf.pos
    col = _sides(pos, m, body)
    lum = tp.luma(col)
    bone = np.array(sk.names)[surf.bone]
    bare = m & np.isin(bone, ['head', 'jaw', 'neck', 'handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR'])
    skin = bare * np.clip(tp.reds(col) * 4.0, 0, 1) * tp.ramp(0.2, 0.32, lum)  # his skin (not the wig's white, the cravat or the cuffs)
    wan = np.clip(PALLOR * (0.36 + 0.72 * lum[..., None]), 0, 1)
    col = col + (wan - col) * (0.55 * skin)[..., None]
    col *= (0.8 + 0.24 * surf.ao)[..., None]
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
