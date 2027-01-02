"""
What of a body wears its original by a picture of its own (tools/creatures/wear.py). The generator cuts a rope, a leg or a tuft of hair into thousands of
islands, some no larger than a triangle of the game's mesh, and lays them where they fell; to wear that unwrap, a mesh would be cut into as many times its
triangles, and a dozen such legs into a dozen times that. The shells of the pieces named for it (wear_bodies.py, `ANEW`), and of every other piece the few
triangles no cutting brings right (wear_fit.py, `STUBBORN`: fur, the inside of a fold), keep the places they had on the page they were built with, and the
original is laid out for those places instead: every texel has the colour the original has at that spot of the body, in full colour and as fine as the game
can show, with nothing painted, evened or cut to a palette.
"""

from __future__ import annotations

import os

import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, distance_transform_edt, label
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

import wear_paint
import wear_sheet
from wear_sheet import FULL, WIDEST, original, rows

FINE = 2.0  # texels to a pixel of the game where the body is seen from the nearest: more is never seen
EDGE = 4  # texels each island of the picture is filled past its edge
UNEVEN = 1.4  # times as fine as another: so unlike, two charts that touch on the old page are two islands
INSIDE = 0.3  # of the grain of all: what the old page gave less is never seen
AT_ONCE = 150000  # texels asked for together


def raster(at, size):
    """Which triangle each texel of a page of `size` (w, h) lies on, and its corners' shares: (h, w), (h, w, 3). `at` (T, 3, 2): texels right and down; where
    several lie over one another the last has it."""
    w, h = size
    tri, share, sure = np.full((h, w), -1, np.int32), np.zeros((h, w, 3), np.float32), np.zeros((h, w), bool)
    low, high = np.maximum(np.floor(at.min(1)).astype(int) - 1, 0), np.minimum(np.ceil(at.max(1)).astype(int) + 1, [w, h])
    a, b, c = at[:, 0], at[:, 1], at[:, 2]
    area = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1])
    for t in np.flatnonzero((np.abs(area) > 1e-9) & (high > low).all(1)):
        (x0, y0), (x1, y1) = low[t], high[t]
        px, py = np.arange(x0, x1) + 0.5, (np.arange(y0, y1) + 0.5)[:, None]
        s0 = ((b[t, 0] - px) * (c[t, 1] - py) - (c[t, 0] - px) * (b[t, 1] - py)) / area[t]
        s1 = ((c[t, 0] - px) * (a[t, 1] - py) - (a[t, 0] - px) * (c[t, 1] - py)) / area[t]
        s = np.stack([s0, s1, 1.0 - s0 - s1], -1)
        slack = 0.75 / max(np.sqrt(abs(area[t])), 1.0)  # (a texel whose middle is just off a triangle is still its own: no gaps along the islands' edges)
        box = (slice(y0, y1), slice(x0, x1))
        in_ = (s >= 0).all(-1)
        take = in_ | ((s >= -slack).all(-1) & ~sure[box])
        s = np.clip(s, 0.0, 1.0)
        tri[box][take], share[box][take] = t, (s / s.sum(-1, keepdims=True))[take]
        sure[box] |= in_
    return tri, share


class Seen:
    """An original's colours as they are seen at a coarser grain than its own: the picture halved as often as it can be and still be the finer."""

    def __init__(self, piece, ink=None):
        self.halves = [(original(piece) if ink is None else ink).astype(np.float32)]

    def __call__(self, uv, finer):
        """The colour at each place (v up), where the original has `finer` times the texels of the picture it is for."""
        out = np.zeros((len(uv), 3), np.float32)
        level = np.clip(np.floor(np.log2(np.maximum(finer, 1.0)) + 0.25).astype(int), 0, 5)
        while len(self.halves) <= level.max(initial=0):
            p = self.halves[-1]
            h, w = p.shape[0] // 2 * 2, p.shape[1] // 2 * 2
            self.halves.append((p[0:h:2, 0:w:2] + p[1:h:2, 0:w:2] + p[0:h:2, 1:w:2] + p[1:h:2, 1:w:2]) / 4)
        for k in np.unique(level):
            on, p = level == k, self.halves[k]
            h, w = p.shape[:2]
            x, y = np.clip(uv[on, 0] * w - 0.5, 0, w - 1.001), np.clip((1.0 - uv[on, 1]) * h - 0.5, 0, h - 1.001)
            i, j = x.astype(int), y.astype(int)
            fx, fy = (x - i)[:, None], (y - j)[:, None]
            out[on] = (p[j, i] * (1 - fx) + p[j, i + 1] * fx) * (1 - fy) + (p[j + 1, i] * (1 - fx) + p[j + 1, i + 1] * fx) * fy
        return out


