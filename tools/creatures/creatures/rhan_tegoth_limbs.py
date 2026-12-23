"""
Rhan-Tegoth's six limbs, his locks and the hide he feeds on (docs/creature_models/rhan_tegoth.md, Phase 18b): "the six sinuous limbs
with their black paws and crab-like claws", all alike, none an arm and none a leg. A limb is two of Tripo AI's pieces: the shaft of the
limb it made (build/rhan_limb; that one's own three-fingered paw is cut away) drawn along five joints, and the claw it made alone
(build/rhan_claw; its collar cut away) at the end of it, the shaft's end sunk in its wrist. The eight locks are one piece (build/rhan_lock) laid
eight times on chains of four joints; the hide (build/rhan_hide) is held flat between the central pair, five bones along it. His left is +x, he
faces +z; metres.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import rhan_tegoth_arc as arc
import rhan_tegoth_pieces as pieces
import rhan_tegoth_rig as rig_
from rhan_tegoth_pieces import smooth
from rhan_tegoth_tubes import Tube

SHAFT_LINE = [(-0.055, 0.985, -0.105), (-0.055, 0.660, -0.030), (-0.050, 0.335, 0.065)]
SHAFT_R = ((0.0, 0.185), (0.12, 0.170), (0.45, 0.142), (0.80, 0.108), (1.0, 0.100))  # its thickness from the shoulder to the wrist
SHAFT_AT = (0.0, 0.05, 0.12, 0.17, 0.23, 0.30, 0.36, 0.42, 0.50, 0.56, 0.62, 0.70, 0.76, 0.82, 0.90, 0.96, 1.0)  # its rings: three about each joint
SHAFT_SIDES = 8
SUNK = 0.13  # how far its end goes into the claw's wrist
LOCK_LINE = [(0.0, 0.02, 0.0), (-0.01, 0.35, -0.01), (-0.005, 0.70, -0.02), (0.0, 0.86, 0.03), (0.0, 0.955, 0.10)]
LOCK_R = ((0.0, 0.066), (0.30, 0.060), (0.65, 0.048), (0.84, 0.045), (0.92, 0.050), (1.0, 0.040))  # "wrist-thick", and the blunt head of a blind asp
LOCK_AT = (0.0, 0.13, 0.25, 0.37, 0.50, 0.62, 0.75, 0.85, 0.93, 1.0)
LOCK_SIDES = 7
CLAW_TRIS = 380
HIDE_CELLS = (11, 6)  # the hide's few triangles: so many cells along it and across
CLAW_WIDE = {'A': 1.5, 'B': 1.5}  # how much larger its two jaws are drawn while it is brought down
SHAPE = 'v1'


def girth(table):
    t = np.asarray(table)
    return lambda u: np.interp(u, t[:, 0], t[:, 1])


@lru_cache(maxsize=None)
def tube(kind):
    return Tube('rhan_limb', SHAFT_LINE, 0.075) if kind == 'shaft' else Tube('rhan_lock', LOCK_LINE, 0.17)


# -- the limbs ----------------------------------------------------------------------------------------------------------------------------


def _shaft_joints(s):
    p, _ = rig_.chain(s)
    _, _, _, aim, _ = rig_.limb(s)
    return np.concatenate([p, (p[-1] + SUNK * aim)[None]])


def _spread(s):
    """A limb's line is its five bones and the little of it that is sunk in the claw: each joint's place along it."""
    j = _shaft_joints(s)
    at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(j, axis=0), axis=1))])
    return at / at[-1]


def lay_shaft(s, which=None, normals=False):
    _, square = rig_.chain(s)
    return tube('shaft').lay(_shaft_joints(s), girth(SHAFT_R), which, up=square, normals=normals)


def shaft_shares(s, u):
    """What carries points of a limb's shaft by their place along it: {bone: share}."""
    at = _spread(s)[:arc.BONES + 1] * arc.BONES / _spread(s)[arc.BONES]
    x = np.interp(np.clip(u, 0.0, 1.0) * arc.BONES / _spread(s)[arc.BONES], at, np.arange(arc.BONES + 1.0), right=arc.BONES + 0.4)
    out, left = {}, np.ones(len(x))
    names = [f'{s}{i}' for i in range(arc.BONES)] + ['paw' + s]
    for i, n in enumerate(names):
        over = smooth(i + 1 - 0.34, i + 1 + 0.34, x) if i < arc.BONES else np.zeros(len(x))
        out[n] = left * (1.0 - over)
        left = left * over
    return out


