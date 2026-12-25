"""
The Dunwich Horror put together of the pieces Tripo AI made (docs/creature_models/dunwich_horror.md, the remodel of 2026-12-24): the egg of ropes and
eyes, the half face with its white hair sunk in the egg's top, one fan-footed leg laid twenty times, one trunk with its round mouth laid twelve times and
one loose rope laid twelve times, each a shell of its own, no two of a kind laid alike. What is laid more than once has one place on the page
(shelled.py). A leg and a trunk are longer for their girth than they were made: the ringed length between their ends runs back and forth along them
(`folded`), its relief read off as a table, and the foot and the mouth are the made surface itself.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import dunwich_horror_rig as rig
from laying import on, relief, turned
from hairlines import healed
from pieces import Pieces, brought, drawn, grid, smooth
from shelled import Shell

MADE = Pieces('dunwich', 'dunwich')
TRIS = {'egg': 5600, 'head': 3400, 'leg': 640, 'trunk': 440, 'rope': 230}  # what each is collapsed to; its hairlines then go (hairlines.py), a tenth to a third of the limbs'
HAIR = {'leg': 0.012, 'trunk': 0.008, 'rope': 0.004}
FAR = 0.12  # as far as a field is told, in the pieces' own units

# the middle of each piece's length by its height, as generated: they do not stand quite straight
LEG_MIDDLE = ((0.02, 0.0, 0.0), (0.08, -0.01, -0.01), (0.14, -0.06, -0.02), (0.26, -0.105, -0.028), (0.38, -0.125, -0.032), (0.50, -0.145, -0.032), (0.62, -0.172, -0.028),
              (0.74, -0.222, -0.022), (0.86, -0.272, -0.018), (1.0, -0.272, -0.018))
TRUNK_MIDDLE = ((0.0, 0.0, 0.0), (1.0, 0.0, 0.0))
ROPE_MIDDLE = ((0.0, -0.020, 0.0), (0.86, -0.018, 0.0), (0.94, 0.004, 0.002), (1.0, 0.030, 0.002))

FOOT, COLUMN, COLUMNS = 0.26, (0.26, 0.86), 2  # how high the made foot goes; the ringed length above it; how many times that is laid
LEG_LONG = FOOT + (COLUMN[1] - COLUMN[0]) * COLUMNS
COLUMN_R, FAN_R = 0.146, 0.445
MOUTH, SHAFT, SHAFTS = 0.42, (0.08, 0.58), 4  # the trunk is told from its mouth inward: the made mouth, the ringed length, how many times it is laid
TRUNK_LONG = MOUTH + (SHAFT[1] - SHAFT[0]) * SHAFTS
SHAFT_R, LIP = 0.247, 0.20  # and how far in from the lips the maw's joint is
ROPE_FROM, ROPE_R = 0.24, 0.041  # the length of the rope that is used: from there to its hooked end


def _middle(table, y):
    t = np.asarray(table)
    return np.stack([np.interp(y, t[:, 0], t[:, 1]), np.zeros(len(y)), np.interp(y, t[:, 0], t[:, 2])], 1)


def folded(s, band, first=0):
    """Where on a made length `band` the place `s` past its beginning is, run back and forth (`first` 1: it begins backward)."""
    a, b = band
    k = np.asarray(s, float) / (b - a) + first
    fold = np.floor(k)
    t = k - fold
    return a + (b - a) * np.where(fold % 2 == 0, t, 1.0 - t)


# -- a leg and a trunk made straight, in the pieces' own units: across, along, out ----------------------------------------------------------------------


def _long(name, middle, band, ends, tall, wide, voxel, along):
    """A straight limb's mesh: the made end as it is, the ringed length by its relief, told by how far along it. `along(y)`: which made height that is,
    `ends(y)`: how much of the made surface a place takes against the relief."""
    import mesh_ops
    import tripo_field
    Q = MADE.piece(name)[0]
    Q = Q - _middle(middle, Q[:, 1])
    a, b = band
    keep = (Q[:, 1] > a - 0.02) & (Q[:, 1] < b + 0.02)
    r = np.hypot(Q[keep, 0], Q[keep, 2])
    table = relief(np.arctan2(Q[keep, 0], Q[keep, 2]), np.clip((Q[keep, 1] - a) / (b - a), 0.0, 1.0), r, (150, 40), (1.0, 1.0))
    lo, n, points = grid(np.array([-wide, -0.03, -wide]), np.array([wide, tall + 0.03, wide]), voxel)
    y = points[:, 1]
    made = along(y)
    d = np.hypot(points[:, 0], points[:, 2])
    out = d - on(table, np.arctan2(points[:, 0], points[:, 2]), np.clip((made - a) / (b - a), 0.0, 1.0))
    out = np.maximum(out, y - tall)
    share = ends(y)
    near = np.flatnonzero(share > 0.0)
    P, T, _ = MADE.closed(name, voxel * 0.9)
    P = P - _middle(middle, P[:, 1])
    at = points[near].copy()
    at[:, 1] = made[near]
    end = tripo_field.signed(P, mesh_ops.normals(P, T), at, far=FAR)
    out[near] = np.clip(out[near], -FAR, FAR) * (1.0 - share[near]) + end * share[near]
    return drawn(np.clip(out, -FAR, FAR), lo, n, voxel)


def leg_made(y):
    """Which made height a place `y` up the straight leg is from."""
    return np.where(y < FOOT, y, folded(y - FOOT, COLUMN))


def trunk_made(y):
    """Which made height a place `y` in from the trunk's lips is from."""
    return np.where(y < MOUTH, 1.0 - y, folded(y - MOUTH, SHAFT, 1))


