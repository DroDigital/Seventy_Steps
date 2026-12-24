"""
Joseph Curwen's page (docs/creature_models/joseph_curwen.md): the texture Tripo AI painted on the body it made from the portrait's words, worn as it was made
(tripo_page.py; the author, 2026-12-24): "dark-blue coat, embroidered waistcoat, black satin small-clothes, and white silk stockings", the buckled shoes, the
"neat Albemarle wig", the thin calm face. The light painted into it is evened, and its three stuffs are each held at a brightness of their own: the dark
cloth, the white linen, silk and wig (they burned out by the lantern), the flesh. Put right for the tale's sake: his flesh, a living pink, goes part of the
way to "that lean, pallid visage"; and the "slight scar or pit in the smooth brow above the right eye", which Tripo set above the left, is put where the tale
has it (the brow's two sides exchanged within a small round). The eyes are as painted: the tale gives them no light.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

CLOTH = 0.12  # the coat's and the breeches' middle brightness
WHITE = 0.36  # the wig's, the cravat's, the stockings'
FLESH = 0.33
PALLOR = np.array([0.93, 0.89, 0.83])  # "pallid"
PALE = 0.55  # how far his pink goes to it
PIT = np.array([0.045, 1.69, 0.11])  # where Tripo painted the pit (his left brow); joseph_curwen.py's `scar` is its mirror
PIT_R = 0.016  # the round whose two sides are exchanged


def _found(body, p):
    """The texture's colour, the brow's sides exchanged within PIT_R of the pit and its mirror: the pit goes over to his right brow."""
    col = body.colour(p)
    for c in (PIT, PIT * [-1.0, 1.0, 1.0]):
        k = tp.ramp(PIT_R, PIT_R * 0.55, np.linalg.norm(p - c, axis=-1))
        near = k > 0
        col[near] += (body.colour(p[near] * [-1.0, 1.0, 1.0]) - col[near]) * k[near, None]
    return col


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    bone = np.array(sk.names)[surf.bone]
    raw = np.zeros(surf.pos.shape)
    raw[m] = _found(body, surf.pos[m])
    lum = tp.luma(raw)
    bare = m & np.isin(bone, ['head', 'jaw', 'neck', 'handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR'])
    skin = bare * np.clip(tp.reds(raw) * 4.0, 0, 1) * tp.ramp(0.2, 0.32, lum)  # (not the wig's white, the cravat or the cuffs)
    white = m & (skin < 0.5) & (lum > 0.4)
    dark = m & ~white
    cloth, _ = page.worn(surf, lambda p, n: raw[dark], CLOTH, share=0.5, knee=1.7, top=2.8, rich=0.85, where=dark)
    linen, _ = page.worn(surf, lambda p, n: raw[white], WHITE, reach=0.12, share=0.5, knee=1.12, top=1.35, where=white)
    on = skin > 0.05
    flesh, _ = page.worn(surf, lambda p, n: raw[on], FLESH, reach=0.05, share=0.4, knee=1.15, top=1.5, where=on)
    col = page.mixed(cloth + linen, page.toward(flesh, PALLOR, PALE), skin) * page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
