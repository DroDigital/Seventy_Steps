"""
The star-spawn's flesh made one skin (docs/creature_models/star_spawn.md, "Built"): the body Tripo AI made, its own arms cut away
(star_spawn_source.py); eight arms laid on their rest lines (star_spawn_arms.py), each round its own curve with the relief of the arm
Tripo AI made alone, unrolled (`relief`: its ridges, its warts, its two rows of suckers); a knot of flesh under the head where they
meet; all joined as distance fields, so that an arm grows out of the body with no seam. The eyes' balls are taken out of their lids
(pieces of their own: star_spawn_body.py). What the skin weights and the page need of a point is asked here: which arm it lies on, how
far along it and how far round (`on_arm`), and how far it is from the body's own skin (`off_body`). Metres, left +x, ahead +z.
"""

from __future__ import annotations

from functools import partial

import numpy as np

import one_skin
import sdf
import star_spawn_arms as arms
import star_spawn_source as source
import tripo_field
from region_skin import segment, smooth

SHAPE = 'v11'  # (bumped when the making changes: the kept body is made again)
GROWN = 3.80  # how high the download is grown: let down on its arms it is carried under 3.3 m, and rears to 4.18
MIDDLE = 0.0125  # its middle across, in its own size
VOXEL = 0.026

EYES = {'L': ((0.1009, 0.7127, 0.1818), 0.0458), 'R': ((-0.0651, 0.7042, 0.1945), 0.0396)}  # each ball in the download: centre, radius
BALL = 0.210  # metres: the balls it is given, its lids and brow drawn out about them (it was made with smaller ones, not of a size)
BAG = ((0.0125, 0.72, -0.12), (0.0, 0.301, -0.954), 0.30)  # the mantle as made, a globe: its middle, the way it is drawn out behind, by how much
RIDGES, RIDGE = 9, 0.021  # the long folds round it, and how high they stand (its own size)
HANGS = (0.125, 0.26, 0.045, 0.019)  # and hung: how far its end sinks, how much wider it is low down than at its top, how far it lolls to its right, its lumps
KNOT = ((0.0, 1.50, 0.16), (0.60, 0.34, 0.58))  # the flesh the arms grow from, under the head
CHIN = ((0.0, 1.77, 0.66), (0.42, 0.24, 0.32))  # and what the feelers hang from, before it: the hollow under its face filled
WEB, JOIN = 0.10, 0.17  # how softly an arm melts into its neighbour and into the body
UNDER = np.radians(76.0)  # where the middle of the suckered side lies round the arm Tripo made
PATTERN = (0.06, 0.62)  # the stretch of that arm whose relief is clean (its tip is another thing's)
REPEAT = 11.3  # that stretch's length in the arm's own girths

_MADE = {}


def grown(q):
    """A point of the download (feet at 0, 1 high) where the model has it."""
    return (np.asarray(q, float) - [MIDDLE, 0.0, 0.0]) * GROWN


def own(p):
    """And back: the model's point in the download's size."""
    return np.asarray(p, float) / GROWN + [MIDDLE, 0.0, 0.0]


def eye(s):
    """An eye's centre."""
    return grown(EYES[s][0])


def made():
    """The download, grown and set on the middle, its mantle drawn out behind and folded, its eyes opened wider (`_drawn`)."""
    if 'body' not in _MADE:
        b = source.made(1.0)
        b.P = grown(_drawn(b.P, b.T))
        b.k = b.k * GROWN
        _MADE['body'] = b
    return _MADE['body']


def _hang(q):
    """How far each point of the mantle, drawn out, is moved as it hangs: a sack and not a ball, its end sunk, heavy below, lolling over."""
    d = q - BAG[0]
    a = d @ np.array(BAG[1])
    on = smooth(-0.06, 0.26, a)
    sink, pear, loll, lump = HANGS
    low = np.clip(-d[:, 1] / 0.30, -1.0, 1.0)
    out = np.zeros_like(q)
    out[:, 0] = on * (pear * low * d[:, 0] - loll * smooth(0.0, 0.42, a))
    out[:, 1] = -sink * on * smooth(0.02, 0.46, a)
    out[:, 2] = -0.35 * pear * on * np.maximum(low, 0.0) * 0.30
    swell = np.sin(9.0 * d[:, 0] + 1.1) * np.sin(8.0 * d[:, 1] - 0.6) + 0.7 * np.sin(13.0 * d[:, 0] - 7.0 * d[:, 1] + 2.0) * np.sin(11.0 * a)
    return out + (on * lump * swell)[:, None] * d / np.maximum(np.linalg.norm(d, axis=1), 1e-6)[:, None]


def _unhung(q):
    """Where a point of the hung mantle was before it hung (`_hang` undone, by rounds)."""
    q = np.asarray(q, float).reshape(-1, 3)
    p = q.copy()
    for _ in range(8):
        p = q - _hang(p)
    return p


