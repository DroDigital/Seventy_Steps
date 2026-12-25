"""
The Horror at Martin's Beach: its body as generated and as changed by hand, its skin's weights, and the rope (the sheet:
docs/creature_models/martins_beach_horror.md). Tripo AI made the whole fish lying out straight from the young's words grown (2026-12-07,
the sheet has the prompt and the task id): tripo_body.py brought the download to build/martins_beach_horror/body.npz unrigged, its head
turned to +z and its feet on the ground. Here it is grown to lie 4.75 m high, moved back so its forelegs stand at the middle of it,
and cut behind where its trunk always lies under the floor (`CUT`). Two hand changes: Tripo gave it two eyes at the sides of the head,
and the tale's young has "its single, deep-set eye": the two are pressed back level with the cheek (and painted over: the page), and
one socket is pressed deep into the middle of the brow, where the one eye is painted (martins_beach_horror_paint.py). Its skeleton is
ours: a fish's spine from the shoulders back, the fore-body and head forward of them, the jaw, two gill flaps, and the two forelegs of
three bones each; each point of the body is weighted along the spine by where it lies and to a leg, the jaw or a gill where it is one.
"""

from __future__ import annotations

import numpy as np

import tripo

GROWN = 4.75  # lying as made, its back's top (the young "about ten feet in diameter"; the adult's fore-part 3.5 m through)
DZ = -3.0  # moved back so its forelegs stand at z 0
CUT = -5.3  # behind this its trunk is always under the floor: left out of the mesh
EYES = ((0.70, 2.5, 2.31), (-0.70, 2.5, 2.31))  # Tripo's two eyes, at the sides of the head
BROW = np.array([0.0, 2.95, 2.45])  # where the single eye is set: the middle of the brow, on its surface
BROW_N = np.array([0.0, 0.58, 0.81]) / np.linalg.norm([0.0, 0.58, 0.81])  # the brow's way out there
SOCKET = (0.36, 0.22)  # the socket's breadth and depth (m)
EYE = BROW - BROW_N * 0.16  # the eye's middle, deep in it

_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _hand(p):
    """The hand changes on the body's points: the two eyes pressed back to the cheek, the one socket pressed into the brow."""
    p = p.copy()
    for e in EYES:
        sx = np.sign(e[0])
        side = (np.sign(p[:, 0]) == sx) & (np.abs(p[:, 0]) > 0.4)
        d = np.hypot(p[:, 1] - e[1], p[:, 2] - e[2])
        ring = side & (d > 0.22) & (d < 0.32) & (np.abs(p[:, 0]) > np.abs(e[0]) - 0.3)
        cheek = float(np.median(np.abs(p[ring, 0])))
        t = _smooth(0.24, 0.13, d) * side
        over = np.maximum(np.abs(p[:, 0]) - cheek - 0.01, 0.0)
        p[:, 0] -= sx * t * over * 0.95
    r, depth = SOCKET
    off = p - BROW
    d = np.linalg.norm(off, axis=1)
    near = (d < r) & (off @ BROW_N > -0.3) & (p[:, 2] > 1.8)
    p[near] -= BROW_N * (depth * (1 - (d[near] / r) ** 2) ** 2)[:, None]
    return p


def made():
    """The body as made, grown, moved back and changed by hand (built once)."""
    if not _BODY:
        b = tripo.Body('martins_beach_horror', GROWN)
        b.P = _hand(b.P + [0.0, 0.0, DZ])
        _BODY.append(b)
    return _BODY[0]


def mesh():
    """The mesh build.py collapses: the body's, its texture seams welded, and cut where it is always under the floor."""
    p, t = made().welded()
    keep = (p[t][:, :, 2] > CUT).any(1)
    t = t[keep]
    used = np.unique(t)
    remap = np.full(len(p), -1)
    remap[used] = np.arange(len(used))
    return p[used], remap[t]


