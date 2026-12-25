"""
What of Ghatanothoa is made by hand (docs/creature_models/ghatanothoa.md): the three balls of its eyes, each with the bar of its pupil laid
on it (a piece of its own on a bone of its own, so that a stare can widen it), its two thick lids; and the end of its trunk, a rolled lip
round a red throat set with blunt teeth. The same in every level of detail. Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import ghatanothoa_limbs as parts
import ghatanothoa_source as source
import one_skin

EYES = 'LMR'
RINGS = (17.0, 36.0, 60.0, 88.0)  # degrees from where an eye looks: the rings of its ball
SIDES = 14
BAR = (0.56, 0.115, 0.070)  # a pupil as made: half its length and half its height, in the ball's radius, and how far its ends are lifted over its middle
PROUD = 0.035  # metres it stands off the ball
LID = {'U': (38.0, 132.0), 'D': (-47.0, -118.0)}  # a lid as made: where its edge stands and how far back it runs (degrees over where the eye looks)
LIFT = (0.085, 0.022)  # metres a lid's skin and the under side of its edge stand off the ball
ACROSS = (-82.0, -52.0, -25.0, 0.0, 25.0, 52.0, 82.0)

LIP = ((-0.16, 0.90), (0.06, 1.00), (0.24, 1.03), (0.36, 0.95), (0.33, 0.80), (0.12, 0.69), (-0.35, 0.60), (-1.00, 0.50), (-1.80, 0.34))  # the mouth's outline: metres past the trunk's end, and out from its middle in its girth there
MOUTH_SIDES = 14
TEETH = 14


def frame(s):
    """An eye's own axes as made: across (its hinge), up, ahead."""
    f = source.looks(s)
    r = np.cross([0.0, 1.0, 0.0], f)
    r /= np.linalg.norm(r)
    return r, np.cross(f, r), f


def _outward(P, T, c):
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    back = (n * (P[T].mean(1) - c)).sum(1) < 0
    T = T.copy()
    T[back] = T[back][:, ::-1]
    return P, T


def _grid(rows, cols):
    """The triangles of a sheet of points laid row by row."""
    out = []
    for k in range(rows - 1):
        for j in range(cols - 1):
            p = k * cols + j
            out += [(p, p + 1, p + cols), (p + 1, p + cols + 1, p + cols)]
    return out


def ball(s):
    """An eye's ball, the half that shows, its pole where it looks."""
    r, u, f = frame(s)
    c, radius = source.eye(s), source.BALL[s]
    a = 2 * np.pi * (np.arange(SIDES) + 0.5) / SIDES
    P = [c + f * radius]
    for t in np.radians(RINGS):
        P += list(c + radius * (np.cos(t) * f + np.sin(t) * (np.cos(a)[:, None] * r + np.sin(a)[:, None] * u)))
    T = [(0, 1 + j, 1 + (j + 1) % SIDES) for j in range(SIDES)]
    for k in range(len(RINGS) - 1):
        for j in range(SIDES):
            p, q = 1 + k * SIDES + j, 1 + k * SIDES + (j + 1) % SIDES
            T += [(p, p + SIDES, q), (q, p + SIDES, q + SIDES)]
    P, T = _outward(np.array(P), np.array(T), c)
    d = (P - c) / radius
    far = np.arccos(np.clip(d @ f, -1, 1))
    flat = np.stack([d @ r, d @ u], 1)
    flat *= (far / np.maximum(np.linalg.norm(flat, axis=1), 1e-9) * radius)[:, None]
    return P, T, flat[T]


def bar(s):
    """The bar of its pupil: a long blunt lozenge bowed down at its middle, as an octopus' is."""
    r, u, f = frame(s)
    c, radius = source.eye(s), source.BALL[s] + PROUD
    long, high, lift = BAR
    P = []
    for x, k in ((-1.0, 0.42), (-0.62, 1.0), (0.0, 0.86), (0.62, 1.0), (1.0, 0.42)):
        for side in (1.0, -1.0):
            at = np.array([x * long, lift * (x * x - 0.5) + side * high * k])
            P.append(c + radius * (at[0] * r + at[1] * u + np.sqrt(max(0.0, 1.0 - at @ at)) * f))
    P = np.array(P)
    T = [t for k in range(4) for t in ((2 * k, 2 * k + 1, 2 * k + 2), (2 * k + 1, 2 * k + 3, 2 * k + 2))]
    P, T = _outward(P, np.array(T), c)
    d = P - c
    return P, T, np.stack([d @ r, d @ u], 1)[T]