def globe(q):
    """A point's distance from the mantle's middle as it was made: a globe again."""
    d = _unhung(q) - BAG[0]
    a = d @ np.array(BAG[1])
    return np.linalg.norm(d - np.outer(np.where(a > 0.0, a - a / (1.0 + BAG[2]), 0.0), BAG[1]), axis=1)


def folds(q):
    """The mantle's long ridges (1 on a crest, 0 in a furrow), running from the brow to the end of the bag and wandering as they go."""
    return _folds(_unhung(q))


def _folds(q):
    d = q - BAG[0]
    a = d @ np.array(BAG[1])
    up = np.cross([1.0, 0.0, 0.0], BAG[1])
    turn = np.arctan2(d[:, 0], d @ up)
    wave = turn * RIDGES / 2 + 0.9 * np.sin(9.0 * a + 2.0 * np.sin(turn * 2)) + 0.5 * np.sin(21.0 * a + 3.0 * turn)
    return (1.0 - np.abs(np.sin(wave)) ** 0.7) * (0.78 + 0.22 * np.sin(2.0 * turn + 1.3))  # (no two stand alike)


def _drawn(P, T):
    from mesh_ops import normals
    q = P.copy()
    d = q - BAG[0]
    a = d @ np.array(BAG[1])
    q += np.outer(np.maximum(a, 0.0) * BAG[2], BAG[1])
    aside = np.linalg.norm(d - np.outer(a, BAG[1]), axis=1)
    on = smooth(0.0, 0.10, a) * smooth(0.36, 0.30, np.linalg.norm(d, axis=1)) * smooth(0.05, 0.22, aside)  # (they die out before the end of the bag)
    q += normals(q, T) * (on * RIDGE * (_folds(q) - 0.36))[:, None]
    q += _hang(q)
    for c, r in EYES.values():
        d = q - c
        far = np.linalg.norm(d, axis=1)
        q = c + d * (1.0 + (BALL / GROWN / r - 1.0) * smooth(3.4 * r, 1.4 * r, far))[:, None]
    return q


# --- the arm made alone, unrolled, and the arms on their rest lines ---

def _tube():
    from tube_dress import Tube
    return Tube('star_spawn_arm', 0.185, light=30000, cut=0.14, root=np.array([0, 0.1, -0.5]))


RELIEF = one_skin.Relief(source.ID, ('v3', UNDER), _tube, UNDER, PATTERN, REPEAT)  # its ridges, its warts, its two rows of suckers (the page has them: they are finer than the mesh)


def _deep(t):
    """How much of the relief an arm keeps: less of it toward the tip, where it would be finer than the mesh."""
    return 0.85 * smooth(1.0, 0.75, t)


def limbs():
    """The eight arms at rest (one_skin.Limbs)."""
    if 'limbs' not in _MADE:
        _MADE['limbs'] = one_skin.Limbs([one_skin.Limb(a, arms.rest(a), arms.kind(a)['length'], partial(arms.girth, a), RELIEF, _deep) for a in arms.NAMES])
    return _MADE['limbs']


def on_arm(points, k=None):
    """(arm, t in bones, how far outside its skin, girth, turns round from its back, girths along) for each point."""
    return limbs().on(points, k)


# --- the body made one ---

def _trunk():
    """The download closed, its arms and its own eyes cut away: the points of its skin and their normals, triangles."""
    return one_skin.kept(source.ID, 'trunk', (SHAPE, GROWN, VOXEL, BALL, BAG, HANGS, RIDGES, RIDGE, KNOT, CHIN), _cut)


def _cut():
    from scipy.ndimage import binary_fill_holes
    from mesh_ops import normals
    Q, _, N = tripo_field.closed(*made().welded(), VOXEL * 0.6)
    v = VOXEL
    lo = np.array([-1.30, 0.95, -1.95])
    n = tuple(np.ceil((np.array([1.30, 4.05, 1.25]) - lo) / v).astype(int))
    g = tripo_field.grid(lo, n, v)
    f = one_skin.signed(Q, N, g, 0.10)
    solid = binary_fill_holes(np.pad((f < 0).reshape(n), 1))[1:-1, 1:-1, 1:-1].ravel()
    f = np.where(solid & (f > 0), -0.10, f)
    for line, r in source.tubes():
        line, r = grown(line), r * GROWN
        box = ((g > line.min(0) - r - 0.12) & (g < line.max(0) + r + 0.12)).all(1)
        d = np.min([segment(g[box], a, b) for a, b in zip(line[:-1], line[1:])], 0) - r
        f[box] = -sdf.smin(-f[box], d, 0.08)
    for c, h in (KNOT, CHIN):
        f = sdf.smin(f, (np.linalg.norm((g - c) / np.array(h), axis=1) - 1.0) * min(h), 0.14)
    P, F = sdf.surface_nets(f.astype(np.float32).reshape(n), lo, v)
    P, F = tripo_field.largest(P, F)
    T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
    return [P, normals(P, T), T]


