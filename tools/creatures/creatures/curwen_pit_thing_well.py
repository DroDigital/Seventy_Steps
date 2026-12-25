"""
The Thing in Curwen's Pits: the pieces made by hand (the sheet: docs/creature_models/curwen_pit_thing.md). The well's lip: "the
brick-faced top of a cylindrical well perhaps a yard and a half in diameter and devoid of any ladder", a low ring of brick about the
shaft, a little wider than the tale's (the body Tripo made is bigger than its well, and pressed against it: "too big for its well"), on
the root, which never moves; its bricks are painted (curwen_pit_thing_paint.py). The stump: the third of its limbs, "never finished",
a short lumpy tapered thing out of its right flank below the shoulder it has not got, on a bone of its own.
"""

from __future__ import annotations

import numpy as np

import curwen_pit_thing_body as made_by

INNER, OUTER = 0.76, 1.0  # the shaft's radius and the brick facing's outer edge (m)
TOP, FOOT, DARK = 0.09, -0.015, 0.012  # the lip's top, where its outer face goes into the floor, and the shaft's dark mouth (a disc just
# above the floor, so the floor drawn under the creature does not show in its well: the body passes down through it)
SIDES = 28
_AT = np.array([-0.108, 0.431, 0.048])  # where the stump grows out of the flank, as made (on the body's surface)
_OUT = np.array([-0.8, -0.18, 0.57]) / np.linalg.norm([-0.8, -0.18, 0.57])  # and the way it goes out, as made
STUMP = (made_by.place(_AT - _OUT * 0.035)[0], made_by.place(_AT + _OUT * 0.115)[0])  # its root (sunk into the flank) and its end
STUMP_R = (0.13, 0.075)
RINGS, AROUND = 7, 9
TRIS = 4 * SIDES * 2 + SIDES + (RINGS - 1) * AROUND * 2 + AROUND


def _oriented(pts, tris, want):
    """Each triangle wound so that it faces `want(centre)`."""
    p = np.asarray(pts)
    t = np.array(tris)
    n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    flip = (n * want(p[t].mean(1))).sum(1) < 0
    t[flip] = t[flip][:, [0, 2, 1]]
    return t


def lip():
    """The well's brick lip: its outer face from the floor up, its top, the shaft's face down to its dark mouth, and that, on the root."""
    a = np.linspace(0, 2 * np.pi, SIDES, endpoint=False)
    rings = [(OUTER, FOOT), (OUTER, TOP), (INNER + 0.03, TOP + 0.015), (INNER, TOP), (INNER, DARK)]
    pts = [(r * np.sin(t), y, r * np.cos(t)) for r, y in rings for t in a]
    tris = []
    for k in range(len(rings) - 1):
        for i in range(SIDES):
            j = (i + 1) % SIDES
            q = [k * SIDES + i, k * SIDES + j, (k + 1) * SIDES + i, (k + 1) * SIDES + j]
            tris += [(q[0], q[1], q[2]), (q[1], q[3], q[2])]
    last = (len(rings) - 1) * SIDES
    pts.append((0.0, DARK, 0.0))
    tris += [(last + i, last + (i + 1) % SIDES, len(pts) - 1) for i in range(SIDES)]
    # outward: the outer face out, the top up, the shaft's face in toward its middle
    def want(c):
        r = np.hypot(c[:, 0], c[:, 2])
        radial = np.stack([c[:, 0], np.zeros(len(c)), c[:, 2]], 1) / np.maximum(r, 1e-9)[:, None]
        up = np.tile([0.0, 1.0, 0.0], (len(c), 1))
        return np.where((r > OUTER - 0.01)[:, None] & (c[:, 1] < TOP - 0.01)[:, None], radial,
                        np.where((r < INNER + 0.005)[:, None] & (r > INNER - 0.1)[:, None] & (c[:, 1] < TOP - 0.01)[:, None], -radial, up))
    t = _oriented(pts, tris, want)
    return {'points': np.array(pts), 'tris': t, 'bones': ['root'] * len(pts), 'blend': [(('root', 1.0),)] * len(pts)}


