"""
The page's texels on a creature's body (paint.py): for each texel of the page, whether a triangle covers it and, where one does, its
place, its normal, its bone and its baked shade, and how evenly the page's texels are spread over the body.
"""

from __future__ import annotations

import numpy as np


class Surface:
    """The page's texels on the body: for each, whether it is used, where it is, how it faces, which bone owns it."""

    def __init__(self, lod, size, order=None):
        """`order`: the triangles in the order they are laid, the later over the earlier where two share a texel; as they come if it is not said."""
        self.size = size
        self.first = None  # how many of its triangles are what is asked for, where a whole body lies beside them for the painter's sake (wear_paint.painted)
        self.back = None  # and how far from the end of the level build.py wrote each of them comes, where they are not that level itself (`last`)
        pos, nrm, uv, tris = lod['pos'], lod['nrm'], lod['uv'], lod['tris']
        self.lod = lod
        self.mask = np.zeros((size, size), bool)
        self.pos = np.zeros((size, size, 3))
        self.nrm = np.zeros((size, size, 3))
        self.tri = np.full((size, size), -1, np.int64)
        owner = lod['bi'][np.arange(len(pos)), lod['bw'].argmax(1)]
        self.bone = np.zeros((size, size), np.int64)
        self.ao = np.ones((size, size))
        sx, sy = uv[:, 0] * size, (1 - uv[:, 1]) * size
        for t in range(len(tris)) if order is None else order:
            a, b, c = tris[t]
            x0, x1 = int(max(np.floor(min(sx[a], sx[b], sx[c])) - 1, 0)), int(min(np.ceil(max(sx[a], sx[b], sx[c])) + 1, size - 1))
            y0, y1 = int(max(np.floor(min(sy[a], sy[b], sy[c])) - 1, 0)), int(min(np.ceil(max(sy[a], sy[b], sy[c])) + 1, size - 1))
            area = (sx[b] - sx[a]) * (sy[c] - sy[a]) - (sx[c] - sx[a]) * (sy[b] - sy[a])
            if abs(area) < 1e-9 or x1 < x0 or y1 < y0:
                continue
            px, py = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
            w0 = ((sx[b] - px) * (sy[c] - py) - (sx[c] - px) * (sy[b] - py)) / area
            w1 = ((sx[c] - px) * (sy[a] - py) - (sx[a] - px) * (sy[c] - py)) / area
            w2 = 1 - w0 - w1
            edge = 0.75 / max(np.sqrt(abs(area)), 1.0)  # a texel whose centre is just off the triangle is still its own (no gaps along seams)
            inside = (w0 >= -edge) & (w1 >= -edge) & (w2 >= -edge)
            true = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
            box = (slice(y0, y1 + 1), slice(x0, x1 + 1))
            take = inside & (true | ~self.mask[box])
            w = np.clip(np.stack([w0, w1, w2], -1), 0, 1)
            w /= w.sum(-1, keepdims=True)
            self.mask[box] |= take
            self.pos[box][take] = (w @ pos[[a, b, c]])[take]
            n = w @ nrm[[a, b, c]]
            self.nrm[box][take] = (n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9))[take]
            self.tri[box][take] = t
            self.bone[box][take] = owner[[a, b, c]][w.argmax(-1)][take]
            self.ao[box][take] = (w @ lod['ao'][[a, b, c]])[take]

    @property
    def last(self):
        """How far from the end of its level, as build.py wrote it, the triangle under each texel comes: -1 the last of all; 0 where there is none. What a creature's
        code added by hand comes last at every level. (`tri` counts among the triangles given: a model in its originals is cut finer, and its painter given a few.)"""
        back = np.arange(-len(self.lod['tris']), 0) if self.back is None else self.back
        return np.where(self.tri >= 0, back[np.maximum(self.tri, 0)], 0)

    def stretch(self):
        """How many times more (or fewer) texels a triangle has to the metre than the page's median (reported, not capped: 2026-12-19)."""
        pos, uv, tris = self.lod['pos'], self.lod['uv'], self.lod['tris'][:self.first]
        a3 = 0.5 * np.linalg.norm(np.cross(pos[tris[:, 1]] - pos[tris[:, 0]], pos[tris[:, 2]] - pos[tris[:, 0]]), axis=1)
        e1, e2 = uv[tris[:, 1]] - uv[tris[:, 0]], uv[tris[:, 2]] - uv[tris[:, 0]]
        a2 = 0.5 * np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) * self.size * self.size
        ok = (a3 > 1e-8) & (a2 > 1e-8)
        density = np.sqrt(a2[ok] / a3[ok])
        order = np.argsort(density)
        cum = np.cumsum(a3[ok][order])
        median = density[order][np.searchsorted(cum, cum[-1] / 2)]
        ratio = density / median
        # a single triangle's worst pull along one edge against another
        l3 = np.stack([np.linalg.norm(pos[tris[:, i]] - pos[tris[:, (i + 1) % 3]], axis=1) for i in range(3)], 1)[ok]
        l2 = np.stack([np.linalg.norm(uv[tris[:, i]] - uv[tris[:, (i + 1) % 3]], axis=1) for i in range(3)], 1)[ok] * self.size
        per = l2 / np.maximum(l3, 1e-9)
        aniso = per.max(1) / np.maximum(per.min(1), 1e-9)
        return {'texels_per_metre': float(median), 'least': float(ratio.min()), 'most': float(ratio.max()), 'worst_pull': float(np.percentile(aniso, 99)), 'used': float(self.mask.mean())}
