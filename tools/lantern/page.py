"""
The lantern's page (docs/LANTERN.md "The body"): every piece of metal laid flat on one square, each texel of it told where on the lantern it lies, which way it looks,
what of the source's page belongs there, and along which ways in space a height drawn on it slopes.
"""
import os
import sys

import numpy as np
from scipy.ndimage import distance_transform_edt

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'creatures'))
import mesh_ops  # noqa: E402  (the packer the creatures' pages are laid with)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


class Whole:
    """The pieces as one body: points with what each carries, triangles, and which piece each is of."""

    def __init__(self, pieces):
        at = np.cumsum([0] + [len(p.pos) for p in pieces])
        self.pieces = pieces
        self.pos, self.nrm = np.concatenate([p.pos for p in pieces]), unit(np.concatenate([p.nrm for p in pieces]))
        self.flat, self.par = np.concatenate([p.flat for p in pieces]), np.concatenate([p.par for p in pieces])
        self.aux, self.wire = np.concatenate([p.aux for p in pieces]), np.concatenate([p.wire for p in pieces])
        self.tris = np.concatenate([p.tris + a for p, a in zip(pieces, at)])
        self.of = np.concatenate([np.full(len(p.tris), i) for i, p in enumerate(pieces)])  # each triangle's piece
        self.own = np.concatenate([np.full(len(p.pos), i) for i, p in enumerate(pieces)])  # each point's
        self.names = [p.name for p in pieces]

    def named(self, *names):
        return [i for i, n in enumerate(self.names) if n in names]


def laid(whole, boost, gutter):
    """Each triangle's corners on the page: the islands of every piece's own flat sheet, brought to one density (times `boost`, for each piece) and packed."""
    cuv = whole.flat[whole.tris].copy()
    cuv += np.stack([whole.of * 100., np.zeros(len(whole.of))], 1)[:, None]  # (no two pieces share a place of a sheet)
    return mesh_ops.pack(whole.pos, whole.tris, cuv, gutter, np.array([boost.get(whole.names[i], 1.) for i in whole.of]), columns=1024)


def welded(whole, cuv):
    """The corners as points of their own wherever they lie at different places of the page: which point of `whole` each is, its place, and the triangles."""
    key = np.concatenate([whole.tris.reshape(-1, 1), np.round(cuv.reshape(-1, 2) * 2 ** 20).astype(np.int64)], 1)
    _, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True)
    return whole.tris.reshape(-1)[first], cuv.reshape(-1, 2)[first], back.reshape(-1, 3)


