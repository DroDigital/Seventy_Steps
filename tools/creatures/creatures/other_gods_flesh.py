"""
The Other Gods' flesh made one skin (docs/creature_models/other_gods.md, "Built"): the sack Tripo AI made (other_gods_source.py), the string
of hide that ran down behind its left leg cut away and the leg trimmed under it; its four arms laid on their rest lines
(other_gods_limbs.py), each with the folds of a sleeve of wet hide Tripo AI made alone, unrolled; all joined as distance fields
(one_skin.py), so that an arm grows out from under its hide with no seam. What is a shell of its own is laid on it after: the paws, whose
wrists stand in the sleeves' ends, and the feelers of its crown. What the weights, the triangles and the page ask of a point is asked here:
`arms().on`, `feelers().on`, `off_body`. Left +x, ahead +z; metres.
"""

from __future__ import annotations

from functools import partial

import numpy as np

import one_skin
import other_gods_limbs as parts
import other_gods_source as source
import sdf
import tripo_field
from region_skin import smooth

SHAPE = 'v3'  # (bumped when the making changes: the kept arrays are made again)
VOXEL = 0.032
JOIN, WEB = 0.13, 0.05  # how softly an arm melts into the body, and into the one behind it
STOP = 1  # voxels: a gap narrower than twice this between two folds is flesh
EASE = 5  # rounds of easing

SLEEVE = one_skin.Relief(source.ID, ('sleeve', 1), source.Sleeve, 0.0, (0.03, 0.97), 5.6, (96, 320))
_MADE = {}


def _deep(t):
    """How much of the sleeve's folds an arm is given: more than all of them (a mesh this coarse smooths them), none where it grows out of the body."""
    return 1.5 * smooth(0.02, 0.22, t)


def arms():
    """The four arms at rest (one_skin.Limbs)."""
    if 'arms' not in _MADE:
        _MADE['arms'] = one_skin.Limbs([one_skin.Limb(a, parts.rest(a), parts.whole(a), partial(parts.girth, a), SLEEVE, _deep) for a in parts.ARMS])
    return _MADE['arms']


def feelers():
    """The twelve feelers at rest (one_skin.Limbs)."""
    if 'feelers' not in _MADE:
        _MADE['feelers'] = one_skin.Limbs([one_skin.Limb(n, parts.feeler(i, off_body), parts.feeler_long(i), partial(parts.feeler_girth, i)) for i, n in enumerate(parts.feeler_names())])
    return _MADE['feelers']


def _sack():
    """The download closed, the string of hide cut from it: the points of its skin, their normals, triangles."""
    key = (SHAPE, VOXEL, source.HEIGHT, source.FACING, source.ACROSS, source.AHEAD, sorted(source.FEET.items()), source.GROWN, source.TOED, source.CLOSER, source.LEG)
    return one_skin.kept(source.ID, 'sack', key, _cut)


def _cut():
    from scipy.ndimage import binary_fill_holes
    from mesh_ops import normals
    v = VOXEL * 0.75
    Q, _, N = tripo_field.closed(*source.made().welded(), v * 0.7)
    lo, hi = Q.min(0) - 4 * v, Q.max(0) + 4 * v
    n = tuple(np.ceil((hi - lo) / v).astype(int))
    g = tripo_field.grid(lo, n, v)
    f = one_skin.signed(Q, N, g, 0.25)
    solid = binary_fill_holes(np.pad((f < 0).reshape(n), 1))[1:-1, 1:-1, 1:-1].ravel()
    f = np.where(solid & (f > 0), -0.25, f)
    f = -sdf.smin(-f, -_beside_leg(g), 0.05)
    f = np.maximum(f, 0.004 - g[:, 1])
    P, F = tripo_field.largest(*sdf.surface_nets(f.astype(np.float32).reshape(n), lo, v))
    T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
    return [P, normals(P, T), T]


def _beside_leg(g):
    """How far outside its left leg's own bounds (source.LEG) a point is, over the height the string of hide hung down; nothing elsewhere."""
    at = np.array(source.LEG)
    y = np.clip(g[:, 1], at[0, 0], at[-1, 0])
    x, z, a, b = (np.interp(y, at[:, 0], at[:, k]) for k in (1, 2, 3, 4))
    out = (np.hypot((g[:, 0] - x) / a, (g[:, 2] - z) / b) - 1.0) * np.minimum(a, b)
    low = smooth(1.62, 1.35, g[:, 1]) * smooth(0.55, 0.85, g[:, 0]) * smooth(-0.35, -0.60, g[:, 2])
    return np.where(low > 0.0, out - 1.5 * (1.0 - low), -1.5)


def off_body(points, far=1.2):
    """How far each point is outside the sack's own skin (its arms not counted), negative inside."""
    P, N, _ = _sack()
    return one_skin.signed(P, N, np.asarray(points, float), far)


