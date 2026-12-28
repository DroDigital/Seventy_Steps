"""
Matter for the bodies no generator made (tools/creatures/wear_plain.py). A rat built in code has a mesh and an unwrap of its own, but what its painter can say
of fur by noise is blotches and lines, and beside a creature that wears its generator's picture it looks like a toy. The game has pictures of fur, of slime,
of scales and of hide already: the other creatures'. A piece of one is looked at straight on, on the body it was made for (`matter`), and laid over the body
in laps, as a furrier lays skins (`laid`): each lap another place of the piece, turned so that its hair lies the way the body's does there, and met by the
next where the lower of the two gives way, so that neither a seam nor a repeat shows. A face or an eye is laid on once, from in front (`thrown`). The colours
are the picture's own, or turned to the creature's (`toned`), their light and dark left standing.

A kind of matter is said as (piece, view, box, lie): whose body, from how many degrees round toward its left, what of it (x0, x1, y0, y1: shares of its height, x
across the picture, y up from its feet), and which way its hair or its scales run in the picture (degrees: 0 to the right, 90 up).

    python3 -I tools/creatures/wear_swatch.py <out.png> <piece> <view in degrees> <x0,x1,y0,y1>       shows a piece: the box in shares of the body's height, x across
                                                                                                      the picture, y up from its feet, as it is seen from that side
"""

from __future__ import annotations

import hashlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path[:0] = [HERE]

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates  # noqa: E402
from scipy.sparse import coo_matrix  # noqa: E402
from scipy.sparse.csgraph import connected_components  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

import originals  # noqa: E402
import wear_retouch  # noqa: E402
from wear_anew import Seen  # noqa: E402
from wear_retouch import lab, shown  # noqa: E402

KEPT = os.path.join(HERE, 'build', 'swatches')
TALL = 1800  # texels to the height of the body a piece is taken from, at the most: about what its picture has
FACING = 0.8  # how much two places that face apart are apart, against a lap's width: the two sides of an ear are two laps
LAPS = 4  # of them at most meet in one place
AT_ONCE = 400000  # texels laid together


def _body(piece):
    d = originals.body(wear_retouch.source_of(piece))
    P, T, UV = d['P'].astype(np.float32), d['T'].astype(np.int64), d['UV'].astype(np.float32)
    P = P - np.array([0.0, P[:, 1].min(), 0.0], np.float32)
    return P / P[:, 1].max(), T, UV if UV.ndim == 3 else UV[T]


def _looked(piece, view, box, tall, ink=None):
    """The piece as it is seen: its colours, 0..255, and where there is any of it. `ink`: the picture, where it is not the one that is worn."""
    import bpy  # noqa: F401  (mathutils is found only once Blender's module is in)
    from mathutils.bvhtree import BVHTree

    P, T, UV = _body(piece)
    c, s = np.cos(np.radians(view)), np.sin(np.radians(view))
    q = np.stack([P[:, 0] * c - P[:, 2] * s, P[:, 1], P[:, 0] * s + P[:, 2] * c], 1)  # (x across the picture, y up, z toward who looks)
    tri = q[T]
    low, high = tri.min(1), tri.max(1)
    here = np.flatnonzero((high[:, 0] > box[0]) & (low[:, 0] < box[1]) & (high[:, 1] > box[2]) & (low[:, 1] < box[3]))
    tri, UV = tri[here].astype(float), UV[here].astype(float)
    tree = BVHTree.FromPolygons(tri.reshape(-1, 3).tolist(), np.arange(3 * len(tri)).reshape(-1, 3).tolist())
    w, h = int(round((box[1] - box[0]) * tall)), int(round((box[3] - box[2]) * tall))
    who, far = np.full(h * w, -1), float(q[:, 2].max()) + 1.0
    xs, ys = box[0] + (np.arange(w) + 0.5) / tall, box[3] - (np.arange(h) + 0.5) / tall
    at = np.stack([np.tile(xs, h), np.repeat(ys, w)], 1)
    for i, (x, y) in enumerate(at.tolist()):
        hit = tree.ray_cast((x, y, far), (0.0, 0.0, -1.0))[2]
        if hit is not None:
            who[i] = hit
    on = who >= 0
    a, b, d = (tri[who[on], k, :2] for k in range(3))
    area = (b[:, 0] - a[:, 0]) * (d[:, 1] - a[:, 1]) - (d[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1])
    p = at[on]
    s0 = ((b[:, 0] - p[:, 0]) * (d[:, 1] - p[:, 1]) - (d[:, 0] - p[:, 0]) * (b[:, 1] - p[:, 1])) / area
    s1 = ((d[:, 0] - p[:, 0]) * (a[:, 1] - p[:, 1]) - (a[:, 0] - p[:, 0]) * (d[:, 1] - p[:, 1])) / area
    uv = np.einsum('nk,nkd->nd', np.stack([s0, s1, 1.0 - s0 - s1], 1), UV[who[on]])
    seen = Seen(piece, ink)
    e, g = UV[:, 1] - UV[:, 0], UV[:, 2] - UV[:, 0]
    there = np.sqrt(np.abs(e[:, 0] * g[:, 1] - e[:, 1] * g[:, 0]).sum() / np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1).sum())
    rgb = np.zeros((h * w, 3), np.float32)
    rgb[on] = seen(uv, np.full(len(uv), there * seen.halves[0].shape[1] / tall))
    return rgb.reshape(h, w, 3), on.reshape(h, w)


