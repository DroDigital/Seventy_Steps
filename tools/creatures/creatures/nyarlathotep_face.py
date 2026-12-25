"""
What the Pharaoh's face does, and the instrument he holds (docs/creature_models/nyarlathotep.md): shapes laid on the skin (morphs.py), metres at rest.

    smile    the corners of the mouth up and out, the cheeks lifted under the eyes: he is laughing at all of it
    brow     the brows raised: what have you got there
    say      the chin let down a little and the lip after it, for his words
"""

from __future__ import annotations

import numpy as np

import nyarlathotep_pieces as at

SCALE = at.HEAD


def _p(*raw):
    return at.head_place(np.array([raw]))[0]


CORNER, LIP, CHIN, CHEEK, BROW = _p(0.100, 0.390, 0.265), _p(0.0, 0.352, 0.300), _p(0.0, 0.262, 0.270), _p(0.150, 0.500, 0.230), _p(0.125, 0.705, 0.255)


def _near(p, c, r, mirrored=True):
    q = p * [1.0, 1.0, 1.0]
    if mirrored:
        q = np.stack([np.abs(q[:, 0]), q[:, 1], q[:, 2]], 1)
    return np.exp(-(((q - c) / np.asarray(r, float)) ** 2).sum(1))


def _of(bones, w):
    return ((np.asarray(bones, str) == 'mask') * np.asarray(w)).sum(1) * 1.0


def _smile(p, n, bones, w):
    s = np.sign(p[:, 0])
    a, b = _near(p, CORNER, (0.017, 0.014, 0.022)), _near(p, CHEEK, (0.024, 0.022, 0.030))
    out = np.stack([s * (0.0050 * a + 0.0015 * b), 0.0072 * a + 0.0042 * b, -0.0030 * a + 0.0028 * b], 1)
    return out * _of(bones, w)[:, None]


def _brow(p, n, bones, w):
    a = _near(p, BROW, (0.036, 0.012, 0.030))
    return np.stack([0 * a, 0.0068 * a, 0.0008 * a], 1) * _of(bones, w)[:, None]


def _say(p, n, bones, w):
    low = np.clip((_p(0, 0.384, 0)[1] - p[:, 1]) / 0.006, 0.0, 1.0) * np.clip((p[:, 2] - 0.045) / 0.045, 0.0, 1.0)
    lip = _near(p, LIP, (0.026, 0.012, 0.03), False)
    return np.stack([0 * low, -0.0085 * low - 0.0020 * lip * low, -0.0020 * low], 1) * _of(bones, w)[:, None]


MORPHS = {'smile': _smile, 'brow': _brow, 'say': _say}
