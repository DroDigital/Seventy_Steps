"""
The eldritch serpent man's picture (tools/creatures/wear_retouch.py): the man with a tail behind his legs, of whom the man from the cloth up and the tail are
worn (creatures/serpent_man_eldritch_body.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

from wear_retouch import ramp

CREAM, SCALES = (212, 195, 147), (73, 72, 52)  # the plates of his breast, and the scales of his back
# the middle of his tail as it was generated, from under the cloth to its tip, the body one high
TAIL = np.array([(-0.0087, 0.4283, 0.0565), (-0.0135, 0.3526, 0.0061), (-0.0135, 0.2635, -0.0243), (0.0026, 0.1748, -0.0509), (0.0422, 0.0961, -0.0826),
                 (0.1096, 0.0500, -0.1283), (0.1909, 0.0304, -0.1713), (0.2461, 0.0322, -0.2426), (0.2026, 0.0422, -0.3170), (0.1130, 0.0326, -0.3417),
                 (0.0261, 0.0130, -0.3500)])


def _tail(p):
    """Of each texel: how far it is of the tail, how far along that (0 under the cloth, 1 its tip), and how far round: 1 along its ridge, -1 under its belly."""
    q = p.at[0].reshape(-1, 3)
    along = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(TAIL, axis=0), axis=1))])
    fine = np.linspace(0.0, along[-1], 200)
    line = np.stack([gaussian_filter(np.interp(fine, along, TAIL[:, k]), 6.0, mode='nearest') for k in range(3)], 1)
    way = np.gradient(line, axis=0)
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    ups = [np.array([0.0, 0.0, -1.0])]
    for step in way:  # (its back is carried on along it, untwisted)
        up = ups[-1] - step * (ups[-1] @ step)
        ups.append(up / np.linalg.norm(up))
    far, k = cKDTree(line).query(q, workers=-1)
    s = k / (len(line) - 1.0)
    off = q - line[k]
    round_ = (off * np.array(ups[1:])[k]).sum(1) / np.maximum(np.linalg.norm(off, axis=1), 1e-5)
    on = ramp(1.15, 1.0, far / (0.083 * (1.0 - 0.60 * s))) * ramp(0.445, 0.435, q[:, 1])
    return [v.reshape(p.L.shape).astype(np.float32) for v in (on, s, round_)]


def _man(p):
    """“the serpent-men of Valusia” (The Haunter of the Dark): one animal from the head to the tail's end. The tail hung thin behind two legs, and came with a
    brown belly and a smooth pale back, where the breast over it is plated in cream and the back dark and close-scaled. Its belly goes the breast's cream and its
    back the back's, and the lines between its scales are as deep as those: under a lantern the plates of the belly ran together without them."""
    tail, s, round_ = _tail(p)
    belly = tail * ramp(-0.30, -0.55, round_) * ramp(1.0, 0.9, s)
    back = tail * (1.0 - ramp(-0.30, -0.55, round_) * ramp(1.0, 0.9, s))
    p.evened(0.82, 0.9, belly, wide=0.04, most=3.2)
    p.L = np.where(tail > 0.0, np.minimum(p.L, 0.84 + 0.4 * (p.L - 0.84)), p.L)  # (and no lighter than the breast's own)
    p.evened(0.39, 0.8, back, wide=0.03, most=2.2)
    on = p.laid.astype(np.float32)
    about = lambda of, wide: gaussian_filter(p.L * on * of, wide) / np.maximum(gaussian_filter(on * of, wide), 1e-3)  # noqa: E731
    fine = p.L - about(back, 14.0)  # (each against its own kind: against the pale of the belly the scales next to it went black, a strip along the whole tail)
    p.L = np.clip(p.L + on * back * (0.5 * np.maximum(fine, 0.0) + 0.8 * np.minimum(fine, 0.0)), 0.06, 1.0)
    close = p.L - about(belly, 12.0)
    p.L = np.maximum(p.L + on * belly * 2.1 * np.minimum(close + 0.02, 0.0), np.minimum(p.L, 0.26))  # (as dark as the lines of the breast)
    p.dye(CREAM, 0.9, belly).dye(SCALES, 0.7, back)


MENDED = {'serpent_man_eldritch': _man}