def _filled(ink, on, there):
    """The islands' colours (`ink`, where they are `there`) grown over what was not found of them (`on` them), and past their edges; and the mean of them where
    nothing lies at all, which a JPEG keeps for nothing."""
    near = distance_transform_edt(~there, return_distances=False, return_indices=True)
    grown = binary_dilation(on, np.ones((3, 3)), iterations=EDGE)
    return np.where(grown[..., None], ink[tuple(near)], ink[there].mean(0))


def _islands(at, side):
    """Which island of a page of `side` texels each triangle at `at` (T, 3, 2) lies on: what touches is one."""
    parts, _ = label(wear_paint.covered(at, (side, side)), np.ones((3, 3)))
    near = distance_transform_edt(parts == 0, return_distances=False, return_indices=True)
    x, y = np.clip(at.mean(1).astype(int), 0, side - 1).T
    _, of = np.unique(parts[tuple(near)][y, x], return_inverse=True)
    return of.reshape(-1)


def _uneven(at, of, level, pos):
    """The islands `of` a page that hold charts of more than one grain (what touches is one, and some were laid at a third of the others') taken apart, so that
    each can be brought to the grain of all: a number for each triangle as before. `level`: which level of detail each is of."""
    corner = np.unique(np.concatenate([np.repeat(level, 3)[:, None], np.round(at.reshape(-1, 2) * 4).astype(int)], 1), axis=0, return_inverse=True)[1].reshape(-1, 3)
    count = int(corner.max()) + 1
    edges = coo_matrix((np.ones(3 * len(corner)), (corner.ravel(), np.roll(corner, -1, 1).ravel())), shape=(count, count))
    chart = connected_components(edges, directed=False)[1][corner[:, 0]]
    here, there = _spread(pos, at)
    grain = lambda k: np.sqrt(np.bincount(k, there) / np.maximum(np.bincount(k, here), 1e-18))[k]  # noqa: E731
    step = np.round(np.log(np.maximum(grain(chart) / np.maximum(grain(of), 1e-12), 1e-6)) / np.log(UNEVEN)).astype(int)
    return np.unique(np.stack([of, step], 1), axis=0, return_inverse=True)[1].reshape(-1)


def _askew(at, pos, grain):
    """The triangles that have less of a page than they are due, `grain` of its side to the metre, one way or both: drawn out on it, or a small one in a chart of
    larger. And their own true shape, in metres. (What the page was given next to nothing of lies inside the body, and is no better for more.)"""
    e, f = pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0]
    long = np.maximum(np.linalg.norm(e, axis=1), 1e-9)
    along = (e * f).sum(1) / long
    tall = np.linalg.norm(np.cross(e, f), axis=1) / long
    none = np.zeros(len(pos))
    true = np.stack([np.stack([none, none], 1), np.stack([long, none], 1), np.stack([along, tall], 1)], 1)
    thin = tall < 1e-6
    step = np.stack([at[:, 1] - at[:, 0], at[:, 2] - at[:, 0]], 2)
    back = np.linalg.inv(np.stack([true[:, 1], np.where(thin[:, None], [[0.0, 1.0]], true[:, 2])], 2))
    most, least = (np.linalg.svd(step @ back, compute_uv=False) / grain[:, None]).T
    return ~thin & (least < 1.0 / UNEVEN) & (most > INSIDE), true


def _spread(pos, at):
    """How large each triangle is on the body and on a page."""
    e, f = at[:, 1] - at[:, 0], at[:, 2] - at[:, 0]
    return np.linalg.norm(np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0]), axis=1), np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0])


