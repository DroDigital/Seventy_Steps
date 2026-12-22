"""
The moon-beast's pieces beside its body (docs/creature_models/moon_beast.md, Phase 16a): the snout's feelers, and what it holds.

The feelers ("a curious vibrating mass of short pink tentacles" at the end of the snout) were generated alone with Tripo AI (the sheet's
part p1; docs/CREATURE_MODELS.md §13, parts on their own) and brought unrigged (tripo_body.py moon_beast_feelers --ahead x): a round
foot with a score of short tentacles fanned out from it. Here the part is collapsed once to a working density (cached beside the body),
grown, its axis turned from up to ahead and a little down, and its foot sunk into the snout's end. It is joined to the body's mesh
(moon_beast.body), so the collapse spends the budget on it with the rest, and its colour is read from its own texture (`own`). Its
bones are the module's: one at the foot (`snout`) and a fan of seven, one up the middle and six about it, each carrying the tentacles
that lean its way (`feeler_weights`), so the mass trembles in sectors and opens and closes as a fan.

The pole and the javelin are the man of Leng's spear (Tripo AI, the man of Leng's sheet: part `spear`), read here and never changed:
closed under one skin, collapsed to a few dozen triangles, laid along +z and grown to each one's length; the flute is a small pipe
made in code (a prop, not an organ: docs/CREATURE_MODELS.md §13 asks Tripo for organs). Each rides one bone of its own under a paw
(extras: rigid), and each is put away into the paw that holds it by a morph while it is not in use (moon_beast.MORPHS, HIDES). Its
left is +x, it faces +z; metres.
"""

from __future__ import annotations

import hashlib
import os
from math import cos, radians, sin

import numpy as np

import tripo

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'moon_beast')

FEEL_H = 0.30  # the feelers' length along their axis, metres
FEEL_TRIS = 16000  # what the part is collapsed to before it is joined (the body's own collapse takes both on from there)
ROOT = (0.0, 1.235, 0.52)  # the middle of the part's round foot, sunk into the snout's end
DIP = 14.0  # the axis turned this far down from straight ahead, degrees
RING = 6  # the fan's sectors about the middle one
_FEEL, _SPEAR = [], []


def _turn():
    """The part's up (its axis) turned to ahead, then down by DIP: a turn about x."""
    a = radians(90.0 + DIP)
    return np.array([[1.0, 0.0, 0.0], [0.0, cos(a), -sin(a)], [0.0, sin(a), cos(a)]])


def source():
    """The feelers as generated and grown (their texture read from it)."""
    if not _FEEL:
        _FEEL.append(tripo.Body('moon_beast_feelers', FEEL_H))
    return _FEEL[0]


