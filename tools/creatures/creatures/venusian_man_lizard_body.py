"""
The Venusian man-lizard's body (docs/creature_models/venusian_man_lizard.md, Tripo): the frog-man Tripo AI made and rigged from the
sheet's words (`a3`), made whole again on voxels. It came with its arms held level, a frog's toed feet on thin black discs, a full
belly and hard black lumps on its shoulders and flanks. So here, before anything is meshed, its arms are lowered at the shoulder by
Tripo's own weights and its belly drawn in (`posed`); then on its distance field (tripo_field.py) the lumps are smoothed away, the
feet are cut off above the ankle and a stump Tripo made apart (`stump p1`: a post of wet flesh spreading to one round sucker) is
thickened, leant to the calf and joined under each, and the snout (venusian_man_lizard_snout.py) to the face. Left +x, faces +z; metres.
"""

from __future__ import annotations

import os

import numpy as np

import tripo
from region_skin import smooth

ID = 'venusian_man_lizard'
HERE = os.path.dirname(os.path.abspath(__file__))
TALL = 2.08  # how high the body stands as it was brought, metres
LOWER = {'clav': 9.0, 'arm': 38.0}  # its arms came level: each let down at the collar and at the shoulder, degrees
HEAD_FLAT = (1.16, 0.82)  # the head's breadth and height, of what they came
VOXEL = 0.009
SHIN_CUT = 0.3  # the foot and the ankle are cut away below this, and the stump's post stands in their place
DISC = 0.185  # the sucker's half breadth on the body
POST = 1.24  # its post's thickness, of the part's own at that breadth
STUMP_TALL = 0.4  # the stump from the ground to where its post is lost in the calf
FOOT = (0.25, -0.2)  # where each sucker's middle stands (its left; the right mirrored), under the calf
CALF = -0.165  # and how far back the calf's middle is where the post's top is lost in it


def _rot(axis, deg):
    a = np.radians(deg)
    c, s = np.cos(a), np.sin(a)
    x, y, z = axis
    return np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s],
                     [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s],
                     [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]])


def _under(names, parent, top):
    """The bones of Tripo's rig at and under `top`."""
    out = {names.index(top)}
    for i in range(len(names)):  # (its bones are listed parents first)
        if parent[i] in out:
            out.add(i)
    return sorted(out)


def _drawn(P):
    """The trunk made lean: the full belly brought back toward the spine, the waist narrowed under the ribs."""
    y, z = P[:, 1], P[:, 2]
    x = np.abs(P[:, 0])
    trunk = smooth(0.42, 0.34, x)
    out = P.copy()
    belly = trunk * smooth(1.02, 1.2, y) * smooth(1.62, 1.42, y) * smooth(-0.1, 0.06, z)
    out[:, 2] -= belly * np.maximum(z + 0.02, 0.0) * 0.3
    waist = trunk * smooth(1.04, 1.26, y) * smooth(1.6, 1.38, y)
    out[:, 0] *= 1.0 - 0.17 * waist
    return out


def _flat(P, share, at):
    """The head made flat and broad ("only the flat head and the green, slimy, frog-like skin carrying out the idea"): a frog's as it
    came, tall over the eyes; `share` how much of each point is the head's, `at` the head's joint."""
    out = P.copy()
    y0 = at[1] + 0.02
    out[:, 0] += share * P[:, 0] * (HEAD_FLAT[0] - 1.0)
    out[:, 1] += share * (P[:, 1] - y0) * (HEAD_FLAT[1] - 1.0)
    return out


_MADE = []


def made():
    """Tripo's body at its height, its arms let down and its belly drawn in (read once): tripo.Body, its points and joints moved."""
    if _MADE:
        return _MADE[0]
    b = tripo.Body(ID, TALL)
    parent = [int(v) for v in np.load(os.path.join(os.path.dirname(HERE), 'build', ID, 'body.npz'))['parent']]
    P0 = b.P.copy()
    w = np.zeros((len(P0), len(b.names)))
    np.add.at(w, (np.repeat(np.arange(len(P0)), 4), b.SI.reshape(-1)), b.SW.reshape(-1))
    w /= w.sum(1, keepdims=True)
    P, head, tail = P0.copy(), b.head.copy(), b.tail.copy()
    for s, sign in (('L', -1.0), ('R', 1.0)):  # (about the way ahead: its left arm goes down by a turn to minus)
        for bone, deg in ((s + '_Clavicle', LOWER['clav']), (s + '_Upperarm', LOWER['arm'])):
            idx = _under(b.names, parent, bone)
            c = head[b.names.index(bone)].copy()
            R = _rot((0.0, 0.0, 1.0), sign * deg)
            share = w[:, idx].sum(1)[:, None]
            P = P + share * (((P - c) @ R.T + c) - P)
            head[idx], tail[idx] = (head[idx] - c) @ R.T + c, (tail[idx] - c) @ R.T + c
    skull = [b.names.index(n) for n in ('Head', 'FacialBone', 'L_Eye', 'R_Eye')]
    P = _flat(P, w[:, skull].sum(1) * smooth(-0.02, 0.1, P[:, 2]), head[b.names.index('Head')])
    b.P, b.head, b.tail = _drawn(P), head, tail
    b.P0 = P0  # (where Tripo made each point: its texture is read there)
    _MADE.append(b)
    return b


