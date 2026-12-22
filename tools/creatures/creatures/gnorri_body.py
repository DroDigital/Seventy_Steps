"""
The gnorri's body as generated, pared and given a mouth, and its skin's weights (docs/creature_models/gnorri.md, Phase 16b). Tripo AI made
it from the sheet's prompt (the take the sheet names): a hulking stooped teal brute, a tall thin sail from the brow over the back, a pale
plate of bone over the face, long heavy arms on big clawed hands, a beast's legs folded at the hock. tripo_body.py brought it unrigged to
build/gnorri/body.npz (`--ahead x`). Here it is grown to 1.70 m (the sail's crown), moved ahead so that its weight stands over the middle,
and remade as a field (tripo_shaped.py): the needles Tripo strewed on it are pared (the elbows', the wrist's, the back's, a loose rod along
the crown: each thinner than a finger and longer than a hand), and the mouth is cut, a slit under the plate from the chin's lip back to the
cheeks, so that the bar of the chin is a jaw of its own. It is then collapsed once to a working density. The face, the sail, the hands and
the feet are left as they were made.

The weights are laid by where a point is on the body: the trunk's by its distance to the bones down the stoop, an arm's from the shoulder
out, a leg's from the haunch down, the fingers' by pairs, the jaw's under the slit, and the sail's by how far a point stands above the line
it grows from (`sail`). Numbers in this file are on the body as made (`raw`: before it is moved ahead by AHEAD). Its left is +x, it faces
+z; metres.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import region_skin as rs
import tripo
import tripo_shaped

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'gnorri')
GROWN = 1.70  # the sail's crown (data/bodies.ts: H)
AHEAD = 0.13  # moved this far ahead: the middle of its bulk was 11 cm behind the middle of its box
VOXEL = 0.0085
NEEDLE = 0.012  # what is thinner than twice this, and stands out from the hide, is pared
KEEP = 60000  # triangles: the working density the parts are joined to (the build's collapse takes it to the budget)
SHAPE = 'v2'

# the line the sail grows from, brow to back: (ahead, up)
SAIL = np.array([(0.49, 1.12), (0.42, 1.205), (0.33, 1.285), (0.25, 1.36), (0.18, 1.425), (0.10, 1.48), (0.0, 1.53), (-0.10, 1.555), (-0.20, 1.55),
                 (-0.28, 1.50), (-0.34, 1.42), (-0.385, 1.32), (-0.42, 1.22), (-0.44, 1.12), (-0.45, 1.0)])
CRESTS = 4  # the sail's bones, brow to back
# the mouth: how high its slit is at each distance ahead, and half its width there
LIP = np.array([(0.30, 0.868), (0.34, 0.855), (0.40, 0.838), (0.52, 0.815)])
GAPE = np.array([(0.30, 0.006), (0.40, 0.0085), (0.52, 0.0095)])
MOUTH_BACK, MOUTH_SIDE = 0.305, 0.095
# its jaw came as a hollow horseshoe of bone: the skin stretched between its two sides, by its height at each distance ahead (it meets the throat)
FLOOR = np.array([(0.245, 0.925), (0.27, 0.893), (0.295, 0.858), (0.32, 0.834), (0.36, 0.818), (0.43, 0.802)])
FLOOR_THICK, FLOOR_SIDE = 0.011, 0.066
# between the second finger and the third, by height down the hand: how far ahead
PAIR = np.array([(0.17, -0.115), (0.20, -0.10), (0.22, -0.08), (0.24, -0.066), (0.26, -0.056), (0.30, -0.051), (0.36, -0.047), (0.60, -0.045)])

_BODY, _SHAPED = [], []


def raw(p):
    """Points of the body as it stands, on the body as made."""
    return np.asarray(p, float) - [0.0, 0.0, AHEAD]


def placed(x, y, z):
    """A place on the body as made, where it stands."""
    return (x, y, round(z + AHEAD, 5))


def made():
    """The body as made, grown and moved ahead (its texture read for the page; read once)."""
    if not _BODY:
        b = tripo.Body('gnorri', GROWN)
        b.P[:, 2] += AHEAD
        _BODY.append(b)
    return _BODY[0]


def sail(q):
    """Points on the body as made against the line the sail grows from: how far above it (out of the back), and how far along it (0 at
    the brow, 1 at the small of the back)."""
    zy = np.asarray(q, float)[:, [2, 1]]
    a, b = SAIL[:-1], SAIL[1:]
    d = b - a
    length = np.linalg.norm(d, axis=1)
    start = np.concatenate([[0.0], np.cumsum(length)])
    best = np.full(len(zy), np.inf)
    up, along = np.zeros(len(zy)), np.zeros(len(zy))
    for k in range(len(d)):
        t = np.clip(((zy - a[k]) @ d[k]) / length[k] ** 2, 0.0, 1.0)
        off = zy - (a[k] + t[:, None] * d[k])
        far = np.linalg.norm(off, axis=1)
        near = far < best
        out = np.array([d[k][1], -d[k][0]]) / length[k]  # (out of the back)
        up[near] = (np.sign(off @ out) * far)[near]
        along[near] = (start[k] + t * length[k])[near]
        best[near] = far[near]
    return up, along / start[-1]


def on_sail(s, height=0.0):
    """A place `s` of the way along the sail's line and `height` above it (on the body as made), and the way out of the back there."""
    d = np.diff(SAIL, axis=0)
    start = np.concatenate([[0.0], np.cumsum(np.linalg.norm(d, axis=1))])
    at = np.array([np.interp(s * start[-1], start, SAIL[:, 0]), np.interp(s * start[-1], start, SAIL[:, 1])])
    e = 0.06
    a, b = max(0.0, s - e), min(1.0, s + e)
    way = np.array([np.interp(b * start[-1], start, SAIL[:, k]) - np.interp(a * start[-1], start, SAIL[:, k]) for k in (0, 1)])
    out = np.array([way[1], -way[0]]) / np.linalg.norm(way)
    p = at + out * height
    return np.array([0.0, p[1], p[0]]), np.array([0.0, out[1], out[0]])