class Page:
    """The used texels, row by row from the top: which triangle each is of and where in it."""

    def __init__(self, whole, cuv, size):
        self.whole, self.size, self.cuv = whole, size, cuv
        uv = cuv * size
        uv = np.stack([uv[..., 0], size - uv[..., 1]], -1)  # pixels: right, and down from the top
        tri = np.full((size, size), -1, np.int32)
        w1, w2 = np.zeros((size, size), np.float32), np.zeros((size, size), np.float32)
        lo, hi = np.floor(uv.min(1)).astype(int), np.ceil(uv.max(1)).astype(int)
        span = (hi - lo).max(1)
        d = (uv[:, 1, 0] - uv[:, 0, 0]) * (uv[:, 2, 1] - uv[:, 0, 1]) - (uv[:, 1, 1] - uv[:, 0, 1]) * (uv[:, 2, 0] - uv[:, 0, 0])
        good = np.abs(d) > 1e-9
        edge = 4
        while True:
            pick = np.flatnonzero(good & (span <= edge) & (span > (edge // 2 if edge > 4 else -1)))
            for some in np.array_split(pick, max(1, len(pick) * edge * edge // 3_000_000 + 1)):
                if len(some):
                    y, x = np.mgrid[0:edge + 1, 0:edge + 1]
                    px, py = lo[some, 0, None] + x.ravel()[None], lo[some, 1, None] + y.ravel()[None]
                    qx, qy = px + .5 - uv[some, 0, 0, None], py + .5 - uv[some, 0, 1, None]
                    e1, e2 = uv[some, 1] - uv[some, 0], uv[some, 2] - uv[some, 0]
                    b = (qx * e2[:, 1, None] - qy * e2[:, 0, None]) / d[some, None]
                    c = (qy * e1[:, 0, None] - qx * e1[:, 1, None]) / d[some, None]
                    ok = (b >= -1e-4) & (c >= -1e-4) & (b + c <= 1 + 1e-4) & (px >= 0) & (py >= 0) & (px < size) & (py < size)
                    i, j = np.nonzero(ok)
                    tri[py[i, j], px[i, j]], w1[py[i, j], px[i, j]], w2[py[i, j], px[i, j]] = some[i], b[i, j], c[i, j]
            if edge >= span.max():
                break
            edge *= 2
        self.mask = tri >= 0
        self.at = np.nonzero(self.mask)
        self.tri = tri[self.at]
        self.w = np.stack([1 - w1[self.at] - w2[self.at], w1[self.at], w2[self.at]], 1)
        self.of = whole.of[self.tri]
        t = whole.tris[self.tri]
        self.pos, self.nrm = self.told(whole.pos), unit(self.told(whole.nrm))
        self.flat, self.par, self.aux = self.told(whole.flat), self.told(whole.par), self.told(whole.aux[:, None])[:, 0]
        # The ways a step right and a step down the page go in space, and their duals: what a height's differences along the page lean a normal by.
        p, q = whole.pos[t], uv[self.tri]
        e1, e2, d1, d2 = p[:, 1] - p[:, 0], p[:, 2] - p[:, 0], q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]
        det = np.where(np.abs(d[self.tri]) < 1e-9, 1e-9, d[self.tri])[:, None]
        right, down = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det, (e2 * d1[:, :1] - e1 * d2[:, :1]) / det
        n = np.cross(right, down)
        nn = np.maximum((n * n).sum(1, keepdims=True), 1e-30)
        self.right, self.down = np.cross(down, n) / nn, np.cross(n, right) / nn
        self.texel = np.sqrt(np.sqrt(nn[:, 0]))  # metres
        # The source page's own ways, for its normals.
        s = whole.flat[t]
        s1, s2 = s[:, 1] - s[:, 0], s[:, 2] - s[:, 0]
        sd = s1[:, 0] * s2[:, 1] - s1[:, 1] * s2[:, 0]
        sd = np.where(np.abs(sd) < 1e-14, 1e-14, sd)[:, None]
        self.along_u, self.along_v = (e1 * s2[:, 1:] - e2 * s1[:, 1:]) / sd, (e2 * s1[:, :1] - e1 * s2[:, :1]) / sd
        # And for every texel off the islands, the nearest one on them.
        self.near = distance_transform_edt(~self.mask, return_distances=False, return_indices=True)

    def told(self, values):
        return (values[self.whole.tris[self.tri]] * self.w[..., None]).sum(1)

    def sheet(self, values, bare=0.):
        """One value (or a row of them) for each used texel, as a picture."""
        out = np.full((self.size, self.size) + values.shape[1:], bare, float)
        out[self.at] = values
        return out

    def filled(self, values):
        """The same with every gap filled from the nearest used texel."""
        s = self.sheet(values)
        return s[self.near[0], self.near[1]]

    def leaned(self, nrm, height, most=1.4):
        """Normals `nrm` leaned by a `height` in metres."""
        h, m = self.sheet(height), self.mask
        across, along = np.zeros_like(h), np.zeros_like(h)
        across[:, 1:-1] = (h[:, 2:] - h[:, :-2]) * .5 * (m[:, 2:] & m[:, :-2])
        along[1:-1] = (h[2:] - h[:-2]) * .5 * (m[2:] & m[:-2])
        way = self.right * across[self.at][:, None] + self.down * along[self.at][:, None]
        steep = np.linalg.norm(way, axis=1, keepdims=True)
        return unit(nrm - way * np.minimum(1, most / np.maximum(steep, 1e-9)))


def looked_up(picture, uv):
    """A picture's values at places of it, smoothly between its texels; it goes on past its edges."""
    h, w = picture.shape[:2]
    x, y = uv[:, 0] * w - .5, uv[:, 1] * h - .5
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x - x0)[:, None], (y - y0)[:, None]
    p = picture.reshape(h, w, -1)
    g = lambda i, j: p[(y0 + j) % h, (x0 + i) % w].astype(float)  # noqa: E731
    return (g(0, 0) * (1 - fx) + g(1, 0) * fx) * (1 - fy) + (g(0, 1) * (1 - fx) + g(1, 1) * fx) * fy
