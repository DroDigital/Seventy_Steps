"""
Nodens's hair, moustache and beard, and the flames in them (docs/creature_models/nodens.md, Phase 21a: "golden flames played about weedy locks").
Tripo AI made one hank of wet hair, thick at its root and thin at its end; twelve of it are laid along his chains (nodens_plan.LOCKS), turned and
turned over so that no two beside each other show the same strands, heavy like weed. They were made on a short beard and hair of his own, out of
which they grow.

The flames are the one thing about him that is no matter: small thin tongues standing on the locks, unlit gold. At rest each is a glint; the skin's
own shape `flames` (nodens_morphs.py) draws them up as a blow is made ready. Metres.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import nodens_plan as plan
import nodens_pieces as pieces
from tube_dress import _along, _frames

SAMPLES = 120
TURN = {'brdC': 0.0, 'brdL': 70.0, 'brdR': 205.0, 'lipL': 40.0, 'lipR': 160.0, 'forL': 25.0, 'forR': 230.0, 'sidL': 110.0, 'sidR': 300.0,
        'bakL': 80.0, 'bakR': 250.0, 'bakC': 160.0}
FLIP = ('brdR', 'lipR', 'forR', 'sidR', 'bakR')
WAVE = 0.013  # how far it wanders from side to side as it hangs, like weed
ROOT = (0.62, 0.22)  # its girth where it leaves the scalp, of its fullest, and how far along it is full
SINK = 0.03  # how far a lock's root lies in him
FLAMES = {  # where along each lock a flame stands (0 root, 1 tip), how high, and which way round the lock it stands (0: the way it faces out)
    'brdC': ((0.34, 0.120, 10), (0.60, 0.100, -40), (0.86, 0.085, 35)), 'brdL': ((0.42, 0.105, 35), (0.80, 0.080, -10)), 'brdR': ((0.50, 0.110, -30), (0.88, 0.078, 15)),
    'lipL': ((0.72, 0.062, 20),), 'lipR': ((0.62, 0.066, -20),),
    'forL': ((0.30, 0.100, 25), (0.62, 0.115, -20), (0.90, 0.080, 20)), 'forR': ((0.42, 0.112, -25), (0.74, 0.100, 25)),
    'sidL': ((0.36, 0.105, 20), (0.80, 0.090, -30)), 'sidR': ((0.50, 0.115, -20), (0.90, 0.080, 20)),
    'bakL': ((0.28, 0.110, 10), (0.66, 0.105, -30)), 'bakR': ((0.44, 0.120, -10), (0.84, 0.090, 30)), 'bakC': ((0.34, 0.110, 20), (0.60, 0.120, -25), (0.88, 0.085, 0)),
}
FLAME_LOW = 0.34  # what is seen of a flame at rest
AFAR = {0: 1, 1: 1, 2: 2}  # at each level of detail, every so many flames is kept


def girth(name):
    return plan.THICK[name[:3]]


@lru_cache(maxsize=None)
def line(name):
    """The lock's middle, smooth through its joints: (places, its way, two ways across, its length)."""
    from scipy.interpolate import CubicSpline
    j = plan.man(plan.LOCKS[name])
    at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(j, axis=0), axis=1))])
    c = CubicSpline(at, j, bc_type='natural')(np.linspace(0.0, at[-1], SAMPLES))
    d, us, vs = _frames(c)
    u = np.linspace(0.0, 1.0, SAMPLES)
    first = 0.7 * list(plan.LOCKS).index(name)
    grown = WAVE * np.clip((u - 0.08) / 0.4, 0.0, 1.0)
    c = c + us * (grown * (np.sin(u * at[-1] * 19.0 + 2.1 * first)))[:, None] + vs * (0.6 * grown * np.sin(u * at[-1] * 13.0 + 1.3 * first))[:, None]
    return (c, *_frames(c), float(at[-1]), at / at[-1])


def laid(name, q):
    """Points of the lock as made (across, across, along) where `name` hangs."""
    c, d, us, vs, total, _ = line(name)
    t = q[:, 2] * (1.0 + SINK / total) - SINK / total
    k = np.clip(np.round(np.clip(t, 0, 1) * (SAMPLES - 1)).astype(int), 0, SAMPLES - 1)
    wide = girth(name) / 0.092  # (as made it is 9.2 cm from its middle to its broad side)
    wide = wide * np.interp(t, [0.0, ROOT[1]], [ROOT[0], 1.0])
    x, y = q[:, 0] * wide * (-1.0 if name in FLIP else 1.0), q[:, 1] * wide
    a = np.radians(TURN[name])
    across, up = x * np.cos(a) - y * np.sin(a), x * np.sin(a) + y * np.cos(a)
    return _along(c, t * total) + across[:, None] * us[k] + up[:, None] * vs[k]


