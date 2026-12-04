"""
Dr Muñoz's gear, made by hand on the finished body (dr_munoz.extras): the coat's three skirts, the amputating knife (a long narrow blade, a bolster, an ebony grip),
the brass nozzle (a tapered pipe, a collar and the hose's union) and the hose's two lengths (a ribbed rubber tube). Each piece a closed
solid riding its own bone, laid in the rest pose where the bone lies: the knife in the right fist, the nozzle in the left, the hose hanging
from the canister's foot. The solver puts each away or in its hand (dr_munoz.solve).
"""

from __future__ import annotations

import numpy as np

import dr_munoz as body


def _closed(outline, half, at, u, v, w):
    """A flat piece: `outline` (u, v) points round a convex shape, `half` its half thickness along w; points and outward triangles."""
    o = np.asarray(outline, float)
    n = len(o)
    pts = np.array([at + u * a + v * b + w * side * half for side in (1, -1) for a, b in o])
    tris = []
    for i in range(1, n - 1):
        tris += [(0, i, i + 1), (n, n + i + 1, n + i)]
    for i in range(n):
        j = (i + 1) % n
        tris += [(i, j, n + j), (i, n + j, n + i)]
    return _outward(pts, tris)


def _tube(a, b, ra, rb, sides=6, caps=True):
    """A closed tube from a to b, its radius ra at a and rb at b."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = (b - a) / np.linalg.norm(b - a)
    e = np.cross(d, [0.0, 1.0, 0.0] if abs(d[1]) < 0.9 else [1.0, 0.0, 0.0])
    e /= np.linalg.norm(e)
    f = np.cross(d, e)
    ring = [np.cos(t) * e + np.sin(t) * f for t in np.linspace(0, 2 * np.pi, sides, endpoint=False)]
    pts = [a + r * ra for r in ring] + [b + r * rb for r in ring]
    tris = []
    for i in range(sides):
        j = (i + 1) % sides
        tris += [(i, j, sides + j), (i, sides + j, sides + i)]
    if caps:
        pts += [a, b]
        ca, cb = 2 * sides, 2 * sides + 1
        for i in range(sides):
            j = (i + 1) % sides
            tris += [(ca, j, i), (cb, sides + i, sides + j)]
    return _outward(np.array(pts), tris)


def _outward(pts, tris):
    centre = pts.mean(0)
    out = []
    for a, b, c in tris:
        nrm = np.cross(pts[b] - pts[a], pts[c] - pts[a])
        out.append((a, b, c) if nrm @ (pts[[a, b, c]].mean(0) - centre) >= 0 else (a, c, b))
    return pts, np.array(out)


def _join(pieces, bone):
    points, tris, at = [], [], 0
    for p, t in pieces:
        points.append(p)
        tris.append(t + at)
        at += len(p)
    points = np.concatenate(points)
    return {'points': points, 'tris': np.concatenate(tris), 'bones': [bone] * len(points)}


def knife():
    g, u, v, w = body.GRIP, body._ACROSS, body._ALONG, body._PALM  # along the blade, toward its edge, through its flat
    blade = [(0.05, -0.006), (0.05 + body.BLADE * 0.86, -0.008), (0.05 + body.BLADE, 0.004), (0.05 + body.BLADE * 0.8, 0.014), (0.05, 0.014)]
    grip = [(-0.065, -0.012), (0.04, -0.01), (0.04, 0.012), (-0.065, 0.014)]
    bolster = [(0.038, -0.014), (0.052, -0.014), (0.052, 0.018), (0.038, 0.018)]
    return _join([_closed(blade, 0.0024, g, u, v, w), _closed(grip, 0.011, g, u, v, w), _closed(bolster, 0.013, g, u, v, w)], 'knife')


def nozzle():
    g, d = body.NGRIP, body._AC
    return _join([
        _tube(body.NBACK - d * 0.01, g + d * 0.03, 0.013, 0.013, 8),  # the union the hose screws to, in the fist
        _tube(g + d * 0.02, g + d * 0.05, 0.017, 0.017, 8),  # its collar
        _tube(g + d * 0.05, body.MOUTH, 0.012, 0.006, 8),  # the pipe, tapered to the mouth
    ], 'nozzle')


def hose():
    o, h = body.OUTLET, body.HOSE
    down = np.array([0.0, -1.0, 0.0])
    one = [_tube(o + down * (h * k / 3), o + down * (h * (k + 1) / 3), 0.011, 0.011, 6) for k in range(3)]
    two = [_tube(o + down * (h + h * k / 3), o + down * (h + h * (k + 1) / 3), 0.011, 0.011, 6) for k in range(3)]
    return [_join(one, 'hose1'), _join(two, 'hose2')]


def _flap(rows, around, bones, back=False):
    """A skirt of the coat: rows of points round the hips (each a height, its half breadths across and along, and the bone it rides),
    `around` the angles across it (0 straight ahead, + to his left), two-sided, each side on points of its own (as the corpse's smock)."""
    pts, names = [], []
    for (y, ax, az), bone in zip(rows, bones):
        for a in around:
            t = np.radians(a + (180.0 if back else 0.0))
            pts.append((ax * np.sin(t), y, az * np.cos(t) - 0.012))
            names.append(bone)
    pts = np.array(pts)
    n = len(around)
    tris = []
    for r in range(len(rows) - 1):
        for i in range(n - 1):
            a, b, c, d = r * n + i, r * n + i + 1, (r + 1) * n + i, (r + 1) * n + i + 1
            tris += [(a, c, b), (b, c, d)]  # (facing out, as the smock's)
    tris = np.array(tris)
    inward = pts * [0.96, 1.0, 0.96]
    return {'points': np.concatenate([pts, inward]), 'tris': np.concatenate([tris, tris[:, ::-1] + len(pts)]), 'bones': names + names}


S = body.S


def skirts():
    """The coat's skirts below its button: two front quarters parted over the trousers, and the back, from the side seams round."""
    rows = [(0.905 * S, 0.172, 0.13), (0.8 * S, 0.192, 0.152), (0.715 * S, 0.2, 0.16)]
    left = _flap(rows, (5.0, 30.0, 55.0, 80.0, 102.0), ['hips', 'skirtL', 'skirtL'])
    right = _flap(rows, (-102.0, -80.0, -55.0, -30.0, -5.0), ['hips', 'skirtR', 'skirtR'])
    back = _flap([(0.905 * S, 0.172, 0.158), (0.8 * S, 0.192, 0.18), (0.715 * S, 0.2, 0.186)], (-76.0, -38.0, 0.0, 38.0, 76.0), ['hips', 'skirtB', 'skirtB'], back=True)
    return [left, right, back]


def meshes():
    return [knife(), nozzle(), *hose(), *skirts()]