def lip(z):
    return np.interp(z, LIP[:, 0], LIP[:, 1])


def floor(z):
    return np.interp(z, FLOOR[:, 0], FLOOR[:, 1])


def _edit(f, g):
    """The needles pared and the mouth cut (the module's head says what goes and what stays)."""
    from scipy import ndimage
    q = raw(g)
    x, y, z = q[:, 0], q[:, 1], q[:, 2]
    lo, hi = g.min(0), g.max(0)
    n = tuple(int(round(v)) + 1 for v in (hi - lo) / VOXEL)
    core = np.asarray(f, np.float32).reshape(n) < -NEEDLE
    opened = (ndimage.distance_transform_edt(~core) * VOXEL - NEEDLE).ravel()  # the distance to what is thicker than a needle
    up, _ = sail(q)
    face = (z > 0.27) & (y < 1.12) & (np.abs(x) < 0.2)
    fin = (np.abs(x) < 0.028) & (up > -0.03)
    hands = (np.abs(x) > 0.5) & (y < 0.565)
    feet = y < 0.14
    free = ~(face | fin | hands | feet)
    needle = (f < 0) & (opened > 0.013) & free
    near = ndimage.binary_dilation(needle.reshape(n), iterations=3).ravel() & free
    f = np.where(near, np.maximum(f, opened - 0.004), f)
    half = np.interp(z, GAPE[:, 0], GAPE[:, 1])
    slit = np.max([np.abs(y - lip(z)) - half, np.abs(x) - MOUTH_SIDE, MOUTH_BACK - z], axis=0)
    skin = np.max([0.85 * np.abs(y - floor(z)) - FLOOR_THICK, np.abs(x) - FLOOR_SIDE, FLOOR[0, 0] - z, z - FLOOR[-1, 0]], axis=0)
    return np.minimum(np.maximum(f, -slit), skin)


def shaped():
    """The body to build on, at its working density: points, triangles (cached in build/gnorri)."""
    if not _SHAPED:
        tag = hashlib.sha1(repr((SHAPE, KEEP, VOXEL, NEEDLE, AHEAD, LIP.tolist(), GAPE.tolist(), FLOOR.tolist())).encode()).hexdigest()[:12]
        path = os.path.join(WORK, f'working_{tag}.npz')
        if not os.path.exists(path):
            import mesh_ops
            P, Q = tripo_shaped.shaped('gnorri', made(), VOXEL, _edit, (SHAPE, AHEAD, NEEDLE, LIP.tolist(), GAPE.tolist(), FLOOR.tolist()))
            P, T = mesh_ops.decimate(P, Q, KEEP)
            np.savez(path, P=P, T=T)
        d = np.load(path)
        _SHAPED.append((d['P'], np.asarray(d['T'], int)))
    return _SHAPED[0]


def _near(seg, bones, fall, only=None):
    """The share of each of `bones` in every point by its distance to them (the nearest most, the rest falling off over `fall`)."""
    d = np.stack([seg[b] for b in bones], 1)
    if only is not None:
        d = np.where(only, d, np.inf)
    k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
    return k / k.sum(1, keepdims=True)