def _laid():
    """Each piece's mesh, one for all its copies."""
    def make():
        import gug_reduce
        out = {}
        p, t, _ = MADE.closed('body', 0.0115)
        p = gug_reduce.eased(p, t, np.full(len(p), 0.5), 1)
        out['eggP'], out['eggT'] = brought(p, t, TRIS['egg'], [(np.array([0.0, 0.5, 0.0]), 1.0, np.ones(len(p)))])
        p, t, _ = MADE.closed('face', 0.0085)
        ahead = smooth(-0.05, 0.22, p[:, 2]) * smooth(0.06, 0.20, p[:, 1])
        out['headP'], out['headT'] = brought(p, t, TRIS['head'], [(np.array([0.0, 0.5, 0.0]), 1.8, ahead)])
        p, t = _long('leg', LEG_MIDDLE, COLUMN, lambda y: smooth(FOOT + 0.10, FOOT, y), LEG_LONG, 0.56, 0.0125, leg_made)
        out['legP'], out['legT'] = brought(p, t, TRIS['leg'], [(np.array([0.0, 0.0, 0.0]), 1.25, smooth(0.30, 0.20, p[:, 1]))])
        p, t = _long('trunk2', TRUNK_MIDDLE, SHAFT, lambda y: smooth(MOUTH + 0.06, MOUTH - 0.02, y), TRUNK_LONG, 0.36, 0.0135, trunk_made)
        out['trunkP'], out['trunkT'] = brought(p, t, TRIS['trunk'], [(np.array([0.0, 0.1, 0.0]), 1.9, smooth(MOUTH, 0.22, p[:, 1]))])
        P, T, N = MADE.closed('rope', 0.0045)
        import tripo_field
        lo, n, points = grid(np.array([-0.09, ROPE_FROM - 0.03, -0.075]), np.array([0.09, 1.02, 0.075]), 0.005)
        f = tripo_field.filled(tripo_field.signed(P, N, points, far=0.05), n, 0.05)
        core = points - _middle(ROPE_MIDDLE, points[:, 1])
        f = np.minimum(f, np.maximum(np.hypot(core[:, 0], core[:, 2]) - 0.026, points[:, 1] - 0.93))  # (it was made hollow)
        p, t = drawn(np.maximum(f, ROPE_FROM - points[:, 1]), lo, n, 0.005)
        p = p - _middle(ROPE_MIDDLE, p[:, 1])
        out['ropeP'], out['ropeT'] = gug_reduce.collapsed(p, t, TRIS['rope'], seen=p * [1.7, 1.0, 1.7])
        for n, near in HAIR.items():
            out[n + 'P'], out[n + 'T'] = healed(out[n + 'P'], out[n + 'T'], near)
        return out
    key = (TRIS, HAIR, LEG_MIDDLE, ROPE_MIDDLE, FOOT, COLUMN, COLUMNS, MOUTH, SHAFT, SHAFTS, ROPE_FROM, 'v4')
    d = MADE.kept('laid', key, make)
    return {n: (d[n + 'P'], np.asarray(d[n + 'T'], int)) for n in ('egg', 'head', 'leg', 'trunk', 'rope')}


# -- where each is laid ------------------------------------------------------------------------------------------------------------------------------


