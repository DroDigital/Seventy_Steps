"""
The gnorri's beard and the fins of its forearms (docs/creature_models/gnorri.md, Phase 16b): two Tripo parts (the sheet has the tasks),
each brought unrigged (tripo_body.py gnorri_beard, gnorri_fin --ahead x), collapsed once to a working density and joined to the body's mesh
(gnorri.body), so that the build's collapse spends its budget on all of them together.

The beard ("the bearded and finny Gnorri": the sprite's three hanging strands) is a horseshoe band hung with wet locks like kelp. It is
laid along the jaw from cheek to cheek: the horseshoe opened to the jaw's own depth, its ends raised to the cheeks, its locks left hanging
plumb. Its remesh closes the loops between the locks (mesh_close.py), which a collapse could not take apart. Nine bones carry it, three
strands of three, the middle one from the chin and one from each side of the jaw; the band itself stays with the jaw and, at its ends,
with the head.

The fin is a fan on a short stem, a web on its shorter rays and the long ones bare: the stem sunk in the outer edge of the forearm, the
long bare rays toward the elbow, the web toward the hand, mirrored for the other arm. Three bones carry each fan, a ray apiece from the
stem; closed they lie down along the forearm toward the elbow, one behind another. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import region_skin as rs
import tripo
from gnorri_body import AHEAD, WORK, placed

BEARD_TRIS, FIN_TRIS = 9000, 3200  # the working density of each before the build's collapse
BEARD_CLOSE = 0.0045  # the voxel the locks are closed at, metres on the finished body

# the beard's horseshoe as generated (a unit high) and where it lies: along x by the square of how far out
BEARD = {'x': 0.36, 'y': 0.37, 'z': 0.40, 'top': 0.90, 'out': 0.27, 'arch': 0.21, 'middle': 0.09,
         'at': (0.805, 0.437), 'depth': 0.165, 'rise': 0.055}
STRANDS = {  # each strand's joints down its length, on the body as made: from the band to the lock's end
    'M': ((0.0, 0.800, 0.437), (0.0, 0.690, 0.437), (0.0, 0.580, 0.437), (0.0, 0.475, 0.437)),
    'L': ((0.078, 0.838, 0.345), (0.080, 0.745, 0.345), (0.080, 0.655, 0.345), (0.078, 0.565, 0.345)),
}

ELBOW, WRIST = np.array([0.655, 0.96, -0.29]), np.array([0.755, 0.575, -0.07])  # the forearm the fin stands on (as made)
FIN = {'high': 0.46, 'along': 0.62, 'off': 0.056, 'tilt': 30.0, 'pivot': (0.0102, 0.12, 0.085), 'lean': 13.08}
RAYS = (-34.0, 2.0, 38.0)  # each ray bone's angle on the fan as generated, degrees from its middle: toward the elbow, the middle, toward the hand
REACH = (0.74, 0.80, 0.56)  # how long the fan is there, of its height
_SOURCE, _DONE = {}, {}


def source(name):
    """A part as generated, a unit high (its texture read from it)."""
    if name not in _SOURCE:
        _SOURCE[name] = tripo.Body(name, 1.0)
    return _SOURCE[name]


def _cached(name, key, make):
    tag = hashlib.sha1(repr(key).encode()).hexdigest()[:10]
    path = os.path.join(WORK, f'{name}_{tag}.npz')
    if not os.path.exists(path):
        P, T = make()
        np.savez(path, P=P, T=T)
    d = np.load(path)
    return d['P'], np.asarray(d['T'], int)


def beard_at(p):
    """Points of the beard as generated, laid along the jaw."""
    p = np.asarray(p, float)
    b = BEARD
    t = np.minimum((p[:, 0] / b['out']) ** 2, 1.2)
    x = b['x'] * p[:, 0]
    y = b['y'] * (p[:, 1] - b['top']) + b['at'][0] + b['rise'] * t
    z = b['z'] * (p[:, 2] - (b['middle'] - b['arch'] * t)) + b['at'][1] - b['depth'] * t
    return np.stack([x, y, z + AHEAD], 1)


def beard():
    """The beard where it hangs, at its working density: points, triangles."""
    if 'beard' not in _DONE:
        def make():
            import mesh_close
            P, T = source('gnorri_beard').welded()
            return mesh_close.collapse(beard_at(P), T, BEARD_TRIS, close=True, voxels=(BEARD_CLOSE, 0.006, 0.008))
        _DONE['beard'] = _cached('beard', ('v1', BEARD, BEARD_TRIS, BEARD_CLOSE), make)
    return _DONE['beard']


def fan():
    """The left fin's frame on the forearm: where its rays meet (the pivot), the way of its middle ray, the way toward the hand across
    the fan, and the fan's normal: all in the model as it stands."""
    along = (WRIST - ELBOW) / np.linalg.norm(WRIST - ELBOW)
    out = np.array([0.55, 0.0, -0.83])  # the forearm's outer edge: out and back, square to it
    out -= (out @ along) * along
    out /= np.linalg.norm(out)
    a = np.radians(FIN['tilt'])
    middle = np.cos(a) * out - np.sin(a) * along
    hand = np.cos(a) * along + np.sin(a) * out
    pivot = ELBOW + (WRIST - ELBOW) * FIN['along'] + out * FIN['off'] + [0.0, 0.0, AHEAD]
    return pivot, middle, hand, np.cross(hand, middle)


