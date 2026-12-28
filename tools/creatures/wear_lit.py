"""
What is lit of itself on a body that wears its generator's pictures (tools/creatures/wear.py). The page a creature was shipped with says where anything is,
and its own painter (creatures/<id>_paint.py) paints it again at the sheet's grain. A mark (an eye, however faint) and all that is brightly lit (a flame, a
sign) is laid over the original in the painter's own colour, with the dark in its midst; what else is faintly lit (a pale face, a phosphorescent hide) keeps
the original's colours and is lit by a small map of its own (wear_sheet.py, `Sheet.glow`).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import binary_fill_holes, label, maximum_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import ConvexHull, QhullError, cKDTree

import wear_paint
from paint_surface import Surface
from wear_anew import raster

FAINT = (0.35, 0.60)  # how brightly a place that is no mark must be lit of itself to take its painter's colour: under the first it keeps the original's
EYE = 0.14  # of a creature's height: what is lit and larger than that is no mark, and what lies in the midst of it is no pupil
NEAR = 0.006  # of its height: lit places nearer one another than this are one mark


class Marks:
    """The marks on a shipped page as they lie on the body, each as the outline of what is lit seen from before it: a ring about a pupil holds its pupil,
    whichever islands of an unwrap the two are cut into."""

    def __init__(self, meta, blob, lod, skin, height):
        self.marks = []
        glow = wear_paint.glow_of(meta, blob, skin)
        if glow is None or not glow.any():
            return
        surf = Surface(lod, len(glow))
        for least in (5, FAINT[0] * 255):  # (an eye in a hide that is lit itself is told by its own light)
            on = surf.mask & (glow > least)
            if on.any():
                self._told(surf.pos[on], surf.nrm[on], height)

    def _told(self, P, N, height):
        pairs = cKDTree(P).query_pairs(NEAR * height, output_type='ndarray')
        _, of = connected_components(coo_matrix((np.ones(len(pairs)), pairs.T), (len(P), len(P))), directed=False)
        order = np.argsort(of, kind='stable')
        for some in np.split(order, np.flatnonzero(np.diff(of[order])) + 1):
            p, n = P[some], N[some].mean(0)
            wide = float(np.ptp(p, 0).max())
            if len(p) < 6 or wide > EYE * height or np.linalg.norm(n) < 0.3:
                continue
            n = n / np.linalg.norm(n)
            a = np.cross(n, [0.0, 1.0, 0.0] if abs(n[1]) < 0.9 else [1.0, 0.0, 0.0])
            a /= np.linalg.norm(a)
            across = np.stack([a, np.cross(n, a)], 1)
            mid = p.mean(0)
            try:
                self.marks.append((mid, n, across, ConvexHull((p - mid) @ across).equations, wide))
            except QhullError:  # (a line of texels: nothing lies within it)
                pass

    def within(self, points, ways):
        """Whether each place, facing the way it does, lies in the midst of a mark."""
        out = np.zeros(len(points), bool)
        for mid, n, across, sides, wide in self.marks:
            some = np.flatnonzero(~out & (np.abs(points - mid) < wide).all(1))
            q = points[some] - mid
            in_ = (np.abs(q @ n) < 0.6 * wide) & (ways[some] @ n > 0.15) & (((q @ across) @ sides[:, :2].T + sides[:, 2]) <= 1e-4 * wide).all(1)
            out[some[in_]] = True
        return out


def whole_marks(shows):
    """Lit marks with the small holes in them (a pupil, the dark in a rune's loop), which are the mark's too: none is larger than what is lit about it."""
    holes, count = label(binary_fill_holes(shows) & ~shows)
    if not count:
        return shows
    lit, _ = label(shows, np.ones((3, 3)))
    about = np.bincount(lit.ravel())
    about[0] = 0
    ring = maximum_filter(lit, 3)
    size, near = np.bincount(holes.ravel()), np.zeros(count + 1, int)
    np.maximum.at(near, holes.ravel(), about[ring.ravel()])
    small = size <= near
    small[0] = False
    return shows | small[holes]


def _midst(marks, pos, nrm, at, size):
    """The texels of a patch of `size` (w, h) that lie in the midst of a mark: `at` (T, 3, 2) its triangles in its own texels, `pos`, `nrm` their corners."""
    tri, share = raster(at, size)
    on = tri >= 0
    out = np.zeros(on.shape, bool)
    p, n = (np.einsum('nk,nkd->nd', share[on].astype(float), v[tri[on]]) for v in (pos, nrm))
    out[on] = marks.within(p, n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9))
    return out


def alight(mod, sk, meta, blob, lods, worn, places, sheet, skins, height):
    """The patches and the maps of what is lit of itself on the generator's part of the body, laid on `sheet`."""
    w, l = worn[0], lods[0]
    for skin in skins:
        marks = Marks(meta, blob, l, skin, height)
        mid = l['pos'][l['tris']].mean(1)
        way = np.cross(l['pos'][l['tris'][:, 1]] - l['pos'][l['tris'][:, 0]], l['pos'][l['tris'][:, 2]] - l['pos'][l['tris'][:, 0]])
        asked = wear_paint.lit(meta, blob, l, skin) | marks.within(mid, way / np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-12))
        some = np.flatnonzero(asked[w.tri] & (w.source >= 0))
        if not len(some):
            continue
        share = w.share[some]
        of = l['tris'][w.tri[some]]
        heavy = share.argmax(2)  # (a corner between others takes the bones of the one it is nearest)
        nearest = np.take_along_axis(of, heavy, 1)
        corners = {'pos': w.pos[some], 'nrm': w.nrm[some], 'ao': np.einsum('tcv,tv->tc', share, l['ao'][of]), 'was': w.old[some], **{k: l[k][nearest] for k in ('bi', 'bw', 'part')}}
        patches, inks, on = wear_paint.painted(mod, sk, l, corners, places[0][some], sheet.size, [skin])
        under, only = sheet.composed(skin), ({'skins': [skin]} if len(skins) > 1 else {})
        faint = np.zeros((sheet.size[1], sheet.size[0]), np.uint8)
        for k, ((x, y, pw, ph), ink) in enumerate(zip(patches, inks)):
            lit = ink[skin][..., 3]
            here = faint[y:y + ph, x:x + pw]
            np.maximum(here, np.minimum(lit, int(FAINT[0] * 255)), out=here)
            bright, mine, eyes = lit > FAINT[0] * 255, on == k, np.zeros(lit.shape, bool)
            if marks.marks and mine.any():
                eyes = _midst(marks, w.pos[some][mine], w.nrm[some][mine], places[0][some][mine] - [x, y], (pw, ph))
            shows = whole_marks(bright) | eyes
            for bx, by, bw, bh in wear_paint.boxes(shows, 2) if shows.any() else []:
                box = (slice(by, by + bh), slice(bx, bx + bw))
                there = under[y + by:y + by + bh, x + bx:x + bx + bw]
                own = ink[skin][box]
                pull = np.clip((own[..., 3:] / 255.0 - FAINT[0]) / (FAINT[1] - FAINT[0]), 0.0, 1.0)
                pull = np.where((eyes | (shows & ~bright))[box][..., None], 1.0, pull)  # (an eye is the painter's, and its pupil)
                laid = np.concatenate([np.round(there[..., :3] * (1.0 - pull) + own[..., :3] * pull).astype(np.uint8), own[..., 3:]], -1)
                sheet.patches.append({'at': [x + bx, y + by], 'rgba': np.where(shows[box][..., None], laid, there), **only})
        sheet.glow(faint, only)
