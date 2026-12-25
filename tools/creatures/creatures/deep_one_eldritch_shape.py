"""
The eldritch Deep One's body (docs/creature_models/deep_one.md): the Deep One's own (deep_one.py: its mesh, its rig, its texture), remodelled in
code (the author, 2026-12-24: "you could just use the same deep one but remodel and texture it a little bit in code"). The tale has them "half
ichthyic and half batrachian", "blasphemous fish-frogs"; the lean one leans to the fish, and this one goes the rest of the way over to the frog:
the trunk swollen and broad on a frog's haunches, the white belly hanging, a pouch at the throat, the head broad as the shoulders with the
"prodigious bulging eyes" half as big again, the "palpitating gills" stood out at its neck, the paws long and wide for their webs, and "the ridges of
their backs ... scaly" raised into one keel.

How: every bone is given a stretch of its own along it and about it (GROW), its children carried out by it, and each point of the skin goes as
the bones that hold it go, by the shares they hold it with (the rig's own weights, so nothing opens at a joint); then what is no bone's (the
belly, the pouch, the eyes, the gills, the keel) is swollen where it stands. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import copy

import numpy as np
from scipy.spatial import cKDTree

import deep_one as lean
from region_skin import smooth

SIZE = 0.937  # the whole of it, after its parts are grown
GROW = {  # a bone's stretch: across, up and ahead for the trunk's and the head's; along itself and about itself for the limbs'
    'root': (1.0, 1.0, 1.0), 'hips': (2.05, 1.05, 1.60), 'spine': (2.25, 1.10, 1.70), 'chest': (1.95, 1.05, 1.60), 'neck': (1.90, 0.62, 1.45),
    'head': (1.72, 1.10, 1.30), 'jaw': (1.80, 1.25, 1.36), 'throat': (1.80, 1.50, 1.40),
    'clav': (1.75, 1.10, 1.45), 'arm': (1.25, 1.95), 'fore': (1.25, 1.85), 'hand': (1.45, 1.75), 'th': (1.55, 1.70), 'f1': (1.55, 1.70), 'f2': (1.55, 1.70),
    'thigh': (1.04, 2.35), 'shin': (1.00, 1.85), 'foot': (2.00, 1.35, 1.60), 'toe': (2.00, 1.35, 1.60), 'gill': (1.7, 1.6, 1.6),
}
EYES = {'L': (0.1474, 1.802, 0.2413), 'R': (-0.1336, 1.8035, 0.2422)}  # the lean one's balls: their middles
EYE_R, EYE_GROW = 0.0635, 1.42  # their radius, and how many times as big these are
_MADE = []


def _bone(name):
    return name[:-1] if name[-1] in 'LR' and name[:-1] in GROW else name


def _stretch(sk, i):
    """The bone's stretch as a matrix."""
    g = GROW[_bone(sk.names[i])]
    if len(g) == 3:
        return np.diag(g)
    kids = sk.children(i)
    d = sk.tail.get(sk.names[i], sk.head[kids[0]] if kids else sk.head[i]) - sk.head[i]
    d = d / np.linalg.norm(d)
    return g[1] * np.eye(3) + (g[0] - g[1]) * np.outer(d, d)


class _Carried:
    """Where each bone's head goes and how it is stretched: points of the lean body carried by a bone, or by the shares of many."""

    def __init__(self, sk):
        self.sk = sk
        self.A = [_stretch(sk, i) for i in range(len(sk.names))]
        self.head = [np.zeros(3)] * len(sk.names)
        for i in range(len(sk.names)):
            p = sk.parent[i]
            self.head[i] = sk.head[i].copy() if p < 0 else self.head[p] + self.A[p] @ (sk.head[i] - sk.head[p])

    def by(self, i, p):
        return self.head[i] + (np.asarray(p, float) - self.sk.head[i]) @ self.A[i].T

    def all(self, p, w):
        out = np.zeros_like(p)
        for i in range(len(self.sk.names)):
            on = w[:, i] > 0
            if on.any():
                out[on] += w[on, i, None] * self.by(i, p[on])
        return out


def _bump(p, at, half):
    """1 at `at`, falling smoothly to nothing at the ellipsoid of half-widths `half` about it."""
    r = np.linalg.norm((p - np.asarray(at, float)) / np.asarray(half, float), axis=1)
    return smooth(1.0, 0.0, r)


def red(col):
    """How much a colour is the frills' red."""
    return smooth(0.10, 0.28, col[:, 0] - np.maximum(col[:, 1], col[:, 2]))


def _evened(p, v, at, far, many=40):
    """`v` evened over the points near each within `far` of `at`: a whole frill goes as one, not each fleck of its red."""
    on = np.linalg.norm(p - np.asarray(at), axis=1) < far
    some = np.flatnonzero(on)[::3]
    out = v.copy()
    out[on] = v[some][cKDTree(p[some]).query(p[on], k=many)[1]].mean(1)
    return out


