"""
The Yekubian's trunk (docs/creature_models/yekubian.md, Phase 18a): "a gigantic, pale-grey worm or centipede, as large around as a man and
twice as long, with a disc-like, apparently eyeless, cilia-fringed head bearing a purple central orifice", its "fore part raised vertically",
"a fan-shaped tail of some grey membrane" at its end. Tripo AI made it (the sheet's take a2, brought by tripo_body.py to build/yekubian) as
one evenly thick ringed tube bent in a C, its comb on the hollow side. Here that C is straightened on its own middle line and laid along a
rest line of our own: the hind part level on its legs, a bend, the fore part raised, and the neck bent forward to the disc, which faces
ahead 1.5 m from the ground. The hollow side of the C becomes the back. Its girth is worked a little on the way: a neck behind the disc, a
chest where the arms leave it, a slighter tail.

A place on it is (s, a, b): how far down the line from the disc's face, how far to its left, how far toward its back. The generated points
keep theirs, so the page's colours are read where each was laid (`cloud`). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import tripo

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'yekubian')

LONG = 3.60  # from the disc's face to the end of the fan: "as large around as a man and twice as long"
FACE, END = 0.040, 1.325  # where those are along the line of the C, as generated
SOURCE = ((0.0500, 0.9280), (-0.0170, 0.8926), (-0.0795, 0.8460), (-0.1369, 0.7933), (-0.1834, 0.7309), (-0.2214, 0.6628), (-0.2450, 0.5887),
          (-0.2478, 0.5111), (-0.2310, 0.4353), (-0.1934, 0.3670), (-0.1388, 0.3115), (-0.0725, 0.2707), (-0.0053, 0.2311), (0.0658, 0.1993),
          (0.1307, 0.1558), (0.1907, 0.1063), (0.2578, 0.0666), (0.3266, 0.0297))  # its middle line as generated: ahead, up
REST = ((0.470, 1.492), (0.330, 1.486), (0.212, 1.428), (0.128, 1.312), (0.086, 1.160), (0.064, 0.995), (0.034, 0.830), (-0.022, 0.670),
        (-0.118, 0.523), (-0.262, 0.410), (-0.450, 0.350), (-0.700, 0.330), (-1.000, 0.326), (-1.400, 0.316), (-1.800, 0.296), (-2.500, 0.250))
#  the rest line from the disc's face to past the fan's end: ahead, up
GIRTH = ((-0.10, 1.16), (0.00, 1.16), (0.09, 1.12), (0.18, 0.90), (0.27, 0.80), (0.36, 0.83), (0.50, 0.96), (0.75, 1.06), (1.05, 1.06), (1.50, 1.02),
         (2.00, 1.00), (2.40, 0.92), (2.80, 0.80), (3.05, 0.76), (3.25, 0.92), (3.70, 1.00))  # how much of its own girth it has at each place: metres down it, share
FACE_AT = ((0.10, -0.050), (0.12, -0.046), (0.15, -0.034), (0.17, -0.024), (0.19, -0.015), (0.21, -0.008), (0.24, -0.002), (0.28, 0.000))
#  the disc's face, a low dome about its hole: from its middle, how far it stands before its rim (metres; less than nothing: ahead)
LUMPS = 0.08  # the share of the generated warts left on it: "a disc", blank but for the hole
VOXEL = 0.0065  # the closed shell's grid
SHAPE = 'v2'
TRIS = 2520  # what the trunk, its disc and its fan are collapsed to
LARGER = ((0.0, 2.1), (3.1, 1.45))  # (the disc and the fan drawn so much larger while it is done: places down the line, how much)
STEP = 0.004  # a line's samples
_MADE, _LINES, _SHELL, _CLOUD = [], {}, [], []


class Line:
    """A curve in the body's middle plane through (ahead, up) points: its places every STEP metres (or units), the way along it, and the
    way of the back, square to it. `turn` is 1 where the back is to the left of the way along (seen from its right side), else -1."""

    def __init__(self, points, turn):
        from scipy.interpolate import CubicSpline
        p = np.asarray(points, float)
        s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        for _ in range(4):  # (the spline's own length put back as its measure)
            u = np.linspace(0.0, s[-1], 6000)
            q = CubicSpline(s, p)(u)
            s = np.interp(s, u, np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]))
        curve = CubicSpline(s, p)
        self.S = np.arange(0.0, s[-1], STEP)
        c, t = curve(self.S), curve(self.S, 1)
        t /= np.linalg.norm(t, axis=1, keepdims=True)
        zero = np.zeros(len(c))
        self.C = np.stack([zero, c[:, 1], c[:, 0]], 1)
        self.T = np.stack([zero, t[:, 1], t[:, 0]], 1)
        self.B = turn * np.stack([zero, -t[:, 0], t[:, 1]], 1)

    def near(self, points):
        """Where points lie by it: (how far along, how far to the left, how far toward the back)."""
        from scipy.spatial import cKDTree
        p = np.asarray(points, float)
        i = cKDTree(self.C[:, 1:]).query(p[:, 1:])[1]
        off = p - self.C[i]
        return self.S[i] + np.einsum('nk,nk->n', off, self.T[i]), p[:, 0], np.einsum('nk,nk->n', off, self.B[i])

    def at(self, s):
        """The place, the way along and the way of the back at lengths `s`, straight on past its ends."""
        s = np.asarray(s, float)
        held = np.clip(s, self.S[0], self.S[-1])
        read = lambda v: np.stack([np.interp(held, self.S, v[:, k]) for k in range(3)], -1)  # noqa: E731
        t, b = read(self.T), read(self.B)
        t /= np.linalg.norm(t, axis=-1, keepdims=True)
        b /= np.linalg.norm(b, axis=-1, keepdims=True)
        return read(self.C) + (s - held)[..., None] * t, t, b


def rest() -> Line:
    if 'rest' not in _LINES:
        _LINES['rest'] = Line(REST, 1.0)
    return _LINES['rest']


def source() -> Line:
    if 'source' not in _LINES:
        _LINES['source'] = Line(SOURCE, -1.0)
    return _LINES['source']


GROWN = LONG / (END - FACE)  # one unit as generated, metres


def made() -> tripo.Body:
    """The body as generated, one high (its texture read from it)."""
    if not _MADE:
        _MADE.append(tripo.Body('yekubian', 1.0))
    return _MADE[0]


def girth(s):
    g = np.asarray(GIRTH)
    return np.interp(s, g[:, 0], g[:, 1])


def place(s, a, b):
    """The point at a place on the laid trunk: metres down it, to its left, toward its back."""
    c, _, back = rest().at(s)
    return c + np.asarray(a, float)[..., None] * np.array([1.0, 0.0, 0.0]) + np.asarray(b, float)[..., None] * back


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _blank(s, r):
    """The disc's face eased to a plain low dome: places down the line `s` of points `r` from it, as they are to stand."""
    f = np.asarray(FACE_AT)
    even = np.interp(r, f[:, 0], f[:, 1])
    share = smooth(0.105, 0.125, r) * smooth(0.285, 0.255, r) * smooth(0.055, 0.030, s)
    return s + share * (1.0 - LUMPS) * (even - s)


