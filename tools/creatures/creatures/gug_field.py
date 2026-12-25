"""
The gug's pieces joined (docs/creature_models/gug.md, Phase 16b): the trunk with its straightened arms (gug_body.py) and the four paws
(gug_paw.py) are each remeshed closed, their signed distances laid on one grid, the ape's head cut away there to a dome of the shoulders
and a short neck, the great arm's end rounded at the fork and the forearms melted into it, and the one skin drawn again
(sdf.surface_nets). The head stays a closed shell of its own on a finer grid, sunk on the neck, so its lids and long lips are kept; its
four great fangs are cut off it here and laid again as shells of their own (gug_face.py). Every slow step is kept in build/gug.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import gug_body as gb
import gug_paw
import region_skin as rs
import tripo_field
from tripo_shaped import ellipsoid

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'gug')

VOXEL = 0.02  # the joined body's grid
FINE = 0.011  # the head's own grid
FAR = 0.10  # how far from a shell its distance is measured
DOME = {'at': (0.0, 3.60, -0.25), 'half': (1.90, 1.16, 1.00)}  # the shoulders' top, the ape's head cut off down to it
NAPE = {'at': (0.0, 4.55, -0.17), 'half': (0.46, 0.44, 0.31)}  # the short neck left standing in the head's underside
ELBOW = {'at': (1.73, 3.20, -0.62), 'long': 0.56, 'round': 0.57}  # the great arm's end, rounded past here
TRICEPS = {'from': (1.30, 3.98, -0.36), 'to': (1.72, 3.24, -0.62), 'round': (0.44, 0.54)}  # the great arm filled out above that end
FLANK = {'at': (2.10, 3.52), 'way': (0.80, 0.60)}  # tufts that stand off the great arm's outer side past this are shorn
HAUNCH = {'x': (0.30, 0.55), 'y': (0.75, 1.05, 2.45, 2.85), 'z': (0.55, 0.25)}  # where the ape's cut hands left a cleft in a flank, the other flank fills it
MELT = 0.13  # how softly the forearms run into the great arm, metres
LEFTOVER = {'x': (0.55, 0.70), 'y': (1.25, 1.45, 2.15, 2.35), 'z': (-0.40, -0.55)}  # where a fin of the ape's own left hand still stands off its haunch
SHAPE = 'v6'
FANGS = (  # where the head's own great fangs stand (its own frame at HEAD): cut off it
    ((-0.172, 0.625, 0.318), (-0.112, 0.742, 0.43)), ((0.120, 0.615, 0.318), (0.188, 0.735, 0.43)), ((-0.100, 0.738, 0.300), (-0.010, 0.795, 0.43)),
    ((-0.140, 0.440, 0.290), (-0.050, 0.512, 0.37)), ((0.055, 0.455, 0.268), (0.140, 0.518, 0.36)))


def _kept(name, make):
    """Arrays kept in the work folder under `name` (what makes them named in it)."""
    path = os.path.join(WORK, name + '.npz')
    if os.path.exists(path):
        d = np.load(path)
        return [d[k] for k in d.files]
    out = make()
    np.savez(path, *out)
    return list(out)


def _tag(*of):
    return hashlib.sha1(repr(of).encode()).hexdigest()[:10]


def smin(a, b, k):
    """The nearer of two distances, run together over `k` metres."""
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b + (a - b) * h - k * h * (1.0 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def _trunk():
    """The trunk remeshed closed, its arms straightened: points, normals."""
    def make():
        P, T = gb.body('trunk').welded()
        Q, _, N = tripo_field.closed(gb.straighten(P), T, VOXEL * 0.65)
        return Q, N
    return _kept('closed_trunk_' + _tag(gb.GROWN, gb.KEEP, VOXEL, tuple(gb.CROOK), tuple(gb.SHOULDER)), make)


def _paw():
    """The forearm and paw made ready (gug_paw.py): points, normals in its own frame."""
    closed = 'closed_paw_' + _tag(gb.ARM, gug_paw.GIRTH, gug_paw.FINE)
    whole = 'paw_' + _tag(closed, gug_paw.SHAPE, gug_paw.FINGERS, gug_paw.THUMB, gug_paw.SPURS, gug_paw.WEB, gug_paw.TOP)
    return _kept(whole, lambda: gug_paw.shell(lambda name, make: _kept(closed, make), smin, smax))


def _haunches(f, g, shape):
    """The trunk's field with each haunch and flank joined to the other's mirror image: what one lacks the other gives."""
    from scipy.ndimage import map_coordinates
    x = g[:, 0].reshape(shape)[:, 0, 0]
    y, z = g[:, 1], g[:, 2]
    at = np.stack(np.unravel_index(np.arange(len(g)), shape)).astype(float)
    at[0] = (-g[:, 0] - x[0]) / VOXEL
    other = map_coordinates(f.reshape(shape), at, order=1, mode='constant', cval=FAR)
    a, b, c, d = HAUNCH['y']
    here = rs.smooth(*HAUNCH['x'], np.abs(g[:, 0])) * rs.smooth(a, b, y) * rs.smooth(d, c, y) * rs.smooth(*HAUNCH['z'], z)
    f = np.where(here > 1e-3, smin(f, other + (1.0 - here) * 2 * FAR, 0.05), f)
    a, b, c, d = LEFTOVER['y']  # and what is left of the ape's own thumb, a fin on its left haunch, taken off: no prouder there than its right
    there = rs.smooth(*LEFTOVER['x'], g[:, 0]) * rs.smooth(a, b, y) * rs.smooth(d, c, y) * rs.smooth(*LEFTOVER['z'], z)
    return np.where(there > 1e-3, np.maximum(f, other - 0.015 - (1.0 - there) * 2 * FAR), f)


def _cut(f, g, shape):
    """The trunk's field with the ape's head taken off to the shoulders' dome and a short neck set there, the great arms' ends rounded."""
    f = _haunches(f, g, shape)
    top = (g[:, 1] > 3.70) & (np.abs(g[:, 0]) < 1.15)
    q = g[top]
    dome = ellipsoid(q, DOME['at'], DOME['half']) - 0.30 * rs.smooth(0.70, 1.15, np.abs(q[:, 0])) - 0.10 * rs.smooth(3.95, 3.70, q[:, 1])
    f[top] = smin(smax(f[top], dome, 0.10), ellipsoid(q, NAPE['at'], NAPE['half']), 0.16)
    f = smax(f, -1.24 - g[:, 2], 0.03)
    at = np.asarray(ELBOW['at'])
    a, b = np.asarray(TRICEPS['from']), np.asarray(TRICEPS['to'])
    for s in (1.0, -1.0):
        q = g * [s, 1.0, 1.0]
        near = np.flatnonzero((q[:, 0] > 0.8) & (q[:, 1] > 2.5) & (q[:, 1] < 4.7))
        t = np.clip((q[near] - a) @ (b - a) / ((b - a) @ (b - a)), 0.0, 1.0)
        full = np.linalg.norm(q[near] - a - t[:, None] * (b - a), axis=1) - (TRICEPS['round'][0] + (TRICEPS['round'][1] - TRICEPS['round'][0]) * t)
        f[near] = smin(f[near], full, 0.12)
        on = gb.is_arm(g, s) & ((q[:, 0] > 1.42) | (q[:, 1] > 2.9))
        r = q[on] - at
        along = r @ gb.LOWER
        across = np.linalg.norm(r - np.outer(along, gb.LOWER), axis=1)
        end = (np.hypot(np.maximum(along, 0.0) / ELBOW['long'], across / ELBOW['round']) - 1.0) * ELBOW['long']
        end = np.where(along > 0, end, np.maximum(end, -FAR) - 0.25 * np.clip(-along, 0.0, 0.4))
        idx = np.flatnonzero(on)
        f[idx] = smax(f[idx], end, 0.07)
        out = (q[:, 0] > 1.40) & (q[:, 1] > 3.0)
        off = (q[out][:, 0] - FLANK['at'][0]) * FLANK['way'][0] + (q[out][:, 1] - FLANK['at'][1]) * FLANK['way'][1]
        f[out] = smax(f[out], off, 0.03)
    return f


def _signed(Q, N, g, shape):
    """The signed distance to a closed shell on a grid, no farther than FAR; the cells shut in past that are inside."""
    return gug_paw.filled(gug_paw.signed(Q, N, g, FAR).reshape(shape), FAR)


def _join():
    """The joined skin: points, quads."""
    import sdf
    Q, N = _trunk()
    AQ, AN = _paw()
    laid = []
    for s in (1.0, -1.0):
        for which in 'AB':
            M, t = gb.lay(which, s)
            laid.append((s, AQ @ M.T + t, AN @ M.T))
    every = [Q] + [q for _, q, _ in laid]
    lo = np.min([q.min(0) for q in every], 0) - 0.06 - FAR
    hi = np.max([q.max(0) for q in every], 0) + 0.06 + FAR
    n = np.ceil((hi - lo) / VOXEL).astype(int) + 1
    whole = np.full(tuple(n), FAR, np.float32)

    def within(points, normals, edit=None):
        a = np.maximum(np.floor((points.min(0) - FAR - 0.04 - lo) / VOXEL).astype(int), 0)
        b = np.minimum(np.ceil((points.max(0) + FAR + 0.04 - lo) / VOXEL).astype(int) + 1, n)
        g = tripo_field.grid(lo + a * VOXEL, tuple(b - a), VOXEL)
        f = _signed(points, normals, g, tuple(b - a))
        if edit:
            f = edit(f.reshape(-1).astype(float), g, tuple(b - a)).reshape(tuple(b - a))
        return tuple(slice(i, j) for i, j in zip(a, b)), f
    at, f = within(Q, N, _cut)
    whole[at] = np.minimum(whole[at], f)
    pairs = {}
    for s, q, nn in laid:
        at, f = within(q, nn)
        if s not in pairs:
            pairs[s] = np.full(whole.shape, FAR, np.float32)
            pairs[s][at] = f
        else:
            pairs[s][at] = smin(pairs[s][at], f, 0.05)
    for s, f in pairs.items():
        near = f < FAR
        melted = smin(whole[near], f[near], MELT)
        whole[near] = np.where(np.minimum(whole[near], f[near]) < FAR * 0.98, melted, whole[near])
    pts, quads = sdf.surface_nets(whole, lo, VOXEL)
    pts, quads = tripo_field.largest(pts, quads)
    pts[:, 1] -= pts[:, 1].min()
    return pts, quads


_MADE = {}


def made(*more):
    """A name for everything that makes the joined skin and the head, and `more`."""
    return _tag(SHAPE, VOXEL, FINE, DOME, NAPE, ELBOW, TRICEPS, FLANK, HAUNCH, LEFTOVER, MELT, FANGS, gug_paw.SHAPE, gug_paw.FINGERS, gug_paw.THUMB, gug_paw.SPURS, gug_paw.GIRTH, gb.GROWN,
                gb.ARM, gb.HEAD, gb.KEEP, gb.RUN, gb.SPLIT, gb.SPLAY, gb.ELBOW_AT, tuple(gb.AXIS), tuple(gb.CROOK), tuple(gb.HEAD_AT), *more)


def joined():
    """The trunk, legs and forked arms as one skin (points, quads)."""
    if 'joined' not in _MADE:
        _MADE['joined'] = _kept('joined_' + made(), _join)
    return _MADE['joined']


def head():
    """The head as a closed shell of its own where it stands, its great fangs cut off (points, triangles)."""
    if 'head' not in _MADE:
        def closed():
            P, T = gb.body('head').welded()
            Q, _, N = tripo_field.closed(P, T, FINE * 0.8)
            return Q, N

        def make():
            import sdf
            Q, N = _kept('closed_head_' + _tag(gb.HEAD, FINE), closed)
            lo = Q.min(0) - 0.05
            n = tuple(np.ceil((Q.max(0) + 0.05 - lo) / FINE).astype(int) + 1)
            g = tripo_field.grid(lo, n, FINE)
            f = gug_paw.filled(gug_paw.signed(Q, N, g, 0.04).reshape(n), 0.04).reshape(-1)
            for a, b in FANGS:
                mid, half = 0.5 * (np.asarray(a) + b), 0.5 * (np.asarray(b) - a)
                f = np.maximum(f, -(np.abs(g - mid) - half).max(1))
            pts, quads = sdf.surface_nets(f.reshape(n).astype(np.float32), lo, FINE)
            pts, quads = tripo_field.largest(pts, quads)
            return pts, np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])
        P, T = _kept('head_' + _tag(gb.HEAD, FINE, FANGS, SHAPE), make)
        _MADE['head'] = [P + gb.HEAD_AT, np.asarray(T, int)]
    return _MADE['head']
