"""
Room under the robed High Priest's mask (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22). Tripo AI made his silk one shell, so
the robe goes on under the mask's edge a finger's breadth behind it, and any bow or breath of the breast brought a fold of it through the
veil. What lies under the mask is pressed in here, each garment by its own measure so that they keep their order, and the press runs out
past the mask's edge in a shallow hollow: the veil hangs clear of the robe, as a cloth laid over another does. Nothing of it is seen but
the shadow along the mask's edge. His arms are bedded in the robe in the same way (BEDS): he was made with them hanging, and as he
carries the flute the elbows lay in the robe's folds, which came through the sleeves. Metres.
"""

from __future__ import annotations

import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
from region_skin import smooth  # noqa: E402

ROOM = {'robe': 0.046, 'under': 0.060, 'cape': 0.020, 'yoke': 0.034, 'lining': 0.030}  # how far below the mask each lies at least
FADE = (0.005, 0.075)  # past the mask's edge the press runs out between these
SEEN = 0.16  # what is farther from the mask than this is not under it
BROAD = 0.06  # the mask's own way out is taken over so much of it: its folds do not print through
ROUNDS = 40  # how far the press is let out into what is beside it
AXIS = (0.0, -0.03)  # the lump's middle on the floor (x, z)
BEDS = (  # hollows for the arms: where (degrees about the lump from ahead to his left, height), how far each runs to either side, up and down, how deep
    (66.0, 0.94, 42.0, 0.28, 0.34, 0.075),  # his left elbow
    (40.0, 1.27, 22.0, 0.14, 0.14, 0.030),  # the upper arm above it, against the breast
    (-80.0, 0.93, 34.0, 0.27, 0.27, 0.040),  # his right elbow
)


def _ways(p, t):
    """Each point's way out from the mask, over BROAD of it."""
    from scipy.spatial import cKDTree
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    middle = p[t].mean(1)
    tree = cKDTree(middle)
    out = np.array([face[near].sum(0) if near else (0.0, 0.0, 1.0) for near in tree.query_ball_point(p, BROAD)])
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)


def _let_out(push, t, count):
    """The press smoothed along the cloth, never made less where it is wanted."""
    from scipy.sparse import coo_matrix, diags
    e = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0)
    both = np.concatenate([e, e[:, ::-1]])
    a = coo_matrix((np.ones(len(both)), (both[:, 0], both[:, 1])), shape=(count, count)).tocsr()
    step = diags(1.0 / np.maximum(np.asarray(a.sum(1)).ravel(), 1.0)) @ a
    out = np.array(push)
    for _ in range(ROUNDS):
        out = np.maximum(push, 0.5 * out + 0.5 * (step @ out))
    return out


def _bedded(p):
    """The robe's points with the arms' hollows pressed into it, straight in toward the lump's middle."""
    way = np.stack([p[:, 0] - AXIS[0], np.zeros(len(p)), p[:, 2] - AXIS[1]], 1)
    angle = np.degrees(np.arctan2(way[:, 0], way[:, 2]))
    push = np.zeros(len(p))
    for at, high, wide, up, down, deep in BEDS:
        off = p[:, 1] - high
        push = np.maximum(push, deep * np.clip(1.0 - ((angle - at) / wide) ** 2 - (off / np.where(off > 0.0, up, down)) ** 2, 0.0, 1.0))
    return p - way / np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-9) * push[:, None]


def made(sheets):
    """The sheets with what lies under the mask, and under the arms, pressed in: the same names, the same triangles."""
    from scipy.spatial import cKDTree
    veil = np.asarray(sheets['mask'][0], float)
    ways = _ways(veil, np.asarray(sheets['mask'][1]))
    tree = cKDTree(veil)
    out = dict(sheets)
    for name, room in ROOM.items():
        p, t = np.asarray(sheets[name][0], float), np.asarray(sheets[name][1])
        far, i = tree.query(p)
        deep = -((p - veil[i]) * ways[i]).sum(1)
        aside = np.sqrt(np.maximum(far ** 2 - deep ** 2, 0.0))
        want = room * smooth(FADE[1], FADE[0], aside) * (far < SEEN)
        push = _let_out(np.clip(want - deep, 0.0, want + 0.01), t, len(p))
        p = p - ways[i] * push[:, None]
        out[name] = (_bedded(p) if name in ('robe', 'under') else p, t)
    return out
