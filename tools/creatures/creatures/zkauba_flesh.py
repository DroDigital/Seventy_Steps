"""
Zkauba out of his costume: his own flesh (docs/creature_models/zkauba.md, Phase 19a), "rugose, partly squamous", a "clawed, tapir-snouted" thing.
Three pieces Tripo AI made are cut and joined here: the trunk with its two legs, the strips that hung before its belly taken off; the head, set
straight (it was generated looking a little aside) and cut below the neck; and the snout, joined on where the head's own muzzle ended, so that it
droops over the mouth. A black wet ball is set in each eye. His arms, claws, key and clock are zkauba_props.py's and zkauba_clock.py's.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import zkauba_pieces as made
from zkauba_dress import ball
from zkauba_pieces import smooth, unit

K = 1.54  # metres to the trunk's height as generated (from his soles to the stump of its neck)
HEAD = 0.415  # metres to the head's
SET = np.array([0.0, 1.405, 0.037])  # where the head's own foot is put
SNOUT, THICK = 0.56, 1.36  # heads' heights to the snout's, and how much thicker than it was made it is drawn: a tapir's is short
BLUNT = 0.62  # and how much thicker again toward its end: drawn to a point it was a beak at ten metres (looked at in the game, 2026-12-23)
STOUT, WAIST = 0.0135, 0.0125  # trunk's heights his legs and his waist are filled out by, for the same reason: they were bones
ROOT = np.array([0.0, 0.440, 0.270])  # in the head's frame: where the snout's root is laid, in the muzzle
DOWN = unit(np.array([0.0, -0.700, 0.714]))  # and the way it is laid from there: on along the muzzle, a little steeper
ENDS = 0.110  # how far along it the head's own muzzle is kept
LONG = 0.475  # to the snout's tip
OWN = (np.array([0.0, 0.80, -0.085]), unit(np.array([0.0, -0.80, 0.245])))  # the snout as generated: its root and its way
MOUTH = ((0.13, 0.345), (0.38, 0.235))  # the line of the open mouth (ahead, high), in the head's frame
EYE = np.array([0.168, 0.612])  # how far out and how high each eye is in the head's frame
BALL = 0.060
NECK = 0.115  # the height on the head it is cut at
FRONT = np.array([(0.40, 0.200), (0.44, 0.075), (0.50, 0.058), (0.60, 0.062), (0.64, 0.072), (0.69, 0.092), (0.74, 0.115), (0.78, 0.30)])  # nothing of the trunk is kept ahead of this
TRIS = {'trunk': 7000, 'head': 4300}
VOXEL, FINE = 0.0060, 0.0085
VERSION = 'v4'


def place(q):
    return np.asarray(q, float) * K


def set_on(q):
    """A place in the head's frame, on him."""
    return SET + HEAD * np.asarray(q, float)


def mouth(z):
    """The height of the mouth's line at `z` ahead, in the head's frame."""
    (z0, y0), (z1, y1) = MOUTH
    return y0 + (np.asarray(z, float) - z0) * (y1 - y0) / (z1 - z0)


def along(q):
    """How far along the snout a place in the head's frame is, and how far off its middle line."""
    d = np.asarray(q, float) - ROOT
    s = d @ DOWN
    return s, np.linalg.norm(d - np.outer(s, DOWN), axis=1)


@lru_cache(maxsize=1)
def straight():
    """How the head as generated is turned and moved to look ahead: (a turn as a matrix, what is taken off x)."""
    from scipy.spatial import cKDTree

    def make():
        P = made.seen('head', 6000)[0]
        P = P[P[:, 1] > 0.12]
        best = (9.0, 0.0, 0.0)
        for step, span in ((4.0, 16.0), (1.0, 4.0), (0.25, 1.0)):
            at = best[1]
            for yaw in np.arange(at - span, at + span + 1e-6, step):
                c, s = np.cos(np.radians(yaw)), np.sin(np.radians(yaw))
                q = P @ np.array([[c, 0.0, s], [0.0, 1.0, 0.0], [-s, 0.0, c]]).T
                for off in np.arange(-0.03, 0.0601, 0.006):
                    r = q - [off, 0.0, 0.0]
                    far = np.minimum(cKDTree(r).query(r * [-1.0, 1.0, 1.0])[0], 0.05).mean()
                    if far < best[0]:
                        best = (far, yaw, off)
        return {'turn': np.array(best)}
    far, yaw, off = made.kept('straight', VERSION, make)['turn']
    c, s = np.cos(np.radians(yaw)), np.sin(np.radians(yaw))
    return np.array([[c, 0.0, s], [0.0, 1.0, 0.0], [-s, 0.0, c]]), float(off)


