"""
What the lantern's own body does to light, texel by texel (docs/LANTERN.md "The body"): how much of its flame each sees, how open each lies to what is about the lantern,
and what comes to it off the other metal the flame lights. Rays in Blender's tree, four hands to it.
"""
from multiprocessing import get_context

import bpy  # noqa: F401  (Blender: its `mathutils` is there once it is)

import numpy as np

ALBEDO = .46  # of the light that falls on the brass, what it throws on
NEAR = .05  # metres: light is told in what the flame gives at this distance
_tree = _dirs = _flame = _lit = None


def _around(n, d):
    """Directions `d` (about +z) turned to stand about `n`."""
    s = 1. if n[2] >= 0 else -1.
    a = -1. / (s + n[2])
    b = n[0] * n[1] * a
    t = np.array([1. + s * n[0] * n[0] * a, s * b, -s * n[0]])
    u = np.array([b, s + n[1] * n[1] * a, -n[1]])
    return d[:, :1] * t + d[:, 1:2] * u + d[:, 2:] * n


def _seen(points, normals):
    """How much of the flame each place sees, and what falls on it from there."""
    from mathutils import Vector
    share, falls = np.zeros(len(points)), np.zeros(len(points))
    for i, (p, n) in enumerate(zip(points, normals)):
        o = Vector(p + n * 1.5e-4)
        for f in _flame:
            to = f - p
            d = float(np.sqrt(to @ to))
            cos = float(to @ n) / d
            if cos <= -.35:
                continue
            if _tree.ray_cast(o, Vector(to / d), d)[3] is None:
                share[i] += 1
                falls[i] += max(cos, 0.) * (NEAR / d) ** 2
    return share / len(_flame), falls / len(_flame)


def _open(points, normals, turns):
    """How open each place lies (all about it, and none of it within the lantern: 1), and what the lit metal it sees throws on it."""
    from mathutils import Vector
    free, thrown = np.zeros(len(points)), np.zeros(len(points))
    k = len(_dirs)
    for i, (p, n) in enumerate(zip(points, normals)):
        o = Vector(p + n * 1.5e-4)
        for w in _around(n, _dirs[turns[i] % k]):
            _, face, at, far = _tree.ray_cast(o, Vector(w), .5)
            if far is None:
                free[i] += 1
            elif face[0] * w[0] + face[1] * w[1] + face[2] * w[2] < 0:
                thrown[i] += _lit[at]
    m = _dirs.shape[1]
    return free / m, thrown / m


def _spread(work, *parts):
    pieces = [np.array_split(p, 48) for p in parts]
    with get_context('fork').Pool(4) as pool:
        got = pool.starmap(work, list(zip(*pieces)))
    return tuple(np.concatenate(v) for v in zip(*got))


def cast(whole, solid, flame, points, normals, rays=40):
    """For `points` with `normals`: (how much of the flame, how open, what is thrown on). `solid`: the triangles of `whole` that stand in light's way; `flame`: its places."""
    global _tree, _dirs, _flame, _lit
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    _tree = BVHTree.FromPolygons([Vector(p) for p in whole.pos], [tuple(int(i) for i in t) for t in whole.tris[solid]])
    _flame = np.asarray(flame, float)
    # Sixty-four sets of directions, thickest where the surface looks (each spread evenly in itself).
    rng = np.random.default_rng(5)
    sets = []
    for _ in range(64):
        k = (np.arange(rays) + rng.random()) / rays
        a = 2 * np.pi * ((np.arange(rays) * .6180339887 + rng.random()) % 1)
        r = np.sqrt(k)
        sets.append(np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - k)], 1))
    _dirs = np.array(sets)
    t = whole.tris[solid]
    mid = whole.pos[t].mean(1)
    n = np.cross(whole.pos[t[:, 1]] - whole.pos[t[:, 0]], whole.pos[t[:, 2]] - whole.pos[t[:, 0]])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-15)
    direct = _spread(_seen, mid, n)[1]
    _lit = direct * ALBEDO
    once = _spread(_open, mid, n, np.arange(len(mid)))[1]  # (what the faces throw on each other, once more round)
    _lit = (direct + once) * ALBEDO
    share, _ = _spread(_seen, points, normals)
    free, thrown = _spread(_open, points, normals, np.arange(len(points)))
    return share, free, thrown
