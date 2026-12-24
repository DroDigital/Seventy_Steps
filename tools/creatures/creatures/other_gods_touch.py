"""
What the arms of the Other Gods lie on (docs/creature_models/other_gods.md): the body's own skin as each frame poses it, its legs and feet
with it, so that an arm that falls against it rests on it and does not go in; and the arms on one another. other_gods_rope.py lets them hang.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import one_skin
import other_gods_flesh as flesh
import other_gods_source as source
import scales
import selfhit

EVERY = 14  # of the skin's points, one is asked
AIR = 0.012  # metres kept between two skins
NEAR = 4  # points of the skin a place is judged by
_REST = []


class _Rest:
    """The skin at rest but for its arms: its points, the way out at each, and what holds them."""

    def __init__(self):
        import other_gods as mod
        import other_gods_body as made_by
        self.sk = sk = mod.skeleton()
        self.scales = mod.SCALES

        def make():
            p, quads = flesh.shaped()
            a, b, c, d = (p[quads[:, k]] for k in range(4))
            face = np.cross(c - a, d - b)
            n = np.zeros_like(p)
            for k in range(4):
                np.add.at(n, quads[:, k], face)
            n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
            p, n = p[::EVERY], n[::EVERY]
            w = made_by.weights(sk.names, p)
            own = np.array([not m.startswith(('arm', 'paw', 'pad', 'feel')) for m in sk.names])
            keep = w[:, own].sum(1) > 0.82
            p, n, w = p[keep], n[keep], w[keep] * own
            order = np.argsort(-w, 1)[:, :4]
            top = np.take_along_axis(w, order, 1)
            return [p, n, order, top / top.sum(1, keepdims=True)]
        self.rest, self.out, self.bi, self.bw = one_skin.kept(source.ID, 'touch', (flesh.SHAPE, EVERY, source.ACROSS, source.GROWN, source.TOED, source.AHEAD), make)
        self.head = sk.head


def rest():
    if not _REST:
        _REST.append(_Rest())
    return _REST[0]


def _all(sk, some, none):
    """Every bone's turn or offset, those a pose leaves out as they are at rest."""
    still = np.array([0.0, 0.0, 0.0, 1.0]) if none is None else np.zeros(3)
    return {n: some.get(n, still) for n in sk.names}


class Skin:
    """The body's skin as a frame's channels pose it."""

    def __init__(self, ch):
        import other_gods_pose as pose
        body = rest()
        sk = body.sk
        rot, pos, _ = pose.solve(sk, ch)
        swell = np.ones((len(sk.names), 3))
        for b in body.scales:
            if 'scale_' + b in ch:
                swell[sk.index(b)] = ch['scale_' + b]
        q, d = selfhit.dual_quats(sk, *({i: v[n] for i, n in enumerate(sk.names) if n in v} for v in (_all(sk, rot, None), _all(sk, pos, 0.0))))
        self.p = selfhit.skin(body, q, d, None, swell)
        qi = q[body.bi]
        r = np.einsum('nk,nki->ni', body.bw * np.where(np.einsum('nki,ni->nk', qi, qi[:, 0]) < 0, -1.0, 1.0), qi)
        r /= np.linalg.norm(r, axis=1, keepdims=True)
        u, s = r[:, :3], r[:, 3:]
        self.n = body.out + 2 * np.cross(u, np.cross(u, body.out) + s * body.out)
        self.tree = cKDTree(self.p)

    def out(self, x):
        """How far outside the skin each place is (less than nought within it), and the way out of it there."""
        return _outside(self.tree, self.p, self.n, x)

    def push(self, x, r, most):
        """Balls out of the skin: how each is to go, no further than `most`."""
        away, n = self.out(x)
        return n * np.clip(r + AIR - away, 0.0, most)[:, None]


def rest_room(x):
    """How far outside the skin at rest each place is: a ball there is no larger (by the shoulder it is less than none: it goes no deeper than it is)."""
    body = rest()
    return _outside(cKDTree(body.rest), body.rest, body.out, x)[0]


def _outside(tree, p, n, x):
    d, i = tree.query(x, NEAR)
    w = 1.0 / (d + 0.02) ** 2
    w /= w.sum(1, keepdims=True)
    way = (n[i] * w[:, :, None]).sum(1)
    way /= np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-6)
    away = (((x[:, None] - p[i]) * n[i]).sum(2) * w).sum(1)
    far = d[:, 0] > 0.55  # (nothing near it: a place past an edge is not judged by a skin it only looks along)
    return np.where(far & (away < 0) & (away > -0.3), 9.0, away), way


PAW_BALLS = [(x, y, 0.085) for y in (0.14, 0.34, 0.56) for x in (-0.16, 0.0, 0.16)]  # in the paw as made (a metre long, its wrist up): places across it, and how thick it is about them


class Paw:
    """Arm `a`'s paw as two stiff pieces: points of its skin, and balls that fill it, each told from the wrist's joint and the pad's."""

    def __init__(self, a, joints):
        import other_gods_limbs as parts
        p = flesh.paw_shell(700)[0]
        p = p[p[:, 1] < parts.CUFF - 0.05][::3]
        q = np.concatenate([p, np.array(PAW_BALLS)[:, :3] * [1.0, 1.0, 0.0] + [0.0, 0.0, float(np.median(p[:, 2]))]])
        self.pad = np.clip((0.36 - q[:, 1]) / 0.20, 0.0, 1.0)
        self.pad = (self.pad ** 2 * (3.0 - 2.0 * self.pad))[:, None]
        at = flesh.of_paw(a, q)
        self.wrist, self.end = at - joints[parts.BONES], at - joints[parts.BONES + 1]
        self.skin = len(p)
        self.r = np.array([b[2] for b in PAW_BALLS]) * parts.paw_long(a)
        self.down = np.array([parts.CUFF - b[1] for b in PAW_BALLS]) * parts.paw_long(a)  # (metres past the wrist)

    def at(self, x, turns):
        """Its points and its balls where the arm's joints `x` and its last two bones' turns have them."""
        q = (1.0 - self.pad) * (x[-3] + _turned(turns[-2], self.wrist)) + self.pad * (x[-2] + _turned(turns[-1], self.end))
        return q[:self.skin], q[self.skin:]


def _turned(q, v):
    t = 2.0 * np.cross(q[:3], v)
    return v + q[3] * t + np.cross(q[:3], t)


def apart(x, r, arm, along, most):
    """Balls `x` of radius `r` put out of one another, each half the way: those of two arms, and those of one arm that are not neighbours on it
    (`along`, metres down it)."""
    d = x[:, None] - x[None]
    far = np.linalg.norm(d, axis=2)
    need = r[:, None] + r[None] + AIR
    gap = np.abs(along[:, None] - along[None])
    other = (arm[:, None] != arm[None]) | (gap > 1.6 * need)
    deep = np.where(other, np.clip(need - far, 0.0, most), 0.0)
    return (d / np.maximum(far, 1e-6)[:, :, None] * (0.5 * deep)[:, :, None]).sum(1) / np.maximum((deep > 0).sum(1), 1)[:, None]
