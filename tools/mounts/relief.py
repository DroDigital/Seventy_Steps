"""
The form of a mount's surface, texel by texel (docs/MOUNTS.md "The surface"): which way each texel of its page looks, with the grain and the scuffs that
lie in its colours pressed into it, and how glossy it is there; and how open each lies, which is where dirt gathers. The game lights the
model by it at every pixel, as it does the investigator (src/render/shaders/playerShade.ts, src/render/mountPages.ts).
"""
import zlib
from multiprocessing import get_context

import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

import mesh_ops as mo
import paint
import s7m

_tree = _dirs = None


class Relief:
    """The used texels of a page, and the ways in space along which a height drawn on it slopes."""

    def __init__(self, surf, lod):
        self.surf, self.size, self.mask = surf, surf.size, surf.mask
        self.at = np.nonzero(surf.mask)
        self.pos, self.nrm = surf.pos[self.at], surf.nrm[self.at]
        t = lod['tris'][surf.tri[self.at]]
        p, uv = lod['pos'][t], lod['uv'][t] * self.size
        e1, e2 = p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]
        d1, d2 = (uv[:, 1] - uv[:, 0]) * [1, -1], (uv[:, 2] - uv[:, 0]) * [1, -1]
        det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]
        det = np.where(np.abs(det) < 1e-9, 1e-9, det)[:, None]
        right, down = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det, (e2 * d1[:, :1] - e1 * d2[:, :1]) / det
        n = np.cross(right, down)
        nn = np.maximum((n * n).sum(1, keepdims=True), 1e-24)
        self.right, self.down = np.cross(down, n) / nn, np.cross(n, right) / nn
        self.texel = np.sqrt(np.sqrt(nn[:, 0]))  # metres

    def page(self, f):
        out = np.zeros((self.size, self.size) + f.shape[1:])
        out[self.at] = f
        return out

    def grain(self, light):
        """How far each texel is lighter than what lies about it: the hairs of a coat, the creases of leather."""
        about = gaussian_filter(self.page(light), 5) / np.maximum(gaussian_filter(self.mask.astype(float), 5), 1e-6)
        return light - about[self.at]

    def leaned(self, nrm, height, most=1.1):
        """Normals `nrm` (one for each used texel) leaned by a `height` in texels, so that a mark is as steep on a small page as on a large."""
        h, m = self.page(height * self.texel), self.mask
        across, along = np.zeros_like(h), np.zeros_like(h)
        across[:, 1:-1] = (h[:, 2:] - h[:, :-2]) * .5 * (m[:, 2:] & m[:, :-2])
        along[1:-1] = (h[2:] - h[:-2]) * .5 * (m[2:] & m[:-2])
        way = self.right * across[self.at][:, None] + self.down * along[self.at][:, None]
        steep = np.linalg.norm(way, axis=1, keepdims=True)
        n = nrm - way * np.minimum(1, most / np.maximum(steep, 1e-9))
        return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)

    def slopes(self, form):
        """The normals `form` as what a page of them holds: how steeply each leans from the model's own along the page, right and up (tangents). A
        part and its twin on the other side are one place of the page and look different ways; what leans on them is the same."""
        flat = form / np.maximum((form * self.nrm).sum(1, keepdims=True), .3)
        lean = self.nrm - flat
        u, v = (w / np.maximum(np.linalg.norm(w, axis=1, keepdims=True), 1e-9) for w in (self.right, -self.down))
        skew, a, b = (u * v).sum(1), (lean * u).sum(1), (lean * v).sum(1)
        det = np.maximum(1 - skew ** 2, .05)
        return np.stack([(a - skew * b) / det, (b - skew * a) / det], 1)

    def opened(self, solids, reach, rays=14, every=3):
        """How open each texel lies, 0..1: rays over it, stopped by the `solids` [(points, triangles)] within `reach` metres. Found at one texel
        in `every` each way, and between them as those about it have it."""
        global _tree, _dirs
        from mathutils import Vector
        from mathutils.bvhtree import BVHTree
        points = np.concatenate([p for p, _ in solids])
        tris = np.concatenate([t + sum(len(q) for q, _ in solids[:i]) for i, (_, t) in enumerate(solids)])
        _tree = BVHTree.FromPolygons([Vector(p) for p in points], [tuple(int(i) for i in t) for t in tris])
        d = np.random.default_rng(3).normal(size=(rays, 3))
        _dirs = [Vector(v) for v in d / np.linalg.norm(d, axis=1, keepdims=True)]
        row, col = self.at
        some = np.flatnonzero((row % every == 0) & (col % every == 0))
        parts = np.array_split(some, 32)
        with get_context('fork').Pool() as pool:
            got = np.concatenate(pool.starmap(_open, [(self.pos[q], self.nrm[q], reach) for q in parts]))
        n = self.size // every + 1
        value, seen = np.zeros((n, n)), np.zeros((n, n))
        value[row[some] // every, col[some] // every], seen[row[some] // every, col[some] // every] = got, 1
        y, x = row / every, col / every
        y0, x0 = np.floor(y).astype(int).clip(0, n - 2), np.floor(x).astype(int).clip(0, n - 2)
        total, share = np.zeros(len(row)), np.zeros(len(row))
        for i in (0, 1):
            for j in (0, 1):
                w = np.abs(1 - i - (y - y0)) * np.abs(1 - j - (x - x0)) * seen[y0 + i, x0 + j] + 1e-9 * seen[y0 + i, x0 + j]
                total += w * value[y0 + i, x0 + j]
                share += w
        return np.where(share > 0, total / np.maximum(share, 1e-12), 1)


def _open(points, normals, reach):
    from mathutils import Vector
    out = np.ones(len(points))
    for i, (p, n) in enumerate(zip(points, normals)):
        n = Vector(n)
        origin = Vector(p) + n * .003
        clear = total = 0.0
        for d in _dirs:
            c = d.dot(n)
            if c < 0:
                d, c = -d, -c
            total += c
            far = _tree.ray_cast(origin, d, reach)[3]
            clear += c if far is None else c * far / reach
        out[i] = clear / max(total, 1e-9)
    return out


def finer(p, t, points, normals):
    """The way a sculpt's own surface looks at each place, where it is the same surface: it has many times the faces of the model made of it."""
    whole, first, back = np.unique(np.round(p / 1e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    p, t = p[first], back.reshape(-1)[t]
    n = mo.normals(p, t)
    far, at = cKDTree(p).query(points, k=4, workers=-1)
    w = 1 / np.maximum(far, 1e-4) ** 2 * ((n[at] * normals[:, None]).sum(2) > .3)
    out = (n[at] * w[..., None]).sum(1) + normals * 40
    return out / np.linalg.norm(out, axis=1, keepdims=True)


def noise(p, size, seed=0, octaves=3):
    """Smooth noise in space, 0..1, its largest patches `size` metres."""
    total, much, out = 0.0, 1.0, 0
    for o in range(octaves):
        q = p / (size * .5 ** o) + seed * 17.13 + o * 5.7
        i = np.floor(q)
        f = q - i
        f = f * f * (3 - 2 * f)
        v = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1):
                    h = np.sin((i[:, 0] + a) * 127.1 + (i[:, 1] + b) * 311.7 + (i[:, 2] + c) * 74.7) * 43758.5453
                    v = v + (h - np.floor(h)) * np.abs(1 - a - f[:, 0]) * np.abs(1 - b - f[:, 1]) * np.abs(1 - c - f[:, 2])
        out = out + v * much
        total += much
        much *= .55
    return out / total


STEEPEST = 1.25  # the tangent a page's byte ends at (src/data/fxTuning.ts MOUNT_LEAN)


def picture(relief, rgb):
    """A painted page as a picture, bytes, every colour as it was laid; what no texel uses takes the nearest that one does."""
    from scipy.ndimage import distance_transform_edt
    near = distance_transform_edt(~relief.mask, return_distances=False, return_indices=True)
    return _byte(relief.page(rgb))[near[0], near[1]]


def pages(blob, sheets):
    """Lays a model's pages in its file as src/render/mountPages.ts reads them, its sheets (relief, picture, form, gloss) side by side: the picture's
    colours, three bytes; how each texel leans, right and up the page, two; its gloss, a byte at half the size."""
    colour, lean, sheen = (np.concatenate(v, 1) for v in zip(*[(p, *_forms(r, form, gloss)) for r, p, form, gloss in sheets]))
    return dict(width=colour.shape[1], height=colour.shape[0], colour=_shelved(blob, colour), lean=_shelved(blob, lean), sheen=_shelved(blob, sheen))


def _byte(v):
    return np.clip(np.round(v * 255), 0, 255).astype(np.uint8)


def _forms(relief, form, gloss):
    s = relief.size
    lean = np.concatenate([relief.slopes(form) / STEEPEST * .5 + .5, np.zeros((len(form), 1))], 1)
    lean, gloss = paint.pad_islands(relief.page(lean), relief.page(gloss), relief.mask, rounds=6)
    lean[(lean == 0).all(-1)] = .5
    return _byte(lean[..., :2]), _byte(gloss.reshape(s // 2, 2, s // 2, 2).mean((1, 3)))


def _shelved(blob, page):
    """A page's bytes deflated, each row as what it differs by from the one above it."""
    rows = page.reshape(len(page), -1)
    rows = np.concatenate([rows[:1], rows[1:] - rows[:-1]])
    data = zlib.compress(rows.tobytes(), 9)[2:-4]  # (bare: no head, no sum)
    assert not s7m.TOKEN.search(data), 'the page spells a token (s7m.py unspelt): compress it otherwise'
    return dict(at=blob.add(np.frombuffer(data, np.uint8)), bytes=len(data))
