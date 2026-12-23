"""
Ghatanothoa's flesh made one skin (docs/creature_models/ghatanothoa.md, "Built"): the mound Tripo AI made, its own trunk and lumps cut
away (ghatanothoa_source.py) and the hollow they leave filled; the sixteen tentacles of its skirt and its trunk laid on their rest lines
(ghatanothoa_limbs.py), each with the relief of a limb Tripo AI made alone, unrolled; all joined as distance fields (one_skin.py), so that
nothing it has grows out of it with a seam. The three balls are taken out of their lids (pieces of their own: ghatanothoa_body.py).
What the weights, the triangles and the page ask of a point is asked here: `limbs().on` and `off_body`. Left +x, ahead +z; metres.
"""

from __future__ import annotations

from functools import partial

import numpy as np

import ghatanothoa_limbs as parts
import ghatanothoa_source as source
import one_skin
import sdf
import tripo_field
from region_skin import segment, smooth

SHAPE = 'v4'  # (bumped when the making changes: the kept arrays are made again)
VOXEL = 0.11
CHEEK = ((0.05, 3.00, 3.10), (2.60, 2.40, 2.15), 0.13)  # the flesh under the eyes, where its own trunk was: middle, half its size, how deep its folds hang
RIM = (4.70, 0.60, 0.98)  # the roll of flesh it rests on: how far out and up its middle runs, and how thick it is
TUCK = (5.25, 0.62, 2.4)  # below this height (the last) its own fringe is trimmed: how far out it may stand on the floor, and how much farther a metre up
SAGS = (  # the great folds its flesh has slumped into, no two alike: bearing (degrees to its left), the height of its lowest lip, how far round it goes, how much higher it hangs at its ends, how far it stands out, how tall it is
    (92.0, 2.1, 46.0, 1.0, 0.52, 2.7), (66.0, 4.9, 30.0, 0.9, 0.34, 2.0), (124.0, 5.6, 52.0, 1.7, 0.50, 3.0), (166.0, 2.7, 44.0, 0.9, 0.58, 2.8),
    (204.0, 6.4, 50.0, 1.5, 0.46, 2.9), (-104.0, 2.4, 40.0, 1.1, 0.48, 2.6), (-128.0, 5.2, 44.0, 1.3, 0.42, 2.4), (150.0, 8.3, 70.0, 1.1, 0.36, 1.9))
COLLAR = (0.30, 52.0, 0.20)  # the thick skin round each ball: how thick, how far from where the eye looks its edge stands (degrees), and how thick that edge is rolled
WEB, JOIN = 0.30, 0.55  # how softly a limb melts into its neighbour, and into the body
STOP = 2  # voxels: a gap narrower than twice this between two folds is flesh
EASE = 14  # rounds of easing
SOCKET = 0.05  # metres of room round a ball

UNDER = {'root': 2.03, 'trunk': 1.55}  # where the middle of its underside lies round each limb Tripo made (radians)

_MADE = {}


def _alone(name, height, **how):
    from tube_dress import Tube
    return Tube(f'{source.ID}_{name}', height, light=60000, cut=0.02, **how)


ROOT = one_skin.Relief(source.ID, ('root', 1, UNDER['root']), lambda: _alone('root', 0.147, thick_root=True), UNDER['root'], (0.16, 0.86), 13.5, (96, 320))
TRUNK = one_skin.Relief(source.ID, ('trunk', 1, UNDER['trunk']), lambda: _alone('trunk', 0.195), UNDER['trunk'], (0.03, 0.74), 11.0, (96, 320))


def _deep(name, t):
    """How much of its relief a limb keeps: less toward a tentacle's tip, where it would be finer than the mesh."""
    return 0.55 * np.ones_like(t) if name == parts.TRUNK else 0.55 * smooth(1.0, 0.7, t)


def limbs():
    """The skirt and the trunk at rest (one_skin.Limbs)."""
    if 'limbs' not in _MADE:
        _MADE['limbs'] = one_skin.Limbs([one_skin.Limb(a, parts.rest(a), parts.length(a), partial(parts.girth, a), TRUNK if a == parts.TRUNK else ROOT, partial(_deep, a))
                                         for a in (*parts.NAMES, parts.TRUNK)])
    return _MADE['limbs']


# --- the body made one ---

def _box(q, line, room):
    return ((q > line.min(0) - room) & (q < line.max(0) + room)).all(1)


