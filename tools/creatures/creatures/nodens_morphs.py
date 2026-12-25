"""
What Nodens's skin does of itself (docs/creature_models/nodens.md, Phase 21a): the breath in his ribs; the mouth he bellows from, whose lips the jaw
draws apart and whose dark then lies back between them; and the flames in his locks, drawn up out of the glints they are at rest (`flames`) and
bent over sideways and back by a wind of their own (`flick`, -1 to 1: every other flame the other way).
"""

from __future__ import annotations

import numpy as np

import nodens_locks as locks
import nodens_plan as plan
import nodens_skin as skin
import region_skin as rs


def _held(bones, w, names):
    return (w * np.isin(bones, names)).sum(1)


def _breath(p, n, bones, w):
    q = plan.man_back(p)
    share = _held(bones, w, ['spine', 'chest']) * rs.smooth(1.40, 1.58, q[:, 1]) * rs.smooth(1.95, 1.80, q[:, 1])
    return (n * [0.8, 0.3, 1.0] + [0.0, 0.25, 0.0]) * (0.026 * share)[:, None]


def _maw(p, n, bones, w):
    q = plan.man_back(p)
    lips = skin.MOUTH + 0.32 * np.maximum(0.0, 0.165 - q[:, 2])
    on = rs.smooth(0.016, 0.006, np.abs(q[:, 1] - lips)) * rs.smooth(0.055, 0.038, np.abs(q[:, 0])) * rs.smooth(0.09, 0.13, q[:, 2])
    return np.array([0.0, 0.0, -0.045]) * (on * _held(bones, w, ['head', 'jaw', 'neck']))[:, None]


def _tongues(p):
    """For each point, the flame it is on (or None) and how high in it."""
    from scipy.spatial import cKDTree
    all_ = locks.flames(0)
    P = np.concatenate([f[1] for f in all_])
    which = np.repeat(np.arange(len(all_)), [len(f[1]) for f in all_])
    d, i = cKDTree(P).query(p)
    on = d < 2e-4
    return all_, on, which[i], i - np.concatenate([[0], np.cumsum([len(f[1]) for f in all_])])[which[i]]


def _flames(p, n, bones, w):
    all_, on, which, at = _tongues(p)
    out = np.zeros((len(p), 3))
    for k in np.flatnonzero(on):
        _, pts, _, _, _, foot, how, up, high = all_[which[k]]
        far = pts[at[k]] - foot
        out[k] = far * (1.0 / locks.FLAME_LOW - 1.0) if how[at[k]] > 0 else 0.0
    return out


def _flick(p, n, bones, w):
    all_, on, which, at = _tongues(p)
    out = np.zeros((len(p), 3))
    for k in np.flatnonzero(on):
        _, _, _, _, _, foot, how, up, high = all_[which[k]]
        side = np.cross(up, [0.0, 1.0, 0.0] if abs(up[1]) < 0.8 else [0.0, 0.0, 1.0])
        side = side / np.linalg.norm(side)
        out[k] = side * (1.0 if which[k] % 2 else -1.0) * 0.40 * high * how[at[k]] ** 1.6
    return out


MORPHS = {'breath': _breath, 'maw': _maw, 'flames': _flames, 'flick': _flick}
