"""
The Terrible Old Man's body as measured by hand (terrible_old_man.py reads it): the knotted cane's line, which Tripo's rig bound to the
right hand's fingers and which is given a bone of its own; the old captain's coat's skirts, off the thighs Tripo bound them to and on
the garment's eight columns (drape.py, as Ephraim Waite's overcoat), the breeches left on the legs; and the jaw's share of the beard.
His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import drape

# the knotted cane, measured on the body: its head under the right palm, its foot on the ground (the cane's own line through them)
CANE_HEAD, CANE_FOOT = (-0.707, 1.06, 0.145), (-0.616, 0.0, 0.027)
CANE_R = 0.036  # how far from its line a point is the cane's

# the coat's skirts, measured on the body: each row a height and its half breadths across and along, from the hips to the hem (0.43)
ROWS = [(0.99, 0.212, 0.163), (0.84, 0.235, 0.166), (0.66, 0.262, 0.17), (0.45, 0.285, 0.175)]
ROBE_Z = -0.02  # the middle of the skirts, from before to behind
TOP, HEM = 1.0, 0.42  # where the skirts leave the hips, and below the hem
TAILS = drape.tails(ROWS, ROBE_Z, TOP, 0.43)
_LEGS = ('hips', 'thighL', 'thighR', 'shinL', 'shinR')


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _skirts(names, body, w):
    """The coat's skirts off the legs Tripo bound them to and onto the garment's columns (drape.made's rule, as ephraim_waite.py), eased
    in from the hips; the breeches inside the open coat, nearer the legs than the cloth, stay on the legs."""
    p = body.P
    a = np.degrees(np.arctan2(p[:, 0], p[:, 2] - ROBE_Z)) % 360.0
    r = np.hypot(p[:, 0], p[:, 2] - ROBE_Z)
    ys = np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0])
    ax = np.interp(ys, [q[0] for q in ROWS][::-1], [q[1] for q in ROWS][::-1])
    az = np.interp(ys, [q[0] for q in ROWS][::-1], [q[2] for q in ROWS][::-1])
    t = np.radians(a)
    rr = np.hypot(ax * np.sin(t), az * np.cos(t))
    legs = w[:, [names.index(n) for n in _LEGS]].sum(1)
    cloth = (r > 0.8 * rr) & (r < 1.4 * rr) & (p[:, 1] > HEM) & (p[:, 1] < TOP) & (legs > 0.6)
    share = cloth * _smooth(TOP, TOP - 0.07, p[:, 1]) * _smooth(HEM, HEM + 0.02, p[:, 1])
    fold = TAILS[0][1][1] + (TAILS[0][2][1] - TAILS[0][1][1]) * biped.FOLD
    low = _smooth(fold + 0.04, fold - 0.04, p[:, 1])
    j, k = (a // 45.0).astype(int) % 8, (a % 45.0) / 45.0
    out = w * (1.0 - share)[:, None]
    for col, by in ((j, 1.0 - k), ((j + 1) % 8, k)):
        for tail, part in (('', 1.0 - low), ('2', low)):
            idx = np.array([names.index(f'tail{drape.NAMES[c]}{tail}') for c in range(8)])[col]
            np.add.at(out, (np.arange(len(p)), idx), share * by * part)
    return out / out.sum(1, keepdims=True)


def cane_points(P):
    """How much each point is the cane's: near its line, from its foot up into the closed hand (eased where the fingers wrap it)."""
    a, b = np.array(CANE_FOOT), np.array(CANE_HEAD)
    d = (b - a) / np.linalg.norm(b - a)
    t = (P - a) @ d
    off = np.linalg.norm(P - (a + np.clip(t, 0.0, None)[:, None] * d), axis=1)
    return (off < CANE_R) * _smooth(1.06, 1.0, P[:, 1]) * (P[:, 1] > -0.01)


def _jaw_share(body):
    """The lower lip, the chin and the beard that hangs from it (y 1.565 down to 1.44, before the throat) go to the jaw, eased at their edges."""
    p = body.P
    s = _smooth
    share = s(0.06, 0.09, p[:, 2]) * s(1.572, 1.558, p[:, 1]) * s(1.43, 1.45, p[:, 1]) * s(0.08, 0.06, np.abs(p[:, 0]))
    return [('head', 'jaw', share), ('neck', 'jaw', share), ('chest', 'jaw', share)]
