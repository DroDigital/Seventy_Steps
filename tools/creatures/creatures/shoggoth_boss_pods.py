"""
The Elder Shoggoth's twelve pseudopods, each dressed in one Tripo tentacle (docs/creature_models/shoggoth.md, "Rework, 2026-12-19";
the author: "the existing tentacles should be modified to appear more natural, dynamic, and varied; currently, they resemble uniform
spaghetti arms"). The tentacle was generated alone (the sheet has its prompt and task) and brought unrigged (`tripo_body.py
shoggoth_boss_tentacle --ahead y`): straight along x, its thick root at +x, folded, constricted, lumped and pustuled, its tip blunt.
It is lightened once, then bent along each pod's rest chain (a smooth curve through its joints). Its girth is brought to the pod's
own taper and swellings, and turned about the line by the pod's own twist, mirrored on some, so no two pods show the same folds the
same way. Its root is sunk into the mass, so the pod rises out of the jelly. Each pod lies with the body before its collapse
(shoggoth_boss_body.body), so every level of detail has them. A point keeps its place along its pod, its weight shared between the two
bones about it. Its colour is read back from the tentacle's own texture (`colour`). Left +x, faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo

TENTACLE = 'shoggoth_boss_tentacle'
SOURCE_HEIGHT = 0.25  # as brought: 1 m long in Tripo's box, a quarter of a metre high
LIGHT = 2400  # the source lightened to about this many triangles before it is bent onto the twelve
SINK = 0.16  # metres of each pod's root laid behind its root joint, into the mass
SAMPLES = 160  # places along a pod's curve where its frame is carried
_SOURCE = {}


def source():
    """The tentacle as brought (its texture read once)."""
    if 'body' not in _SOURCE:
        _SOURCE['body'] = tripo.Body(TENTACLE, SOURCE_HEIGHT)
    return _SOURCE['body']


def _light():
    """The source welded and lightened: (points, triangles), and each point's place along it (0 its root, 1 its tip)."""
    if 'light' not in _SOURCE:
        import mesh_ops
        b = source()
        key = np.round(b.P / 1e-5).astype(np.int64)
        _, first, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
        tris = inverse.reshape(-1)[b.T]
        tris = tris[(tris[:, 0] != tris[:, 1]) & (tris[:, 1] != tris[:, 2]) & (tris[:, 0] != tris[:, 2])]
        p, t = mesh_ops.decimate(b.P[first], tris, LIGHT)
        p, t = np.asarray(p, float), np.asarray(t, int)
        lo, hi = float(b.P[:, 0].min()), float(b.P[:, 0].max())
        _SOURCE['light'] = (p, t, (hi - p[:, 0]) / (hi - lo), (lo, hi))
    return _SOURCE['light']


def _profile():
    """The source's line and girth along it, smoothed: centre (y, z) and mean radius as cubics of the place along it."""
    if 'profile' not in _SOURCE:
        b = source()
        lo, hi = float(b.P[:, 0].min()), float(b.P[:, 0].max())
        u = (hi - b.P[:, 0]) / (hi - lo)
        at, cy, cz, rr = [], [], [], []
        for a in np.linspace(0.0, 1.0, 25)[:-1]:
            s = (u >= a) & (u < a + 1.0 / 24.0)
            if s.sum() < 20:
                continue
            y, z = b.P[s, 1].mean(), b.P[s, 2].mean()
            at.append(a + 0.5 / 24.0)
            cy.append(y)
            cz.append(z)
            rr.append(np.hypot(b.P[s, 1] - y, b.P[s, 2] - z).mean())
        at = np.array(at)
        _SOURCE['profile'] = (np.polyfit(at, cy, 3), np.polyfit(at, cz, 3), np.polyfit(at, rr, 3))
    return _SOURCE['profile']


def thickness(ext):
    """A pod's swell as it comes out (its bones' scale, where its reach is `ext`): its reach's while a bud, about three quarters of
    its own girth when half out, all of it at full reach. Scaled as its reach, a pod half out was a whip half as thick (2026-12-19)."""
    e = float(ext)
    a = min(1.0, max(0.0, (e - 0.08) / 0.35))
    return e + (1.0 - e) * 0.55 * a * a * (3.0 - 2.0 * a)


def girth(sp, t):
    """The pod's radius at `t` along it (0 its root, 1 its tip): its taper from `r0` to `r1`, and its swellings."""
    t = np.clip(np.asarray(t, float), 0.0, 1.0)
    r = sp['r0'] + (sp['r1'] - sp['r0']) * t ** sp.get('taper', 0.8)
    for at, more, width in sp.get('swell', ()):
        r = r * (1.0 + more * np.exp(-(((t - at) / width) ** 2)))
    return r