def ahead(q, n=False):
    """A place (or a way, if `n`) of the head as generated in the head's own frame, looking ahead."""
    m, off = straight()
    out = np.asarray(q, float) @ m.T
    return out if n else out - [off, 0.0, 0.0]


def snouted(q, n=False):
    """A place (or a way) of the snout as generated, laid in the head's frame."""
    a, b = OWN[1], DOWN
    c, s = a[1] * b[1] + a[2] * b[2], a[1] * b[2] - a[2] * b[1]
    turn = np.array([[1.0, 0.0, 0.0], [0.0, c, -s], [0.0, s, c]])
    q = np.asarray(q, float)
    if n:
        return q @ turn.T
    d = q - OWN[0]
    s = d @ OWN[1]
    thick = THICK * (1.0 + BLUNT * smooth(0.15, 0.80, s))[:, None]
    return ROOT + SNOUT * (np.outer(s, OWN[1]) + thick * (d - np.outer(s, OWN[1]))) @ turn.T


def _field(P, T, at, n, far=0.05, put=lambda q: q, spin=lambda q: q):
    import mesh_ops
    import tripo_field
    return tripo_field.filled(tripo_field.signed(put(P), unit(spin(mesh_ops.normals(P, T))), at, far=far), n, far).reshape(n)


def _joined(a, b, k):
    """Two fields as one, run together where they meet within `k`."""
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b + (a - b) * h - k * h * (1.0 - h)


def _cut():
    def make():
        from scipy.ndimage import gaussian_filter
        out = {}
        P, T = made.piece('trunk')[3:]
        lo, n, at = made.grid(P.min(0) - 0.05, P.max(0) + 0.05, VOXEL)
        f = _field(P, T, at, n)
        q = at.reshape(*n, 3)
        before = np.interp(q[..., 1], *FRONT.T) - 1.2 * np.maximum(0.0, np.abs(q[..., 0]) - 0.055)
        f = np.where((q[..., 1] > 0.41) & (q[..., 1] < 0.78), np.maximum(f, q[..., 2] - before), f)
        gap = 0.013 - np.abs(q[..., 0] + 0.001)  # (between his thighs, where the strips' roots ran together)
        f = np.where(q[..., 1] < 0.545, np.maximum(f, gap), f)
        f = f - STOUT * smooth(0.50, 0.38, q[..., 1]) * smooth(0.035, 0.085, q[..., 1])
        f = f - WAIST * smooth(0.46, 0.55, q[..., 1]) * smooth(0.76, 0.66, q[..., 1])
        out['trunkP'], out['trunkT'] = made.drawn(gaussian_filter(f, 0.55), lo, n, VOXEL)
        P, T = made.piece('head')[3:]
        lo, n, at = made.grid((-0.36, -0.04, -0.50), (0.36, 1.05, 0.80), FINE)
        q = at.reshape(*n, 3)
        f = _field(P, T, at, n, put=ahead, spin=lambda v: ahead(v, True))
        s, _ = along(at)
        lip = (q[..., 1] > mouth(q[..., 2]) - 0.012) & (q[..., 2] > 0.05)
        f = np.where(lip, np.maximum(f, s.reshape(n) - ENDS), f)
        P, T = made.piece('snout')[3:]
        g = _field(P, T, at, n, put=snouted, spin=lambda v: snouted(v, True))
        f = _joined(np.maximum(f, NECK - q[..., 1]), g, 0.075)
        out['headP'], out['headT'] = made.drawn(gaussian_filter(f, 0.55), lo, n, FINE)
        return out
    key = (K, HEAD, SNOUT, THICK, tuple(ROOT), tuple(DOWN), ENDS, MOUTH, NECK, tuple(FRONT.ravel()), VOXEL, FINE, BLUNT, STOUT, WAIST, VERSION)
    d = made.kept('flesh', key, make)
    return {k: (np.asarray(v, int) if k[-1] == 'T' else v) for k, v in d.items()}


