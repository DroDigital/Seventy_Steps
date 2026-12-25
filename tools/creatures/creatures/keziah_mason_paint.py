"""
Keziah Mason's page (docs/creature_models/keziah_mason.md): the texture Tripo AI painted on the body it made from the tale's words, worn as it was made
(tripo_page.py; the author, 2026-12-24): "her shapeless brown garments", the wool gone to rags and stained, the creased and spotted old face with its "long
nose, and shrivelled chin", the claws, the thin grey hair, the dark shoes. The light painted into it is evened, and her flesh and her hair are held apart from
the cloth. Put right by the sheet's word: her flesh, a raw red pink, goes part of the way to a sallow one. The knife and the bowl are made by hand
(keziah_mason_held.py) and painted here: the blade "gleaming", the haft dark and knotted, the bowl "pale metal ... covered with curiously chased designs",
fine lines turned about it. Nothing keeps its own light: her violet is the death's and her realm's.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

WOOL = 0.15  # the brown wool's middle brightness
FLESH = 0.27  # her face's and her claws'
HAIR = 0.27
SALLOW = np.array([0.62, 0.52, 0.38])
AGED = 0.45  # how far her pink goes to it
BLADE = np.array([0.46, 0.48, 0.50])  # "gleaming"
HAFT = np.array([0x2a, 0x20, 0x18]) / 255
BOWL = np.array([0.42, 0.41, 0.37])  # "pale metal"


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    bone = np.array(sk.names)[surf.bone]
    own = m & ~np.isin(bone, ['knife', 'bowl'])

    def find(p, n):
        return body.colour(p)
    col, raw = page.worn(surf, find, WOOL, share=0.5, knee=1.5, top=2.3, where=own)
    lum, red = tp.luma(raw), raw[..., 0] - raw[..., 2]
    head = np.isin(bone, ['head', 'jaw', 'neck', 'clavL', 'clavR', 'chest'])
    bare = own & (head | np.isin(bone, ['handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR', 'foreL', 'foreR']))
    skin = bare * tp.reds(raw) * tp.ramp(0.28, 0.4, lum)  # what Tripo painted as flesh (its wool is a red brown too, and darker)
    hair = own * head * tp.ramp(0.1, 0.06, red) * tp.ramp(0.25, 0.35, lum) * (1.0 - skin)
    flesh, _ = page.worn(surf, find, FLESH, reach=0.05, share=0.4, knee=1.25, top=1.6, where=skin > 0.05)
    grey, _ = page.worn(surf, find, HAIR, reach=0.08, share=0.5, knee=1.25, top=1.6, where=hair > 0.05)
    col = page.mixed(page.mixed(col, grey, hair), page.toward(flesh, SALLOW, AGED), skin)
    col = _held(col, surf, kit, mod, bone) * page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)


def _held(col, surf, kit, mod, bone):
    """The knife's gleaming blade and its dark knotted haft; the pale bowl, fine lines chased about it."""
    p, n = surf.pos, surf.nrm
    fine = kit.noise(80.0, seed=7, octaves=1)
    grip = np.array(mod.KNIFE[0])
    way = np.array(mod.KNIFE[1]) - grip
    knife = bone == 'knife'
    blade = knife & ((p - grip) @ way / (way @ way) > 0.2)
    col = np.where((knife & ~blade)[..., None], HAFT * (0.85 + 0.3 * fine[..., None]), col)
    col = np.where(blade[..., None], BLADE * (0.85 + 0.25 * tp.ramp(0.2, 0.9, np.abs(n[..., 1])))[..., None], col)
    depth = np.linalg.norm(p - np.array(mod.BOWL[0]), axis=-1)
    chased = 0.5 + 0.5 * np.sin(depth * 700.0 + 6.0 * kit.noise(60.0, seed=53))
    return np.where((bone == 'bowl')[..., None], BOWL * (0.78 + 0.22 * tp.ramp(0.6, 0.95, chased))[..., None], col)