def _curve(sp):
    """The pod's rest line: points, tangents and two carried normals at SAMPLES places, and their arc lengths."""
    from scipy.interpolate import CubicSpline
    j = np.asarray(sp['joints'], float)
    at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(j, axis=0), axis=1))])
    line = CubicSpline(at, j, bc_type='natural')
    s = np.linspace(-SINK, at[-1], SAMPLES)
    c = np.where(s[:, None] >= 0.0, line(np.clip(s, 0.0, None)), j[0] + s[:, None] * (line(0.0, 1) / np.linalg.norm(line(0.0, 1))))
    d = np.gradient(c, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    u = np.cross(d[0], [0.0, 1.0, 0.0])
    if np.linalg.norm(u) < 0.2:
        u = np.cross(d[0], [1.0, 0.0, 0.0])
    u /= np.linalg.norm(u)
    us = [u]
    for k in range(1, SAMPLES):  # (carried along it without a twist of its own, so the folds turn only as the pod's twist says)
        u = us[-1] - d[k] * float(us[-1] @ d[k])
        us.append(u / np.linalg.norm(u))
    us = np.array(us)
    return s, c, d, us, np.cross(d, us), float(at[-1])


def dress(sp):
    """One pod dressed: its points, triangles, each point's place along it, and its blend between the two bones about it."""
    p, tris, u, _ = _light()
    fy, fz, fr = _profile()
    s, c, d, us, vs, length = _curve(sp)
    t = u * (1.0 + SINK / length) - SINK / length  # (the source's root laid SINK behind the joint)
    k = np.clip(np.searchsorted(s, t * length), 0, SAMPLES - 1)
    oy = p[:, 1] - np.polyval(fy, u)
    oz = p[:, 2] - np.polyval(fz, u)
    if sp.get('flip'):
        oy = -oy
    grow = girth(sp, t) / np.maximum(np.polyval(fr, u), 0.012)
    turn = np.radians(sp.get('twist', 0.0) + sp.get('turns', 0.0) * np.clip(t, 0.0, 1.0))
    a = oy * np.cos(turn) - oz * np.sin(turn)
    b = oy * np.sin(turn) + oz * np.cos(turn)
    pts = c[k] + grow[:, None] * (a[:, None] * us[k] + b[:, None] * vs[k])
    if sp.get('flip'):
        tris = tris[:, ::-1]
    n = len(sp['bones'])
    place = np.clip(t, 0.0, 1.0) * n - 0.5
    lo = np.clip(np.floor(place), 0, n - 1).astype(int)
    hi = np.clip(lo + 1, 0, n - 1)
    share = np.clip(place - lo, 0.0, 1.0)
    share[place < 0.0] = 0.0
    blend = [((sp['bones'][a_], 1.0 - w),) + (((sp['bones'][b_], w),) if b_ != a_ and w > 1e-3 else ()) for a_, b_, w in zip(lo, hi, share)]
    owner = [sp['bones'][a_] if w < 0.5 else sp['bones'][b_] for a_, b_, w in zip(lo, hi, share)]
    return {'points': pts, 'tris': np.ascontiguousarray(tris), 'bones': owner, 'blend': blend, 'along': t}


def caps(sp):
    """The pod's capsules, one a bone: its joints and its girth at the bone's middle (the Tripo folds swell and pinch about it)."""
    j = np.asarray(sp['joints'], float)
    n = len(sp['bones'])
    return [(b, j[k], j[k + 1], float(girth(sp, (k + 0.5) / n))) for k, b in enumerate(sp['bones'])]


def back(sp, points):
    """Points on a dressed pod, at rest, taken back to the source (for its texture): their place along the pod, their angle about it
    less its twist, their distance from its line less its growth."""
    fy, fz, fr = _profile()
    lo, hi = _light()[3]
    s, c, d, us, vs, length = _curve(sp)
    q = np.asarray(points, float).reshape(-1, 3)
    from scipy.spatial import cKDTree
    k = cKDTree(c).query(q)[1]
    v = q - c[k]
    along = s[k] + (v * d[k]).sum(1)
    t = along / length
    u = np.clip((t + SINK / length) / (1.0 + SINK / length), 0.0, 1.0)
    a = (v * us[k]).sum(1)
    b = (v * vs[k]).sum(1)
    turn = np.radians(sp.get('twist', 0.0) + sp.get('turns', 0.0) * np.clip(t, 0.0, 1.0))
    oy = a * np.cos(turn) + b * np.sin(turn)
    oz = -a * np.sin(turn) + b * np.cos(turn)
    grow = girth(sp, t) / np.maximum(np.polyval(fr, u), 0.012)
    oy, oz = oy / grow, oz / grow
    if sp.get('flip'):
        oy = -oy
    return np.stack([hi - u * (hi - lo), np.polyval(fy, u) + oy, np.polyval(fz, u) + oz], 1)


def colour(sp, points):
    """The tentacle's own texture at points on a dressed pod (0..1)."""
    return source().colour(back(sp, points))
