"""
The Venusian man-lizard's arms (docs/creature_models/venusian_man_lizard.md): "swords and poison darts". Each was generated alone with
Tripo AI (the sheet has the prompts and the task ids) and brought unrigged (build/eryx_sword, eryx_tube, eryx_pouch): a crude straight
blade of one dark plate, whose thin disc guard and small pommel, not asked for, are drawn in here to the grip's own girth; a knotted
reed of a tube, its mouth end bound with cord; a hide pouch with six darts standing in it, their heads up. Here each is shelled on
voxels, collapsed to a few score triangles and set on a bone of its own: the sword in the right fist, running out of its thumb side,
its edge the way the knuckles lead; the tube slung at the left hip as a scabbard is, its mouth end before it and its muzzle trailing
behind; the pouch on the right hip, its flat back to it. Their colour is read from their own textures (`back`). Left +x, faces +z;
metres.
"""

from __future__ import annotations

import os

import numpy as np

import tripo
from man_of_leng_arms import _shell

HERE = os.path.dirname(os.path.abspath(__file__))
KINDS = ('sword', 'tube', 'pouch')
TRIS = {'sword': 68, 'tube': 80, 'pouch': 112}  # (the tube is hollow: its bore takes half of them)
VOXEL = {'sword': 0.007, 'tube': 0.007, 'pouch': 0.005}
SWORD_LONG = 1.12  # point to butt: a blade of some 0.8 m
SWORD_GRIP = 0.15  # the fist's middle, this share of it from the butt
SWORD_BROAD, SWORD_THIN = 1.3, 0.8  # the blade's breadth and thickness, of the brought one's at that length
TUBE_LONG = 1.05
TUBE_THICK = 1.3
POUCH_TALL = 0.37
GRIPPED = 0.62  # along the tube from its mouth end: where the left fist takes it
BELT = (1.17, 0.045)  # the hide strap's middle height at the hips and its breadth (painted: venusian_man_lizard_paint.py)
TUBE_AT = (0.297, 1.235, 0.125)  # the slung tube's mouth end, before the left hip...
TUBE_WAY = (0.115, -0.5, -0.86)  # ...and the way it runs from there, down and back behind it
POUCH_AT = (-0.308, 1.152, -0.095)  # the pouch's rim, at the strap on the right hip
POUCH_UP = (0.2, 1.0, 0.0)  # its darts lean in toward the waist, its foot out over the thigh
_SOURCES = {}


def source(kind):
    """A part as brought, a metre long, its texture read (once)."""
    if kind not in _SOURCES:
        _SOURCES[kind] = tripo.Body('eryx_' + kind, 1.0)
    return _SOURCES[kind]


def _unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def fist(J, s):
    """The fist of side `s` at rest: the middle of what it closes on, the way out of its thumb side (where a held shaft leaves it), the
    way its knuckles lead, and the way its palm faces."""
    m = np.array([1.0 if s == 'L' else -1.0, 1.0, 1.0])
    w, k, n = (np.asarray(J[q], float) * m for q in ('wrist', 'knuckle', 'palm'))
    h = _unit(k - w)
    n = _unit(n - h * (n @ h))
    grip = w + h * 0.2 + n * 0.058
    way = _unit(np.cross(n, h) if s == 'L' else np.cross(h, n))
    return grip, way, h, n


def frames(J):
    """Each part's place on the body: (origin, its long axis d, its broad axis u, its thin axis v), its own x, y, z laid along them."""
    grip, way, h, n = fist(J, 'R')
    out = {'sword': (grip, way, h, np.cross(way, h))}
    d = _unit(TUBE_WAY)
    u = _unit(np.cross([0.0, 1.0, 0.0], d))
    out['tube'] = (np.asarray(TUBE_AT, float), d, u, np.cross(d, u))
    d = _unit(POUCH_UP)
    v = _unit(np.array([-1.0, 0.0, 0.0]) - d * float(np.array([-1.0, 0.0, 0.0]) @ d))  # (its front, which came to +z, faces out to its right)
    out['pouch'] = (np.asarray(POUCH_AT, float), d, np.cross(d, v), v)
    return out


def _girth(y):
    """How far the sword's guard and pommel are drawn in at height `y` of the brought part: at most this from its line (or as it is)."""
    return np.where(y < 0.292, 0.031, np.inf)


def _to_local(kind, P):
    """Points of the brought part in its own frame on the body: metres along its long axis from its origin, across, and through."""
    P = np.asarray(P, float).reshape(-1, 3)
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    if kind == 'sword':
        k = SWORD_LONG
        blade = np.clip((y - 0.28) / 0.05, 0.0, 1.0)
        return np.stack([(y - SWORD_GRIP) * k, x * k * (1.0 + (SWORD_BROAD - 1.0) * blade), z * k * (1.0 + (SWORD_THIN - 1.0) * blade)], 1)
    if kind == 'tube':  # (its corded mouth end came up: its line runs from there)
        return np.stack([(1.0 - y) * TUBE_LONG, x * TUBE_LONG * TUBE_THICK, z * TUBE_LONG * TUBE_THICK], 1)
    return np.stack([(y - 0.62) * POUCH_TALL, x * POUCH_TALL, z * POUCH_TALL], 1)  # (its rim at 0.62 of its height, the darts above)