def _arm(q, seg, s, side):
    """An arm's share of its bones, from the shoulder blade to the claws: {bone: (N,)}."""
    y, z = q[:, 1], q[:, 2]
    out = {}

    def lay(mask, bones, fall):
        k = _near({b: seg[b][mask] for b in bones}, bones, fall)
        for j, b in enumerate(bones):
            out.setdefault(b, np.zeros(len(q)))[mask] = k[:, j]

    taken = np.zeros(len(q), bool)
    first = z > np.interp(y, PAIR[:, 0], PAIR[:, 1])
    thumb = (side < 0.672) & (y < 0.555) & (side > 0.45) & (y > 0.31)
    for mask, bones, fall in ((thumb, ['th' + s, 'hand' + s], 0.03),
                              ((y < 0.385) & first, ['f1a' + s, 'f1b' + s, 'hand' + s], 0.016),
                              ((y < 0.385), ['f2a' + s, 'f2b' + s, 'hand' + s], 0.016),
                              ((y < 0.52) & first, ['hand' + s, 'f1a' + s, 'fore' + s], 0.025),
                              ((y < 0.52), ['hand' + s, 'f2a' + s, 'fore' + s], 0.025),
                              ((y < 0.80), ['fore' + s, 'hand' + s, 'arm' + s], 0.045),
                              (y > -1.0, ['scap' + s, 'arm' + s, 'fore' + s], 0.055)):
        mask = mask & ~taken & ((side > 0.42) | (y > 0.85))
        if mask.any():
            lay(mask, bones, fall)
        taken |= mask
    rest = ~taken
    out.setdefault('arm' + s, np.zeros(len(q)))[rest] = 1.0
    return out


def _leg(q, seg, s):
    """A leg's: {bone: (N,)}."""
    y = q[:, 1]
    out = {}
    taken = np.zeros(len(q), bool)
    for mask, bones, fall in ((y < 0.105, ['foot' + s, 'toe' + s, 'meta' + s], 0.028),
                              (y < 0.40, ['shin' + s, 'meta' + s, 'thigh' + s], 0.04),
                              (y > -1.0, ['thigh' + s, 'shin' + s], 0.05)):
        mask = mask & ~taken
        k = _near({b: seg[b][mask] for b in bones}, bones, fall)
        for j, b in enumerate(bones):
            out.setdefault(b, np.zeros(len(q)))[mask] = k[:, j]
        taken |= mask
    return out


TRUNK = ['hips', 'spine', 'chest', 'neck', 'head']


def weights(names, sk, points):
    """Per-point skin weights over the body's own bones (the beard's and the forearm fins' are gnorri_parts.py's)."""
    p = np.asarray(points, float)
    q = raw(p)
    x, y, z = q[:, 0], q[:, 1], q[:, 2]
    col = {n: k for k, n in enumerate(names)}
    seg = rs.segments(sk, [n for n in names if not n.startswith(('beard', 'fin', 'crest')) and n != 'root'], p)
    w = np.zeros((len(p), len(names)))
    trunk = _near(seg, TRUNK, 0.10)
    for j, b in enumerate(TRUNK):
        w[:, col[b]] = trunk[:, j]
    for s, sx in (('L', 1.0), ('R', -1.0)):
        side = x * sx
        high = rs.smooth(1.0, 1.14, y)  # (below the shoulder an arm hangs clear of the flank and of the wide toes)
        lo, hi = 0.36 + (0.17 - 0.36) * high, 0.44 + (0.34 - 0.44) * high
        t = np.clip((side - lo) / (hi - lo), 0.0, 1.0)
        arm = t * t * (3 - 2 * t)
        leg = rs.smooth(0.80, 0.64, y) * rs.smooth(-0.005, 0.045, side) * (1.0 - arm)
        w *= (1.0 - arm - leg)[:, None]
        for share, part in ((arm, _arm(q, seg, s, side)), (leg, _leg(q, seg, s))):
            for b, v in part.items():
                w[:, col[b]] += share * v
    # the chin's bar under the slit is the jaw's
    jaw = rs.smooth(0.285, 0.33, z) * (y < lip(z)) * (np.abs(x) < 0.11) * (y > 0.7)
    for b in ('head', 'neck'):
        moved = w[:, col[b]] * jaw
        w[:, col[b]] -= moved
        w[:, col['jaw']] += moved
    # the sail's own bones, above the line it grows from
    up, along = sail(q)
    share = rs.smooth(0.012, 0.09, up) * rs.smooth(0.055, 0.03, np.abs(x))
    w *= (1.0 - share)[:, None]
    for k in range(CRESTS):
        w[:, col[f'crest{k + 1}']] += share * _basis(along, k)
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def _basis(along, k):
    """How much of the sail's `k`th bone a place along it has: a tent from the middle of the one before to the middle of the one after."""
    mid = (np.arange(CRESTS) + 0.5) / CRESTS
    v = np.clip(1.0 - np.abs(along - mid[k]) * CRESTS, 0.0, 1.0)
    if k == 0:
        v = np.where(along < mid[0], 1.0, v)
    if k == CRESTS - 1:
        v = np.where(along > mid[-1], 1.0, v)
    return v