@lru_cache(maxsize=1)
def claw():
    """The claw without its collar, in its own frame: (dense points, triangles, few points, few triangles)."""
    def make():
        import gug_reduce
        import tripo_field
        Q, _, N = pieces.closed('rhan_claw')
        lo, n, g = pieces._grid(Q)
        f = np.maximum(tripo_field.signed(Q, N, g), g[:, 1] - 0.790 + 0.25 * (g[:, 2] + 0.095))
        P, T = pieces._surface(f, lo, n)
        larger = [(rig_.HINGE[j], CLAW_WIDE[j], jaw_share(P, j)) for j in 'AB']
        p, t = gug_reduce.collapsed(P, T, CLAW_TRIS, larger)
        return {'P': P, 'T': T, 'p': p, 't': t}
    d = pieces.kept('claw', (CLAW_TRIS, CLAW_WIDE, SHAPE), make)
    return d['P'], np.asarray(d['T'], int), d['p'], np.asarray(d['t'], int)


def jaw_share(p, j):
    """How much of the claw's jaw `j` each point is: the black horn below its joint."""
    p = np.asarray(p, float)
    side = p[:, 0] if j == 'A' else -p[:, 0]
    return smooth(0.505, 0.445, p[:, 1]) * smooth(0.02, 0.08, side)


def lay_claw(s, p, n=None):
    """Points of the claw where it is at the end of the limb `s` (the right ones its mirror)."""
    m = np.array([rig_.sign(s), 1.0, 1.0])
    _, claw_at, _, aim, palm = rig_.limb(s)
    q = rig_.paw_place(np.asarray(p, float) * m, aim, palm, claw_at)
    return q if n is None else (q, (np.asarray(n, float) * m) @ rig_.frame(aim, palm).T)


def claw_shares(s, p):
    jaws = {j: jaw_share(p, j) for j in 'AB'}
    own = {j: ('A' if j == 'B' else 'B') if s[-1] == 'R' else j for j in 'AB'}  # (mirrored, its left jaw is the piece's right one)
    out = {'jaw' + own[j] + s: v for j, v in jaws.items()}
    return {'paw' + s: 1.0 - jaws['A'] - jaws['B'], **out}


# -- the locks ----------------------------------------------------------------------------------------------------------------------------


def lay_lock(k, which=None, normals=False):
    out, fall = rig_.lock_root(k)
    return tube('lock').lay(rig_.lock(k), girth(LOCK_R), which, twist=0.0, flip=bool(k % 2), up=np.cross(out, fall), normals=normals)


def lock_shares(k, u):
    x = np.clip(u, 0.0, 1.0) * rig_.LOCK_BONES
    out, left = {}, np.ones(len(x))
    for i in range(rig_.LOCK_BONES):
        over = smooth(i + 1 - 0.36, i + 1 + 0.36, x) if i < rig_.LOCK_BONES - 1 else np.zeros(len(x))
        out[f'lock{k}{"abcd"[i]}'] = left * (1.0 - over)
        left = left * over
    return out


# -- the hide -----------------------------------------------------------------------------------------------------------------------------


def lay_hide(p, n=None):
    """Points of the hide as generated (a sheet one high, its face along z) where it is held: its height from his left hand to his right, its
    face up toward the proboscis."""
    p = np.asarray(p, float)
    lean = np.radians(38.0)
    x, y, z = rig_.HIDE[0] * (p[:, 1] - 0.5), rig_.HIDE[1] / 0.765 * p[:, 0], 1.25 * p[:, 2]
    back, up = np.array([0.0, np.cos(lean), np.sin(lean)]), np.array([0.0, np.sin(lean), -np.cos(lean)])
    q = np.array([0.0, 1.28, 1.36]) + x[:, None] * np.array([1.0, 0.0, 0.0]) + y[:, None] * back + z[:, None] * up
    if n is None:
        return q
    n = np.asarray(n, float)
    m = n[:, 1:2] * np.array([1.0, 0.0, 0.0]) + n[:, :1] * back + n[:, 2:3] * up
    return q, m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)