def _flat(p):
    """Points of the fin as generated in its fan's own frame: across it (toward the web), along its middle ray, out of its plane."""
    c, s = np.cos(np.radians(FIN['lean'])), np.sin(np.radians(FIN['lean']))
    q = np.asarray(p, float) - FIN['pivot']
    return np.stack([q[:, 0], q[:, 1] * c - q[:, 2] * s, q[:, 1] * s + q[:, 2] * c], 1)


def fin_at(p, s='L'):
    """Points of the fin as generated, standing on the `s` forearm."""
    pivot, middle, hand, normal = fan()
    q = _flat(p) * FIN['high']
    out = pivot + q[:, :1] * hand + q[:, 1:2] * middle + q[:, 2:] * normal
    return out if s == 'L' else out * [-1.0, 1.0, 1.0]


def _fin_unit():
    def make():
        import mesh_ops
        P, T = source('gnorri_fin').welded()
        return mesh_ops.decimate(P, T, FIN_TRIS)
    return _cached('fin', ('v1', FIN_TRIS), make)


def fin(s):
    """The `s` fin where it stands, at its working density: points, triangles (wound outward)."""
    P, T = _fin_unit()
    pivot, middle, hand, normal = fan()
    turned = np.linalg.det(np.stack([hand, middle, normal])) < 0
    T = T[:, ::-1] if turned != (s == 'R') else T
    return fin_at(P, s), T


def rays():
    """Each of the left fin's bones: (its foot at the pivot, its end on the fan's edge)."""
    pivot, middle, hand, _ = fan()
    out = []
    for deg, reach in zip(RAYS, REACH):
        a = np.radians(deg)
        out.append((pivot, pivot + (np.cos(a) * middle + np.sin(a) * hand) * reach * FIN['high']))
    return out


def fin_weights(names, s):
    """The `s` fin's skin: its stem the forearm's, the fan each ray's by its angle."""
    col = {n: k for k, n in enumerate(names)}
    q = _flat(_fin_unit()[0])
    ang = np.degrees(np.arctan2(q[:, 0], np.maximum(q[:, 1], 1e-6)))
    far = rs.smooth(0.02, 0.16, np.hypot(q[:, 0], np.maximum(q[:, 1], 0.0)))
    w = np.zeros((len(q), len(names)))
    w[:, col['fore' + s]] = 1.0 - far
    a, b, c = RAYS
    first = np.clip((b - ang) / (b - a), 0.0, 1.0)
    last = np.clip((ang - b) / (c - b), 0.0, 1.0)
    w[:, col[f'fin1{s}']] = far * first
    w[:, col[f'fin3{s}']] = far * last
    w[:, col[f'fin2{s}']] = far * (1.0 - first - last)
    return w


def strand(s):
    """A strand's joints where the body stands."""
    j = STRANDS['L' if s in 'LR' else 'M']
    m = -1.0 if s == 'R' else 1.0
    return [np.array(placed(m * p[0], p[1], p[2])) for p in j]


def beard_weights(names, p):
    """The beard's skin: the band the jaw's (the head's at the cheeks), the locks their strand's, link by link down."""
    col = {n: k for k, n in enumerate(names)}
    q = np.asarray(p, float) - [0.0, 0.0, AHEAD]
    x, y, z = q[:, 0], q[:, 1], q[:, 2]
    w = np.zeros((len(q), len(names)))
    side = rs.smooth(0.018, 0.062, np.abs(x))
    for s, share in (('M', 1.0 - side), ('L', side * (x > 0)), ('R', side * (x <= 0))):
        ys = [j[1] for j in strand(s)]
        left = np.ones(len(q))
        for k in range(3):  # each link takes over from the one above it about its joint
            down = rs.smooth(ys[k] + (0.0 if k else -0.005), ys[k] - 0.05, y) if k else rs.smooth(ys[0] + 0.012, ys[0] - 0.035, y)
            if k == 0:
                band = 1.0 - down
                left = down
                continue
            w[:, col[f'beard{s}{k}']] += share * left * (1.0 - down)
            left = left * down
        w[:, col[f'beard{s}3']] += share * left
        cheek = rs.smooth(0.36, 0.29, z)
        w[:, col['jaw']] += share * band * (1.0 - cheek)
        w[:, col['head']] += share * band * cheek
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def cloud(name, place, most=700000):
    """A part's surface as a cloud of coloured places (for the page): the middle of each triangle where `place` lays it, its texture's
    colour there. The colour is the download's own; what it becomes is gnorri_paint.py's."""
    b = source(name)
    step = max(1, len(b.T) // most)
    T, uv = b.T[::step], b.UV[::step]
    mid = b.P[T].mean(1)
    u = np.asarray(uv, float).reshape(len(T), 3, 2).mean(1)
    h, w = b.tex.shape[:2]
    c = b.tex[np.clip(((1 - u[:, 1]) * h).astype(int), 0, h - 1), np.clip((u[:, 0] * w).astype(int), 0, w - 1)][:, :3]
    return place(mid), c.astype(float) / 255