def shaped():
    """The whole skin but for its paws and feelers: points and quads."""
    if 'skin' not in _MADE:
        x = arms()
        key = (SHAPE, VOXEL, JOIN, WEB, STOP, EASE, source.GROWN, source.TOED, source.CLOSER, source.LEG, source.ACROSS, source.AHEAD,
               [np.round(a.joints, 3).tolist() for a in x.all], [np.round(a.girth(np.linspace(0, 1, 9)), 3).tolist() for a in x.all])
        _MADE['skin'] = one_skin.kept(source.ID, 'skin', key, _joined)
    return _MADE['skin']


def _joined():
    from scipy.ndimage import binary_fill_holes
    v, x = VOXEL, arms()
    P, N, _ = _sack()
    ends = np.concatenate([a.joints for a in x.all])
    lo = np.minimum(ends.min(0) - 0.5, P.min(0) - 0.2)
    hi = np.maximum(ends.max(0) + 0.5, P.max(0) + 0.2)
    lo[1] = -0.12
    n = np.ceil((hi - lo) / v).astype(int) + 1
    whole = np.full(tuple(n), 1.0, np.float32)
    for k, a in enumerate(x.all):  # the arms, each on the grid about it
        r = float(a.girth(np.linspace(0, 1, 40)).max()) * 1.35 + WEB
        i0 = np.clip(np.floor((a.joints.min(0) - r - lo) / v).astype(int), 0, n - 1)
        i1 = np.clip(np.ceil((a.joints.max(0) + r - lo) / v).astype(int) + 1, 1, n)
        d = x.on(tripo_field.grid(lo + v * i0, i1 - i0, v), k)[:, 2].astype(np.float32).reshape(tuple(i1 - i0))
        box = whole[i0[0]:i1[0], i0[1]:i1[1], i0[2]:i1[2]]
        box[...] = sdf.smin(box, d, WEB)
    f = one_skin.signed(P, N, tripo_field.grid(lo, n, v), 0.4).reshape(tuple(n))
    solid = binary_fill_holes(np.pad(f < 0, 1))[1:-1, 1:-1, 1:-1]
    f = np.where(solid & (f > 0), -0.4, f).astype(np.float32)
    whole = sdf.smin(whole, f, JOIN)
    whole = one_skin.stopped(whole, v, STOP)
    pts, quads = tripo_field.largest(*sdf.surface_nets(one_skin.unpinched(whole, 0.003), lo, v))
    return [one_skin.eased(pts, quads, EASE, np.ones(len(pts))), quads]


# --- the shells laid on it ---

def paw_place(a):
    """Where arm `a`'s paw is set: its three ways (its left, up toward the wrist, the way its palm faces) as columns, its size, and where its
    cuff stands."""
    d, palm = parts.hangs(a)
    up = -d
    return np.stack([np.cross(up, palm), up, palm], 1), parts.paw_long(a), parts.rest(a)[-1]


def in_paw(a, points):
    """Points of the model as the generated paw has them (a metre long, its wrist up)."""
    R, size, at = paw_place(a)
    q = (np.asarray(points, float) - at) @ R / size
    q[:, 0] *= -parts.side(a)  # (one paw made, laid for either side)
    return q + [0.0, parts.CUFF, 0.0]


def of_paw(a, q):
    """And back: the generated paw's points where the model has them."""
    R, size, at = paw_place(a)
    q = (np.asarray(q, float) - [0.0, parts.CUFF, 0.0]) * [-parts.side(a), 1.0, 1.0]
    return q * size @ R.T + at


def paw_shell(count):
    """The paw as made, cut a little above where the sleeve ends, closed and brought to `count` triangles: points, triangles."""
    def make():
        from mesh_ops import decimate
        v = 0.011
        Q, _, N = tripo_field.closed(*source.paw().welded(), v)
        lo, hi = Q.min(0) - 4 * v, Q.max(0) + 4 * v
        n = tuple(np.ceil((hi - lo) / v).astype(int))
        g = tripo_field.grid(lo, n, v)
        f = tripo_field.filled(one_skin.signed(Q, N, g, 0.08), n, 0.08)
        f = np.maximum(f, g[:, 1] - parts.CUFF - 0.10)
        f = one_skin.stopped(f.reshape(n).astype(np.float32), v, 1)
        P, F = tripo_field.largest(*sdf.surface_nets(one_skin.unpinched(f, 0.001), lo, v))
        P = one_skin.eased(P, F, 4, np.ones(len(P)))
        p, t = decimate(P, F, count)
        return [np.asarray(p, float), np.asarray(t, int)]
    return one_skin.kept(source.ID, 'paw', (SHAPE, count, parts.CUFF), make)


def paw_off(a, points):
    """How far each point is outside arm `a`'s paw (metres)."""
    if 'paw_skin' not in _MADE:
        from mesh_ops import normals
        p, t = source.paw().welded()
        some = slice(None, None, 12)
        _MADE['paw_skin'] = (p[some], normals(p, t)[some])
    P, N = _MADE['paw_skin']
    return one_skin.signed(P, N, in_paw(a, points), 1.0) * parts.paw_long(a)