def lid(s, which):
    """One of an eye's lids: a strip of a larger ball, its edge turned in to the eye."""
    r, u, f = frame(s)
    c, radius = source.eye(s), source.BALL[s]
    edge, back = LID[which]
    way = 1.0 if which == 'U' else -1.0
    rows = [(edge - way * 1.0, LIFT[1]), (edge - way * 0.5, LIFT[0] * 0.75)] + [(t, LIFT[0]) for t in np.linspace(edge + way * 5.0, back, 4)]
    x = np.radians(ACROSS)
    P, flat = [], []
    run = 0.0
    for k, (t, lift) in enumerate(rows):
        a, R = np.radians(t), radius + lift
        P += [c + R * (np.sin(v) * r + np.cos(v) * (np.sin(a) * u + np.cos(a) * f)) for v in x]
        run += 0.0 if k == 0 else max(0.05, R * abs(a - np.radians(rows[k - 1][0])))
        flat += [(R * v, run * (0.25 + 0.75 * np.cos(v))) for v in x]
    P, T = _outward(np.array(P), np.array(_grid(len(rows), len(x))), c)
    return P, T, np.array(flat)[T]


def _end():
    """The trunk's end: its middle, the way it goes, across it and up."""
    j = parts.rest(parts.TRUNK)
    d = (j[-1] - j[-2]) / np.linalg.norm(j[-1] - j[-2])
    x = np.cross([0.0, 1.0, 0.0], d)
    x /= np.linalg.norm(x)
    return j[-1], d, x, np.cross(d, x)


def _held(past):
    """What holds a point `past` metres past the trunk's end: the lip's bone, or the trunk's own links behind it."""
    n, step = parts.TRUNK_BONES, parts.TRUNK_LENGTH / parts.TRUNK_BONES
    lip = float(np.clip((past + 0.10) / 0.22, 0.0, 1.0))
    t = np.array([np.clip(n + past / step, 0.0, n)])
    out = [('lip', lip)] if lip > 0.02 else []
    for b, w in one_skin.basis(t, n):
        if w[0] * (1.0 - lip) > 0.02:
            out.append((f'{parts.TRUNK}_{int(b[0])}', float(w[0]) * (1.0 - lip)))
    merged = {}
    for b, w in out:
        merged[b] = merged.get(b, 0.0) + w
    two = sorted(merged.items(), key=lambda bw: -bw[1])[:2]  # (a piece's point rides two bones at most: build.py)
    total = sum(w for _, w in two)
    return {b: w / total for b, w in two}


def mouth():
    """The lip and the throat: one sheet turned about the trunk's end, shut far down."""
    c, d, x, y = _end()
    size = float(parts.girth(parts.TRUNK, 1.0))
    a = 2 * np.pi * np.arange(MOUTH_SIDES + 1) / MOUTH_SIDES
    P, bones, blend, flat, run = [], [], [], [], 0.0
    for k, (past, out) in enumerate(LIP):
        lumps = 1.0 + (0.035 * np.cos(5 * a + 0.6 * k) if 0 < k < 5 else 0.0)
        P += list(c + d * past + size * out * (lumps * np.ones(len(a)))[:, None] * (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y))
        hold = _held(past)
        most = max(hold, key=hold.get)
        bones += [most] * len(a)
        blend += [tuple(hold.items()) if len(hold) > 1 else []] * len(a)
        if k:
            run += float(np.hypot(past - LIP[k - 1][0], size * (out - LIP[k - 1][1])))
        flat += [(run, size * out * (v - np.pi)) for v in a]
    P, T, flat = np.array(P), np.array(_grid(len(LIP), len(a))), np.array(flat)
    # the lip faces outward over its first rows, the throat inward: wound by which side of the outline is flesh
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    row = T.min(1) // len(a)
    tangent = np.array([[LIP[k + 1][0] - LIP[k][0], size * (LIP[k + 1][1] - LIP[k][1])] for k in range(len(LIP) - 1)])
    away = P[T].mean(1) - c
    axial = away @ d
    radial = away - axial[:, None] * d
    radial /= np.maximum(np.linalg.norm(radial, axis=1, keepdims=True), 1e-9)
    out = -tangent[row, 1][:, None] * d + tangent[row, 0][:, None] * radial  # (the outline runs out over the lip and back in: its left hand is the air)
    back = (n * out).sum(1) < 0
    T[back] = T[back][:, ::-1]
    return P, T, flat[T], bones, blend


