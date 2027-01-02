"""
The eldritch Deep One's original where it lies on it (tools/creatures/wear.py): the lean one's, on the body swollen out of it (deep_one_eldritch_shape.py).
Between its white belly and the scales of its back the lean one has a narrow strip of bare skin, hidden by its arm; swollen with the flank it is a hand wide,
smooth and streaked. There the plated hide of its own back is laid. And wherever else what was swollen has drawn the picture out, over the flanks, the shoulders
and the throat, lie pieces of its own hide as large as they are on the lean one (wear_pelt.py): green on green, and white on white.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree

import deep_one_eldritch_shape as shape
import wear_sheet
from wear_bodies import Body
from wear_pelt import Pelt
from wear_source import Source

AXIS = -0.10  # its trunk's middle lies this far back
STRIP = 1.0, 1.50, 26.0, 110.0  # the strip: from this height to that, and between these degrees round from its belly to its side
HIDE = 114.0, 179.0  # and between these the hide of its back that is laid there, drawn out to its width
COVERS = (1.20, 1.50, 0.0), (1.0, 1.20, 0.20)  # from this height to that, with the hide so much higher up its back: lower down its back is its haunch's
TRUNK = 'hips', 'spine', 'chest'
OURS = 0.35  # what these bones hold less than this of is a limb's
WHITE, EVEN = (0.22, -0.015), 24  # its belly: so light at least, and its red no more than so much under its green; evened over so many points
HAUNCH = ('deep_one', 180, (-0.08, 0.08, 0.45, 0.56), -90)  # its hide where it has neither plates nor folds
BELLY = ('deep_one', 0, (-0.05, 0.05, 0.56, 0.68), -90)  # and the white of its belly
CLOSE = 0.012  # metres from the hide laid there that the strip goes
STEP, EASE = 0.01, 3.0  # metres between the heights the belly's edge is asked at, and over how many of them it is evened


def _round(p):
    """Each point's degrees round the trunk from the belly, its left the more, and how far out it lies."""
    x, z = p[..., 0], p[..., 2] - AXIS
    return np.degrees(np.arctan2(x, z)), np.hypot(x, z)


def _bare(P, T, UV, some):
    """Which of these points are not its white belly's, their colours evened with their neighbours'."""
    picture = np.asarray(wear_sheet.original('deep_one'))
    at = np.zeros((len(P), 2))
    at[T.ravel()] = UV.reshape(-1, 2)
    row, column = ((1.0 - at[some, 1]) * picture.shape[0]).astype(int), (at[some, 0] * picture.shape[1]).astype(int)
    colour = picture[np.clip(row, 0, picture.shape[0] - 1), np.clip(column, 0, picture.shape[1] - 1), :3] / 255.0
    even = colour[cKDTree(P[some]).query(P[some], k=EVEN, workers=-1)[1]].mean(1)
    out = np.zeros(len(P), bool)
    out[some] = (even.mean(1) < WHITE[0]) | (even[:, 0] - even[:, 1] < WHITE[1])
    return out


def _edge(bare, turn, y):
    """How many degrees round its white belly goes at each height: where the fewest of its points lie on the wrong side, and that evened. (Point by point the
    belly and the hide laid beside it took turns along their border, in ragged islands.)"""
    low, high, front, back = STRIP
    heights, tries = np.arange(low, high + STEP, STEP), np.arange(front, 0.5 * (front + back), 1.0)
    edge = []
    for h in heights:
        some = np.abs(y - h) < 2.0 * STEP
        about, dark = turn[some, None], bare[some, None]
        edge.append(tries[np.where(about > tries, ~dark, dark).sum(0).argmin()])
    return lambda at: np.interp(at, heights, gaussian_filter1d(np.array(edge), EASE, mode='nearest'))


def laid(mod, sk):
    body, w, *_ = shape.made()
    P, T, UV = body.P, body.T, body.UV.reshape(-1, 3, 2)
    low, high, front, back = STRIP
    turn, out = _round(P)
    ours = w[:, [sk.index(b) for b in TRUNK]].sum(1) > OURS
    wide = ours & (P[:, 1] > low) & (P[:, 1] < high) & (np.abs(turn) > 0.5 * front) & (np.abs(turn) < back)
    bare, strip = _bare(P, T, UV, np.flatnonzero(wide)), np.zeros(len(P), bool)
    points, tris, uvs = [], [], []
    for side in (1.0, -1.0):
        flank = np.flatnonzero(wide & (turn * side > 0))
        edge = _edge(bare[flank], turn[flank] * side, P[flank, 1])
        flank = flank[turn[flank] * side > edge(P[flank, 1])]
        strip[flank] = True
        like = cKDTree(np.stack([np.radians(np.abs(turn[flank])) * 0.3, P[flank, 1]], 1))
        for bottom, top, up in COVERS:
            y, about = P[:, 1] - up, front + (turn * side - HIDE[0]) * (back - front) / (HIDE[1] - HIDE[0])
            some = (ours & (y > bottom) & (y < top) & (about > edge(y)) & (about < back))[T].all(1)
            which, faces = np.unique(T[some], return_inverse=True)
            at, y = np.radians(about[which]), y[which]
            far, near = like.query(np.stack([at * 0.3, y], 1), k=12, workers=-1)
            far, near = far[:, 0], np.median(out[flank][near], 1)
            on = (far < CLOSE)[faces.reshape(-1, 3)].all(1)
            tris.append(faces.reshape(-1, 3)[on] + len(P) + sum(len(p) for p in points))
            points.append(np.stack([side * near * np.sin(at), y, near * np.cos(at) + AXIS], 1))
            uvs.append(UV[some][on])
    laid_on = cKDTree(np.concatenate([P, *points])[np.concatenate(tris)].mean(1))
    under = np.zeros(len(T), bool)
    some = np.flatnonzero(strip[T].all(1))
    under[some] = laid_on.query(P[T[some]].mean(1), workers=-1)[0] < CLOSE
    out = Body([Source('deep_one', np.concatenate([P, *points]), np.concatenate([T[~under], *tris]), np.concatenate([UV[~under], *uvs]))], mod.HEIGHT)
    out.laid.pelts = [Pelt(piece, mod.HEIGHT, (0.0, -1.0, 0.0), 0.09, of=(0,), kin=0.05, seed=k) for k, piece in enumerate((HAUNCH, BELLY))]
    return out
