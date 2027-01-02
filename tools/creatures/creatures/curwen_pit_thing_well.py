"""
The Thing in Curwen's Pits: its well, made by hand (the sheet: docs/creature_models/curwen_pit_thing.md). The well's lip: "the
brick-faced top of a cylindrical well perhaps a yard and a half in diameter and devoid of any ladder", a low ring of brick about the
shaft, a little wider than the tale's (the body Tripo made is bigger than its well, and pressed against it: "too big for its well"), on
the root, which never moves; its bricks are painted (curwen_pit_thing_paint.py).
"""

from __future__ import annotations

import numpy as np

import curwen_pit_thing_body as made_by

INNER, OUTER = 0.76, 1.0  # the shaft's radius and the brick facing's outer edge (m)
TOP, FOOT, DARK = 0.09, -0.015, 0.012  # the lip's top, where its outer face goes into the floor, and the shaft's dark mouth (a disc just
# above the floor, so the floor drawn under the creature does not show in its well: the body passes down through it)
SIDES = 28
TRIS = 4 * SIDES * 2 + SIDES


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
