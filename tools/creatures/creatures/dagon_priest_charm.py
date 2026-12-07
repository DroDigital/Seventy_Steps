"""
The priest's lead charm (docs/creature_models/dagon_priest.md): "a funny kind o' thingumajig made aout o' lead or something ... drop it
daown with the right kind o' prayers an' sech" ("The Shadow over Innsmouth"). The tale gives it no shape; so (invented, fitting: the
sheet) a rough lump of cast lead, a little out of round, on a short cord from the right paw, made by hand on the finished body and
rigid on a bone of its own (`charm`, a chain: it swings). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

GRIP = np.array([-0.6695, 1.31, 0.173])  # the right palm, at rest (dagon_priest.py `_PALM`, mirrored)
LUMP = np.array([-0.6695, 1.06, 0.19])  # the lump's middle, the cord's length below the palm
BONE = (tuple(GRIP), tuple(LUMP))  # the charm's bone: from the palm down the cord to the lump


def _lathe(a, b, profile, sides, wobble=0.0):
    """A body of revolution from `a` toward `b`: `profile` (t along, radius) rings of `sides` points, closed at both ends."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = (b - a) / np.linalg.norm(b - a)
    u = np.cross(d, [0.0, 0.0, 1.0])
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    L = np.linalg.norm(b - a)
    pts = [a + d * profile[0][0] * L]
    for i, (t, r) in enumerate(profile):
        for k in range(sides):
            ang = tau * k / sides
            rr = r * (1.0 + wobble * sin(3 * ang + i))  # (cast rough: out of round)
            pts.append(a + d * t * L + (u * cos(ang) + v * sin(ang)) * rr)
    pts.append(a + d * profile[-1][0] * L)
    tris = []
    n = len(profile)
    for k in range(sides):
        k1 = (k + 1) % sides
        tris.append((0, 1 + k1, 1 + k))
        for i in range(n - 1):
            p, q = 1 + i * sides, 1 + (i + 1) * sides
            tris += [(p + k, p + k1, q + k1), (p + k, q + k1, q + k)]
        last = 1 + (n - 1) * sides
        tris.append((len(pts) - 1, last + k, last + k1))
    return np.array(pts), np.array(tris)


def made():
    """The cord and the lump, both on the charm's bone."""
    cord_p, cord_t = _lathe(GRIP, LUMP, [(0.0, 0.004), (0.86, 0.004)], 4)
    lump_p, lump_t = _lathe(LUMP + [0.0, 0.035, 0.0], LUMP - [0.0, 0.04, 0.0], [(0.0, 0.006), (0.18, 0.026), (0.45, 0.036), (0.75, 0.03), (1.0, 0.008)], 7, wobble=0.18)
    return [{'points': cord_p, 'tris': cord_t, 'bones': ['charm'] * len(cord_p)},
            {'points': lump_p, 'tris': lump_t, 'bones': ['charm'] * len(lump_p)}]


def hung(mod, sk):
    """A clip's layer (`Clip.layer`): the charm hangs from the paw by its cord, whatever way the paw is turned. A clip keys `charm` as the
    cord's tilt from straight down in degrees (x toward the face, z toward its right), in the creature's own frame; this turns it into the
    charm bone's own turn on the paw that holds it, on every frame."""
    from keykit import Channels
    from rig import euler, qinv, qrot
    hand = sk.index('handR')

    def layer(f, ch):
        tilt = ch.v('charm')
        rot, pos, _ = mod.solve(sk, Channels(ch, charm=np.zeros(3)))
        wq, _ = sk.world(rot, pos)
        down = qrot(euler(*ch.v('root_rot')), qrot(euler(tilt[0], 0.0, tilt[2]), np.array([0.0, -1.0, 0.0])))
        v = qrot(qinv(wq[hand]), down)
        ch['charm'] = np.degrees([np.arctan2(-v[2], -v[1]), 0.0, np.arcsin(np.clip(v[0], -1.0, 1.0))])
    return layer
