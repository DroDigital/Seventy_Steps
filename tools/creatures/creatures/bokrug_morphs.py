"""
What of Bokrug's skin moves by itself (morphs.py; docs/creature_models/bokrug.md):

    wake    no shape at all but the hide let go of the stone it was: the page turns with it from his jaws back (bokrug.py `TURN`)
    pouch   the throat filled, from the chin to the breast, as a frog's is before it calls
    breath  the flanks and the belly drawn wide
    eyes    the eyes drawn down into the head, as a frog draws its own to swallow
"""

from __future__ import annotations

import numpy as np

import bokrug_body as made
from bokrug_skin import HINGE

smooth = made.smooth
HIDE = ('hips', 'spine', 'chest', 'neck', 'nape', 'head', 'jaw', 'scapL', 'scapR', 'armL', 'armR', 'thighL', 'thighR')


def _held(bones, w, names):
    """How much of each point the bones `names` hold."""
    return (w * np.isin(bones, names)).sum(1)


def wake(p, n, bones, w):
    """(A breath of it, or a shape without an offset is no shape to the file: morphs.py `LEAST`.)"""
    return n * (0.004 * _held(bones, w, HIDE))[:, None]


def pouch(p, n, bones, w):
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    under = _held(bones, w, ('neck', 'nape', 'jaw', 'head', 'chest')) * smooth(0.05, -0.55, n[:, 1]) * smooth(1.25, 0.65, x)
    bag = under * smooth(1.10, 1.85, z) * smooth(3.55, 2.75, z) * smooth(1.95, 1.55, y)
    return np.stack([0.10 * n[:, 0], -0.40 * np.ones(len(p)), 0.06 * np.ones(len(p))], 1) * bag[:, None]


def breath(p, n, bones, w):
    y, z = p[:, 1], p[:, 2]
    side = _held(bones, w, ('hips', 'spine', 'chest', 'scapL', 'scapR')) * smooth(-1.9, -0.9, z) * smooth(1.6, 0.7, z) * smooth(2.75, 2.2, y)
    return n * (0.13 * side)[:, None] * [1.0, 0.45, 0.3]


def eyes(p, n, bones, w):
    out = np.zeros_like(p)
    for m in (1.0, -1.0):
        at = np.array(made.at(*made.EYE)) * [m, 1.0, 1.0]
        d = np.linalg.norm(p - at, axis=1)
        share = smooth(made.BALL * made.SIZE + 0.10, made.BALL * made.SIZE - 0.02, d)
        out += share[:, None] * np.array([-0.075 * m, -0.05, -0.03])
    return out


MORPHS = {'wake': wake, 'pouch': pouch, 'breath': breath, 'eyes': eyes}
assert HINGE[0] > 1.95, 'the pouch hangs from under the hinge'
