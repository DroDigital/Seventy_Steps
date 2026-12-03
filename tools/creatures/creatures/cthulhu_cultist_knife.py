"""
The cultist's knife, made by hand on the finished body (cthulhu_cultist.extras): a plain broad-bladed knife, its grip closed in the right
fist, its blade out of the thumb's side, its edge down, the guard a bar of iron. "The Call of Cthulhu" names no knife; the cult's
"human sacrifices" and the squatters' "oddly marred bodies" (II) give one. Each piece a closed prism, every face turned outward; all of
it rides the knife's bone.
"""

from __future__ import annotations

import numpy as np

import cthulhu_cultist as body

U, V, W = body._ACROSS, body._ALONG, body._PALM  # along the blade (toward its point), toward its edge, through its flat


def _prism(outline, half, at, mid=0.0):
    """A flat piece: `outline` (u, v) points in order round a convex shape, `half` its half thickness through the flat (about `mid`), laid
    from `at` along U, V and W. Returns points and outward triangles."""
    o = np.asarray(outline, float)
    n = len(o)
    pts = [at + U * u + V * v + W * (mid + side * half) for side in (1, -1) for u, v in o]
    tris = []
    for i in range(1, n - 1):
        tris += [(0, i, i + 1), (n, n + i + 1, n + i)]
    for i in range(n):
        j = (i + 1) % n
        tris += [(i, j, n + j), (i, n + j, n + i)]
    pts = np.array(pts)
    centre = pts.mean(0)
    out = []
    for a, b, c in tris:  # each face turned away from the piece's middle
        nrm = np.cross(pts[b] - pts[a], pts[c] - pts[a])
        out.append((a, b, c) if nrm @ (pts[[a, b, c]].mean(0) - centre) >= 0 else (a, c, b))
    return pts, np.array(out)


def mesh():
    g = body.GRIP
    blade = [(0.045, -0.008), (0.215, -0.008), (0.045 + body.BLADE, 0.003), (0.21, 0.024), (0.08, 0.026), (0.045, 0.022)]
    grip = [(-0.06, -0.011), (0.04, -0.011), (0.04, 0.013), (-0.06, 0.013)]
    guard = [(0.036, -0.02), (0.047, -0.02), (0.047, 0.034), (0.036, 0.034)]
    pieces = [_prism(blade, 0.0028, g), _prism(grip, 0.011, g), _prism(guard, 0.013, g)]
    points, tris, at = [], [], 0
    for p, t in pieces:
        points.append(p)
        tris.append(t + at)
        at += len(p)
    points = np.concatenate(points)
    return {'points': points, 'tris': np.concatenate(tris), 'bones': ['knife'] * len(points)}
