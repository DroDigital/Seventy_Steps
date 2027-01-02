"""
What is dark down Azathoth's mouths (docs/creature_models/azathoth.md). Each of the eight stands out of him with its lips over whatever of the heap, of a dome
or of a rope lies behind them, and that would be seen at the bottom of the throat as light as it is out in the open. There it is swallowed. But a dome bulges
up over the mouth before it, and the heap goes on beside one: what is seen from without as well is no throat, and keeps its light. So every place behind the
lips is looked for along lines of sight, from all about him, from near and from far.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import azathoth_rig as rig_
import azathoth_whole as whole
from azathoth_pieces import smooth

EYES = ((17.5, 2.0), (20.0, 4.5), (30.0, 3.5), (34.0, 14.0))  # how far from the middle of him he is looked at, and from how high; metres
ROUND = 15.0  # degrees from one such eye to the next
OPENS = 0.16, 1.10  # where a mouth's lips are open (how far out on it, it being one high), and how far beyond their inner edge a line still goes out between them
APART = 0.30  # metres, about, from one place that is looked for to the next


def _in_mouth(k, P, ways=False):
    """Places (or directions) as mouth `k` had them when it was made: across, up, out."""
    at, m, big = rig_.mouth_frame(k)
    return P @ m.T / big if ways else (P - at) @ m.T / big + [0.0, 0.5, 0.0]


def _ring(x, y):
    return np.hypot(x / 0.30, (y - 0.56) / 0.34)


def behind(P):
    """How far a place lies behind the lips of one of his mouths, within the breadth of its opening."""
    out = np.zeros(len(P))
    for k in range(len(rig_.MOUTHS)):
        x, y, z = _in_mouth(k, P).T
        out = np.maximum(out, smooth(1.15, 0.80, _ring(x, y)) * smooth(0.22, 0.10, z) * smooth(-1.2, -0.9, z))
    return out


def _between_lips(o, d):
    """Whether the lines from `o` along `d` (N, 3) go out through the opening of a mouth."""
    out = np.zeros(len(d), bool)
    for k in range(len(rig_.MOUTHS)):
        a, b = _in_mouth(k, o[None])[0], _in_mouth(k, d, ways=True)
        far = (OPENS[0] - a[2]) / np.where(np.abs(b[:, 2]) < 1e-9, 1e-9, b[:, 2])
        q = a + b * far[:, None]
        out |= (far > 0) & (_ring(q[:, 0], q[:, 1]) < OPENS[1])
    return out


def _spots(P, T, own):
    """Places all over the triangles that lie behind lips and are no mouth's own: (N, 3), and the way each faces."""
    tri = P[T]
    flat = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    size = np.linalg.norm(flat, axis=1) / 2
    some = np.flatnonzero(~own & (size > 1e-6) & (behind(tri.mean(1)) + behind(tri[:, 0]) + behind(tri[:, 1]) + behind(tri[:, 2]) > 0.01))
    who = np.repeat(some, np.ceil(size[some] / APART ** 2).astype(int))
    at = np.einsum('nk,nkd->nd', np.random.default_rng(7).dirichlet(np.ones(3), len(who)), tri[who])
    return at, flat[who] / (2 * size[who])[:, None]


@lru_cache(maxsize=1)
def _seen():
    """The places behind his lips that are seen at all: a tree of them, and of each whether it is seen from without. (What nobody sees goes by its nearest.)"""
    import bpy  # noqa: F401  (mathutils comes with it)
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    from scipy.spatial import cKDTree
    P, T, first = whole._joined()
    own = np.repeat([name.startswith('mouth') for name, *_ in whole.meshes()], [len(s[2]) for s in whole.meshes()])
    tree = BVHTree.FromPolygons([tuple(p) for p in P], [tuple(int(i) for i in t) for t in T])
    turn = np.radians(np.arange(0.0, 360.0, ROUND))
    eyes = np.concatenate([np.stack([far * np.sin(turn), np.full(len(turn), high), far * np.cos(turn)], 1) for far, high in EYES])
    spots, faced = _spots(P, T, own)
    without, seen = np.zeros(len(spots), bool), np.zeros(len(spots), bool)
    for i, (o, n) in enumerate(zip(spots + 0.02 * faced, faced)):
        d = eyes - o
        long = np.linalg.norm(d, axis=1)
        d = d / long[:, None]
        for j in np.argsort(_between_lips(o, d)):  # (first those past the lips: one is enough)
            if d[j] @ n > 0.05 and tree.ray_cast(Vector(o), Vector(d[j]), long[j])[0] is None:
                seen[i], without[i] = True, not _between_lips(o, d[j:j + 1])[0]
                break
    return cKDTree(spots[seen]), without[seen]


def swallowed(P):
    """How far a place of him is seen down one of his mouths and nowhere else: what shows there is dark, whatever it is."""
    out = behind(P)
    some = np.flatnonzero(out > 0.01)
    if len(some):
        tree, without = _seen()
        d, i = tree.query(P[some], k=5, workers=-1)
        w = 1.0 / (d + 0.03) ** 2
        out[some] *= smooth(0.65, 0.35, (w * without[i]).sum(1) / w.sum(1))
    return out