def _brought():
    def make():
        d, out = _cut(), {}
        P = d['trunkP']
        feet = smooth(0.11, 0.05, P[:, 1])
        out['trunkP'], out['trunkT'] = made.brought(P, d['trunkT'], TRIS['trunk'], [(np.array([0.0, 0.03, 0.03]), 1.35, feet)])
        P = d['headP']
        s, r = along(P)
        face = np.maximum(smooth(0.05, 0.12, s) * smooth(0.16, 0.12, r), smooth(0.05, 0.16, P[:, 2]))
        out['headP'], out['headT'] = made.brought(P, d['headT'], TRIS['head'], [(np.array([0.0, 0.38, 0.35]), 1.45, face)])
        return out
    d = made.kept('flesh_brought', (tuple(TRIS.items()), K, HEAD, SNOUT, THICK, tuple(ROOT), tuple(DOWN), ENDS, MOUTH, NECK, tuple(FRONT.ravel()), BLUNT, STOUT, WAIST, VERSION), make)
    return {k: (np.asarray(v, int) if k[-1] == 'T' else v) for k, v in d.items()}


@lru_cache(maxsize=1)
def eyes():
    """Where each eye's ball is, in the head's frame: just within the lids."""
    P = made.seen('head')[0]
    P = ahead(P)
    out = {}
    for s, sign in (('L', 1.0), ('R', -1.0)):
        near = P[(np.hypot(P[:, 0] - sign * EYE[0], P[:, 1] - EYE[1]) < 0.030) & (P[:, 2] > 0.0)]
        z = float(np.percentile(near[:, 2], 80))
        out[s] = np.array([sign * EYE[0], EYE[1], z]) - 0.72 * BALL * unit(np.array([sign * 0.62, 0.05, 0.78]))
    return out


@lru_cache(maxsize=1)
def pieces():
    """{name: (points, triangles, cloud (points, normals, colours, places in the piece's own frame))}, each where it is on him."""
    import mesh_ops
    d = _brought()
    Q, N, C = made.seen('trunk', 110000)
    on = (Q[:, 2] < np.interp(Q[:, 1], *FRONT.T) + 0.004) | (Q[:, 1] > 0.78) | (Q[:, 1] < 0.41)
    out = {'trunk': (place(d['trunkP']), d['trunkT'], (place(Q[on]), N[on], C[on], Q[on]))}
    Q, N, C = made.seen('head', 90000)
    q, n = ahead(Q), ahead(N, True)
    s, _ = along(q)
    lip = (q[:, 1] > mouth(q[:, 2]) - 0.012) & (q[:, 2] > 0.05)
    on = (q[:, 1] > NECK - 0.02) & ~(lip & (s > ENDS))
    R, M, D = made.seen('snout', 40000)
    r, m = snouted(R), snouted(M, True)
    past = along(r)[0] > ENDS - 0.02
    raw = np.concatenate([q[on], r[past]])
    out['head'] = (set_on(d['headP']), d['headT'], (set_on(raw), np.concatenate([n[on], m[past]]), np.concatenate([C[on], D[past]]), raw))
    for s, at in eyes().items():
        p, t = ball(set_on(at), BALL * HEAD, (6, 9))
        out['eye' + s] = (p, t, (p, mesh_ops.normals(p, t), np.full((len(p), 3), 0.05), p - set_on(at)))
    return out


def shells():  # (for a look at them)
    from shelled import Shell
    return [Shell(k, p, t, c, {}) for k, (p, t, c) in pieces().items()]