def _mound():
    """The download closed, its own trunk cut away: the points of its skin, their normals, triangles."""
    key = (SHAPE, VOXEL, source.ACROSS, source.AXIS, source.RISES, source.RIM, sorted(source.EYES.items()), sorted(source.BALL.items()), source.CUTS, CHEEK, RIM, TUCK, SAGS, COLLAR)
    return one_skin.kept(source.ID, 'mound', key, _cut)


def _cut():
    from scipy.ndimage import binary_fill_holes
    from mesh_ops import normals
    Q, _, N = tripo_field.closed(*source.made().welded(), VOXEL * 0.6)
    v = VOXEL
    lo, hi = Q.min(0) - 4 * v, Q.max(0) + 4 * v
    n = tuple(np.ceil((hi - lo) / v).astype(int))
    g = tripo_field.grid(lo, n, v)
    f = one_skin.signed(Q, N, g, 0.5)
    solid = binary_fill_holes(np.pad((f < 0).reshape(n), 1))[1:-1, 1:-1, 1:-1].ravel()
    f = np.where(solid & (f > 0), -0.5, f)
    for line, r in source.cuts():
        near = _box(g, line, r + 0.6)
        d = np.min([segment(g[near], a, b) for a, b in zip(line[:-1], line[1:])], 0) - r
        f[near] = -sdf.smin(-f[near], d, 0.35)
    f = -sdf.smin(-f, -_fringe(g), 0.35)
    f = f - _sags(g)
    f = sdf.smin(f, _cheek(g), 0.6)
    f = sdf.smin(f, _rim(g), 0.6)
    for s in source.BALL:
        f = sdf.smin(f, _collar(g, s), 0.16)
    f = np.maximum(f, 0.02 - g[:, 1])
    P, F = tripo_field.largest(*sdf.surface_nets(f.astype(np.float32).reshape(n), lo, v))
    T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
    return [P, normals(P, T), T]


def _about(g):
    """Each point's bearing round the heap (radians to its left of ahead) and how far out it is."""
    return np.arctan2(g[:, 0], g[:, 2]), np.hypot(g[:, 0], g[:, 2])


def _fringe(g):
    """What its own fringe is trimmed to: tucked in under it, for the skirt that takes its place."""
    out, more, top = TUCK
    return np.where(g[:, 1] < top, _about(g)[1] - out - more * g[:, 1], -4.0) * 0.85


def _sags(g):
    """How far the flesh has slumped outward: each fold fullest just above its lower lip, which hangs lowest at its middle."""
    a = np.degrees(_about(g)[0])
    out = np.zeros(len(g))
    for at, low, wide, lift, deep, tall in SAGS:
        d = ((a - at + 180.0) % 360.0 - 180.0) / wide
        lip = low + lift * d ** 2 + 0.16 * np.sin(np.radians(a) * 9.0 + low) + 0.09 * np.sin(np.radians(a) * 21.0 + 2.0 * low)
        u = (g[:, 1] - lip) / tall
        full = smooth(-0.03, 0.20, u) * np.clip(1.0 - u, 0.0, 1.0) ** 0.8
        out = np.maximum(out, deep * full * np.clip(1.0 - d ** 2, 0.0, 1.0))
    return out


def _cheek(g):
    c, h, deep = CHEEK
    q = g - c
    d = (np.linalg.norm(q / np.array(h), axis=1) - 1.0) * min(h)
    drape = np.cos(2 * np.pi * (1.05 * q[:, 0] + 0.22 * np.sin(1.5 * q[:, 1] + 0.6) + 0.10 * np.sin(3.9 * q[:, 1])))
    sag = np.cos(2 * np.pi * (0.62 * q[:, 1] + 0.16 * np.cos(1.9 * q[:, 0] + 0.4)))
    return d + deep * (0.65 * np.abs(drape) + 0.5 * sag)


def _rim(g):
    a, r = _about(g)
    out, up, thick = RIM
    return np.hypot(r - out - 0.10 * np.sin(3.0 * a + 0.5), g[:, 1] - up) - thick * (1.0 + 0.10 * np.sin(7.0 * a + 1.0) + 0.07 * np.sin(16.0 * a))