class Matter:
    """A piece of an original as it is seen on its body: `ok` its colours (Oklab), `on` where there is any of it, `lie` which way its hair or its scales run in
    the picture (degrees: 0 to the right, 90 up)."""

    def __init__(self, rgb, on, lie):
        near = tuple(distance_transform_edt(~on, return_distances=False, return_indices=True))
        self.ok, self.on, self.lie = lab(rgb)[near], on, np.radians(lie)
        self.clear = distance_transform_edt(np.pad(on, 1))[1:-1, 1:-1]  # texels to where it ends

    def evened(self, share, wide):
        """The piece with so much of what is lighter, darker or of another hue in it over more than `wide` texels taken out."""
        low = np.stack([gaussian_filter(self.ok[..., k], wide, mode='nearest') for k in range(3)], -1)
        return self.ok - share * (low - self.ok[self.on].mean(0))


def matter(piece, view, box, lie=0.0, tall=TALL):
    """That matter, `tall` texels to the height of the body it is taken from; kept once it is made, and made again when its body, its picture or that picture's
    mend is another (wear_retouch.py is what a mend is said in)."""
    whose, mend = wear_retouch.source_of(piece), wear_retouch.MENDED.get(piece)
    originals.body(whose)
    of = [os.stat(f) for f in (originals.path(whose, 'body.npz'), originals.picture(whose))]
    mark = hashlib.sha1(repr((piece, view, tuple(box), tall, [(s.st_size, s.st_mtime_ns) for s in of])).encode())
    for said in (mend.__code__.co_filename, wear_retouch.__file__) if mend else ():
        with open(said, 'rb') as f:
            mark.update(f.read())
    path = os.path.join(KEPT, f'{piece}_{mark.hexdigest()[:12]}.npz')
    if not os.path.exists(path):
        os.makedirs(KEPT, exist_ok=True)
        rgb, on = _looked(piece, view, box, tall)
        np.savez(path, rgb=rgb, on=on)
    d = np.load(path)
    return Matter(d['rgb'], d['on'], lie)


def _apart(points, least, rng, some=60000):
    """As few of the points as leave none of them farther than `least` from one that is taken."""
    pick = rng.permutation(len(points))[:some]
    tree, left, taken = cKDTree(points[pick]), np.ones(len(pick), bool), []
    for i in range(len(pick)):
        if left[i]:
            taken.append(pick[i])
            left[tree.query_ball_point(points[pick[i]], least)] = False
    return np.array(taken)


