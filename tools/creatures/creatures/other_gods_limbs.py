"""
The Other Gods' arms, paws and feelers (docs/creature_models/other_gods.md): four arms no two of one length, two out of the front of its
shoulders and two from under its flanks, each a hose of six bones with a paw of two at its end; and a crown of twelve short feelers about
the bow of its neck. Where each leaves the body, how long and how thick it is, and the line it is made along: held clear of the body, so
that the skin is one and nothing of it is hidden (one_skin.py). Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import hose
from region_skin import smooth

ARMS = ('R', 'L', 'RR', 'LL')  # as it stands: its right and left in front, and the two behind them
BONES = 6
ARM = {  # where its middle leaves the body, how long the hose is, how thick at the shoulder and the wrist, how long its paw is; and as made: the way it sets out, and where its wrist is
    'R': ((-0.74, 3.42, 0.36), 3.05, 0.275, 0.185, 1.34, (-0.86, 0.10, 0.50), (-2.10, 1.66, 1.10)),
    'L': ((0.74, 3.46, 0.36), 2.64, 0.255, 0.170, 1.18, (0.86, 0.18, 0.50), (2.06, 2.06, 1.06)),
    'RR': ((-0.98, 2.66, -0.42), 2.26, 0.235, 0.155, 1.04, (-0.92, 0.05, -0.38), (-2.12, 1.44, -1.06)),
    'LL': ((0.98, 2.72, -0.42), 2.50, 0.245, 0.160, 1.12, (0.92, 0.10, -0.38), (2.16, 1.30, -1.10)),
}
CUFF = 0.52  # of its paw's own height, as generated: where the sleeve ends round it
FEELERS = 12
FEELER = 3  # bones to one
_FEEL = (  # each feeler: where along the neck it stands (bones of the neck from `t4`), how far round it from the top (degrees, its left +), its length, how thick at its root
    (1.35, 12.0, 0.84, 0.056), (1.62, -26.0, 0.66, 0.050), (1.30, 52.0, 0.72, 0.054), (1.12, -58.0, 0.90, 0.056), (1.74, 38.0, 0.52, 0.046), (0.98, 86.0, 0.60, 0.048),
    (0.84, -92.0, 0.70, 0.050), (0.95, 24.0, 0.68, 0.052), (0.88, -20.0, 0.80, 0.054), (1.66, -66.0, 0.48, 0.044), (1.98, 6.0, 0.44, 0.044), (1.58, 78.0, 0.50, 0.044))


def side(a):
    return -1.0 if a[0] == 'R' else 1.0


def bones(a):
    return [f'arm{a}_{i}' for i in range(BONES)]


def paw(a):
    return ['paw' + a, 'pad' + a]


def whole(a):
    return ARM[a][1]


def paw_long(a):
    return ARM[a][4]


def girth(a, t):
    """An arm's radius at a share of its length: heavy where it leaves the body, thinnest before the wrist, a little swollen at the cuff."""
    _, _, g0, g1, *_ = ARM[a]
    t = np.asarray(t, float)
    return g0 + (g1 - g0) * smooth(0.0, 0.85, t) + 0.05 * np.exp(-(t / 0.12) ** 2) + 0.045 * smooth(0.84, 1.0, t)


_REST = {}


def rest(a):
    """An arm's joints as made (BONES + 1, 3)."""
    if a not in _REST:
        at, long, _, _, _, way, wrist = ARM[a]
        d, _ = hose.ways(BONES, long, 0.35, lambda t: np.zeros_like(np.asarray(t, float)), np.array(at), hose.unit(way), np.array(wrist), hose.unit([0.10 * side(a), -1.0, 0.06]),
                         1.0, hose.unit([side(a), 0.5, 0.0]), (0.0, 0.0), np.array([0.0, 0.0, 1.0]), 0.0)
        _REST[a] = np.concatenate([np.array(at)[None], np.array(at) + long / BONES * np.cumsum(d, 0)])
    return _REST[a]


def hangs(a):
    """The way an arm goes on at its wrist as made, and the way its palm faces there: in and a little back."""
    j = rest(a)
    d = hose.unit(j[-1] - j[-2])
    palm = np.array([-side(a) * 0.92, 0.0, -0.30])
    return d, hose.unit(palm - d * float(palm @ d))


# --- the neck, which the crown stands on ---

NECK = np.array([(0.0, 3.70, 0.05), (0.0, 4.42, 0.22), (0.0, 4.90, 0.75), (-0.02, 4.82, 1.42), (-0.08, 4.40, 1.95), (-0.12, 3.62, 2.06)])  # its middle line: the joints of t3, t4, t5, snout and tip, and its end


def feeler_names():
    return [f'feel{i}' for i in range(FEELERS)]


def feeler_bones(i):
    return [f'feel{i}_{k}' for k in range(FEELER)]


def neck_at(u):
    """The neck's middle at `u` bones from `t4`, the way it goes there, and its upper side."""
    from scipy.interpolate import CubicSpline
    line = CubicSpline(np.arange(len(NECK)), NECK)
    c, d = line(u + 1.0), hose.unit(line(u + 1.0, 1))
    up = np.cross(np.array([-1.0, 0.0, 0.0]), d) * -1.0
    up = up if up @ (c - [0.0, 3.9, 1.0]) > 0 else -up
    return c, d, hose.unit(up)


def feeler(i, skin):
    """A feeler's joints as made (FEELER + 1, 3): out of the neck's skin (`skin(points)`: how far each is outside it), leaning back along the
    neck and out."""
    u, round_, long, _ = _FEEL[i]
    c, d, up = neck_at(u)
    a = np.radians(round_)
    out = np.cos(a) * up + np.sin(a) * np.array([1.0, 0.0, 0.0])
    far = np.linspace(0.2, 0.9, 71)
    root = c + out * float(far[np.argmax(skin(c + far[:, None] * out) > 0.0)])
    lean = np.array([0.0, 0.0, 0.25]) if abs(round_) < 60 else np.zeros(3)
    ways = [hose.unit(out * k - d * b + lean + [0.0, 0.10, 0.0]) for k, b in ((1.0, 0.05), (0.80, 0.75), (0.25, 1.25))]
    j = [root - 0.05 * out]
    for w in ways:
        j.append(j[-1] + w * (long + 0.05) / FEELER)
    return np.array(j)


def feeler_long(i):
    return _FEEL[i][2] + 0.05


def feeler_girth(i, t):
    return _FEEL[i][3] * (1.0 - 0.42 * np.asarray(t, float))
