"""
What is lit of itself on a body that wears its generator's pictures (tools/creatures/wear.py). The page a creature was shipped with says where anything is,
and its own painter (creatures/<id>_paint.py) paints it again at the sheet's grain. A mark (an eye, however faint) and all that is brightly lit (a flame, a
sign) is laid over the original in the painter's own colour, with the dark in its midst; what else is faintly lit (a pale face, a phosphorescent hide) keeps
the original's colours and is lit by a small map of its own (wear_sheet.py, `Sheet.glow`). An eye that is not lit is the original's, unless the generator
left it blank.

What a creature's `<id>_wear.py` may say of it, each for a skin, a ball being (a middle, how far from it) in metres on the model:
`EYES`: the balls its painter draws, lit or not (the generator left them blank);
`DROPPED`: the balls in which nothing its painter lit is laid, or `...` for all of the body: its marks lay beside the eyes the generator has made;
`LIT`: how far the generator's own picture is lit of itself, a function of its colours (n, 3; 0..1), of where each lies and of the way it faces: eyes that
are good as they are, and only have to be found in the dark; a crown "that glowed with inherent light". The colours stay the picture's.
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
from wear_sheet import GLOW, boxes, parted, shrunk

FAINT = (0.35, 0.60)  # how brightly a place that is no mark must be lit of itself to take its painter's colour: under the first it keeps the original's
EYE = 0.14  # of a creature's height: what is lit and larger than that is no mark, and what lies in the midst of it is no pupil
NEAR = 0.006  # of its height: lit places nearer one another than this are one mark
ANEW = 512  # texels a side, at the least, of a page painted anew to see where its marks are


class Marks:
    """The marks on a shipped page as they lie on the body, each as the outline of what is lit seen from before it: a ring about a pupil holds its pupil,
    whichever islands of an unwrap the two are cut into. `glow`: how far each texel of the page is lit; `balls`: the eyes its painter draws besides."""

    def __init__(self, glow, lod, height, balls=(), dropped=()):
        self.marks, self.balls, self.dropped = [], [(np.asarray(c, float), r) for c, r in balls], dropped
        if glow is None or not glow.any():
            return
        surf = Surface(lod, len(glow))
        for least in (5, FAINT[0] * 255):  # (an eye in a hide that is lit itself is told by its own light)
            on = surf.mask & (glow > least)
            on[on] = ~in_balls(self.dropped, surf.pos[on])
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
        return out | in_balls(self.balls, points)


def in_balls(balls, points):
    """Whether each place lies in one of the balls ((middle, how far from it) each, or `...` for everywhere)."""
    if balls is ...:
        return np.ones(len(points), bool)
    out = np.zeros(len(points), bool)
    for c, r in balls:
        out |= ((points - np.asarray(c, float)) ** 2).sum(1) < r * r
    return out


def eyeballs(balls, lit, lids=True):
    """What `LIT` says of eyes that are good as the generator made them: each of the balls (a middle, how far from it) lit so far, and to nothing over the last
    third of it. `lids`: if not, what is as red as flesh is left dark: the ball and its iris are lit, and not the lids that lie on them."""
    def told(rgb, pos, way):
        out = np.zeros(len(pos))
        for c, r in balls:
            out = np.maximum(out, np.clip((1.0 - np.linalg.norm(pos - np.asarray(c, float), axis=1) / r) * 3.0, 0.0, 1.0))
        if not lids:
            out *= np.clip((0.30 - (rgb[:, 0] - rgb[:, 2]) / (rgb.mean(1) + 0.05)) / 0.08, 0.0, 1.0)
        return lit * out
    return told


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


def _lying(pos, nrm, at, size):
    """Which texels of a patch of `size` (w, h) lie on a triangle, and for each of those where it is and which way it faces: `at` (T, 3, 2) the triangles in
    its own texels, `pos`, `nrm` their corners."""
    tri, share = raster(at, size)
    on = tri >= 0
    p, n = (np.einsum('nk,nkd->nd', share[on].astype(float), v[tri[on]]) for v in (pos, nrm))
    return on, p, n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def _own(told, w, at, sheet, skin):
    """How far the texels of the whole sheet are lit where the generator's own picture is lit of itself (`LIT`), bytes: told for each cell of the map that keeps it."""
    small, mine = shrunk(sheet.composed(skin), GLOW)[..., :3] / 255.0, np.flatnonzero(w.source >= 0)
    on, p, n = _lying(w.pos[mine], w.nrm[mine], at[mine] / GLOW, (small.shape[1], small.shape[0]))
    lit = np.zeros(on.shape, np.uint8)
    lit[on] = np.round(np.clip(told(small[on], p, n), 0.0, 1.0) * 255)
    out = np.zeros((sheet.size[1], sheet.size[0]), np.uint8)
    whole = lit.repeat(GLOW, 0).repeat(GLOW, 1)
    out[:whole.shape[0], :whole.shape[1]] = whole[:out.shape[0], :out.shape[1]]
    return out


