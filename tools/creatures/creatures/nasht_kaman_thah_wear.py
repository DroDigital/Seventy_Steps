"""
The two priests' originals where they lie on them (tools/creatures/wear.py): each man with his skirts let down, his bare feet as they were generated, and on
both the one pshent, made of two: the back half of the first one's cap, before and behind, and the high back of the second (priests_pieces.py).
"""

import numpy as np

import priests_pieces as pieces
from priests_plan import MEN, back, put
from priests_whole import crown_back, worn
from wear_bodies import Body
from wear_set import Set, fused, some, undone
from wear_source import Source


def man(m):
    """The man `m` as generated, laid as he was built (priests_pieces.as_made, undone)."""
    b, high = pieces.made(m), np.linspace(-0.3, pieces.HIGH[m] + 0.1, 4000)
    was = pieces.as_made(m, np.stack([0.0 * high, high, 0.0 * high], 1))[:, 1]
    return Source(b.creature, put(m, np.stack([b.P[:, 0], np.interp(b.P[:, 1], was, high), b.P[:, 2]], 1)), b.T, b.UV)


def feet(m):
    return Set(some(pieces.made(m), lambda p: p[:, 1] < 0.13), lambda p: put(m, p))


def crowns():
    """Each man's: the cap's back, the same before it, the high back."""
    foot, axes = pieces._flat()
    cap = some(pieces.made('crown'), lambda p: p[:, 2] < pieces.MID + 0.004)
    high = some(pieces.made('panel'), lambda p: (p[:, 1] > pieces.PANEL['low'] - 0.01) & (np.abs((p - foot) @ axes[2]) < 0.065))
    out = []
    for m in MEN:
        out += [Set(cap, lambda p, m=m, ahead=ahead: put(m, worn(m, (p - [0.0, pieces.BRIM, pieces.MID]) * [1.0, 1.0, ahead] * pieces.SIZE))) for ahead in (1.0, -1.0)]
        out.append(Set(high, undone(lambda p, m=m: pieces.panel_place(crown_back(m, back(m, p))))))
    return out


def laid(mod, sk):
    out = [man(m) for m in MEN] + [feet(m) for m in MEN] + crowns()
    return fused(Body(out, mod.HEIGHT, apart=True), (4, 5, 6), (7, 8, 9))
