"""
The eldritch serpent man's body (docs/creature_models/serpent_man.md, "Its eldritch form"). The author, 2026-12-24: "the serpent man eldritch looks
crude/bad", of the hooded coil built in code; and "only from the tale", which has of them only "the serpent-men of Valusia": men that are serpents, and
serpents that are men. So it is the body Tripo AI made for the standing one's second try (`a2`, the sheet has its task), a scaled man with a serpent's head
and neck, long arms and a cloth about its waist, not taken then because a tail grew between its legs. Here the legs are cut away under the cloth and the tail,
grown thick and long (serpent_man_eldritch_tail.py), is what he goes on.

`a2` is drawn again as a closed skin on a fine grid (tripo_field.py), so that two things can be cut in it: the legs, off under the cloth's wrap, and the line of
its shut mouth, so that the jaw opens. The cloth's hanging end is lifted off the thighs it lay on as a sheet of its own (`flap`). Its texture is Tripo's,
found again where each point came from (`cloud`). His left is +x, he faces +z; metres. The places below are read on the body as generated, 2.3 m high.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import serpent_man_eldritch_tail as tails
import tripo

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'serpent_man_eldritch')
READ = 2.3
K = 2.05 / READ  # how much of that size he is grown to: from the cloth to the crown 0.9 m, as a man's
SHIFT = np.array([0.013, -0.300, -0.325])  # the waist brought over the middle, and down to where the tail bears it
VOXEL = 0.0055
SHAPE = 'v1'
CUT = (1.222, 0.290, 0.52)  # the legs' cut: its height at the front of the cloth, how much it climbs for each metre back, and the front it is counted from
MOUTH = np.array([(0.60, 2.128), (0.66, 2.108), (0.71, 2.082), (0.76, 2.057), (0.83, 2.054)])  # the shut lips' line: (ahead, up)
SLIT = 0.0034  # half the gap cut along it, metres (as he stands), which is then closed again to a hair's (`shut`)
HAIR = 0.0010  # what is left between the shut lips, to either side of their line (as generated): it tells whose each is
HINGE = 0.625  # how far back the cut runs
LIGHT = 90000  # what the drawn skin is collapsed to before the pipeline's own collapse
TAIL_LINE = [(0.0, 0.975, 0.004), (0.0, 0.62, -0.030), (0.0, 0.385, -0.105), (0.0, 0.225, -0.270), (0.0, 0.172, -0.500), (0.0, 0.165, -0.95), (0.0, 0.135, -1.70),
             (0.0, 0.075, -2.35), (0.0, 0.022, -2.95)]  # as it is bound: down from the waist and straight out behind along the ground
GIRTH = ([0.0, 0.03, 0.065, 0.14, 0.25, 0.46, 0.71, 0.88, 1.0], [0.080, 0.122, 0.142, 0.160, 0.170, 0.158, 0.110, 0.055, 0.010])  # its half thickness at each share of it
TAIL_TRIS = 60000
_KEPT = {}


def once(f):
    def get():
        if f.__name__ not in _KEPT:
            _KEPT[f.__name__] = f()
        return _KEPT[f.__name__]
    get.__name__ = f.__name__
    get.__doc__ = f.__doc__
    return get


def at(p):
    """A place read on the body as generated, where it is on him."""
    return np.asarray(p, float) * K + SHIFT


def back(p):
    """And a place on him, where it is on the body as generated."""
    return (np.asarray(p, float) - SHIFT) / K


@once
def made():
    """The body as generated, 2.3 m high."""
    return tripo.Body('serpent_man_eldritch', READ)


def lips(z):
    """The height of the shut mouth's line at `z` ahead (as generated)."""
    return np.interp(z, MOUTH[:, 0], MOUTH[:, 1])


def inside(q):
    """How deep each place (as generated) lies within the generated skin."""
    if 'skin' not in _KEPT:
        from scipy.spatial import cKDTree
        P, T = made().welded()
        c = P[T].mean(1)
        _KEPT['skin'] = cKDTree(np.concatenate([P, c]))
    return _KEPT['skin'].query(q)[0]


def under_cloth(p):
    """How far each place (as generated) is above the legs' cut: below nought it goes."""
    return p[:, 1] - (CUT[0] + CUT[1] * (CUT[2] - p[:, 2]))


def _kept(name, key, make):
    """What `make()` gives (a dictionary of arrays), kept in the work folder until `key` changes."""
    path = os.path.join(WORK, f'{name}_{hashlib.sha1(repr(key).encode()).hexdigest()[:12]}.npz')
    if not os.path.exists(path):
        out = make()
        np.savez(path, **out)
        return out
    d = np.load(path)
    return {n: d[n] for n in d.files}


