"""
What the High Priest holds (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22), each generated alone with Tripo AI (the sheet's
parts flute p1 and lamp p2) and read here for both his bodies: "a disgustingly carven flute of ivory", and the merchant's "small clay
lamp bearing morbid bas-reliefs", which the second body takes out of its silk when the light fails. Each is closed under one skin and
collapsed once to the triangles asked for, in a frame of its own, metres; `placed` lays it in a paw. The flute: its middle at nought,
+z from the mouthpiece to the bell, the finger holes up (+y). The lamp: the middle of its dish's foot at nought, +y up, its spout ahead
(+z), a small flame standing in the spout's mouth (made in code: a light, no organ).
"""

from __future__ import annotations

import hashlib
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import tripo  # noqa: E402

FLUTE = 'high_priest_flute'  # the work folders the two parts lie in
LAMP = 'high_priest_lamp'
FLUTE_LONG = 0.8
LAMP_WIDE = 0.32  # the dish across: small, and still to be read in a great paw at the picture's size
SPOUT = np.array([0.79, -0.61, 0.0])  # which way the spout leans across the dish as generated, seen from before it
_BODY = {}


def _unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def _source(name):
    """A part as generated, one unit high."""
    if name not in _BODY:
        _BODY[name] = tripo.Body(name, 1.0)
    return _BODY[name]


def _frame(name):
    """(turn, middle, scale) that take a part as generated to its own frame: q = (p - middle) @ turn.T * scale."""
    body = _source(name)
    p = body.P
    if name == FLUTE:  # generated along x, the bell to its right, the holes up
        mid = np.array([(p[:, 0].min() + p[:, 0].max()) / 2, (p[:, 1].min() + p[:, 1].max()) / 2, 0.0])
        return np.array([[0.0, 0.0, 1.0], [0.0, 1.0, 0.0], [-1.0, 0.0, 0.0]]), mid, FLUTE_LONG / np.ptp(p[:, 0])
    ahead = _unit(SPOUT)  # generated standing on its rim, its face ahead: laid on its back
    up = np.array([0.0, 0.0, 1.0])
    foot = p[p[:, 2] < p[:, 2].min() + 0.02]
    return np.stack([np.cross(up, ahead), up, ahead]), np.array([foot[:, 0].mean(), 0.5, p[:, 2].min()]), LAMP_WIDE / np.ptp(p[:, 0])


def made(name, tris):
    """A part in its own frame, one closed skin of about `tris` triangles: points, triangles; kept in its work folder."""
    import mesh_close
    import mesh_ops
    body = _source(name)
    turn, mid, k = _frame(name)
    key = hashlib.sha1(f'{name}:{tris}:{k:.6f}:{turn.round(4).tolist()}:{len(body.P)}'.encode()).hexdigest()[:10]
    path = os.path.join(HERE, '..', 'build', name, f'made_{key}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['P'], d['T']
    p, t = mesh_close.largest_closed((body.P - mid) @ turn.T * k, body.T, 0.0035)
    p, t = mesh_ops.decimate(p, t, tris)
    np.savez(path, P=p, T=t)
    return p, t


def colour(name, points):
    """The part's own colour at points of its own frame, (N, 3), 0..1."""
    turn, mid, k = _frame(name)
    return _source(name).colour(np.asarray(points, float) / k @ turn + mid)


def mouth():
    """The lamp's spout's mouth in its own frame: where the flame stands, and what the light leaves from (`lamp`)."""
    p = made(LAMP, 1400)[0]
    far = p[p[:, 2] > p[:, 2].max() - 0.02]
    return far.mean(0)


def basis(way, up=(0.0, 1.0, 0.0)):
    """The turn that lays a part's +z along `way` and its +y as near `up` as may be: its columns are where x, y and z go."""
    z = _unit(way)
    x = np.cross(np.asarray(up, float), z)
    if np.linalg.norm(x) < 1e-6:
        x = np.cross((0.0, 0.0, 1.0), z)
    x = _unit(x)
    return np.stack([x, np.cross(z, x), z], 1)


def placed(points, at, way, up=(0.0, 1.0, 0.0), size=1.0):
    """Points of a part's own frame laid in a body's: its origin at `at`, +z along `way`."""
    return np.asarray(points, float) * size @ basis(way, up).T + np.asarray(at, float)


def flame(high=0.075, wide=0.034):
    """A small flame standing at nought, its point up: points, triangles (its page is lit of itself)."""
    ring = [(0.0, 0.35), (0.22, 1.0), (0.5, 0.72)]
    p = []
    for y, r in ring:
        for k in range(5):
            a = 2 * np.pi * (k + 0.3 * y) / 5
            p.append((np.cos(a) * r * wide / 2, y * high, np.sin(a) * r * wide / 2))
    p.append((0.0, high, 0.0))
    t = []
    for i in range(2):
        for k in range(5):
            a, b = i * 5 + k, i * 5 + (k + 1) % 5
            t += [(a, a + 5, b), (b, a + 5, b + 5)]
    t += [(10 + k, 15, 10 + (k + 1) % 5) for k in range(5)]
    return np.asarray(p), np.asarray(t)
