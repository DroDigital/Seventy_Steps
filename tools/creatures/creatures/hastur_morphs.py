"""
What Hastur's skin does that no bone can (docs/creature_models/hastur.md, Phase 18c): the way down within the mantle put away while the mantle is shut, and
the face while the hood is empty; the dark in the hood stirring like water (two shapes a quarter of a wave apart); and folds that travel round the
mantle from his shoulders to his hem (two more). Offsets of the rest pose.
"""

from __future__ import annotations

import numpy as np

import hastur_rig as rig_
from hastur_cut import smooth

SHUT_IN = np.array([0.0, 4.55, 0.24])  # where the way down is while it is put away, deep in the mantle
FACE_IN = np.array([0.0, 6.10, 0.02])  # and the face, in the back of the hood
STIR = 0.055  # how far the dark comes and goes, metres
FOLD = 0.075  # how far a travelling fold stands off the mantle
TURNS, FALL = 5, 1.45  # folds round him, and the metres down him from one to the next


def _of(bones, w, names):
    """How much of each point is carried by the bones named."""
    on = np.isin(bones, list(names))
    return (np.asarray(w, float) * on).sum(1)


def _away(names, to):
    def of(p, n, bones, w):
        on = _of(bones, w, names) > 0.5
        out = np.zeros_like(p)
        out[on] = to - p[on]
        return out
    return of


def _stirs(shift):
    def of(p, n, bones, w):
        on = _of(bones, w, ('dark',))
        x, y = p[:, 0], p[:, 1] - rig_.DARK[1]
        r = np.hypot(x, 0.8 * y)
        turn = np.arctan2(x, y)
        off = np.sin(2 * np.pi * r / 0.52 + 1.0 * np.sin(2.0 * turn) + shift)
        return (STIR * on * smooth(0.0, 0.35, on) * off)[:, None] * [0.0, 0.0, 1.0]
    return of


def _folds(shift):
    columns = [b for row in rig_.NAMES['c'] for b in row]

    def of(p, n, bones, w):
        on = _of(bones, w, columns)
        turn = np.arctan2(p[:, 0], p[:, 2] - rig_.AXIS)
        ahead = smooth(0.25, 0.75, np.abs(turn))  # (the seam's two sides keep together)
        off = np.sin(TURNS * turn + 2 * np.pi * p[:, 1] / FALL + 0.8 * np.sin(2 * turn) + shift)
        level = n * [1.0, 0.0, 1.0]
        return (FOLD * on * ahead * smooth(5.0, 3.8, p[:, 1]) * smooth(0.05, 0.6, p[:, 1]) * off)[:, None] * level
    return of


TABLE = {
    'shut': _away((*rig_.INNER, 'light'), SHUT_IN), 'faceaway': _away(('face',), FACE_IN),
    'stirA': _stirs(0.0), 'stirB': _stirs(0.5 * np.pi), 'foldA': _folds(0.0), 'foldB': _folds(0.5 * np.pi),
}