def local(name, p):
    """Where points of `name` as it hangs are on the lock as made: across it, across it, and along it from its root (0 to 1)."""
    from scipy.spatial import cKDTree
    c, _, us, vs, total, _ = line(name)
    k = cKDTree(c).query(p)[1]
    t = k / (SAMPLES - 1)
    off = p - c[k]
    across, up = (off * us[k]).sum(1), (off * vs[k]).sum(1)
    a = np.radians(TURN[name])
    x, y = across * np.cos(a) + up * np.sin(a), -across * np.sin(a) + up * np.cos(a)
    wide = girth(name) / 0.092 * np.interp(t, [0.0, ROOT[1]], [ROOT[0], 1.0])
    return x / wide * (-1.0 if name in FLIP else 1.0), y / wide, (t + SINK / total) / (1.0 + SINK / total)


def shares(name, p):
    """What carries each point of a lock: its bones, by how far along it is."""
    c, _, _, _, total, joints = line(name)
    from scipy.spatial import cKDTree
    t = cKDTree(c).query(p)[1] / (SAMPLES - 1)
    bones = plan.lock_bones(name)
    out, left = {}, np.ones(len(p))
    for k, b in enumerate(bones):
        if k + 1 < len(bones):
            soft = 0.42 * min(joints[k + 1] - joints[k], joints[k + 2] - joints[k + 1])
            over = np.clip((t - joints[k + 1] + soft) / (2 * soft), 0.0, 1.0)
            over = over * over * (3 - 2 * over)
        else:
            over = np.zeros(len(p))
        out[b] = left * (1.0 - over)
        left = left * over
    return out


def meshes(level=0):
    """[(name, points, triangles, 'lock')]"""
    q, t = pieces.low('lock', level)
    return [(n, laid(n, q), t[:, ::-1] if n in FLIP else t, 'lock') for n in plan.LOCKS]


# -- the flames ----------------------------------------------------------------------------------------------------------------------------

TONGUE = np.array([(0.0, 0.0), (0.30, 0.55), (0.62, 0.42), (1.0, 0.0)])  # its height and its breadth, foot to tip, of its own height and breadth


def flames(level=0):
    """[(name, points, triangles, 'flame', the lock and the bone it stands on, its foot, how high each point is in it, its way)]: thin three-sided
    tongues, as they are at rest."""
    out = []
    n = 0
    for name, stands in FLAMES.items():
        c, d, us, vs, _, joints = line(name)
        middle = plan.man((0.0, 2.10, -0.02))
        for at, high, round_ in stands:
            n += 1
            if (n - 1) % AFAR[level]:
                continue
            k = int(at * (SAMPLES - 1))
            away = (c[k] - middle) * [1.0, 0.0, 1.0]
            away = away - (away @ d[k]) * d[k]
            away /= np.linalg.norm(away)
            side = np.cross(d[k], away)
            r = np.radians(round_)
            face = away * np.cos(r) + side * np.sin(r)
            thick = 0.80 * girth(name) * (1.0 - 0.72 * max(0.0, at - 0.45) / 0.55)
            foot = c[k] + face * thick
            up = np.array([0.0, 1.0, 0.0]) + 0.42 * face
            up /= np.linalg.norm(up)
            wide = np.cross(up, face)
            wide /= np.linalg.norm(wide)
            deep = np.cross(wide, up)
            pts, how = [foot - 0.012 * up], [0.0]
            for h, b in TONGUE[1:-1]:
                for a in (90.0, 210.0, 330.0):
                    e = wide * np.cos(np.radians(a)) * 0.24 + deep * np.sin(np.radians(a)) * 0.15
                    pts.append(foot + FLAME_LOW * high * (h * up + b * e * 1.5))
                    how.append(h)
            pts.append(foot + FLAME_LOW * high * up)
            how.append(1.0)
            tris = [(0, 1 + i, 1 + (i + 1) % 3) for i in range(3)]
            tris += [t for i in range(3) for t in ((1 + i, 4 + (i + 1) % 3, 1 + (i + 1) % 3), (1 + i, 4 + i, 4 + (i + 1) % 3))]
            tris += [(4 + i, 7, 4 + (i + 1) % 3) for i in range(3)]
            bone = plan.lock_bones(name)[int(np.clip(np.searchsorted(joints, at) - 1, 0, len(joints) - 2))]
            out.append((f'flame{n}', np.array(pts), np.array(tris), 'flame', bone, foot, np.array(how), up, high))
    return out