def _drawn():
    """The upper body's skin drawn again on the grid, the legs and the mouth's line cut (as generated)."""
    import mesh_ops
    import sdf
    import tripo_field
    step = VOXEL / K
    shell = _kept('closed', (step, 'closed'), lambda: dict(zip(('Q', 'S', 'N'), tripo_field.closed(*made().welded(), step * 0.6))))
    Q, N = shell['Q'], shell['N']
    lo, hi = np.array([Q[:, 0].min(), 1.08, 0.16]) - 3 * step, Q.max(0) + 3 * step
    n = tuple(np.ceil((hi - lo) / step).astype(int) + 1)
    g = tripo_field.grid(lo, n, step)
    near = Q[:, 1] > 0.95
    f = tripo_field.filled(tripo_field.signed(Q[near], N[near], g, far=0.05), n, 0.05)
    legs = np.where(np.abs(g[:, 0]) < 0.44, -under_cloth(g), -1.0)
    f = np.maximum(f, legs)  # (the hands hang lower than the cut, and are kept)
    slot = np.maximum(np.abs(g[:, 1] - lips(g[:, 2])) - SLIT / K, HINGE - g[:, 2])
    f = np.where(np.abs(g[:, 0]) < 0.2, np.maximum(f, -slot), f)
    pts, quads = sdf.surface_nets(np.asarray(f, np.float32).reshape(n), lo, step)
    pts, quads = tripo_field.largest(pts, quads)
    quads = np.asarray(quads, int)
    tris = np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])
    P, T = mesh_ops.decimate(pts, tris, LIGHT)
    return {'P': P, 'T': np.asarray(T, int)}


def shut(q):
    """The two lips brought together on the line they were cut along, and what lies near them with them."""
    off = q[:, 1] - lips(q[:, 2])
    half = SLIT / K
    near = np.clip((0.045 - np.abs(off)) / (0.045 - half), 0.0, 1.0) * np.clip((q[:, 2] - HINGE + 0.03) / 0.03, 0.0, 1.0) * (np.abs(q[:, 0]) < 0.2)
    out = q.copy()
    out[:, 1] -= np.sign(off) * np.minimum((half - HAIR) * near, np.maximum(np.abs(off) - HAIR, 0.0))
    return out


@once
def upper():
    """Him from the cloth up, where he stands: points, triangles."""
    d = _kept('upper', (SHAPE, VOXEL, K, CUT, MOUTH.tolist(), SLIT, HINGE, LIGHT), _drawn)
    return at(shut(d['P'])), d['T']


def girth(s):
    return np.interp(s, *GIRTH)


@once
def line():
    """The tail's middle as it is bound, evenly told (tails.SAMPLES places)."""
    from scipy.interpolate import CubicSpline
    j = np.array(TAIL_LINE)
    along = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(j, axis=0), axis=1))])
    return tails.resampled(CubicSpline(along, j)(np.linspace(0.0, along[-1], 1200)), tails.SAMPLES)[0]


@once
def straight():
    return tails.Straight(*made().welded())


def _laid():
    import mesh_ops
    st = straight()
    P, s = st.laid(line(), (0.0, 0.0, -1.0), girth)
    root = np.flatnonzero(s < 0.012)  # (its open root closed with a lid, well inside the cloth)
    P, T = mesh_ops.decimate(np.vstack([P, line()[0]]), st.T, TAIL_TRIS)
    return {'P': P, 'T': np.asarray(T, int), 'root': root[:1]}


@once
def tail():
    """The tail as it is bound: points, triangles, its open root lidded."""
    d = _kept('tail', (SHAPE, 'lid', TAIL_LINE, GIRTH, TAIL_TRIS, tails.TOP, tails.SEEDS.tolist()), _laid)
    P, T = d['P'], d['T']
    used, inverse = np.unique(T, return_inverse=True)
    return lidded(P[used], inverse.reshape(-1, 3))


def lidded(P, T):
    """The mesh with each open rim closed by a fan to its middle."""
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    there = {(int(a), int(b)) for a, b in e}
    onward = {b: a for a, b in there if (b, a) not in there}  # (a rim's edges, walked the other way round)
    pts, tris = [P], [T]
    count = len(P)
    while onward:
        loop = [next(iter(onward))]
        while loop[-1] in onward:
            loop.append(onward.pop(loop[-1]))
        loop = loop[:-1]
        if len(loop) > 2:
            pts.append(P[loop].mean(0)[None])
            tris.append(np.array([(loop[k], loop[(k + 1) % len(loop)], count) for k in range(len(loop))]))
            count += 1
    return np.concatenate(pts), np.concatenate(tris)


@once
def joined():
    """Him and his tail in one mesh: points, triangles, how many of the points are the upper body's."""
    P, T = upper()
    Q, S = tail()
    return np.concatenate([P, Q]), np.concatenate([T, S + len(P)]), len(P)


def along(points):
    """How far each place is along the tail as it is bound (0 its root, 1 its tip), and how far round from its back: -1 its belly, 1 the ridge."""
    c = line()
    p = np.asarray(points, float)
    s, _ = tails.nearest(c, p)
    s = s / tails.resampled(c, 2)[1]
    d, side, up = tails.frames(c, (0.0, 0.0, -1.0))
    k = np.clip(np.round(s * (tails.SAMPLES - 1)).astype(int), 0, tails.SAMPLES - 1)
    off = p - c[k]
    a, b = (off * side[k]).sum(1), (off * up[k]).sum(1)
    r = np.maximum(np.hypot(a, b), 1e-6)
    return s, a / r, b / r
