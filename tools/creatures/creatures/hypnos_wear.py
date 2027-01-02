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
from scipy.spatial import cKDTree
from wear_bodies import Body, whole
from wear_set import Lacking, Set, bent, but_for, some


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


SKIN = 0.36  # how light the coat's own picture is where it is not cloth (the light along a fold is under it)
HANDS, NECK = (0.15, 0.74, 1.04), 1.62  # where the coat was generated with hands (from so far out, from and to what height) and, above, with a neck and a head

LINED = 1.725  # above this there is no collar

BESIDE = 0.007  # what of the collar is as near as this to that neck has the white of it in its corners


def _cloth(p):
    """What of the generated coat is cloth. It came with hands and a neck of its own in it: the linings of his cuffs and his collar lay as near to those as to
    themselves, and wore white scraps of them."""
    skin = made.coat().colour(p) @ np.array([0.2126, 0.7152, 0.0722]) > SKIN
    across, high = np.abs(p[:, 0]), p[:, 1]
    hands = skin & (across > HANDS[0]) & (high > HANDS[1]) & (high < HANDS[2])
    neck = high > NECK
    beside = cKDTree(p[skin & neck]).query(p, distance_upper_bound=BESIDE)[0] < BESIDE
    return ~(hands | (neck & beside))


class _Neck(Lacking):
    """The head where his neck stands in the collar: what faces the neck there is the collar's lining, and cloth. It lay nearer to the marble than to the
    coat it is of, which was generated with a neck in it and has no lining, and wore a white hook of the neck's picture."""

    def asked(self, q, n):
        far, *there = self.source.asked(q, n)
        inward = ((q - [made.COLLAR[0], 0.0, made.COLLAR[1]]) * n)[:, [0, 2]].sum(1) < 0.0
        return (np.where(inward & (q[:, 1] < LINED) & (made._opening(q) > -0.006), np.inf, far), *there)


def laid(mod, sk):
    hand = whole(hands.body())  # (the skin alone: of the whole coat, a thumb wore the black of the skirt it was generated against)
    right = Set(hand, lambda p: np.asarray(p) * [-1.0, 1.0, 1.0])
    out = [some(made.coat(), _cloth), _Neck(whole(made.head()), None), hand, right, *(poppy(i) for i in range(len(crown.FLOWERS)))]
    return but_for(Body(out, mod.HEIGHT, apart=True), lambda p: mouth.inside(p) > 0.5)