def laid(points, normals=None):
    """Generated points where they lie on the rest line (and the ways they face): the C's own left becomes the right, its hollow the back."""
    s, a, b = source().near(points)
    at = (s - FACE) * GROWN
    k = GROWN * girth(at)
    p = place(_blank(at, k * np.hypot(a, b)), -a * k, b * k)
    if normals is None:
        return p
    i = np.clip(np.round(s / STEP).astype(int), 0, len(source().S) - 1)
    n = np.asarray(normals, float)
    _, t, back = rest().at(at)
    along, up = np.einsum('nk,nk->n', n, source().T[i]), np.einsum('nk,nk->n', n, source().B[i])
    m = along[:, None] * t + up[:, None] * back
    m[:, 0] -= n[:, 0]
    return p, m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)


def _key():
    return hashlib.sha1(repr((SHAPE, LONG, FACE, END, SOURCE, REST, GIRTH, FACE_AT, LUMPS, VOXEL)).encode()).hexdigest()[:10]


def shell():
    """The trunk laid, closed and set down: (points, triangles), dense; cached in build/yekubian."""
    if not _SHELL:
        path = os.path.join(WORK, f'trunk_{_key()}.npz')
        if not os.path.exists(path):
            import tripo_field
            P, T = made().welded()
            Q, S, _ = tripo_field.closed(laid(P), T, VOXEL)
            np.savez(path, P=Q, T=S)
        d = np.load(path)
        _SHELL.append((d['P'], d['T']))
    return _SHELL[0]


def trunk():
    """The trunk with its disc and its fan collapsed to their share of the budget: (points, triangles); cached beside the shell."""
    key = hashlib.sha1(repr((_key(), TRIS, LARGER, 'even')).encode()).hexdigest()[:10]
    path = os.path.join(WORK, f'trunk_low_{key}.npz')
    if not os.path.exists(path):
        import gug_reduce
        import mesh_ops
        import yekubian_even
        P, T = mesh_ops.decimate(*shell(), 60000)
        s = rest().near(P)[0]
        about = [(rest().at(LARGER[0][0] + 0.03)[0], LARGER[0][1], smooth(0.20, 0.10, s)),
                 (rest().at(LARGER[1][0])[0], LARGER[1][1], smooth(3.02, 3.15, s))]
        p, t = gug_reduce.collapsed(P, T, TRIS, about)
        p, t = yekubian_even.evened(p, t, P, mesh_ops.normals(P, T))
        np.savez(path, P=p, T=t)
    d = np.load(path)
    return d['P'], np.asarray(d['T'], int)


def cloud():
    """The generated points where they were laid, with the way each faces and its texture's colour: (points, normals, rgb)."""
    if not _CLOUD:
        import mesh_ops
        b = made()
        uv = np.zeros((len(b.P), 2))
        uv[np.asarray(b.T).ravel()] = np.asarray(b.UV, float).reshape(-1, 2)
        nrm = mesh_ops.normals(b.P, np.asarray(b.T, int))
        h, w = b.tex.shape[:2]
        rgb = b.tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), :3] / 255.0
        p, n = laid(b.P, nrm)
        _CLOUD.append((p, n, rgb))
    return _CLOUD[0]
