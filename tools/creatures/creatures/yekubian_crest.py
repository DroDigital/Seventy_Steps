"""
The Yekubian's comb (docs/creature_models/yekubian.md, Phase 18a): "Along its spinal ridge was a curious purple comb". Generated alone with
Tripo AI (the sheet's p1, build/yekubian_comb): a curved sheet of veined skin torn into some fourteen points along its top. Its top third
alone is used (the torn edge), drawn out flat and laid twice down the back, the second time end for end, from behind the ring of spikes to
where the tail begins; its foot is sunk in the back. It stands in the rest pose; it lies over by a shape of the skin (yekubian_morphs.py), a
stretch at a time, so that it can lift in a ripple. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import yekubian_body as body_
from yekubian_body import WORK

CUT = 0.785  # what is used of the sheet: above this height of it (one high); the rest is drawn together under its foot
HALF = 0.597  # its half length
LEAN = ((0.00, 0.080), (0.10, 0.062), (0.25, -0.020), (0.40, -0.095), (0.62, -0.098), (0.70, -0.077), (0.78, -0.044), (0.86, 0.004), (0.94, 0.046),
        (1.00, 0.060))  # how it bows aside: height, how far
EDGE = ((-0.60, 0.905), (-0.40, 0.925), (-0.10, 0.935), (0.10, 0.960), (0.30, 0.985), (0.60, 1.000))  # how high its points reach along it
ENDS = (0.385, 2.93)  # where it runs on the trunk: down the line, metres
HIGH = ((0.0, 0.35), (0.07, 0.80), (0.20, 1.00), (0.62, 1.00), (0.86, 0.82), (1.0, 0.45))  # its height along itself
TALL = 0.155  # the highest it stands off the back
SUNK = 0.030  # how deep its foot is in the back
THICK = 0.42  # metres a unit across: the sheet's own thickness, and
BOW = 0.10  # how much of its bow is kept
TORN = 1.35  # how much deeper than as generated the edge is torn (a power on each place's height)
DRAWN = (2.6, 1.6)  # how much higher and thicker it is drawn while it is collapsed, so that its points outlast its length
OVER = 0.035  # the share of the whole run by which the two overlap at the bend, side by side
BESIDE = 0.006  # and how far to each side of the middle they stand
TRIS = 260
VOXEL = 0.0085
SHAPE = 'v6'
_KEPT, _RIDGE, _DENSE = {}, [], []


def ridge(s):
    """How far off its middle line the back's ridge is, at places down the line."""
    if not _RIDGE:
        P = body_.shell()[0]
        at, a, b = body_.rest().near(P)
        on = (np.abs(a) < 0.035) & (b > 0.0)
        grid = np.arange(0.30, 3.06, 0.04)
        high = np.array([np.percentile(b[on & (np.abs(at - g) < 0.05)], 88) for g in grid])
        high = np.convolve(np.pad(high, 2, 'edge'), np.ones(5) / 5, 'valid')
        _RIDGE.append((grid, high))
    return np.interp(s, *_RIDGE[0])


def place(p, k):
    """Points of the sheet as generated, laid the `k`th time (0 the front): (down the line, to its left, up from the back's ridge)."""
    p = np.asarray(p, float)
    u = 0.5 + 0.5 * (p[:, 0] if k == 0 else -p[:, 0]) / HALF
    along = k * (0.5 - OVER) + (0.5 + OVER) * np.clip(u, 0.0, 1.0)
    s = ENDS[0] + (ENDS[1] - ENDS[0]) * along
    reach = np.interp(p[:, 0], *np.asarray(EDGE).T) - CUT
    up = np.clip((p[:, 1] - CUT) / reach, 0.0, 1.12) ** TORN
    under = np.minimum(p[:, 1] - CUT, 0.0) / CUT  # (what lies below the cut: 0 at it, -1 at the sheet's own foot)
    top = np.interp(along, *np.asarray(HIGH).T) * TALL
    bow = np.interp(p[:, 1], *np.asarray(LEAN).T)
    side = 1.0 if k == 0 else -1.0
    a = side * (THICK * (p[:, 2] - bow) + BOW * np.maximum(bow, -0.05) * (under == 0.0))
    return s, a + side * BESIDE, up * (top + 0.4 * SUNK) - 0.4 * SUNK + 0.6 * SUNK * under


def dense():
    """The sheet laid, at a working density: [(places down the line, to its left, up; triangles; points as generated)] for each of the two."""
    if not _DENSE:
        import tripo
        Q, T = tripo.Body('yekubian_comb', 1.0).welded()
        T = np.asarray(T, int)
        for k in (0, 1):
            _DENSE.append((np.stack(place(Q, k), 1), T if k == 0 else T[:, ::-1], Q))
    return _DENSE


def set_down(q):
    """Places on the back (down the line, to its left, up from the ridge) as points."""
    return body_.place(q[:, 0], q[:, 1], ridge(q[:, 0]) + q[:, 2])


def meshes():
    """The comb collapsed to its few triangles: [(name, points, triangles)]; kept beside the body."""
    if not _KEPT:
        key = repr((SHAPE, CUT, ENDS, HIGH, TALL, SUNK, THICK, BOW, TORN, DRAWN, OVER, BESIDE, TRIS, VOXEL, LEAN, EDGE)) + body_._key()
        path = os.path.join(WORK, f'crest_{hashlib.sha1(key.encode()).hexdigest()[:10]}.npz')
        if not os.path.exists(path):
            import gug_reduce
            import tripo_field
            drawn, out = np.array([1.0, DRAWN[1], DRAWN[0]]), {}
            for k, (q, T, _) in enumerate(dense()):
                Q, S, _ = tripo_field.closed(q * drawn, T, VOXEL)
                p, t = gug_reduce.collapsed(Q, S, TRIS // 2)
                p = set_down(p / drawn)
                v = np.einsum('nk,nk->n', p[t[:, 0]] - p.mean(0), np.cross(p[t[:, 1]] - p.mean(0), p[t[:, 2]] - p.mean(0))).sum()
                out[f'P{k}'], out[f'T{k}'] = p, t if v > 0 else t[:, ::-1]
            np.savez(path, **out)
        d = np.load(path)
        _KEPT.update({k: d[k] for k in d.files})
    return [(f'comb{k}', _KEPT[f'P{k}'], np.asarray(_KEPT[f'T{k}'], int)) for k in (0, 1)]


def height(p):
    """Each point's place down the line, and how far it stands above the back's ridge."""
    s, _, b = body_.rest().near(p)
    return s, b - ridge(s)
