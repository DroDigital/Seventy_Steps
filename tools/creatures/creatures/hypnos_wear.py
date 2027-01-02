"""
Hypnos's originals where they lie on him (tools/creatures/wear.py): the coated body, the head made apart, the left hand of the first on both his arms, and
the poppy his eight flowers were drawn again from. The inside of his mouth is the repository's own (hypnos_mouth.py).
"""

import numpy as np

import hypnos_body as made
import hypnos_crown as crown
import hypnos_hands as hands
import hypnos_mouth as mouth
import tripo_paint as tp
from wear_bodies import Body, whole
from wear_set import bent, but_for, set_by


def _whitened(col, to, of):
    """On the whitened page every black lock is to be white, also those in the shadow the generator laid over one side of his jaw, where his painter had the
    other side's marble on the first page too (wear_skins.py): all that is dark on the picture and pale on the painter's. Where the painter's is the snow of
    the whitened hair, and not marble (which is yellower), half of it goes by the painter's own soft light and dark: wholly white the locks came as hard as
    foil, and the lantern made one pale patch of them. His coat has no locks on it: there a scrap of the cuff went pale with the hand beside it."""
    if of == 'hypnos':
        return np.zeros(col.shape[:2], np.float32)
    snow = tp.ramp(0.032, 0.018, (to[..., 0] - to[..., 2]) / np.maximum(tp.luma(to), 1e-3))
    return tp.ramp(0.36, 0.20, tp.luma(col)) * tp.ramp(0.25, 0.40, tp.luma(to)) * (1.0 - 0.5 * snow)


WHOLLY = {'white': _whitened}


def poppy(i):
    """The i-th flower: its black heart drawn in, as it was on the page (crown.colour)."""
    P, T = crown.sheet()
    r = np.maximum(np.hypot(P[:, 0], P[:, 1]), 1e-6)
    there = np.interp(r, [0.0, crown.HEART[0], 0.34], [0.0, crown.HEART[1], 0.34]) / r
    raw = crown.BASE + np.stack([P[:, 0] * there, P[:, 1] * there, P[:, 2]], 1) @ crown._own()
    return bent('hypnos_poppy', raw, crown.placed(i), T)


def laid(mod, sk):
    right = set_by('hypnos', lambda p: (p + [hands.SHIFT, 0.0, 0.0]) * [-1.0, 1.0, 1.0], hands.SCALE)
    out = [whole(made.coat()), whole(made.head()), right, *(poppy(i) for i in range(len(crown.FLOWERS)))]
    return but_for(Body(out, mod.HEIGHT, apart=True), lambda p: mouth.inside(p) > 0.5)