# the spine's stations: each bone's middle along the body and its half span (m), from the cut to the snout
SPAN = {'spine6': (-4.55, 1.1), 'spine5': (-3.5, 1.0), 'spine4': (-2.5, 1.0), 'spine3': (-1.5, 1.0), 'spine2': (-0.5, 1.0),
        'spine1': (0.45, 0.95), 'head': (2.1, 1.65)}


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / (d @ d), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def weights(names, J):
    """Each point of the body's weights over `names` (N, B)."""
    p = made().P
    w = np.zeros((len(p), len(names)))
    col = {n: names.index(n) for n in names}
    for name, (mid, half) in SPAN.items():  # along the spine: tents that overlap their neighbours'
        w[:, col[name]] = np.maximum(0.0, 1.0 - np.abs(p[:, 2] - mid) / half)
    w[p[:, 2] < SPAN['spine6'][0], col['spine6']] = 1.0
    w[p[:, 2] > SPAN['head'][0], col['head']] = 1.0
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    # the jaw: below the gape's line, forward of its hinge
    line = np.interp(p[:, 2], [1.5, 3.2], [1.95, 1.62])
    jaw = _smooth(1.35, 1.85, p[:, 2]) * _smooth(line + 0.06, line - 0.06, p[:, 1]) * _smooth(1.2, 1.0, np.abs(p[:, 0]))
    _give(w, col, ('head', 'spine1'), 'jaw', jaw)
    for s in 'LR':
        sx = 1.0 if s == 'L' else -1.0
        side = np.sign(p[:, 0]) == sx
        gill = side * _smooth(0.82, 1.02, np.abs(p[:, 0])) * np.maximum(0.0, 1 - np.abs(p[:, 2] - 1.2) / 0.55) * _smooth(1.2, 1.5, p[:, 1]) * _smooth(3.4, 3.1, p[:, 1])
        _give(w, col, ('head', 'spine1'), 'gill' + s, gill * 0.75)
        leg = side * _smooth(1.0, 1.4, np.abs(p[:, 0])) * _smooth(2.6, 2.3, p[:, 1]) * _smooth(-1.1, -0.8, p[:, 2]) * _smooth(1.2, 0.9, p[:, 2])
        f = lambda q: np.array(q, float) * [sx, 1.0, 1.0]  # noqa: E731
        d = np.stack([_segment(p, f(J['shoulder']), f(J['elbow'])), _segment(p, f(J['elbow']), f(J['ankle'])),
                      _segment(p, f(J['ankle']), f(J['toe']))], 1)
        near = np.exp(-((d - d.min(1, keepdims=True)) / 0.18) ** 2)
        near /= near.sum(1, keepdims=True)
        for k, bone in enumerate(('foreleg' + s, 'shin' + s, 'foot' + s)):
            share = leg * near[:, k]
            w[:, col[bone]] += share * w[:, [col['spine1'], col['spine2'], col['head']]].sum(1)
        trunk = [col['spine1'], col['spine2'], col['head']]
        w[:, trunk] *= (1.0 - leg)[:, None]
    return w / w.sum(1, keepdims=True)


def _give(w, col, froms, to, share):
    for f in froms:
        moved = w[:, col[f]] * np.clip(share, 0.0, 1.0)
        w[:, col[f]] -= moved
        w[:, col[to]] += moved


ROPE = 6  # its bones
SIDES = 8
ROPE_R = 0.07  # a hawser's thickness, grown with what holds it


def rope_mesh(sk):
    """The rope's end, a tube on its bones: rings at each joint (shared by both bones) and between."""
    names = [f'rope{i}' for i in range(1, ROPE + 1)]
    heads = [sk.head[sk.index(n)] for n in names] + [sk.tail[names[-1]]]
    pts, blend, rings = [], [], []
    for i, n in enumerate(names):
        a, b = np.asarray(heads[i], float), np.asarray(heads[i + 1], float)
        for k, t in enumerate((0.0, 0.5)):
            rings.append((a + (b - a) * t, b - a, ((n, 1.0),) if k or i == 0 else ((names[i - 1], 0.5), (n, 0.5))))
    rings.append((np.asarray(heads[-1], float), heads[-1] - heads[-2], ((names[-1], 1.0),)))
    for c, d, ride in rings:
        d = d / np.linalg.norm(d)
        u = np.cross(d, [0.0, 1.0, 0.0] if abs(d[1]) < 0.9 else [1.0, 0.0, 0.0])
        u /= np.linalg.norm(u)
        v = np.cross(d, u)
        for k in range(SIDES):
            a = 2 * np.pi * k / SIDES
            pts.append(c + ROPE_R * (np.cos(a) * u + np.sin(a) * v))
            blend.append(ride)
    tris = []
    for r in range(len(rings) - 1):
        for k in range(SIDES):
            a, b = r * SIDES + k, r * SIDES + (k + 1) % SIDES
            c_, d_ = a + SIDES, b + SIDES
            tris += [(a, b, c_), (b, d_, c_)]
    last = (len(rings) - 1) * SIDES
    pts.append(np.asarray(heads[-1], float))
    blend.append(((names[-1], 1.0),))
    tris += [(last + k, len(pts) - 1, last + (k + 1) % SIDES) for k in range(SIDES)]  # (its frayed end closed)
    heavy = [max(b, key=lambda e: e[1])[0] for b in blend]
    return {'points': np.array(pts), 'tris': np.array(tris), 'bones': heavy, 'blend': blend}