def teeth():
    """The ring of blunt teeth inside the lip, leaning in to the throat, no two of a size."""
    c, d, x, y = _end()
    size = float(parts.girth(parts.TRUNK, 1.0))
    P, T, flat = [], [], []
    for i in range(TEETH):
        a = 2 * np.pi * (i + 0.5) / TEETH
        out = np.cos(a) * x + np.sin(a) * y
        aside = -np.sin(a) * x + np.cos(a) * y
        k = 1.0 + 0.24 * np.sin(2.7 * i + 0.4)
        long, wide = 0.36 * k, 0.105 * (1.0 + 0.10 * np.cos(1.9 * i))
        root = c + d * 0.17 + out * size * 0.735
        way = d * 0.72 - out * 0.70
        way /= np.linalg.norm(way)
        thick = np.cross(way, aside)
        at = len(P)
        for along, w in ((-0.06, 1.0), (0.62 * long, 0.86), (long, 0.42)):
            P += [root + way * along + w * wide * (aside * sx + thick * sy * 0.8) for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
            flat += [(along, w * wide * v) for v in (-3.0, -1.0, 1.0, 3.0)]
        for r in range(2):
            for j in range(4):
                p, q = at + 4 * r + j, at + 4 * r + (j + 1) % 4
                T += [(p, q, p + 4), (q, q + 4, p + 4)]
        T += [(at + 8, at + 9, at + 10), (at + 8, at + 10, at + 11)]
    P, T, flat = np.array(P), np.array(T), np.array(flat)
    each = T[:, 0] // 12
    middle = np.array([P[12 * i:12 * i + 12].mean(0) for i in range(TEETH)])
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    back = (n * (P[T].mean(1) - middle[each])).sum(1) < 0
    T[back] = T[back][:, ::-1]
    return P, T, flat, each


def pieces():
    """[{points, tris, bones, blend, uv}]: each eye's ball, bar and lids, the trunk's lip and throat, its teeth."""
    out = []
    for s in EYES:
        for bone, (p, t, uv) in (('eye' + s, ball(s)), ('bar' + s, bar(s)), ('lid' + s, lid(s, 'U')), ('low' + s, lid(s, 'D'))):
            out.append({'points': p, 'tris': t, 'bones': [bone] * len(p), 'blend': [[]] * len(p), 'uv': uv})
    p, t, uv, bones, blend = mouth()
    out.append({'points': p, 'tris': t, 'bones': bones, 'blend': blend, 'uv': uv})
    p, t, flat, each = teeth()
    for i in range(TEETH):  # (each its own scrap of the page)
        mine = t[each == i]
        used, local = np.unique(mine, return_inverse=True)
        uv = flat[used][local.reshape(-1, 3)]
        wrap = uv[:, :, 1].max(1) - uv[:, :, 1].min(1) > 0.35
        uv[wrap, :, 1] = np.where(uv[wrap, :, 1] < 0, uv[wrap, :, 1] + 0.84, uv[wrap, :, 1])
        out.append({'points': p[used], 'tris': local.reshape(-1, 3), 'bones': ['lip'] * len(used), 'blend': [[]] * len(used), 'uv': uv})
    return out


PIECES = sum(len(e['tris']) for e in pieces())