@lru_cache(maxsize=1)
def hide():
    """The hide as a grid of its own generated points, its two faces apart and joined round the edge, in its own frame: points, triangles."""
    from scipy.spatial import cKDTree
    P = pieces.piece('rhan_hide')[0]
    ny, nx = HIDE_CELLS
    rows = []
    for face in (1.0, -1.0):
        for i in range(ny + 1):
            y = 0.012 + 0.976 * i / ny
            on = np.abs(P[:, 1] - y) < 0.02
            lo, hi = np.percentile(P[on, 0], [0.5, 99.5])
            for j in range(nx + 1):
                x = lo + (hi - lo) * j / nx
                d, near = cKDTree(P[:, [0, 1]]).query([x, y], k=24)
                q = P[near]
                rows.append(q[np.argmax(face * q[:, 2])])
    p, n = np.array(rows), (ny + 1) * (nx + 1)
    at = lambda i, j: i * (nx + 1) + j  # noqa: E731
    tris = []
    for i in range(ny):
        for j in range(nx):
            a, b, c, d = at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1)
            one = [(a, b, d), (a, d, c)] if (i + j) % 2 else [(a, b, c), (b, d, c)]
            tris += one + [(n + u, n + w, n + v) for u, v, w in one]
    round_ = [at(0, j) for j in range(nx)] + [at(i, nx) for i in range(ny)] + [at(ny, j) for j in range(nx, 0, -1)] + [at(i, 0) for i in range(ny, 0, -1)]
    for a, b in zip(round_, round_[1:] + round_[:1]):
        tris += [(a, n + a, n + b), (a, n + b, b)]
    return pieces.outward(p - p.mean(0), np.array(tris))[0] + p.mean(0), pieces.outward(p - p.mean(0), np.array(tris))[1]


def hide_shares(p):
    """By the place along it, from his left hand (its top as generated) to his right."""
    x = np.clip((1.0 - np.asarray(p, float)[:, 1]) * rig_.HIDE_BONES - 0.5, 0.0, rig_.HIDE_BONES - 1.0)
    out = {}
    for i in range(rig_.HIDE_BONES):
        u = np.clip(1.0 - np.abs(x - i), 0.0, 1.0)
        out[f'hide{i}'] = u * u * (3 - 2 * u)
    return out


# -- all of them --------------------------------------------------------------------------------------------------------------------------


def meshes():
    """Every shell where it stands, few: [(name, points, triangles, what it is a copy of)]."""
    out = []
    i, t = tube('shaft').rung(SHAFT_AT, SHAFT_SIDES, tip=None)
    for s in rig_.LIMBS:
        out.append(('shaft' + s, lay_shaft(s, i), t, 'shaft'))
    _, _, p, t = claw()
    for s in rig_.LIMBS:
        out.append(('claw' + s, lay_claw(s, p), t if s[-1] == 'L' else t[:, ::-1], 'claw'))
    i, t = tube('lock').rung(LOCK_AT, LOCK_SIDES)
    for k in range(rig_.LOCKS):
        out.append((f'lock{k}', lay_lock(k, i), t[:, ::-1] if k % 2 else t, 'lock'))
    p, t = hide()
    out.append(('hide', lay_hide(p), t, 'hide'))
    return out


def clouds():
    """The generated points of every one where it stands: {name: (points, normals, colours, places as generated or along it, shares)}."""
    out = {}
    tb = tube('shaft')
    for s in rig_.LIMBS:
        p, n = lay_shaft(s, normals=True)
        out['shaft' + s] = (p, n, tb.C, tb.u, shaft_shares(s, tb.u))
    P, N, C = pieces.piece('rhan_claw')[:3]
    on = P[:, 1] < 0.790 - 0.25 * (P[:, 2] + 0.095)
    for s in rig_.LIMBS:
        p, n = lay_claw(s, P[on], N[on])
        out['claw' + s] = (p, n, C[on], P[on], claw_shares(s, P[on]))
    tb = tube('lock')
    for k in range(rig_.LOCKS):
        p, n = lay_lock(k, normals=True)
        out[f'lock{k}'] = (p, n, tb.C, tb.u, lock_shares(k, tb.u))
    P, N, C = pieces.piece('rhan_hide')[:3]
    p, n = lay_hide(P, N)
    out['hide'] = (p, n, C, P, hide_shares(P))
    return out