def alight(mod, sk, meta, blob, lods, worn, places, sheet, skins, height, says=None, moved=False):
    """The patches and the maps of what is lit of itself on the generator's part of the body, laid on `sheet`. `moved`: its eyes are not where its page has them."""
    w, l = worn[0], lods[0]
    for skin in skins:
        told, dropped = getattr(says, 'LIT', {}).get(skin), getattr(says, 'DROPPED', {}).get(skin, ())
        faint, only = np.zeros((sheet.size[1], sheet.size[0]), np.uint8), ({'skins': [skin]} if len(skins) > 1 else {})
        if told:
            faint = _own(told, w, places[0], sheet, skin)
        glow = wear_paint.glow_of(meta, blob, skin)
        if moved and glow is not None:
            glow = wear_paint.glow_anew(mod, sk, l, skin, max(len(glow), ANEW))
        marks = Marks(glow, l, height, getattr(says, 'EYES', {}).get(skin, ()), dropped)
        mid = l['pos'][l['tris']].mean(1)
        way = np.cross(l['pos'][l['tris'][:, 1]] - l['pos'][l['tris'][:, 0]], l['pos'][l['tris'][:, 2]] - l['pos'][l['tris'][:, 0]])
        asked = wear_paint.lit(glow, l) | marks.within(mid, way / np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-12))
        some = np.flatnonzero((asked[w.tri] | in_balls(marks.balls, w.pos.reshape(-1, 3)).reshape(-1, 3).any(1)) & (w.source >= 0))
        some = some[~in_balls(dropped, w.pos[some].mean(1)) | in_balls(marks.balls, w.pos[some].mean(1))]
        if not len(some):
            sheet.glow(faint, only)
            continue
        share = w.share[some]
        of = l['tris'][w.tri[some]]
        heavy = share.argmax(2)  # (a corner between others takes the bones of the one it is nearest)
        nearest = np.take_along_axis(of, heavy, 1)
        corners = {'pos': w.pos[some], 'nrm': w.nrm[some], 'ao': np.einsum('tcv,tv->tc', share, l['ao'][of]), 'was': w.old[some], 'last': w.tri[some] - len(l['tris']),
                   **{k: l[k][nearest] for k in ('bi', 'bw', 'part')}}
        patches, inks, on = wear_paint.painted(mod, sk, l, corners, places[0][some], sheet.size, [skin])
        under = sheet.composed(skin)
        for k, ((x, y, pw, ph), ink) in enumerate(zip(patches, inks)):
            lit, mine, eyes = ink[skin][..., 3], on == k, np.zeros((ph, pw), bool)
            if (marks.marks or marks.balls or dropped) and mine.any():
                on_it, p, n = _lying(w.pos[some][mine], w.nrm[some][mine], places[0][some][mine] - [x, y], (pw, ph))
                gone = np.zeros((ph, pw), bool)
                gone[on_it] = in_balls(dropped, p) & ~in_balls(marks.balls, p)
                eyes[on_it] = marks.within(p, n)
                lit, eyes = np.where(gone, 0, lit), eyes & ~gone
            here, bright = faint[y:y + ph, x:x + pw], lit > FAINT[0] * 255
            np.maximum(here, np.minimum(lit, int(FAINT[0] * 255)), out=here)
            shows = whole_marks(bright) | eyes
            for bx, by, bw, bh in [p for b in boxes(shows, 2) for p in parted(shows, b)] if shows.any() else []:
                box = (slice(by, by + bh), slice(bx, bx + bw))
                there = under[y + by:y + by + bh, x + bx:x + bx + bw]
                own = ink[skin][box]
                pull = np.clip((own[..., 3:] / 255.0 - FAINT[0]) / (FAINT[1] - FAINT[0]), 0.0, 1.0)
                pull = np.where((eyes | (shows & ~bright))[box][..., None], 1.0, pull)  # (an eye is the painter's, and its pupil)
                laid = np.concatenate([np.round(there[..., :3] * (1.0 - pull) + own[..., :3] * pull).astype(np.uint8), own[..., 3:]], -1)
                sheet.patches.append({'at': [x + bx, y + by], 'rgba': np.where(shows[box][..., None], laid, there), **only})
        sheet.glow(faint, only)
