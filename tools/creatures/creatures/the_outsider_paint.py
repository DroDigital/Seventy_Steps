"""
The Outsider's page (docs/creature_models/the_outsider.md): the tale's thing in the glass, "the putrid, dripping eidolon", "in its eaten-away and
bone-revealing outlines a leering, abhorrent travesty on the human shape; and in its moldy, disintegrating apparel an unspeakable quality". The texture
Tripo AI painted on the body it made from the sheet's words, worn as it was made (tripo_page.py; the author, 2026-12-24): the mould on the jacket, the
holes rotted through it, the flesh going brown and black where it is eaten, the bone laid bare at the ribs, the brow, the teeth and the knuckles. The
light painted into it is evened and its highlights are held (its skull read as a lamp by the moon). Put right by the sheet's words: the flesh and the
cloth go part of the way to its "grey-green", for Tripo's lean to a dry tan; the bare bone keeps its yellow-white, and the raw flesh its red. Painted
still: "the glassy orbs", pale, deep in dark sockets, with nothing behind them. Nothing keeps its own light.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.16
ROT = np.array([0.40, 0.45, 0.36])  # "grey-green"
GLASS = np.array([0.56, 0.56, 0.50])  # "the glassy orbs"
HOLE = np.array([0x10, 0x0e, 0x0c]) / 255


def eyes(col, surf, mod, head):
    """The glassy orbs, deep in their sockets: pale, with nothing behind them."""
    for k in ('eyeL', 'eyeR'):
        d = np.linalg.norm((surf.pos - np.array(mod.ANCHORS[k][1])) * [1.0, 1.3, 1.0], axis=-1)
        col = page.mixed(col, HOLE, 0.8 * tp.ramp(0.03, 0.018, d) * head)
        col = np.where((head & (d < 0.014))[..., None], GLASS, col)
    return col


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    col, raw = page.worn(surf, lambda p, n: body.colour(p), MIDDLE, reach=0.2, share=0.45, knee=1.5, top=2.2)
    bone = np.array(sk.names)[surf.bone]
    head = np.isin(bone, ['head', 'jaw']) | ((bone == 'neck') & (surf.pos[..., 1] > 1.45))
    bare = tp.ramp(0.36, 0.5, tp.luma(raw)) * tp.ramp(0.05, 0.1, raw[..., 0] - raw[..., 2])
    red = tp.ramp(0.05, 0.12, raw[..., 0] - raw[..., 1])
    col = page.toward(col, ROT, 0.5 * (1.0 - 0.8 * bare) * (1.0 - 0.7 * red))
    col = eyes(col, surf, mod, head) * page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