def _swell(p, was, n, col, w, sk, go):
    """What no bone's stretch gives, on the points as carried (`p`), told by where they were on the lean body (`was`, its normals `n`, its colours, its weights `w`)."""
    x, y, z = was.T
    ahead = smooth(-0.1, 0.5, n[:, 2])
    out = p.copy()
    # "white bellies": it hangs, low and before it, and the sides swell with it
    out += (_bump(was, (0.0, 1.235, -0.10), (0.30, 0.235, 0.26)) * ahead)[:, None] * [0.0, -0.04, 0.34]
    out += (_bump(was, (0.0, 1.42, -0.02), (0.26, 0.24, 0.26)) * ahead)[:, None] * [0.0, -0.05, 0.09]
    flank = _bump(was, (0.0, 1.22, -0.18), (0.30, 0.26, 0.30)) * smooth(0.02, 0.14, np.abs(x)) * w[:, [sk.index(b) for b in ('hips', 'spine', 'chest')]].sum(1)
    out += (flank * np.sign(x))[:, None] * [0.12, 0.0, 0.0]
    # the hump: the shoulders and the back stood up over the head, which is sunk between them
    hump = _bump(was, (0.0, 1.60, -0.24), (0.42, 0.34, 0.26)) * w[:, [sk.index(b) for b in ('neck', 'chest', 'spine', 'clavL', 'clavR')]].sum(1)
    out += hump[:, None] * [0.0, 0.11, -0.10]
    # a frog's pouch under the jaw
    pouch = _bump(was, (0.0, 1.585, 0.12), (0.17, 0.11, 0.20)) * smooth(0.2, -0.4, n[:, 1])
    out += pouch[:, None] * [0.0, -0.085, 0.04]
    # "prodigious bulging eyes": each ball and its lids grown about its middle, and out
    for s, c in EYES.items():
        c = np.asarray(c)
        near = smooth(2.1, 1.06, np.linalg.norm(was - c, axis=1) / EYE_R)
        mid = go.by(sk.index('head'), c)
        out += near[:, None] * ((was - c) * EYE_GROW - (p - mid) + np.array([0.030 * np.sign(c[0]), 0.030, 0.016]))  # (round, whatever the head's stretch)
    # "the ridges of their backs were scaly": one keel of scales from the crown to the haunches, each scale's edge standing over the next
    back = smooth(0.15, -0.35, n[:, 2]) * smooth(1.02, 1.12, y) * smooth(1.93, 1.80, y)
    step = ((1.93 - y) / 0.092) % 1.0
    keel = np.exp(-(x / 0.045) ** 2) * back * (0.35 + 0.65 * step ** 1.5)
    out += keel[:, None] * np.array([0.0, 0.30, -0.95]) * 0.085
    # "palpitating gills": the frills stood out behind the jaws, the red of them furthest
    frill = _bump(was, (0.0, 1.70, -0.03), (0.42, 0.30, 0.30)) * smooth(0.07, 0.15, np.abs(x)) * _evened(was, red(col), (0.0, 1.70, -0.03), 0.45)
    out += frill[:, None] * np.stack([np.where(x > 0, 0.40, -0.52), 0.04 + 0.0 * x, 0.04 + 0.0 * x], 1)  # (Tripo's right frill lies closer)
    return out


def made():
    """The body (tripo.Body's: its points remodelled, its texture and triangles the lean one's), the weights that hold it, and how its
    places were carried: read once."""
    if not _MADE:
        import mesh_ops
        body = lean.made()
        sk = lean.skeleton()
        w = body.weights(sk.names, lean._shares(body))
        go = _Carried(sk)
        n = mesh_ops.normals(body.P, body.T)
        col = _painted(body)
        p = _swell(go.all(body.P, w), body.P, n, col, w, sk, go)
        floor = float(p[:, 1].min())
        new = copy.copy(body)
        new.P = (p - [0.0, floor, 0.0]) * SIZE
        new._tree = new._tris = None
        _MADE.append((new, w, lambda i, q: (go.by(i, q) - [0.0, floor, 0.0]) * SIZE, sk, (body.P, n, col)))
    return _MADE[0]


def _painted(body):
    """The texture's colour at each of the body's points (its triangles' corners hold the places on the picture)."""
    h, wd = body.tex.shape[:2]
    uv = np.zeros((len(body.P), 2))
    uv[body.T.reshape(-1)] = body.UV.reshape(-1, 2)
    u = np.clip((uv[:, 0] * wd).astype(int), 0, wd - 1)
    v = np.clip(((1.0 - uv[:, 1]) * h).astype(int), 0, h - 1)
    return body.tex[v, u].astype(float) / 255


def at(bone, p):
    """A place on the lean body, carried with `bone`: where it is on this one."""
    _, _, by, sk, _ = made()
    return by(sk.index(bone), np.asarray(p, float))