def _grained(surf, kind, size, ink=None):
    """A kind of matter as fine as the page can show it where the body it is from is laid `size` metres high; and its texels to the metre."""
    page = surf.stretch()['texels_per_metre']
    tall = int(np.ceil(min(TALL, 1.2 * page * size) / 50.0)) * 50
    if ink is not None:
        return Matter(*_looked(*kind[:3], tall, ink), *kind[3:]), tall / size
    return matter(*kind, tall=tall), tall / size


def laid(surf, kind, size, way, seed=0, on=None, wide=None, even=0.7, crisp=0.35, ink=None):
    """A kind of matter laid over a body (paint_surface.Surface) in laps, as large as it is where the body it is from stands `size` metres high: display
    colours, 0..1, one to each texel of the page (or of the part of it that is `on`: the rest is black). `way`: which way the hair runs, one direction for the
    whole body or a function of the places and their normals. `wide`: how far, in metres, one lap reaches from its middle; `even`: how much of what the piece has of light and dark patches wider than a lap
    is taken out, so that no patchwork shows; `crisp`: how much the higher of two laps lies over the lower where they meet, against a mere mix. `ink`: the
    picture the piece is taken from, where that is not the one its body wears."""
    what, per = _grained(surf, kind, size, ink)
    rng, on = np.random.default_rng(seed), surf.mask if on is None else on & surf.mask
    p, n = surf.pos[on].astype(np.float32), surf.nrm[on].astype(np.float32)
    h, w = what.on.shape
    wide = wide or 0.22 * min(h, w) / per
    ok = what.evened(even, wide * per)
    high = ok[..., 0] - gaussian_filter(ok[..., 0], max(wide * per * 0.12, 1.0), mode='nearest')
    high /= max(float(high[what.on].std()), 1e-6)
    of = np.concatenate([p / wide, n * FACING], 1)
    mid = _apart(of, 1.0, rng)
    d = np.asarray(way(p[mid], n[mid]) if callable(way) else np.broadcast_to(np.asarray(way, np.float32), (len(mid), 3)), np.float32)
    N = n[mid]
    t = d - (d * N).sum(1, keepdims=True) * N
    flat = np.linalg.norm(t, axis=1) < 0.05 * np.maximum(np.linalg.norm(d, axis=1), 1e-9)
    t[flat] = np.cross(N[flat], np.array([0.6, 0.0, 0.8], np.float32))  # (where it would run straight out of the skin, any way will do)
    t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9)
    b = np.cross(N, t) * rng.choice([-1.0, 1.0], len(mid))[:, None]  # (every other lap is the piece's mirror image)
    room = np.argwhere(what.clear >= min(2.0 * wide * per, 0.98 * what.clear.max()))
    middle = room[rng.integers(0, len(room), len(mid))].astype(np.float32)  # (row, column)
    along, up = np.array([-np.sin(what.lie), np.cos(what.lie)]), np.array([-np.cos(what.lie), -np.sin(what.lie)])  # (rows run down)
    tree, out = cKDTree(of[mid]), np.zeros((len(p), 3), np.float32)
    for i in range(0, len(p), AT_ONCE):
        some = slice(i, i + AT_ONCE)
        far, who = tree.query(of[some], k=min(LAPS + 1, len(mid)), workers=-1)
        far, who = far.reshape(len(far), -1), who.reshape(len(who), -1)
        last = far[:, -1:] if far.shape[1] > LAPS else far.max(1, keepdims=True) * 1.5 + 1e-6
        share = np.clip(1.0 - far / np.maximum(last, 1e-9), 0.0, 1.0)[:, :LAPS]
        ink, top = np.zeros((*share.shape, 3), np.float32), np.zeros(share.shape, np.float32)
        for k in range(share.shape[1]):
            m = who[:, k]
            off = p[some] - p[mid][m]
            on_it = off - (off * N[m]).sum(1, keepdims=True) * N[m]
            grown = np.minimum(np.linalg.norm(off, axis=1) / np.maximum(np.linalg.norm(on_it, axis=1), 1e-9), 1.6)  # (over a bend the skin is as long as it is, not as it looks)
            at = middle[m] + per * grown[:, None] * ((on_it * t[m]).sum(1)[:, None] * along + (on_it * b[m]).sum(1)[:, None] * up)
            ink[:, k] = np.stack([map_coordinates(ok[..., c], at.T, order=1, mode='reflect') for c in range(3)], -1)
            top[:, k] = map_coordinates(high, at.T, order=1, mode='reflect')
        stand = share + crisp * np.clip(top, -2.0, 2.0) * np.minimum(share, 0.25)
        stand = np.where(share > 0, stand, -np.inf)
        weigh = np.maximum(stand - (stand.max(1, keepdims=True) - 0.12), 0.0)
        out[some] = np.einsum('nk,nkc->nc', weigh / np.maximum(weigh.sum(1, keepdims=True), 1e-9), ink)
    page = np.zeros((*on.shape, 3), np.float32)
    page[on] = shown(out) / 255.0
    return page