def _from_local(kind, q):
    q = np.asarray(q, float).reshape(-1, 3)
    if kind == 'sword':
        k = SWORD_LONG
        y = q[:, 0] / k + SWORD_GRIP
        blade = np.clip((y - 0.28) / 0.05, 0.0, 1.0)
        return np.stack([q[:, 1] / (k * (1.0 + (SWORD_BROAD - 1.0) * blade)), y, q[:, 2] / (k * (1.0 + (SWORD_THIN - 1.0) * blade))], 1)
    if kind == 'tube':
        return np.stack([q[:, 1] / (TUBE_LONG * TUBE_THICK), 1.0 - q[:, 0] / TUBE_LONG, q[:, 2] / (TUBE_LONG * TUBE_THICK)], 1)
    return np.stack([q[:, 1] / POUCH_TALL, q[:, 0] / POUCH_TALL + 0.62, q[:, 2] / POUCH_TALL], 1)


def _set(q, frame):
    at, d, u, v = frame
    return at + np.outer(q[:, 0], d) + np.outer(q[:, 1], u) + np.outer(q[:, 2], v)


def back(points, kind, J):
    """Points on the body's part taken back to the brought one (for its texture)."""
    at, d, u, v = frames(J)[kind]
    q = np.asarray(points, float).reshape(-1, 3) - at
    return _from_local(kind, np.stack([q @ d, q @ u, q @ v], 1))


def along(points, kind, J):
    """How far along each point is from the part's origin (the fist, the mouth end, the pouch's rim), metres."""
    at, d, _, _ = frames(J)[kind]
    return (np.asarray(points, float).reshape(-1, 3) - at) @ d


def _brought(kind):
    """The brought part ready to be shelled: the sword's guard and pommel drawn in to its grip."""
    b = source(kind)
    P = b.P.copy()
    if kind == 'sword':
        r = np.hypot(P[:, 0], P[:, 2])
        f = np.minimum(1.0, _girth(P[:, 1]) / np.maximum(r, 1e-6))
        P[:, 0] *= f
        P[:, 2] *= f
    return P, b.T


_MADE = {}


def _collapsed(kind):
    """The part shelled and collapsed to at most its triangles, in its own frame on the body: kept in the work folder."""
    import mesh_ops
    path = os.path.join(os.path.dirname(HERE), 'build', 'venusian_man_lizard', f'arms_{kind}.npz')
    sign = np.array([TRIS[kind], VOXEL[kind], SWORD_LONG, SWORD_GRIP, SWORD_BROAD, SWORD_THIN, TUBE_LONG, TUBE_THICK, POUCH_TALL])
    if os.path.exists(path):
        d = np.load(path)
        if d['sign'].shape == sign.shape and np.allclose(d['sign'], sign):
            return d['points'], d['tris']
    P, T = _brought(kind)
    p, t = _shell(_to_local(kind, P), T, VOXEL[kind])
    aim = TRIS[kind]
    while True:  # (the collapse lands near its aim, not under it: aim lower until it fits)
        q, u = mesh_ops.decimate(p, t, aim)
        if len(u) <= TRIS[kind] or aim < TRIS[kind] // 2:
            break
        aim -= max(2, len(u) - TRIS[kind])
    np.savez(path, points=q, tris=np.asarray(u), sign=sign)
    return q, np.asarray(u)


def made(J):
    """The three, shelled, collapsed and set in their places: [{points, tris, bones}] (build.py `extras`)."""
    out = []
    at = frames(J)
    for kind in KINDS:
        if kind not in _MADE:
            _MADE[kind] = _collapsed(kind)
        p, t = _MADE[kind]
        out.append({'points': _set(p, at[kind]), 'tris': t, 'bones': [kind] * len(p)})
    return out


def on(kind, J, along_, across=0.0):
    """A point on a part's own line at rest, `along_` metres from its origin."""
    at, d, u, _ = frames(J)[kind]
    return tuple(float(c) for c in at + d * along_ + u * across)


POINT = SWORD_LONG * (1.0 - SWORD_GRIP)  # the sword's point from the fist
HILT = -SWORD_LONG * SWORD_GRIP * 0.93  # and its butt


def add(sk, J):
    """Their bones: the sword under the right hand, the tube and the pouch under the hips."""
    sk.bone('sword', 'handR', on('sword', J, 0.0), on('sword', J, POINT))
    sk.bone('tube', 'hips', on('tube', J, 0.0), on('tube', J, TUBE_LONG))
    sk.bone('pouch', 'hips', on('pouch', J, 0.0), on('pouch', J, -0.2))


def capsules(J):
    """(bone, a, b, radius) about each."""
    return [('sword', on('sword', J, HILT), on('sword', J, POINT), 0.03),
            ('tube', on('tube', J, 0.0), on('tube', J, TUBE_LONG), 0.03),
            ('pouch', on('pouch', J, -0.19), on('pouch', J, 0.0), 0.055)]