def _round(line, s, off, roll, way=1.0):
    """Places `s` metres along a line from its root (past its ends straight on), `off` across and out of it, turned about it by `roll` degrees; `way`
    -1: the piece runs against the line, so it is turned over, not mirrored."""
    off = off * [1.0, way]
    u = np.clip(s / line.length, 0.0, 1.0)
    f = line.frame(u)
    c, n = np.cos(np.radians(roll)), np.sin(np.radians(roll))
    a, b = off[:, 0] * c + off[:, 1] * n, off[:, 1] * c - off[:, 0] * n
    return line.at(u) + f[:, 0] * a[:, None] + f[:, 2] * b[:, None] + f[:, 1] * (s - u * line.length)[:, None], u


def leg_place(i, q):
    """A straight leg's places, laid down a leg's line: its foot flat on the ground."""
    leg = rig.LEGS[i]
    fan, col = leg['fan'] / FAN_R, leg['girth'] / COLUMN_R
    foot = FOOT * 0.55 * (fan + col)  # metres the foot takes of its length
    y = q[:, 1]
    up = np.where(y < FOOT, y / FOOT * foot, foot + (y - FOOT) / (LEG_LONG - FOOT) * (leg['line'].length - foot))
    k = fan + (col - fan) * smooth(0.07, FOOT, y)
    k = k * (1.0 + 0.10 * smooth(0.6, 1.4, y))  # (a little thicker toward the egg)
    p, u = _round(leg['line'], leg['line'].length - up, q[:, [0, 2]] * k[:, None], leg['roll'], -1.0)
    return p, u


def trunk_place(j, q):
    """A straight trunk's places, laid along a trunk's line, its lips past the line's end."""
    t = rig.TRUNKS[j]
    y = q[:, 1]
    s = t['length'] * (1.0 - (y - LIP) / (TRUNK_LONG - LIP))
    k = t['girth'] / SHAFT_R
    lip = LIP * k * 1.05
    s = np.where(y < LIP, t['length'] + (LIP - y) / LIP * lip, s)
    u = np.clip(s / t['length'], 0.0, 1.0)
    g = k * (1.0 + (rig.TAPER - 1.0) * u) * (1.0 + 0.34 * smooth(MOUTH + 0.10, 0.10, y))
    return _round(t['line'], s, q[:, [0, 2]] * g[:, None], t['roll'], -1.0)


def rope_place(k, q):
    r = rig.ROPES[k]
    u = (q[:, 1] - ROPE_FROM) / (1.0 - ROPE_FROM)
    g = r['girth'] / ROPE_R * (1.0 - 0.30 * u)
    return _round(r['line'], u * r['line'].length, q[:, [0, 2]] * g[:, None], r['roll'])


# -- what carries each -------------------------------------------------------------------------------------------------------------------------------


def egg_shares(p):
    """The egg's points over the core's bones by height, each eased into the next, its base the hips' alone."""
    names = list(rig.CORE_AT)
    ys = [rig.CORE_AT[b][0][1] for b in names] + [9.2]
    w = np.stack([np.exp(-((p[:, 1] - (a + b) / 2) / ((b - a) * 0.75)) ** 2) for a, b in zip(ys, ys[1:])], 1)
    w[:, 0] += 2.0 * (p[:, 1] < ys[0] + 0.3)
    w /= w.sum(1, keepdims=True)
    return {b: w[:, k] for k, b in enumerate(names)}


def head_shares(p, q):
    """The half face over its own three bones, and the ropes it hangs by, behind it and under it, given back to the egg's."""
    y, z = q[:, 1], q[:, 2]
    ahead = smooth(-0.12, 0.10, z)
    brow = smooth(0.655, 0.71, y) * smooth(0.90, 0.78, y) * ahead
    jaw = smooth(0.375, 0.315, y) * smooth(0.10, 0.18, y) * smooth(0.27, 0.19, np.abs(q[:, 0])) * smooth(0.05, 0.16, z)
    back = 1.0 - (1.0 - 0.85 * smooth(0.02, -0.22, z)) * (1.0 - 0.8 * smooth(0.14, 0.0, y))
    own = 1.0 - back
    out = {b: v * back for b, v in egg_shares(p).items()}
    out.update(brow=brow * own, jaw=jaw * own, face=np.maximum(1.0 - brow - jaw, 0.0) * own)
    return out


def leg_shares(i, u):
    """A leg over its four bones, shared about each joint, by how far down it."""
    hip, knee, ankle, sole = rig.LEGS[i]['joints']
    names = rig.leg_bones(i)
    wide = 0.10
    k, a, s = smooth(knee - wide, knee + wide, u), smooth(ankle - 0.05, ankle + 0.05, u), smooth(sole - 0.05, sole + 0.02, u)
    return {names[0]: 1.0 - k, names[1]: k * (1.0 - a), names[2]: a * (1.0 - s), names[3]: s}