def _collapsed(name, body, target, voxel=None):
    """A part collapsed to `target` triangles in its own frame (points, tris), cached in the body's folder; one closed skin of `voxel`'s
    grain laid over it first, if given."""
    grain = '' if voxel is None else f':{voxel}'
    key = hashlib.sha1(f'{name}:{target}:{len(body.P)}:{body.k:.6f}{grain}'.encode()).hexdigest()[:10]
    path = os.path.join(WORK, f'{name}_{key}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['P'], d['T']
    import mesh_close
    import mesh_ops
    P, T = (body.P, body.T) if voxel is None else mesh_close.largest_closed(body.P, body.T, voxel)
    P, T = mesh_ops.decimate(P, T, target)
    os.makedirs(WORK, exist_ok=True)
    np.savez(path, P=P, T=T)
    return P, T


def feelers():
    """The feelers where they stand on the snout: (points, tris)."""
    P, T = _collapsed('feelers', source(), FEEL_TRIS)
    return P @ _turn().T + np.asarray(ROOT), np.asarray(T, int)


def own(points):
    """Points on the placed feelers taken back to the part as generated (for its texture)."""
    return (np.asarray(points, float).reshape(-1, 3) - np.asarray(ROOT)) @ _turn()


def _local(d):
    """A way in the part's frame (its axis up) as it stands on the snout."""
    return _turn() @ np.asarray(d, float)


def fan():
    """The fan's bones: {name: (head, tail)} on the snout, the middle one first, then the ring from the left about the axis."""
    out = {'feelC': (np.asarray(ROOT) + _local((0.0, 0.05, 0.0)), np.asarray(ROOT) + _local((0.0, 0.26, 0.0)))}
    for k in range(RING):
        a = 2 * np.pi * k / RING
        r = np.array([cos(a), 0.0, sin(a)])
        out[f'feel{k}'] = (np.asarray(ROOT) + _local(0.03 * r + (0.0, 0.05, 0.0)), np.asarray(ROOT) + _local(0.15 * r + (0.0, 0.18, 0.0)))
    return out


def feeler_weights(names, points):
    """Each feeler point's weights: the foot to the snout, the tentacles to the sector they lean into (the middle bone takes those that
    stand up the axis), rising from the foot to all of it a little way out."""
    q = own(points)
    h = q[:, 1]
    rad = np.hypot(q[:, 0], q[:, 2])
    ang = np.arctan2(q[:, 2], q[:, 0])
    out = np.zeros((len(q), len(names)))
    t = np.clip((np.maximum(h, rad) - 0.045) / 0.05, 0.0, 1.0)
    rise = t * t * (3 - 2 * t)
    lean = np.clip((rad / np.maximum(h, 1e-3) - 0.35) / 0.5, 0.0, 1.0)  # how far out of the axis a point leans: none for the middle
    ring = np.zeros((len(q), RING))
    for k in range(RING):
        d = np.angle(np.exp(1j * (ang - 2 * np.pi * k / RING)))
        ring[:, k] = np.exp(-(d / (np.pi / RING)) ** 2 * 1.6)
    ring /= ring.sum(1, keepdims=True)
    out[:, names.index('snout')] = 1.0 - rise
    out[:, names.index('feelC')] = rise * (1.0 - lean)
    for k in range(RING):
        out[:, names.index(f'feel{k}')] = rise * lean * ring[:, k]
    return out


# The props: the spear's mesh, collapsed and laid along +z, its middle at the origin (length one).
SPEAR_TRIS = 60
SPEAR_VOXEL = 0.01  # the skin closed over it first: as generated it is so full of pinholes that sixty triangles were scraps (2026-12-22)
POLE = {'length': 2.0, 'grip': 0.18}  # the pole: its length, and where the right paw holds it, from the butt (a share of its length)
JAVELIN = {'length': 1.05, 'grip': 0.4}
FLUTE = {'length': 0.36, 'r': (0.016, 0.026), 'sides': 6}  # the pipe: its length, its radius at the mouth and at the bell


def spear():
    """The spear laid along +z, its middle at the origin, one long: (points, tris)."""
    if not _SPEAR:
        body = tripo.Body('man_of_leng_spear', 1.0)
        P, T = _collapsed('spear', body, SPEAR_TRIS, SPEAR_VOXEL)
        c = P.mean(0)
        u, s, vt = np.linalg.svd(P - c, full_matrices=False)
        a = vt[0] / np.linalg.norm(vt[0])
        if a[2] < 0:
            a = -a
        along = (P - c) @ a
        mid = c + a * (along.max() + along.min()) / 2
        length = along.max() - along.min()
        z = a
        x = np.cross([0.0, 1.0, 0.0], z)
        x /= np.linalg.norm(x)
        y = np.cross(z, x)
        R = np.stack([x, y, z])  # rows: the spear's own axes
        _SPEAR.append((((P - mid) @ R.T) / length, np.asarray(T, int), body, mid, R, length))
    P, T, *_ = _SPEAR[0]
    return P, T


def spear_own(local):
    """Points on a prop laid as `spear` lays it (its middle at the origin, one long) taken back to the spear as generated."""
    spear()
    _, _, body, mid, R, length = _SPEAR[0]
    return (np.asarray(local, float) * length) @ R + mid


def spear_colour(local):
    """The spear's own paint at points on a prop laid as `spear` lays it."""
    spear()
    return _SPEAR[0][2].colour(spear_own(local))


def flute():
    """The pipe along +z from its mouth (at the origin) to its bell: (points, tris), closed at both ends."""
    n, L = FLUTE['sides'], FLUTE['length']
    ring = lambda z, r: [(r * cos(2 * np.pi * k / n), r * sin(2 * np.pi * k / n), z) for k in range(n)]  # noqa: E731
    P = np.array(ring(0.0, FLUTE['r'][0]) + ring(L, FLUTE['r'][1]) + [(0.0, 0.0, 0.0), (0.0, 0.0, L)])
    T = []
    for k in range(n):
        j = (k + 1) % n
        T += [(k, n + k, n + j), (k, n + j, j), (2 * n, k, j), (2 * n + 1, n + j, n + k)]
    return P, np.array(T, int)


def held(kind, grip_at, way=(0.0, 0.0, 1.0)):
    """A prop's points where it lies in the rest pose: its grip at `grip_at`, laid along `way`."""
    z = np.asarray(way, float) / np.linalg.norm(way)
    x = np.cross([0.0, 1.0, 0.0], z)
    x = x / np.linalg.norm(x) if np.linalg.norm(x) > 1e-6 else np.array([1.0, 0.0, 0.0])
    y = np.cross(z, x)
    R = np.stack([x, y, z], 1)
    if kind == 'flute':
        P, T = flute()
        return P @ R.T + np.asarray(grip_at), T
    spec = POLE if kind == 'pole' else JAVELIN
    P, T = spear()
    P = P * spec['length']
    P[:, 2] += spec['length'] * (0.5 - spec['grip'])
    return P @ R.T + np.asarray(grip_at), T


def ends(kind, grip_at, way=(0.0, 0.0, 1.0)):
    """A prop's two ends in the rest pose (the butt, the point; the flute's mouth, its bell)."""
    z = np.asarray(way, float) / np.linalg.norm(way)
    if kind == 'flute':
        return np.asarray(grip_at, float), np.asarray(grip_at, float) + z * FLUTE['length']
    spec = POLE if kind == 'pole' else JAVELIN
    g = np.asarray(grip_at, float)
    return g - z * spec['length'] * spec['grip'], g + z * spec['length'] * (1 - spec['grip'])