def stump():
    """The stump: a tapered tube of lumpy rings from its root sunk in the flank out to a blunt, swollen end, capped."""
    a, b = (np.asarray(v, float) for v in STUMP)
    d = (b - a) / np.linalg.norm(b - a)
    u = np.cross(d, [0.0, 1.0, 0.0])
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    rng = np.random.default_rng(21)
    pts, blend = [], []
    for k in range(RINGS):
        s = k / (RINGS - 1)
        c = a + (b - a) * s
        r = STUMP_R[0] + (STUMP_R[1] - STUMP_R[0]) * s + (0.02 if k == RINGS - 2 else 0.0)  # (a knot swollen short of its end)
        for i in range(AROUND):
            t = 2 * np.pi * i / AROUND
            lump = 1.0 + 0.16 * rng.standard_normal() * min(1.0, s * 3)
            pts.append(c + r * lump * (np.cos(t) * u + np.sin(t) * v))
            blend.append((('hulk', 0.6), ('stump', 0.4)) if k == 0 else (('stump', 1.0),))
    tris = []
    for k in range(RINGS - 1):
        for i in range(AROUND):
            j = (i + 1) % AROUND
            q = [k * AROUND + i, k * AROUND + j, (k + 1) * AROUND + i, (k + 1) * AROUND + j]
            tris += [(q[0], q[1], q[2]), (q[1], q[3], q[2])]
    end = len(pts)
    pts.append(b + d * 0.02)
    blend.append((('stump', 1.0),))
    last = (RINGS - 1) * AROUND
    tris += [(last + i, last + (i + 1) % AROUND, end) for i in range(AROUND)]
    p = np.array(pts)
    span = float(np.linalg.norm(b - a))
    t = _oriented(p, tris, lambda c: c - (a + d * np.clip((c - a) @ d, 0.0, span * 0.9)[:, None]))  # (out from its axis; the cap ahead)
    return {'points': p, 'tris': t, 'bones': [max(x, key=lambda e: e[1])[0] for x in blend], 'blend': blend}


CLEAR = TOP + 0.035  # how high over the lip's bricks a limb's skin is kept
_RIM = {}


def _skins(sk):
    """Each limb bone's skin as a few points about its head in the rest pose (those it owns most), sampled."""
    if id(sk) not in _RIM:
        w = sk.dense()
        own = w.argmax(1)
        P = made_by.made().P
        out = {}
        for n in sk.names:
            if n.startswith(('long', 'hand')):
                i = sk.index(n)
                pts = P[(own == i) & (w.max(1) > 0.5)]
                if len(pts):
                    out[n] = pts[np.linspace(0, len(pts) - 1, min(len(pts), 90)).astype(int)] - sk.head[i]
        _RIM[id(sk)] = out
    return _RIM[id(sk)]


def over_lip(sk, rot, pos):
    """The limbs lifted, bone by bone from the shoulder out, just so far that no skin of theirs is in the lip's bricks: each bone
    turned up about its head by what its lowest point over the ring lacks (the turn grows smoothly with the lack, so nothing snaps)."""
    from rig import qinv, qmul, qrot, quat
    skins = _skins(sk)
    for n in sk.names:
        if n not in skins:
            continue
        i = sk.index(n)
        for _ in range(3):
            wq, wp = sk.world(rot, pos)
            p = wp[i] + np.array([qrot(wq[i], q) for q in skins[n]])
            r = np.hypot(p[:, 0], p[:, 2])
            band = (r > INNER - 0.08) & (r < OUTER + 0.08)
            if not band.any():
                break
            k = np.argmin(np.where(band, p[:, 1], np.inf))
            lack = CLEAR - p[k, 1]
            if lack <= 0.002:
                break
            v = p[k] - wp[i]
            arm = max(np.hypot(v[0], v[2]), 0.05)
            axis = np.cross(v, [0.0, 1.0, 0.0])
            if np.linalg.norm(axis) < 1e-6:
                break
            turn = quat(axis, np.degrees(np.arctan2(lack, arm)))
            rot[n] = qmul(qinv(wq[sk.parent[i]]), qmul(turn, wq[i]))
    return rot