def trunk_shares(j, u, y):
    names = rig.trunk_bones(j)
    maw = smooth(MOUTH + 0.06, 0.24, y)
    out = {b: v * (1.0 - maw) for b, v in rig.TRUNKS[j]['line'].between(u).items()}
    out[names[-1]] = maw
    return out


def rope_shares(k, u):
    return rig.ROPES[k]['line'].between(u)


# -- the generated points where they were laid -------------------------------------------------------------------------------------------------------


def _straight(name, middle, parts, most):
    """A long piece's generated points laid out straight, a set of them for each time a length of it is used: (straight places, places as generated,
    normals, colours, whether that length runs backward)."""
    Q, N, C = MADE.seen(name, most)
    out = []
    for keep, to, back in parts:
        k = keep(Q[:, 1])
        q = Q[k] - _middle(middle, Q[k, 1])
        n = N[k] * [1.0, -1.0 if back else 1.0, 1.0]
        q[:, 1] = to(Q[k, 1])
        out.append((q, Q[k], n, C[k]))
    return tuple(np.concatenate([o[j] for o in out]) for j in range(4))


@lru_cache(maxsize=1)
def _leg_points():
    a, b = COLUMN
    parts = [(lambda y: y < FOOT, lambda y: y, False)]
    for f in range(COLUMNS):
        parts.append((lambda y: (y >= a) & (y < b), (lambda y, f=f: FOOT + f * (b - a) + ((y - a) if f % 2 == 0 else (b - y))), f % 2 == 1))
    return _straight('leg', LEG_MIDDLE, parts, 60000)


@lru_cache(maxsize=1)
def _trunk_points():
    a, b = SHAFT
    parts = [(lambda y: y > 1.0 - MOUTH, lambda y: 1.0 - y, True)]
    for f in range(SHAFTS):
        parts.append((lambda y: (y >= a) & (y < b), (lambda y, f=f: MOUTH + f * (b - a) + ((b - y) if f % 2 == 0 else (y - a))), f % 2 == 0))
    return _straight('trunk2', TRUNK_MIDDLE, parts, 60000)


@lru_cache(maxsize=1)
def _rope_points():
    return _straight('rope', ROPE_MIDDLE, [(lambda y: y > ROPE_FROM, lambda y: y, False)], 30000)


def _laid_cloud(points, place, first, most=16000):
    """A long piece's points on one of its copies: all of them on the first, whose page they paint, fewer on the rest, which only take their weights."""
    s, q, n, c = points
    if not first and len(s) > most:
        i = np.random.default_rng(3).permutation(len(s))[:most]
        s, q, n, c = s[i], q[i], n[i], c[i]
    p, u = place(s)
    return (p, turned(lambda v: place(v)[0], s, n, 1e-3), c, q), u, s[:, 1]


@lru_cache(maxsize=1)
def shells():
    laid, out = _laid(), []
    p, t = laid['egg']
    q, n, c = MADE.seen('body', 90000)
    at = rig.egg_place(q)
    out.append(Shell('egg', rig.egg_place(p), t, (at, turned(rig.egg_place, q, n, 1e-3), c, q), egg_shares(at), far=(0.46, 0.20)))
    p, t = laid['head']
    q, n, c = MADE.seen('face', 90000)
    at = rig.head_place(q)
    out.append(Shell('head', rig.head_place(p), t, (at, turned(rig.head_place, q, n, 1e-3), c, q), head_shares(at, q), far=(0.46, 0.20)))
    sets = ((rig.LEGS, 'leg', leg_place, _leg_points, lambda i, u, y: leg_shares(i, u), (0.46, 0.22)),
            (rig.TRUNKS, 'trunk', trunk_place, _trunk_points, trunk_shares, (0.48, 0.24)), (rig.ROPES, 'rope', rope_place, _rope_points, lambda i, u, y: rope_shares(i, u), (0.55, 0.30)))
    for things, kin, place, points, shares, far in sets:
        p, t = laid[kin]
        for i, thing in enumerate(things):
            cloud, u, y = _laid_cloud(points(), lambda v, i=i, place=place: place(i, v), i == 0)
            out.append(Shell(thing['name'], place(i, p)[0], t, cloud, shares(i, u, y), kin=kin, far=far))
    return out