def thrown(surf, kind, size, middle, across, up, spot=(0.5, 0.5)):
    """A piece laid on once, flat, as a slide is thrown on a wall: its place `spot` (shares of it, right and up) falls on the point `middle` of the body, its right
    runs along `across` and its top along `up`. Display colours, 0..1, and where any of it falls on what faces it."""
    what, per = _grained(surf, kind, size)
    across, up = (np.asarray(v, float) / np.linalg.norm(v) for v in (across, up))
    h, w = what.on.shape
    off = surf.pos - np.asarray(middle, float)
    x, y = spot[0] * w + per * (off @ across), (1.0 - spot[1]) * h - per * (off @ up)
    on = surf.mask & (x > 1) & (x < w - 2) & (y > 1) & (y < h - 2) & (surf.nrm @ np.cross(across, up) > 0.05)
    at = np.stack([y[on], x[on]])
    on[on] = map_coordinates(what.on.astype(np.float32), at, order=1) > 0.5
    at = np.stack([y[on], x[on]])
    page = np.zeros((*on.shape, 3), np.float32)
    page[on] = shown(np.stack([map_coordinates(what.ok[..., c], at, order=1) for c in range(3)], -1)) / 255.0
    return page, on


def shells(surf):
    """How many triangles the shell has that each texel lies on: a fang or a claw set in by hand is one of a few."""
    pos, tris = surf.lod['pos'], surf.lod['tris']
    _, one = np.unique(np.round(pos * 1e5).astype(np.int64), axis=0, return_inverse=True)
    t = one.reshape(-1)[tris]
    links = coo_matrix((np.ones(2 * len(t)), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), shape=(one.max() + 1,) * 2)
    of = connected_components(links, directed=False)[1][t[:, 0]]
    return np.where(surf.mask, np.bincount(of)[of][surf.tri], 0)


def toned(rgb, on, colour, contrast=1.0, hues=1.0, of=None):
    """The display colours, 0..1, that are `on` a part of the page, brought to `colour` (0..1) in the mean (over `of`, if less of it is to say what the mean is):
    the light and dark about it `contrast` times what they were, and what differs in hue about it `hues` times."""
    ok = lab(np.asarray(rgb)[on] * 255.0)
    mean = (ok if of is None else ok[of[on]]).mean(0)
    to = lab(np.asarray(colour, np.float32)[None] * 255.0)[0]
    out = np.zeros(np.shape(rgb), np.float32)
    out[on] = shown((to + (ok - mean) * np.array([contrast, hues, hues], np.float32)).astype(np.float32)) / 255.0
    return out


if __name__ == '__main__':
    out, piece, view, box = sys.argv[1:5]
    d = matter(piece, float(view), tuple(float(v) for v in box.split(',')))
    Image.fromarray(np.where(d.on[..., None], shown(d.ok), 58).astype(np.uint8)).save(out)
    print(piece, d.on.shape[::-1], f'{100 * d.on.mean():.0f} % of it is body')