def stump_source():
    """The stump as Tripo made it (read once)."""
    if not hasattr(stump_source, 'b'):
        stump_source.b = tripo.Body('eryx_stump', 0.847)
    return stump_source.b


def _thick(y):
    """How thick the post is made at height `y` of the brought stump: its disc as it is, its post POST, its top drawn in to be lost in
    the calf."""
    return 1.0 + (POST - 1.0) * smooth(0.12, 0.3, y) - 0.3 * POST * smooth(0.62, 0.85, y)


def _stump_place(q):
    """Points on the brought stump set under the left calf: its disc brought to DISC, its post thickened and leant to the calf."""
    k = DISC / 0.5
    r = k * _thick(q[:, 1])
    y = q[:, 1] * STUMP_TALL / 0.847
    out = np.stack([q[:, 0] * r + FOOT[0], y, q[:, 2] * r + FOOT[1]], 1)
    out[:, 2] += np.maximum(y - 0.08, 0.0) * (CALF - FOOT[1]) / (STUMP_TALL - 0.08)
    return out


def stump_back(p, s):
    """Points on the body's stump of side `s` taken back to the brought one (for its texture)."""
    q = np.asarray(p, float).reshape(-1, 3) * [1.0 if s == 'L' else -1.0, 1.0, 1.0]
    k = DISC / 0.5
    y = q[:, 1] * 0.847 / STUMP_TALL
    r = k * _thick(y)
    z = q[:, 2] - np.maximum(q[:, 1] - 0.08, 0.0) * (CALF - FOOT[1]) / (STUMP_TALL - 0.08)
    return np.stack([(q[:, 0] - FOOT[0]) / r, y, (z - FOOT[1]) / r], 1)


def _smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b + (a - b) * h - k * h * (1.0 - h)


def _lumps(p):
    """Where the skin is smoothed hard: the shoulders, the upper arms, the flanks, the knees, all that came with hard black lumps; the
    face and the hands are left as they are."""
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    trunk = smooth(1.86, 1.74, y) * smooth(1.0, 1.08, y) * np.maximum(smooth(0.13, 0.2, x), smooth(0.0, -0.08, z))
    arms = smooth(0.24, 0.3, x) * smooth(1.24, 1.34, y)
    legs = smooth(1.12, 1.0, y) * smooth(0.42, 0.38, x)
    return np.clip(np.maximum(np.maximum(trunk * smooth(0.46, 0.4, x), arms), legs), 0.0, 1.0)


def _rump(p):
    """The seat, smoothed harder still: a frog's flat hindquarters."""
    return smooth(0.42, 0.36, np.abs(p[:, 0])) * smooth(0.9, 1.0, p[:, 1]) * smooth(1.34, 1.24, p[:, 1]) * smooth(-0.1, -0.18, p[:, 2])


FAR = 0.09  # the field is measured this far from the skin and no further (the rest is only told inside from outside)


def _kept(name, make):
    """What `make()` gives (a dict of arrays), kept in the work folder under `name`."""
    path = os.path.join(os.path.dirname(HERE), 'build', ID, name)
    if not os.path.exists(path):
        np.savez(path, **make())
    d = np.load(path)
    return {k: d[k] for k in d.files}


def _measured(P, T, lo, n, voxel):
    """The signed distance from a grid's points to the mesh closed at half a voxel, within FAR of it; past it, FAR outside and -FAR
    inside."""
    from scipy.ndimage import label
    from tripo_field import closed, grid, signed
    Q, _, N = closed(P, T, voxel * 0.5)
    f = np.abs(signed(Q, N, grid(lo, n, voxel), far=FAR)).reshape(n)
    side = np.sign(signed(Q, N, grid(lo, n, voxel), far=FAR * 0.6)).reshape(n)
    marks, _ = label(f > FAR * 0.4)  # (away from the skin its side is told by what it is joined to: at the reach's end the nearest points mislead)
    away = marks > 0
    outside = marks == marks[0, 0, 0]
    return np.where(away, np.where(outside, f, -f), side * f)