def off_body(points, far=0.9):
    """How far each point is outside the body's own skin (its arms not counted), negative inside."""
    P, N, _ = _trunk()
    return one_skin.signed(P, N, np.asarray(points, float), far)


def shaped():
    """The whole skin: points and quads."""
    if 'skin' not in _MADE:
        key = (SHAPE, GROWN, VOXEL, KNOT, CHIN, WEB, JOIN, BALL, BAG, HANGS, RIDGES, RIDGE, EASE, STOP, tuple(np.round(np.concatenate([arms.rest(a) for a in arms.NAMES]), 4).ravel()),
               tuple(tuple(k['girth']) + (k['taper'],) for k in arms.KIND.values()))
        _MADE['skin'] = one_skin.kept(source.ID, 'skin', key, _joined)
    return _MADE['skin']


def _ahead(s):
    """The way an eye faces out of the head, level."""
    out = np.array([eye(s)[0], 0.0, 0.42])
    return out / np.linalg.norm(out)


def _joined():
    from scipy.ndimage import binary_fill_holes
    v = VOXEL
    ends = np.concatenate([arms.rest(a) for a in arms.NAMES])
    P, N, _ = _trunk()
    lo = np.minimum(ends.min(0) - 0.45, P.min(0) - 0.15)
    hi = np.maximum(ends.max(0) + 0.45, P.max(0) + 0.15)
    lo[1] = -0.10
    n = np.ceil((hi - lo) / v).astype(int) + 1
    tubes = np.full(tuple(n), 0.5, np.float32)
    for k, a in enumerate(arms.NAMES):  # the arms, each on the grid about it
        j = arms.rest(a)
        r = arms.kind(a)['girth'][0] * 1.35 + WEB
        i0 = np.clip(np.floor((j.min(0) - r - lo) / v).astype(int), 0, n - 1)
        i1 = np.clip(np.ceil((j.max(0) + r - lo) / v).astype(int) + 1, 1, n)
        q = tripo_field.grid(lo + v * i0, i1 - i0, v)
        d = on_arm(q, k)[:, 2].astype(np.float32).reshape(tuple(i1 - i0))
        box = tubes[i0[0]:i1[0], i0[1]:i1[1], i0[2]:i1[2]]
        box[...] = sdf.smin(box, d, WEB)
    i0 = np.clip(np.floor((P.min(0) - 0.35 - lo) / v).astype(int), 0, n - 1)
    i1 = np.clip(np.ceil((P.max(0) + 0.35 - lo) / v).astype(int) + 1, 1, n)
    q = tripo_field.grid(lo + v * i0, i1 - i0, v)
    m = tuple(i1 - i0)
    f = one_skin.signed(P, N, q, 0.25).reshape(m)
    solid = binary_fill_holes(np.pad(f < 0, 1))[1:-1, 1:-1, 1:-1]
    f = np.where(solid & (f > 0), -0.25, f).astype(np.float32)
    whole = tubes.copy()
    box = whole[i0[0]:i1[0], i0[1]:i1[1], i0[2]:i1[2]]
    box[...] = sdf.smin(box, f, JOIN)
    for s in 'LR':  # (the sockets Tripo left run back into the head and meet there: flesh behind each ball)
        back = np.linalg.norm(q - (eye(s) - 0.10 * _ahead(s)), axis=1) - (BALL + 0.05)
        box[...] = sdf.smin(box, back.reshape(m).astype(np.float32), 0.03)
    box[...] = one_skin.stopped(box, VOXEL, STOP)
    for s in 'LR':  # the balls taken out of their lids
        c, r = eye(s), BALL
        near = (np.linalg.norm(q - c, axis=1) - (r + 0.012)).reshape(m).astype(np.float32)
        box[...] = -sdf.smin(-box, near, 0.01)
    pts, quads = tripo_field.largest(*sdf.surface_nets(one_skin.unpinched(whole), lo, v))
    return [_eased(pts, quads), quads]


STOP = 3  # voxels: a gap narrower than twice this between two folds is flesh
EASE = (45, 0.25)  # rounds of easing, and the metres about an eye that keep their edges


def _eased(P, F):
    """The skin with what is finer than its mesh will be eased out of it, the lids left sharp."""
    rounds, keep = EASE
    near = np.min([np.linalg.norm(P - eye(s), axis=1) for s in 'LR'], 0)
    return one_skin.eased(P, F, rounds, smooth(keep, keep + 0.25, near))