def _collar(g, s):
    """The thick skin an eye's ball sits in, open where it looks, its edge rolled: heaviest over the ball, sagging at its outer corner, no two alike."""
    thick, wide, roll = COLLAR
    f = source.looks(s)
    q = g - source.eye(s)
    ahead = q @ f
    level = np.cross([0.0, 1.0, 0.0], f)
    round_ = np.arctan2(q[:, 1], q @ level)  # (0 to its left, a quarter turn over it)
    own = {'L': 0.4, 'M': 2.3, 'R': 4.1}[s]
    heavy = 0.45 * np.sin(round_) + 0.22 * np.sin(2 * round_ + own) + 0.16 * np.sin(3 * round_ + 1.7 * own) + 0.10 * np.sin(7 * round_ + own)
    r = source.BALL[s] + thick * (1.0 + 0.55 * heavy)
    w = np.radians(wide + 7.0 * np.cos(2 * round_) - 4.0 * np.sin(round_) + 2.5 * np.sin(3 * round_ + own))
    roll = roll * (1.0 + 0.40 * heavy)
    aside = np.linalg.norm(q - ahead[:, None] * f, axis=1)
    shell = np.maximum(np.hypot(ahead, aside) - r, ahead - r * np.cos(w + 0.18))
    at = source.BALL[s] + 0.6 * roll
    return np.minimum(shell, np.hypot(ahead - at * np.cos(w), aside - at * np.sin(w)) - roll)


def off_body(points, far=4.0):
    """How far each point is outside the mound's own skin (its limbs not counted), negative inside."""
    P, N, _ = _mound()
    return one_skin.signed(P, N, np.asarray(points, float), far)


def shaped():
    """The whole skin: points and quads."""
    if 'skin' not in _MADE:
        x = limbs()
        key = (SHAPE, VOXEL, CHEEK, WEB, JOIN, STOP, EASE, SOCKET, sorted(source.BALL.items()), source.RISES, source.RIM, source.CUTS, source.ACROSS,
               [np.round(a.joints, 3).tolist() for a in x.all], [np.round(a.girth(np.linspace(0, 1, 9)), 3).tolist() for a in x.all], sorted(UNDER.items()))
        _MADE['skin'] = one_skin.kept(source.ID, 'skin', key, _joined)
    return _MADE['skin']


def _joined():
    from scipy.ndimage import binary_fill_holes
    v, x = VOXEL, limbs()
    P, N, _ = _mound()
    ends = np.concatenate([a.joints for a in x.all])
    lo = np.minimum(ends.min(0) - 1.2, P.min(0) - 0.5)
    hi = np.maximum(ends.max(0) + 1.2, P.max(0) + 0.5)
    lo[1] = -0.4
    n = np.ceil((hi - lo) / v).astype(int) + 1
    whole = np.full(tuple(n), 2.0, np.float32)
    for k, a in enumerate(x.all):  # the limbs, each on the grid about it
        r = float(a.girth(np.linspace(0, 1, 40)).max()) * 1.35 + WEB
        i0 = np.clip(np.floor((a.joints.min(0) - r - lo) / v).astype(int), 0, n - 1)
        i1 = np.clip(np.ceil((a.joints.max(0) + r - lo) / v).astype(int) + 1, 1, n)
        d = x.on(tripo_field.grid(lo + v * i0, i1 - i0, v), k)[:, 2].astype(np.float32).reshape(tuple(i1 - i0))
        box = whole[i0[0]:i1[0], i0[1]:i1[1], i0[2]:i1[2]]
        box[...] = sdf.smin(box, d, WEB)
    i0 = np.clip(np.floor((P.min(0) - 1.0 - lo) / v).astype(int), 0, n - 1)
    i1 = np.clip(np.ceil((P.max(0) + 1.0 - lo) / v).astype(int) + 1, 1, n)
    q, m = tripo_field.grid(lo + v * i0, i1 - i0, v), tuple(i1 - i0)
    f = one_skin.signed(P, N, q, 1.0).reshape(m)
    solid = binary_fill_holes(np.pad(f < 0, 1))[1:-1, 1:-1, 1:-1]
    f = np.where(solid & (f > 0), -1.0, f).astype(np.float32)
    box = whole[i0[0]:i1[0], i0[1]:i1[1], i0[2]:i1[2]]
    box[...] = sdf.smin(box, f, JOIN)
    for s, r in source.BALL.items():  # (flesh behind each ball)
        back = np.linalg.norm(q - (source.eye(s) - 0.45 * source.looks(s)), axis=1) - (r + 0.12)
        box[...] = sdf.smin(box, back.reshape(m).astype(np.float32), 0.12)
    box[...] = one_skin.stopped(box, v, STOP)
    for s, r in source.BALL.items():  # the balls taken out of their lids
        near = (np.linalg.norm(q - source.eye(s), axis=1) - (r + SOCKET)).reshape(m).astype(np.float32)
        box[...] = -sdf.smin(-box, near, 0.04)
    pts, quads = tripo_field.largest(*sdf.surface_nets(one_skin.unpinched(whole, 0.008), lo, v))
    return [one_skin.eased(pts, quads, EASE, np.ones(len(pts))), quads]