class Anew:
    """The picture of what of a body is laid anew: `texture` its name among the game's, `size` (w, h) once it is `drawn`; `places` each level's corners on it, in
    texels right and down; `per`: its texels to the metre. Each island keeps the shape it had on the old page, at one grain with the others, and lies on its long
    side; what of it was askew there lies for itself, in its true shape; and they lie close."""

    def __init__(self, name, laid, worn, pixel):
        self.laid, self.worn, self.texture = laid, worn, f'{name}_laid'
        self.some = [np.flatnonzero(w.apart) for w in worn]
        old = np.concatenate([np.stack([w.old[s][..., 0], 1.0 - w.old[s][..., 1]], -1) for w, s in zip(worn, self.some)])
        pos = np.concatenate([w.pos[s] for w, s in zip(worn, self.some)])
        level = np.repeat(np.arange(len(worn)), [len(s) for s in self.some])
        self.of = _uneven(old * WIDEST, _islands(old * WIDEST, WIDEST), level, pos)
        count = self.of.max() + 1
        here, there = _spread(pos, old)
        grain = np.sqrt(np.bincount(self.of, there, count) / np.maximum(np.bincount(self.of, here, count), 1e-18))  # how much of the old page's side a metre of each had
        whole = np.sqrt(there.sum() / here.sum())
        grain = np.clip(grain, whole / 4.0, whole * 4.0)[self.of]
        askew, true = _askew(old, pos, grain)
        old = np.where(askew[:, None, None], true, old / grain[:, None, None])  # (in metres now, whatever share of that page it was given)
        self.of = np.unique(np.where(askew, count + np.arange(len(old)), self.of), return_inverse=True)[1].reshape(-1)
        count = self.of.max() + 1
        low, high = np.full((count, 2), np.inf), np.full((count, 2), -np.inf)
        np.minimum.at(low, self.of, old.min(1))
        np.maximum.at(high, self.of, old.max(1))
        stood = (high - low)[:, 1] > (high - low)[:, 0]  # (one that stood is turned a quarter round)
        turned = np.where(stood[self.of, None, None], np.stack([old[..., 1], -old[..., 0]], -1), old)
        self.old = turned - np.where(stood[:, None], np.stack([low[:, 1], -high[:, 0]], 1), low)[self.of, None]
        self.wide = np.where(stood[:, None], (high - low)[:, ::-1], high - low)
        self.per = min(FINE / pixel, max(laid.sources[k].per for k in np.unique(worn[0].source[self.some[0]])) * FULL)

    def sizes(self):
        """The islands' boxes, the clear edge about each with them."""
        return [(int(w), int(h)) for w, h in np.ceil(self.wide * self.per).astype(int) + 2 * EDGE]

    def wide_as(self, width):
        """How large the picture is if it is no wider than `width`."""
        sizes = self.sizes()
        if max(w for w, _ in sizes) > width:
            return width, WIDEST + 1
        tall = rows(sizes, width)[1]
        return width, tall + -tall % 8

    def drawn(self, size):
        """Laid out and drawn on a picture of `size`, as `wide_as` said it."""
        self.size = size
        spots = np.array(rows(self.sizes(), size[0])[0], float) + EDGE
        at = self.old * self.per + spots[self.of, None]
        cuts = np.cumsum([0] + [len(s) for s in self.some])
        self.places = [at[i:j] for i, j in zip(cuts, cuts[1:])]
        self._drawn(self.laid, self.worn, self.some)

    def _drawn(self, laid, worn, some):
        far = range(len(worn) - 1, -1, -1)  # (the nearest level last: where the others lie over it, it says what a texel is)
        pos, way, whose, most = (np.concatenate([getattr(worn[k], v)[some[k]] for k in far]) for v in ('pos', 'way', 'whose', 'source'))
        tri, share = raster(np.concatenate([self.places[k] for k in far]), self.size)
        on = tri >= 0
        t, s = tri[on], share[on].astype(float)
        ink, seen, found = np.zeros((len(t), 3), np.float32), {}, np.zeros(len(t), bool)
        pelts, per = [np.zeros(len(t), np.float32) for _ in laid.pelts], [s.per for s in laid.sources]
        for i in range(0, len(t), AT_ONCE):
            here = slice(i, i + AT_ONCE)
            q, n = (np.einsum('nk,nkd->nd', s[here], v[t[here]]) for v in (pos, way))
            n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
            look = laid.look(q, n, whose[t[here]])
            off = np.flatnonzero(look.source < 0)  # (where such a triangle reaches past what was generated it goes on as what most of it is of)
            if len(off):
                again = laid.look(q[off], n[off], most[t[here]][off])
                for v in ('source', 'uv', 'map', 'per'):
                    getattr(look, v)[off] = getattr(again, v)
            found[here] = look.source >= 0
            for much, pelt in zip(pelts, laid.pelts):
                much[here] = pelt.much(look, q, n, per)
            for k in np.unique(look.source[look.source >= 0]):
                mine = look.source == k
                piece = laid.sources[k].sheet
                seen.setdefault(piece, Seen(piece))
                ink[i:i + AT_ONCE][mine] = seen[piece](look.uv[mine], look.per[mine] * FULL / self.per)
        for much, pelt in zip(pelts, laid.pelts):
            if much.any():
                q, n = (np.einsum('nk,nkd->nd', s.astype(np.float32), v[t].astype(np.float32)) for v in (pos, way))
                ink = pelt.over(ink, much, q, n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9), self.per, laid.height)
        out, there = np.zeros((*on.shape, 3), np.float32), on.copy()
        out[on], there[on] = ink, found
        os.makedirs(wear_sheet.TEXTURES, exist_ok=True)
        ink = np.clip(np.round(_filled(out, on, there)), 0, 255).astype(np.uint8)
        Image.fromarray(ink).save(os.path.join(wear_sheet.TEXTURES, f'{self.texture}.jpg'), quality=95, subsampling=0, optimize=True)
