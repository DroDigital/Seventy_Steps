"""The source under a point of the new body: where a ray lands on it or its nearest place is, its smooth normal and its colour there."""
import bpy  # noqa: F401 (mathutils comes with it)
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


class Ground:
    def __init__(self, studio, keep, at='B'):
        self.s, self.P, self.k = studio, getattr(studio, at), np.flatnonzero(keep)
        self.tree = BVHTree.FromPolygons([tuple(p) for p in self.P], [tuple(int(i) for i in t) for t in studio.T[self.k]])

    def cast(self, start, way, reach=9.0):
        at, tri = np.full((len(start), 3), np.nan), np.full(len(start), -1)
        for i in range(len(start)):
            h = self.tree.ray_cast(Vector(start[i]), Vector(way[i]), reach)
            if h[0] is not None:
                at[i], tri[i] = h[0], self.k[h[2]]
        return at, tri

    def near(self, points, reach=9.0):
        at, tri = np.full((len(points), 3), np.nan), np.full(len(points), -1)
        for i in range(len(points)):
            h = self.tree.find_nearest(Vector(points[i]), reach)
            if h[0] is not None:
                at[i], tri[i] = h[0], self.k[h[2]]
        return at, tri

    def shares(self, at, tri):
        a, b, c = (self.P[self.s.T[tri, i]] for i in range(3))
        ab, ac, aq = b - a, c - a, at - a
        d00, d01, d11 = (ab * ab).sum(1), (ab * ac).sum(1), (ac * ac).sum(1)
        d20, d21 = (aq * ab).sum(1), (aq * ac).sum(1)
        den = np.maximum(d00 * d11 - d01 * d01, 1e-20)
        v, w = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den
        s = np.clip(np.stack([1 - v - w, v, w], 1), 0, None)
        return s / np.maximum(s.sum(1, keepdims=True), 1e-12)

    def look(self, at, tri, normals=None):
        """(normal, colour 0..1) at points found on triangles; nothing where none was found."""
        s = self.s
        ok = tri >= 0
        n, c = np.zeros((len(tri), 3)), np.zeros((len(tri), 3))
        if not ok.any():
            return n, c
        w = self.shares(at[ok], tri[ok])[:, :, None]
        m = ((s.N if normals is None else normals)[s.T[tri[ok]]] * w).sum(1)
        n[ok] = m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)
        uv = (s.UV[tri[ok]] * w).sum(1)
        c[ok] = texel(s.tex, uv)
        return n, c


def texel(tex, uv):
    h, w = tex.shape[:2]
    x, y = np.clip(uv[:, 0] * w - 0.5, 0, w - 1.001), np.clip((1 - uv[:, 1]) * h - 0.5, 0, h - 1.001)
    i, j = x.astype(int), y.astype(int)
    u, v = (x - i)[:, None], (y - j)[:, None]
    t = lambda a, b: tex[a, b].astype(float) / 255.0
    return t(j, i) * (1 - u) * (1 - v) + t(j, i + 1) * u * (1 - v) + t(j + 1, i) * (1 - u) * v + t(j + 1, i + 1) * u * v