def _field():
    """The posed body's field on the grid, kept (the slow step): its values, the grid's corner."""
    def make():
        P, T = made().welded()
        lo, hi = P.min(0) - 5 * VOXEL - [0.0, 0.0, 0.04], P.max(0) + 5 * VOXEL + [0.0, 0.0, 0.04]
        n = tuple(np.ceil((hi - lo) / VOXEL).astype(int) + 1)
        return {'f': _measured(P, T, lo, n, VOXEL).astype(np.float32), 'lo': lo}
    d = _kept(f'field_{TALL}_{LOWER["clav"]}_{LOWER["arm"]}_{HEAD_FLAT[0]}_{HEAD_FLAT[1]}_{VOXEL}.npz', make)
    return d['f'], d['lo']


def _stump_field(lo, n):
    """The left stump's field on the low part of the grid, kept: its suckers lie flat, so it is measured once and mirrored."""
    def make():
        b = stump_source()
        P, T = b.welded()
        return {'f': _measured(_stump_place(P), T, lo, n, VOXEL).astype(np.float32)}
    tag = '_'.join(str(v) for v in (DISC, POST, STUMP_TALL, *FOOT, CALF, *n, round(float(lo[0]), 4), round(float(lo[2]), 4)))
    return _kept(f'stump_{tag}.npz', make)['f']


def _surface(f, lo):
    """The skin of a field: its largest shell, set on the ground (points, quads)."""
    import sdf
    from tripo_field import largest
    P, Q = largest(*sdf.surface_nets(np.asarray(f, np.float32), lo, VOXEL))
    P[:, 1] -= max(0.0, P[:, 1].min())
    return P, Q


def _snouted(f, lo):
    """The snout (venusian_man_lizard_snout.py) joined to the flat face, its root spread softly into it."""
    from tripo_field import grid
    import venusian_man_lizard_snout as snout
    a = np.floor((snout.LINE.min(0) - 0.16 - lo) / VOXEL).astype(int)
    b = np.minimum(np.ceil((snout.LINE.max(0) + 0.16 - lo) / VOXEL).astype(int), f.shape)
    n = tuple(b - a)
    at = tuple(slice(i, j) for i, j in zip(a, b))
    f[at] = _smin(f[at], np.clip(snout.field(grid(lo + a * VOXEL, n, VOXEL)).reshape(n), -FAR, FAR), 0.035)
    return f


_SHAPED = []


def shaped():
    """The body made again on voxels: the lumps smoothed away, the feet cut off above the ankle, a stump joined under each calf (points,
    quads; made once)."""
    if _SHAPED:
        return _SHAPED[0]
    from scipy.ndimage import gaussian_filter
    from tripo_field import grid
    f, lo = _field()
    n = f.shape
    g = grid(lo, n, VOXEL)
    share = _lumps(g).reshape(n)
    f = (1.0 - share) * gaussian_filter(f, 0.6) + share * gaussian_filter(f, 2.6)
    seat = _rump(g).reshape(n)
    f = f + (gaussian_filter(f, 6.0) - f) * seat
    top = int(np.ceil((0.62 - lo[1]) / VOXEL))
    y = lo[1] + VOXEL * np.arange(top)
    leg = np.maximum(f[:, :top], SHIN_CUT - y[None, :, None])
    nx = n[0]
    mid = -lo[0] / VOXEL  # (the grid's own middle: the mirrored stump is read from the left one's field)
    half = _stump_field(np.array([0.0, lo[1], lo[2]]), (nx, top, n[2]))
    x = np.abs(np.arange(nx) - mid)
    i = np.clip(np.floor(x).astype(int), 0, nx - 2)
    t = (x - i)[:, None, None]
    d = half[i] * (1.0 - t) + half[i + 1] * t
    f[:, :top] = _smin(leg, d, 0.05)
    join = (smooth(0.26, 0.36, y) * smooth(0.56, 0.46, y))[None, :, None]  # (the post's top lost in the calf: no cuff)
    f[:, :top] += (gaussian_filter(f, 3.4)[:, :top] - f[:, :top]) * join
    _SHAPED.append(_surface(_snouted(f, lo), lo))
    return _SHAPED[0]
